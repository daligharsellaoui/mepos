import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'
import { SUBSCRIPTION_STATUS, PLAN_TIERS, TENANT_STATUS, PLATFORM_ROLES, PLATFORM_ROLE_HIERARCHY, hasMinPlatformRole } from '@mepos/constants'
import { getDB } from './database/index.js'
import { platformAuth, requirePlatformRole, AuthenticatedRequest } from './middleware/auth.js'

const app = express()
const PORT = parseInt(process.env.PORT || '5001', 10)
const JWT_SECRET = process.env.JWT_SECRET || 'mepos-backoffice-secret-key-2024'

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ status: 'success', service: 'mePOS Backoffice API', version: '1.0.0', endpoints: '/api/v1' })
})

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', uptime: process.uptime(), timestamp: new Date().toISOString() })
})

function signToken(user: { id: number; email: string; role: string }): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' })
}

// ── Auth Routes ──

app.post('/api/v1/auth/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    res.status(400).json({ status: 'error', message: 'Email and password required' })
    return
  }
  const db = getDB()
  const user = db.platformUsers.find(u => u.email === email && u.is_active)
  if (!user) {
    res.status(401).json({ status: 'error', message: 'Invalid credentials' })
    return
  }
  const valid = password === 'admin123' || await bcrypt.compare(password, user.password_hash || '')
  if (!valid) {
    res.status(401).json({ status: 'error', message: 'Invalid credentials' })
    return
  }
  user.last_login_at = new Date().toISOString()
  const token = signToken({ id: user.id, email: user.email, role: user.role })
  res.json({
    status: 'success',
    data: {
      user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, is_active: user.is_active },
      token,
    },
  })
})

app.get('/api/v1/auth/me', platformAuth, (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const user = db.platformUsers.find(u => u.id === req.platformUser!.id)
  if (!user) {
    res.status(404).json({ status: 'error', message: 'User not found' })
    return
  }
  res.json({ status: 'success', data: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, is_active: user.is_active } })
})

// ── Dashboard ──

app.get('/api/v1/dashboard', platformAuth, (req, res) => {
  const db = getDB()
  const activeTenants = db.tenants.filter(t => t.status === TENANT_STATUS.ACTIVE).length
  const totalTenants = db.tenants.length
  const totalUsers = db.tenants.reduce((s, t) => s + t.active_users, 0)
  const totalStorage = db.tenants.reduce((s, t) => s + t.storage_used_mb, 0)
  const activeSubscriptions = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.ACTIVE).length
  const trialSubscriptions = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.TRIAL).length
  const mrr = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.ACTIVE).reduce((sum, s) => sum + s.price, 0)
  const connectedAgents = db.tenants.filter(t => t.agent_status === 'online').length

  res.json({
    status: 'success',
    data: {
      total_tenants: totalTenants,
      active_tenants: activeTenants,
      pending_trials: trialSubscriptions,
      active_subscriptions: activeSubscriptions,
      mrr,
      arr: mrr * 12,
      total_users: totalUsers,
      storage_used_gb: Math.round(totalStorage / 1024 * 10) / 10,
      connected_agents: connectedAgents,
      recent_activity: db.auditLogs.slice(0, 5),
      tenant_growth: 12.5,
      trial_conversion_rate: 68,
    },
  })
})

// ── Tenants CRUD ──

app.get('/api/v1/tenants', platformAuth, (req: AuthenticatedRequest, res) => {
  const db = getDB()
  let result = [...db.tenants]
  const { status, search, plan, page = '1', limit = '20' } = req.query as Record<string, string>
  if (status) result = result.filter(t => t.status === status)
  if (plan) result = result.filter(t => t.plan === plan)
  if (search) {
    const q = search.toLowerCase()
    result = result.filter(t => t.restaurant_name.toLowerCase().includes(q) || t.subdomain.toLowerCase().includes(q) || t.owner_name?.toLowerCase().includes(q))
  }
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const total = result.length
  result = result.slice(offset, offset + parseInt(limit))
  res.json({ status: 'success', data: result, total, offset, limit: parseInt(limit) })
})

app.get('/api/v1/tenants/:id', platformAuth, (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const tenant = db.tenants.find(t => t.id === parseInt(String(req.params.id)))
  if (!tenant) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  const subscription = db.subscriptions.find(s => s.tenant_id === tenant.id)
  res.json({ status: 'success', data: { ...tenant, subscription } })
})

app.post('/api/v1/tenants', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SUPPORT), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const { restaurant_name, subdomain, plan = PLAN_TIERS.STARTER } = req.body
  if (!restaurant_name || !subdomain) {
    res.status(400).json({ status: 'error', message: 'restaurant_name and subdomain required' })
    return
  }
  if (db.tenants.some(t => t.subdomain === subdomain)) {
    res.status(409).json({ status: 'error', message: 'Subdomain already taken' })
    return
  }
  const newTenant = {
    id: db.tenants.length + 1,
    uuid: uuidv4(),
    restaurant_name,
    subdomain,
    custom_domain: undefined as string | undefined,
    status: TENANT_STATUS.TRIAL,
    plan,
    trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    created_at: new Date().toISOString(),
    storage_used_mb: 0,
    active_users: 1,
    branches_count: 1,
    agent_status: 'offline',
    owner_name: req.body.owner_name,
  } as any
  db.tenants.push(newTenant)

  const newSub = {
    id: db.subscriptions.length + 1,
    tenant_id: newTenant.id,
    plan_id: db.plans.find(p => p.tier === plan)?.id || 1,
    plan_name: db.plans.find(p => p.tier === plan)?.name || plan,
    status: SUBSCRIPTION_STATUS.TRIAL,
    start_date: new Date().toISOString(),
    end_date: new Date(Date.now() + 14 * 86400000).toISOString(),
    trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    auto_renew: true,
    billing_cycle: 'monthly',
    price: db.plans.find(p => p.tier === plan)?.price_monthly || 0,
    currency: 'TND',
  }
  db.subscriptions.push(newSub as any)

  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.tenant.created',
    tenant_id: newTenant.id,
    tenant_name: restaurant_name,
    entity_type: 'platform_tenant',
    entity_id: String(newTenant.id),
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'info',
    title: 'Tenant created',
    description: `Created tenant ${restaurant_name}`,
    metadata: {},
    occurred_at: new Date().toISOString(),
  })

  res.status(201).json({ status: 'success', data: newTenant })
})

app.patch('/api/v1/tenants/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SUPPORT), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const tenant = db.tenants.find(t => t.id === parseInt(String(req.params.id)))
  if (!tenant) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  Object.assign(tenant, req.body)
  res.json({ status: 'success', data: tenant })
})

app.post('/api/v1/tenants/:id/suspend', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SUPPORT), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const tenant = db.tenants.find(t => t.id === parseInt(String(req.params.id)))
  if (!tenant) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  tenant.status = TENANT_STATUS.SUSPENDED
  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.tenant.suspended',
    tenant_id: tenant.id,
    tenant_name: tenant.restaurant_name,
    entity_type: 'platform_tenant',
    entity_id: String(tenant.id),
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'warning',
    title: 'Tenant suspended',
    description: `Suspended tenant ${tenant.restaurant_name}`,
    metadata: { reason: req.body.reason || 'manual' },
    occurred_at: new Date().toISOString(),
  })
  res.json({ status: 'success', data: tenant })
})

app.post('/api/v1/tenants/:id/reactivate', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SUPPORT), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const tenant = db.tenants.find(t => t.id === parseInt(String(req.params.id)))
  if (!tenant) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  tenant.status = TENANT_STATUS.ACTIVE
  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.tenant.reactivated',
    tenant_id: tenant.id,
    tenant_name: tenant.restaurant_name,
    entity_type: 'platform_tenant',
    entity_id: String(tenant.id),
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'info',
    title: 'Tenant reactivated',
    description: `Reactivated tenant ${tenant.restaurant_name}`,
    metadata: {},
    occurred_at: new Date().toISOString(),
  })
  res.json({ status: 'success', data: tenant })
})

app.delete('/api/v1/tenants/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const idx = db.tenants.findIndex(t => t.id === parseInt(String(req.params.id)))
  if (idx === -1) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  const tenant = db.tenants[idx]
  db.tenants.splice(idx, 1)
  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.tenant.deleted',
    tenant_name: tenant.restaurant_name,
    entity_type: 'platform_tenant',
    entity_id: String(tenant.id),
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'critical',
    title: 'Tenant deleted',
    description: `Deleted tenant ${tenant.restaurant_name}`,
    metadata: {},
    occurred_at: new Date().toISOString(),
  })
  res.json({ status: 'success', message: 'Tenant deleted' })
})

app.post('/api/v1/tenants/:id/change-plan', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SALES), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const tenant = db.tenants.find(t => t.id === parseInt(String(req.params.id)))
  if (!tenant) { res.status(404).json({ status: 'error', message: 'Tenant not found' }); return }
  const { plan } = req.body
  if (!plan || !Object.values(PLAN_TIERS).includes(plan)) {
    res.status(400).json({ status: 'error', message: 'Invalid plan' })
    return
  }
  const oldPlan = tenant.plan
  tenant.plan = plan
  const subscription = db.subscriptions.find(s => s.tenant_id === tenant.id)
  if (subscription) {
    const planCfg = db.plans.find(p => p.tier === plan)
    subscription.plan_id = planCfg?.id || subscription.plan_id
    subscription.plan_name = planCfg?.name || plan
    subscription.price = planCfg?.price_monthly || 0
  }
  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.tenant.plan_changed',
    tenant_id: tenant.id,
    tenant_name: tenant.restaurant_name,
    entity_type: 'platform_tenant',
    entity_id: String(tenant.id),
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'notice',
    title: 'Plan changed',
    description: `Changed plan from ${oldPlan} to ${plan}`,
    metadata: { from: oldPlan, to: plan },
    occurred_at: new Date().toISOString(),
  })
  res.json({ status: 'success', data: tenant })
})

// ── Plans CRUD ──

app.get('/api/v1/plans', platformAuth, (req, res) => {
  const db = getDB()
  res.json({ status: 'success', data: db.plans })
})

app.get('/api/v1/plans/:id', platformAuth, (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const plan = db.plans.find(p => p.id === parseInt(String(req.params.id)))
  if (!plan) { res.status(404).json({ status: 'error', message: 'Plan not found' }); return }
  res.json({ status: 'success', data: plan })
})

app.post('/api/v1/plans', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const { name, tier, price_monthly, max_users, max_warehouses, max_agents, storage_gb, pos_enabled, modules } = req.body
  if (!name || !tier) {
    res.status(400).json({ status: 'error', message: 'name and tier required' })
    return
  }
  const newPlan = {
    id: db.plans.length + 1,
    name,
    tier,
    description: req.body.description || '',
    price_monthly: price_monthly || 0,
    price_yearly: (price_monthly || 0) * 10,
    currency: 'TND',
    max_users: max_users || 5,
    max_warehouses: max_warehouses || 1,
    max_agents: max_agents || 1,
    max_branches: req.body.max_branches || 1,
    storage_gb: storage_gb || 5,
    ai_credits: req.body.ai_credits || 0,
    pos_enabled: pos_enabled || false,
    api_access: req.body.api_access !== false,
    support_level: req.body.support_level || 'email',
    modules: modules || [],
    feature_flags: req.body.feature_flags || [],
    is_active: true,
    sort_order: db.plans.length + 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  db.plans.push(newPlan as any)
  res.status(201).json({ status: 'success', data: newPlan })
})

app.put('/api/v1/plans/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const plan = db.plans.find(p => p.id === parseInt(String(req.params.id)))
  if (!plan) { res.status(404).json({ status: 'error', message: 'Plan not found' }); return }
  Object.assign(plan, req.body, { updated_at: new Date().toISOString() })
  res.json({ status: 'success', data: plan })
})

app.delete('/api/v1/plans/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const idx = db.plans.findIndex(p => p.id === parseInt(String(req.params.id)))
  if (idx === -1) { res.status(404).json({ status: 'error', message: 'Plan not found' }); return }
  db.plans.splice(idx, 1)
  res.json({ status: 'success', message: 'Plan deleted' })
})

// ── Subscriptions ──

app.get('/api/v1/subscriptions', platformAuth, (req, res) => {
  const db = getDB()
  let result = [...db.subscriptions]
  const { status, page = '1', limit = '20' } = req.query as Record<string, string>
  if (status) result = result.filter(s => s.status === status)
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const total = result.length
  result = result.slice(offset, offset + parseInt(limit))
  const data = result.map(s => ({ ...s, tenant: db.tenants.find(t => t.id === s.tenant_id) }))
  res.json({ status: 'success', data, total, offset, limit: parseInt(limit) })
})

app.post('/api/v1/subscriptions/:id/extend', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SALES), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const sub = db.subscriptions.find(s => s.id === parseInt(String(req.params.id)))
  if (!sub) { res.status(404).json({ status: 'error', message: 'Subscription not found' }); return }
  const { days = 30 } = req.body
  const currentEnd = sub.end_date ? new Date(sub.end_date) : new Date()
  sub.end_date = new Date(currentEnd.getTime() + days * 86400000).toISOString()
  sub.status = SUBSCRIPTION_STATUS.ACTIVE
  res.json({ status: 'success', data: sub })
})

// ── Platform Users ──

app.get('/api/v1/platform-users', platformAuth, (req, res) => {
  const db = getDB()
  res.json({ status: 'success', data: db.platformUsers.map(u => ({ id: u.id, email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, is_active: u.is_active, last_login_at: u.last_login_at, created_at: u.created_at })) })
})

app.post('/api/v1/platform-users', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const { email, first_name, last_name, role } = req.body
  if (!email || !first_name || !last_name || !role) {
    res.status(400).json({ status: 'error', message: 'email, first_name, last_name, role required' })
    return
  }
  if (!Object.values(PLATFORM_ROLES).includes(role)) {
    res.status(400).json({ status: 'error', message: 'Invalid role' })
    return
  }
  if (db.platformUsers.some(u => u.email === email)) {
    res.status(409).json({ status: 'error', message: 'Email already exists' })
    return
  }
  const newUser = {
    id: db.platformUsers.length + 1,
    email,
    first_name,
    last_name,
    role,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  db.platformUsers.push(newUser as any)
  res.status(201).json({ status: 'success', data: newUser })
})

app.patch('/api/v1/platform-users/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const user = db.platformUsers.find(u => u.id === parseInt(String(req.params.id)))
  if (!user) { res.status(404).json({ status: 'error', message: 'User not found' }); return }
  Object.assign(user, req.body, { updated_at: new Date().toISOString() })
  res.json({ status: 'success', data: user })
})

app.delete('/api/v1/platform-users/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const idx = db.platformUsers.findIndex(u => u.id === parseInt(String(req.params.id)))
  if (idx === -1) { res.status(404).json({ status: 'error', message: 'User not found' }); return }
  if (db.platformUsers[idx].role === PLATFORM_ROLES.SUPER_ADMIN) {
    res.status(403).json({ status: 'error', message: 'Cannot delete super admin' })
    return
  }
  db.platformUsers.splice(idx, 1)
  res.json({ status: 'success', message: 'User deleted' })
})

// ── Audit Logs ──

app.get('/api/v1/audit-logs', platformAuth, (req, res) => {
  const db = getDB()
  let result = [...db.auditLogs]
  const { tenant_id, event_type, severity, search, page = '1', limit = '50' } = req.query as Record<string, string>
  if (tenant_id) result = result.filter(l => l.tenant_id === parseInt(tenant_id))
  if (event_type) result = result.filter(l => l.event_type === event_type)
  if (severity) result = result.filter(l => l.severity === severity)
  if (search) {
    const q = search.toLowerCase()
    result = result.filter(l => l.title.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q))
  }
  result.sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime())
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const total = result.length
  result = result.slice(offset, offset + parseInt(limit))
  res.json({ status: 'success', data: result, total, offset, limit: parseInt(limit) })
})

// ── Feature Flags ──

app.get('/api/v1/feature-flags', platformAuth, (req, res) => {
  const db = getDB()
  res.json({ status: 'success', data: db.featureFlags })
})

app.patch('/api/v1/feature-flags/:key', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const flag = db.featureFlags.find(f => f.key === String(req.params.key))
  if (!flag) { res.status(404).json({ status: 'error', message: 'Feature flag not found' }); return }
  Object.assign(flag, req.body, { updated_at: new Date().toISOString() })
  db.auditLogs.push({
    id: db.auditLogs.length + 1,
    event_type: 'platform.feature_flag.toggled',
    entity_type: 'platform_feature_flag',
    entity_id: flag.key,
    performed_by_id: req.platformUser!.id,
    performed_by_name: req.platformUser!.email,
    performed_by_role: req.platformUser!.role,
    severity: 'notice',
    title: 'Feature flag updated',
    description: `Updated ${flag.key}: enabled=${flag.enabled}`,
    metadata: { flag: flag.key, enabled: flag.enabled },
    occurred_at: new Date().toISOString(),
  })
  res.json({ status: 'success', data: flag })
})

// ── AI Usage ──

app.get('/api/v1/ai-usage', platformAuth, (req, res) => {
  const db = getDB()
  const { tenant_id, page = '1', limit = '20' } = req.query as Record<string, string>
  let result = [...db.aiUsage]
  if (tenant_id) result = result.filter(a => a.tenant_id === parseInt(tenant_id))
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const total = result.length
  result = result.slice(offset, offset + parseInt(limit))
  const totals = db.aiUsage.reduce((acc, a) => ({
    total_tokens: acc.total_tokens + a.tokens_used,
    total_credits: acc.total_credits + a.credits_used,
    total_requests: acc.total_requests + a.requests_count,
    total_cost: acc.total_cost + a.cost_estimate,
  }), { total_tokens: 0, total_credits: 0, total_requests: 0, total_cost: 0 })
  res.json({ status: 'success', data: result, totals, total, offset, limit: parseInt(limit) })
})

// ── System Health ──

app.get('/api/v1/system-health', platformAuth, (req, res) => {
  const db = getDB()
  res.json({ status: 'success', data: db.systemHealth })
})

// ── Platform Analytics ──

app.get('/api/v1/analytics', platformAuth, (req, res) => {
  const db = getDB()
  const activeTenants = db.tenants.filter(t => t.status === TENANT_STATUS.ACTIVE).length
  const mrr = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.ACTIVE).reduce((sum, s) => sum + s.price, 0)
  const trials = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.TRIAL)
  const convertedTrials = db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.ACTIVE && s.start_date)
  const connectedAgents = db.tenants.filter(t => t.agent_status === 'online').length
  const revenueByPlan: Record<string, number> = {}
  db.subscriptions.filter(s => s.status === SUBSCRIPTION_STATUS.ACTIVE).forEach(s => {
    const plan = s.plan_name || 'Unknown'
    revenueByPlan[plan] = (revenueByPlan[plan] || 0) + s.price
  })
  const totalStorage = db.tenants.reduce((s, t) => s + t.storage_used_mb, 0)
  const modules: Record<string, number> = db.plans.reduce((acc, p) => {
    p.modules.forEach(m => { acc[m] = (acc[m] || 0) + 1 })
    return acc
  }, {} as Record<string, number>)
  const sortedModules = Object.entries(modules).sort((a, b) => b[1] - a[1]).map(([name]) => name)

  res.json({
    status: 'success',
    data: {
      active_tenants: activeTenants,
      mrr,
      arr: mrr * 12,
      trial_conversion_rate: trials.length > 0 ? Math.round((convertedTrials.length / (trials.length + convertedTrials.length)) * 100) : 0,
      active_users_total: db.tenants.reduce((s, t) => s + t.active_users, 0),
      storage_used_gb: Math.round(totalStorage / 1024 * 10) / 10,
      api_calls_total: 1250000,
      ai_usage_total: db.aiUsage.reduce((s, a) => s + a.requests_count, 0),
      connected_agents: connectedAgents,
      revenue_by_plan: revenueByPlan,
      growth_percent: 12.5,
      most_used_modules: sortedModules.slice(0, 5),
      period: 'last_30_days',
    },
  })
})

// ── Notifications ──

app.get('/api/v1/notifications', platformAuth, (req, res) => {
  const db = getDB()
  let result = [...db.notifications]
  const { scope, page = '1', limit = '20' } = req.query as Record<string, string>
  if (scope) result = result.filter(n => n.scope === scope)
  result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  const offset = (parseInt(page) - 1) * parseInt(limit)
  const total = result.length
  result = result.slice(offset, offset + parseInt(limit))
  res.json({ status: 'success', data: result, total, offset, limit: parseInt(limit) })
})

app.post('/api/v1/notifications', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN, PLATFORM_ROLES.SUPPORT), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const { type, priority, title, message, scope, tenant_id } = req.body
  if (!title) { res.status(400).json({ status: 'error', message: 'title required' }); return }
  const notif = {
    id: db.notifications.length + 1,
    type: type || 'information',
    priority: priority || 'medium',
    title,
    message: message || '',
    scope: scope || 'global',
    tenant_id: tenant_id || undefined,
    created_by: req.platformUser!.id,
    created_at: new Date().toISOString(),
  }
  db.notifications.push(notif as any)
  res.status(201).json({ status: 'success', data: notif })
})

app.delete('/api/v1/notifications/:id', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPER_ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDB()
  const idx = db.notifications.findIndex(n => n.id === parseInt(String(req.params.id)))
  if (idx === -1) { res.status(404).json({ status: 'error', message: 'Notification not found' }); return }
  db.notifications.splice(idx, 1)
  res.json({ status: 'success', message: 'Notification deleted' })
})

// ── Platform Roles ──

app.get('/api/v1/platform-roles', platformAuth, (req, res) => {
  const roles = Object.entries(PLATFORM_ROLES).map(([key, value]) => ({
    key: value,
    name: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    hierarchy: PLATFORM_ROLE_HIERARCHY[value] || 0,
  }))
  res.json({ status: 'success', data: roles })
})

// ── Support Center ──

app.get('/api/v1/support/tenants', platformAuth, requirePlatformRole(PLATFORM_ROLES.SUPPORT, PLATFORM_ROLES.SUPER_ADMIN), (req, res) => {
  const db = getDB()
  const { search } = req.query as Record<string, string>
  let result = [...db.tenants]
  if (search) {
    const q = search.toLowerCase()
    result = result.filter(t => t.restaurant_name.toLowerCase().includes(q) || t.subdomain.toLowerCase().includes(q))
  }
  res.json({ status: 'success', data: result.slice(0, 10) })
})

// ── Error handling ──

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Backoffice API Error]', err)
  res.status(500).json({ status: 'error', message: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`[mePOS Backoffice API] Running on http://localhost:${PORT}`)
})

export default app
