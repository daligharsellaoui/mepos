import { v4 as uuidv4 } from 'uuid'
import bcrypt from 'bcryptjs'
import {
  TENANT_STATUS, SUBSCRIPTION_STATUS, PLAN_TIERS,
  PLATFORM_ROLES, AGENT_STATUS, AGENT_HEALTH,
} from '@mepos/constants'
import type {
  PlatformTenant, PlatformPlan, PlatformSubscription,
  PlatformUser, PlatformAuditLogEntry, PlatformFeatureFlag,
  PlatformAiUsage, SystemHealth, PlatformNotification,
} from '@mepos/shared-types'

export interface InMemoryDB {
  tenants: PlatformTenant[]
  plans: PlatformPlan[]
  subscriptions: PlatformSubscription[]
  platformUsers: PlatformUser[]
  auditLogs: PlatformAuditLogEntry[]
  featureFlags: PlatformFeatureFlag[]
  aiUsage: PlatformAiUsage[]
  systemHealth: SystemHealth
  notifications: PlatformNotification[]
}

const now = new Date()
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString()
const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400000).toISOString()

const PLAN_CONFIGS = [
  { name: 'Starter', tier: PLAN_TIERS.STARTER, price: 49, users: 5, warehouses: 1, agents: 1, branches: 1, storage: 5, ai: 1000, pos: false, api: true, support: 'email', modules: ['inventory', 'recipes'], sort: 1 },
  { name: 'Professional', tier: PLAN_TIERS.PROFESSIONAL, price: 149, users: 20, warehouses: 5, agents: 3, branches: 5, storage: 50, ai: 10000, pos: true, api: true, support: 'chat', modules: ['inventory', 'recipes', 'purchases', 'batches', 'forecast'], sort: 2 },
  { name: 'Enterprise', tier: PLAN_TIERS.ENTERPRISE, price: 499, users: 100, warehouses: 20, agents: 10, branches: 20, storage: 500, ai: 100000, pos: true, api: true, support: 'priority', modules: ['inventory', 'recipes', 'purchases', 'batches', 'forecast', 'suppliers', 'analytics', 'crm'], sort: 3 },
  { name: 'Custom', tier: PLAN_TIERS.CUSTOM, price: 0, users: 999, warehouses: 99, agents: 99, branches: 99, storage: 9999, ai: 999999, pos: true, api: true, support: 'dedicated', modules: ['inventory', 'recipes', 'purchases', 'batches', 'forecast', 'suppliers', 'analytics', 'crm', 'ai', 'loyalty', 'delivery', 'reservations'], sort: 4 },
]

const TENANT_NAMES = [
  { name: 'Le Petit Bistro', subdomain: 'petit-bistro', domain: 'petitbistro.tn', owner: 'Amir Khelil' },
  { name: 'Saveur d\'Orient', subdomain: 'saveur-orient', domain: 'saveurorient.tn', owner: 'Leila Mansour' },
  { name: 'La Casa Nostra', subdomain: 'casa-nostra', domain: 'lacasanostra.tn', owner: 'Marco Rossi' },
  { name: 'Sushi Master', subdomain: 'sushi-master', domain: 'sushimaster.tn', owner: 'Mei Lin' },
  { name: 'Grill & Chill', subdomain: 'grill-chill', domain: 'grillchill.tn', owner: 'Karim Ben Ali' },
  { name: 'Pizza Roma', subdomain: 'pizza-roma', domain: 'pizzaroma.tn', owner: 'Giuseppe Romano' },
  { name: 'Le Jardin Secret', subdomain: 'jardin-secret', domain: 'jardinsecret.tn', owner: 'Sophie Moreau' },
  { name: 'Taj Mahal Palace', subdomain: 'taj-mahal', domain: 'tajmahal.tn', owner: 'Raj Patel' },
  { name: 'Burger Factory', subdomain: 'burger-factory', domain: 'burgerfactory.tn', owner: 'Thomas Mueller' },
  { name: 'La Mer Bleue', subdomain: 'mer-bleue', domain: 'lamerbleue.tn', owner: 'Fatima Zahra' },
  { name: 'Tacos el Rey', subdomain: 'tacos-elrey', domain: 'tacoselrey.tn', owner: 'Carlos Garcia' },
  { name: 'Le Chalet Suisse', subdomain: 'chalet-suisse', domain: 'chaletsuisse.tn', owner: 'Hans Meier' },
  { name: 'Wok & Roll', subdomain: 'wok-roll', domain: 'wokandroll.tn', owner: 'Zhang Wei' },
  { name: 'Steakhouse 85', subdomain: 'steakhouse-85', domain: 'steakhouse85.tn', owner: 'James Wilson' },
  { name: 'Crêperie Bretonne', subdomain: 'creperie', domain: 'creperiebretonne.tn', owner: 'Yann Leclerc' },
  { name: 'Bangkok Street', subdomain: 'bangkok-street', domain: 'bangkokstreet.tn', owner: 'Niran Sook' },
  { name: 'La Trattoria', subdomain: 'trattoria', domain: 'trattoria.tn', owner: 'Alessandro Bianchi' },
  { name: 'Green Garden', subdomain: 'green-garden', domain: 'greengarden.tn', owner: 'Nadia Bouaziz' },
  { name: 'Smoke BBQ', subdomain: 'smoke-bbq', domain: 'smokebbq.tn', owner: 'Tyler Johnson' },
  { name: 'Le Comptoir', subdomain: 'comptoir', domain: 'lecomptoir.tn', owner: 'Pierre Dubois' },
  { name: 'Sakura Sushi', subdomain: 'sakura', domain: 'sakurasushi.tn', owner: 'Yuki Tanaka' },
  { name: 'El Mexicano', subdomain: 'el-mexicano', domain: 'elmexicano.tn', owner: 'Maria Lopez' },
  { name: 'La Brasserie', subdomain: 'brasserie', domain: 'labrasserie.tn', owner: 'Jean Durant' },
  { name: 'Dragon Palace', subdomain: 'dragon-palace', domain: 'dragonpalace.tn', owner: 'Li Ming' },
  { name: 'Pasta Bella', subdomain: 'pasta-bella', domain: 'pastabella.tn', owner: 'Sofia Conti' },
  { name: 'Le Gourmet', subdomain: 'gourmet', domain: 'legourmet.tn', owner: 'Antoine Laurent' },
  { name: 'Tokyo Ramen', subdomain: 'tokyo-ramen', domain: 'tokyoramen.tn', owner: 'Hiroshi Nakamoto' },
  { name: 'The Wine Cave', subdomain: 'wine-cave', domain: 'winecave.tn', owner: 'Olivier Lefevre' },
  { name: 'Medina Spice', subdomain: 'medina-spice', domain: 'medinaspice.tn', owner: 'Omar Fekih' },
  { name: 'Seaside Grill', subdomain: 'seaside-grill', domain: 'seasidegrill.tn', owner: 'Emma Thompson' },
  { name: 'Le Patio', subdomain: 'patio', domain: 'lepatio.tn', owner: 'Camille Renard' },
  { name: 'Noodle House', subdomain: 'noodle-house', domain: 'noodlehouse.tn', owner: 'Park Jin-Soo' },
  { name: 'Fuego Latina', subdomain: 'fuego-latina', domain: 'fuegolatina.tn', owner: 'Diego Ramirez' },
  { name: 'L\'Olivier', subdomain: 'olivier', domain: 'lolivier.tn', owner: 'Philippe Girard' },
  { name: 'Curry House', subdomain: 'curry-house', domain: 'curryhouse.tn', owner: 'Anita Sharma' },
  { name: 'Le Baroque', subdomain: 'baroque', domain: 'lebaroque.tn', owner: 'Claude Monet' },
  { name: 'Pho 24', subdomain: 'pho-24', domain: 'pho24.tn', owner: 'Nguyen Van An' },
  { name: 'Bella Napoli', subdomain: 'bella-napoli', domain: 'bellanapoli.tn', owner: 'Enzo Ferrari' },
  { name: 'Le Souk', subdomain: 'souk', domain: 'lesouk.tn', owner: 'Rachid Ben Ammar' },
  { name: 'Farmhouse Kitchen', subdomain: 'farmhouse', domain: 'farmhouse.tn', owner: 'Sarah Mitchell' },
  { name: 'Wasabi', subdomain: 'wasabi', domain: 'wasabi.tn', owner: 'Ken Watanabe' },
  { name: 'Le Petit Nice', subdomain: 'petit-nice', domain: 'petitnice.tn', owner: 'Gerald Passedat' },
  { name: 'Berlin Curry', subdomain: 'berlin-curry', domain: 'berlincurry.tn', owner: 'Klaus Schmidt' },
  { name: 'Mama Africa', subdomain: 'mama-africa', domain: 'mamaafrica.tn', owner: 'Aminata Diallo' },
  { name: 'Le Versailles', subdomain: 'versailles', domain: 'leversailles.tn', owner: 'Louis Blanc' },
  { name: 'Dim Sum Palace', subdomain: 'dimsum', domain: 'dimsum.tn', owner: 'Chen Yu' },
  { name: 'The English Pub', subdomain: 'english-pub', domain: 'englishpub.tn', owner: 'William Stone' },
  { name: 'Santorini Grill', subdomain: 'santorini', domain: 'santorini.tn', owner: 'Nikos Papadopoulos' },
  { name: 'Le Bistrot d\'Antoine', subdomain: 'bistrot-antoine', domain: 'bistrotantoine.tn', owner: 'Antoine Dupont' },
  { name: 'Café de Paris', subdomain: 'cafe-paris', domain: 'cafedeparis.tn', owner: 'Marie Curie' },
  { name: 'Saffron Lounge', subdomain: 'saffron', domain: 'saffronlounge.tn', owner: 'Priya Sharma' },
  { name: 'El Faro', subdomain: 'el-faro', domain: 'elfaro.tn', owner: 'Jose Hernandez' },
]

export function createInMemoryDB(): InMemoryDB {
  const plans: PlatformPlan[] = PLAN_CONFIGS.map((cfg, i) => ({
    id: i + 1,
    name: cfg.name,
    tier: cfg.tier,
    description: `${cfg.name} plan — ${cfg.price > 0 ? `${cfg.price} TND/month` : 'Custom pricing'}`,
    price_monthly: cfg.price,
    price_yearly: cfg.price * 10,
    currency: 'TND',
    max_users: cfg.users,
    max_warehouses: cfg.warehouses,
    max_agents: cfg.agents,
    max_branches: cfg.branches,
    storage_gb: cfg.storage,
    ai_credits: cfg.ai,
    pos_enabled: cfg.pos,
    api_access: cfg.api,
    support_level: cfg.support,
    modules: cfg.modules,
    feature_flags: ['BATCH_MANAGEMENT', 'PHYSICAL_COUNTS', 'PRICE_HISTORY', 'FORECAST_ENGINE', 'PURCHASE_ORDERS', 'GOODS_RECEPTION', ...(cfg.pos ? ['POS_PRODUCT_MAPPING'] : [])],
    is_active: true,
    sort_order: cfg.sort,
    created_at: daysAgo(365),
    updated_at: daysAgo(30),
  }))

  const platformUsers: PlatformUser[] = [
    { id: 1, email: 'superadmin@mepos.com', first_name: 'Ahmed', last_name: 'Ben Mahmoud', role: PLATFORM_ROLES.SUPER_ADMIN, is_active: true, last_login_at: daysAgo(0), created_at: daysAgo(365), updated_at: daysAgo(0) },
    { id: 2, email: 'support@mepos.com', first_name: 'Sarra', last_name: 'Khemiri', role: PLATFORM_ROLES.SUPPORT, is_active: true, last_login_at: daysAgo(0), created_at: daysAgo(200), updated_at: daysAgo(5) },
    { id: 3, email: 'sales@mepos.com', first_name: 'Mehdi', last_name: 'Ben Ali', role: PLATFORM_ROLES.SALES, is_active: true, last_login_at: daysAgo(1), created_at: daysAgo(180), updated_at: daysAgo(1) },
    { id: 4, email: 'finance@mepos.com', first_name: 'Nadia', last_name: 'Sellami', role: PLATFORM_ROLES.FINANCE, is_active: true, last_login_at: daysAgo(2), created_at: daysAgo(150), updated_at: daysAgo(2) },
    { id: 5, email: 'dev@mepos.com', first_name: 'Yassine', last_name: 'Gharbi', role: PLATFORM_ROLES.DEVELOPER, is_active: true, last_login_at: daysAgo(0), created_at: daysAgo(120), updated_at: daysAgo(0) },
    { id: 6, email: 'readonly@mepos.com', first_name: 'Amine', last_name: 'Tounsi', role: PLATFORM_ROLES.READ_ONLY, is_active: true, last_login_at: daysAgo(7), created_at: daysAgo(90), updated_at: daysAgo(7) },
    { id: 7, email: 'support2@mepos.com', first_name: 'Ines', last_name: 'Mansour', role: PLATFORM_ROLES.SUPPORT, is_active: true, last_login_at: daysAgo(0), created_at: daysAgo(60), updated_at: daysAgo(0) },
    { id: 8, email: 'sales2@mepos.com', first_name: 'Khaled', last_name: 'Ben Salah', role: PLATFORM_ROLES.SALES, is_active: false, last_login_at: daysAgo(90), created_at: daysAgo(45), updated_at: daysAgo(90) },
  ]

  const tenants: PlatformTenant[] = TENANT_NAMES.map((t, i) => {
    const isTrial = i < 5
    const isSuspended = i >= 5 && i < 8
    const isExpired = i >= 8 && i < 11
    const isEnterprise = (i >= 11 && i < 18) || i === 0
    const planIdx = isEnterprise ? 2 : (i % 2 === 0 ? 0 : 1)
    return {
      id: i + 1,
      uuid: uuidv4(),
      restaurant_name: t.name,
      subdomain: t.subdomain,
      custom_domain: t.domain,
      status: isExpired ? TENANT_STATUS.CANCELLED : isSuspended ? TENANT_STATUS.SUSPENDED : isTrial ? TENANT_STATUS.TRIAL : TENANT_STATUS.ACTIVE,
      plan: PLAN_CONFIGS[planIdx].tier,
      trial_ends_at: isTrial ? daysFromNow(14 - i) : undefined,
      subscription_id: i + 1,
      created_at: daysAgo(30 + Math.floor(Math.random() * 335)),
      expires_at: isExpired ? daysAgo(5) : isTrial ? daysFromNow(14 - i) : daysFromNow(30),
      owner_id: i + 1,
      owner_name: t.owner,
      database_name: `mepos_tenant_${t.subdomain.replace(/-/g, '_')}`,
      storage_used_mb: Math.round(Math.random() * 5000),
      active_users: Math.floor(Math.random() * 15) + 1,
      branches_count: Math.floor(Math.random() * 5) + 1,
      last_login_at: Math.random() > 0.1 ? daysAgo(Math.floor(Math.random() * 7)) : undefined,
      agent_status: Math.random() > 0.2 ? AGENT_STATUS.ONLINE : AGENT_STATUS.OFFLINE,
      pos_type: planIdx > 0 ? 'mepos-caisse' : undefined,
      current_version: `4.${Math.floor(Math.random() * 3)}.${Math.floor(Math.random() * 10)}`,
    }
  })

  const subscriptions: PlatformSubscription[] = tenants.map((t, i) => {
    const plan = plans[Math.min(i % plans.length, plans.length - 1)]
    const isTrial = t.status === TENANT_STATUS.TRIAL
    const isExpired = t.status === TENANT_STATUS.CANCELLED
    return {
      id: i + 1,
      tenant_id: t.id,
      plan_id: plan.id,
      plan_name: plan.name,
      status: isExpired ? SUBSCRIPTION_STATUS.EXPIRED : isTrial ? SUBSCRIPTION_STATUS.TRIAL : SUBSCRIPTION_STATUS.ACTIVE,
      start_date: daysAgo(30),
      end_date: isExpired ? daysAgo(5) : daysFromNow(335),
      trial_ends_at: isTrial ? t.trial_ends_at : undefined,
      auto_renew: !isExpired,
      billing_cycle: 'monthly',
      price: plan.price_monthly,
      currency: 'TND',
      payment_method: i % 3 === 0 ? 'card' : i % 3 === 1 ? 'bank_transfer' : 'invoice',
      notes: isExpired ? 'Subscription expired due to non-payment' : isTrial ? 'Trial period' : undefined,
      created_at: daysAgo(30),
      updated_at: daysAgo(0),
    }
  })

  const auditLogs: PlatformAuditLogEntry[] = [
    { id: 1, event_type: 'platform.tenant.created', tenant_id: 1, tenant_name: 'Le Petit Bistro', entity_type: 'platform_tenant', entity_id: '1', performed_by_id: 1, performed_by_name: 'Ahmed Ben Mahmoud', performed_by_role: 'super_admin', severity: 'info', title: 'Tenant created', description: 'Created tenant Le Petit Bistro', metadata: {}, occurred_at: daysAgo(365) },
    { id: 2, event_type: 'platform.tenant.created', tenant_id: 2, tenant_name: 'Saveur d\'Orient', entity_type: 'platform_tenant', entity_id: '2', performed_by_id: 1, performed_by_name: 'Ahmed Ben Mahmoud', performed_by_role: 'super_admin', severity: 'info', title: 'Tenant created', description: 'Created tenant Saveur d\'Orient', metadata: {}, occurred_at: daysAgo(300) },
    { id: 3, event_type: 'platform.tenant.suspended', tenant_id: 6, tenant_name: 'Pizza Roma', entity_type: 'platform_tenant', entity_id: '6', performed_by_id: 2, performed_by_name: 'Sarra Khemiri', performed_by_role: 'support', severity: 'warning', title: 'Tenant suspended', description: 'Suspended tenant Pizza Roma — payment overdue', metadata: { reason: 'payment_overdue' }, occurred_at: daysAgo(3) },
    { id: 4, event_type: 'platform.subscription.created', tenant_id: 3, tenant_name: 'La Casa Nostra', entity_type: 'platform_subscription', entity_id: '3', performed_by_id: 3, performed_by_name: 'Mehdi Ben Ali', performed_by_role: 'sales', severity: 'info', title: 'Subscription created', description: 'Created Professional subscription for La Casa Nostra', metadata: { plan: 'Professional', price: 149 }, occurred_at: daysAgo(60) },
    { id: 5, event_type: 'platform.tenant.plan_changed', tenant_id: 15, tenant_name: 'Crêperie Bretonne', entity_type: 'platform_tenant', entity_id: '15', performed_by_id: 3, performed_by_name: 'Mehdi Ben Ali', performed_by_role: 'sales', severity: 'notice', title: 'Plan changed', description: 'Changed plan from Starter to Professional', metadata: { from: 'starter', to: 'professional' }, occurred_at: daysAgo(15) },
    { id: 6, event_type: 'platform.user.invited', entity_type: 'platform_user', entity_id: '8', performed_by_id: 1, performed_by_name: 'Ahmed Ben Mahmoud', performed_by_role: 'super_admin', severity: 'info', title: 'User invited', description: 'Invited Khaled Ben Salah as Sales', metadata: {}, occurred_at: daysAgo(45) },
    { id: 7, event_type: 'platform.feature_flag.toggled', tenant_id: 10, tenant_name: 'La Mer Bleue', entity_type: 'platform_feature_flag', entity_id: 'FORECAST_ENGINE', performed_by_id: 1, performed_by_name: 'Ahmed Ben Mahmoud', performed_by_role: 'super_admin', severity: 'notice', title: 'Feature flag toggled', description: 'Enabled FORECAST_ENGINE for La Mer Bleue', metadata: { flag: 'FORECAST_ENGINE', enabled: true, scope: 'tenant' }, occurred_at: daysAgo(7) },
    { id: 8, event_type: 'platform.support.impersonation', tenant_id: 4, tenant_name: 'Sushi Master', entity_type: 'platform_impersonation', entity_id: '4', performed_by_id: 2, performed_by_name: 'Sarra Khemiri', performed_by_role: 'support', severity: 'warning', title: 'Support impersonation', description: 'Support user impersonated tenant admin', metadata: { target_user_id: 4 }, occurred_at: daysAgo(2) },
    { id: 9, event_type: 'platform.subscription.renewed', tenant_id: 1, tenant_name: 'Le Petit Bistro', entity_type: 'platform_subscription', entity_id: '1', performed_by_id: 4, performed_by_name: 'Nadia Sellami', performed_by_role: 'finance', severity: 'info', title: 'Subscription renewed', description: 'Renewed Enterprise subscription for Le Petit Bistro', metadata: { amount: 4990, period: 'yearly' }, occurred_at: daysAgo(10) },
    { id: 10, event_type: 'platform.tenant.trial_reset', tenant_id: 3, tenant_name: 'La Casa Nostra', entity_type: 'platform_tenant', entity_id: '3', performed_by_id: 3, performed_by_name: 'Mehdi Ben Ali', performed_by_role: 'sales', severity: 'notice', title: 'Trial reset', description: 'Reset trial for La Casa Nostra — extended 14 days', metadata: {}, occurred_at: daysAgo(5) },
    { id: 11, event_type: 'platform.tenant.reactivated', tenant_id: 7, tenant_name: 'Le Jardin Secret', entity_type: 'platform_tenant', entity_id: '7', performed_by_id: 2, performed_by_name: 'Sarra Khemiri', performed_by_role: 'support', severity: 'info', title: 'Tenant reactivated', description: 'Reactivated tenant Le Jardin Secret', metadata: {}, occurred_at: daysAgo(1) },
    { id: 12, event_type: 'platform.tenant.deleted', tenant_name: 'Test Tenant', entity_type: 'platform_tenant', entity_id: '99', performed_by_id: 1, performed_by_name: 'Ahmed Ben Mahmoud', performed_by_role: 'super_admin', severity: 'critical', title: 'Tenant deleted', description: 'Deleted tenant Test Tenant', metadata: { reason: 'requested_by_owner' }, occurred_at: daysAgo(20) },
  ]

  const featureFlags: PlatformFeatureFlag[] = [
    { key: 'INVENTORY', name: 'Inventory Management', description: 'Full inventory management module', enabled: true, scope: 'plan', applies_to_plans: ['starter', 'professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(365), updated_at: daysAgo(30) },
    { key: 'FORECAST', name: 'Forecast Engine', description: 'AI-powered demand forecasting', enabled: true, scope: 'plan', applies_to_plans: ['professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(365), updated_at: daysAgo(30) },
    { key: 'POS', name: 'Point of Sale', description: 'mePOS Caisse integration', enabled: true, scope: 'plan', applies_to_plans: ['professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(365), updated_at: daysAgo(30) },
    { key: 'CRM', name: 'Customer Relationship Management', description: 'Customer management and loyalty', enabled: false, scope: 'plan', applies_to_plans: ['enterprise', 'custom'], category: 'modules', stage: 'beta', created_at: daysAgo(200), updated_at: daysAgo(60) },
    { key: 'AI', name: 'AI Features', description: 'AI-powered recommendations and insights', enabled: true, scope: 'plan', applies_to_plans: ['enterprise', 'custom'], category: 'modules', stage: 'beta', created_at: daysAgo(180), updated_at: daysAgo(30) },
    { key: 'KITCHEN_DISPLAY', name: 'Kitchen Display System', description: 'Digital kitchen display for orders', enabled: true, scope: 'tenant', applies_to_tenants: [1, 3, 5, 11, 15, 22], category: 'modules', stage: 'ga', created_at: daysAgo(300), updated_at: daysAgo(60) },
    { key: 'ANALYTICS', name: 'Advanced Analytics', description: 'Business intelligence and analytics', enabled: true, scope: 'plan', applies_to_plans: ['enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(250), updated_at: daysAgo(30) },
    { key: 'SUPPLIERS', name: 'Supplier Management', description: 'Supplier management and scoring', enabled: true, scope: 'plan', applies_to_plans: ['professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(300), updated_at: daysAgo(30) },
    { key: 'PURCHASES', name: 'Purchase Orders', description: 'Purchase order management', enabled: true, scope: 'plan', applies_to_plans: ['starter', 'professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(365), updated_at: daysAgo(30) },
    { key: 'BATCHES', name: 'Batch Management', description: 'FEFO/FIFO batch tracking', enabled: true, scope: 'plan', applies_to_plans: ['professional', 'enterprise', 'custom'], category: 'modules', stage: 'ga', created_at: daysAgo(365), updated_at: daysAgo(30) },
    { key: 'OFFLINE_MODE', name: 'Offline Mode', description: 'Offline operation capability', enabled: true, scope: 'plan', applies_to_plans: ['enterprise', 'custom'], category: 'platform', stage: 'beta', created_at: daysAgo(150), updated_at: daysAgo(15) },
    { key: 'LOYALTY', name: 'Loyalty Program', description: 'Customer loyalty and rewards', enabled: false, scope: 'tenant', category: 'modules', stage: 'alpha', created_at: daysAgo(100), updated_at: daysAgo(10) },
    { key: 'DELIVERY', name: 'Delivery Integration', description: 'Delivery platform integration', enabled: true, scope: 'tenant', applies_to_tenants: [3, 11, 15, 22, 30, 35], category: 'modules', stage: 'ga', created_at: daysAgo(200), updated_at: daysAgo(30) },
    { key: 'RESERVATIONS', name: 'Online Reservations', description: 'Online table reservations', enabled: false, scope: 'plan', applies_to_plans: ['enterprise', 'custom'], category: 'modules', stage: 'alpha', created_at: daysAgo(80), updated_at: daysAgo(5) },
  ]

  const aiUsage: PlatformAiUsage[] = tenants.slice(0, 30).map((t, i) => ({
    tenant_id: t.id,
    tenant_name: t.restaurant_name,
    tokens_used: Math.round(Math.random() * 500000),
    credits_used: Math.round(Math.random() * 5000),
    requests_count: Math.round(Math.random() * 2000),
    avg_latency_ms: Math.round(Math.random() * 800 + 100),
    cost_estimate: parseFloat((Math.random() * 150).toFixed(2)),
    models_used: ['gpt-4', 'gpt-3.5-turbo'].slice(0, Math.floor(Math.random() * 2) + 1),
    period: 'last_30_days',
  }))

  const systemHealth: SystemHealth = {
    database: { status: 'healthy', latency_ms: 3, connections: 12 },
    api: { status: 'healthy', uptime: 345600, requests_per_minute: 1420 },
    storage: { status: 'healthy', used_gb: 245, total_gb: 1000 },
    redis: { status: 'healthy', latency_ms: 1 },
    websocket: { status: 'healthy', connections: 87 },
    workers: { status: 'healthy', active: 4, queued: 12 },
    queues: { status: 'healthy', depth: 23 },
    notifications: { status: 'healthy', sent_today: 1542 },
    cron_jobs: { status: 'healthy', last_run: daysAgo(0) },
    background_jobs: { status: 'healthy', active: 3 },
    connected_agents: 128,
    connected_pos: 256,
    last_updated: new Date().toISOString(),
  }

  const notifications: PlatformNotification[] = [
    { id: 1, type: 'information', priority: 'high', title: 'Platform Maintenance', message: 'Scheduled maintenance on Sunday 02:00-04:00 UTC', scope: 'global', created_by: 1, created_at: daysAgo(0), expires_at: daysFromNow(7) },
    { id: 2, type: 'warning', priority: 'high', title: '5 Subscriptions Expiring', message: '5 tenant subscriptions will expire within 7 days', scope: 'global', created_by: 1, created_at: daysAgo(0), expires_at: daysFromNow(7) },
    { id: 3, type: 'error', priority: 'critical', title: 'Agent Connection Lost', message: 'Sync agent for Pizza Roma (Tenant #6) has been offline for 24h', scope: 'tenant', tenant_id: 6, created_by: 2, created_at: daysAgo(0), expires_at: daysFromNow(3) },
    { id: 4, type: 'information', priority: 'medium', title: 'New Version Available', message: 'mePOS Platform v4.2.0 is available for upgrade', scope: 'global', created_by: 5, created_at: daysAgo(1), expires_at: daysFromNow(14) },
    { id: 5, type: 'error', priority: 'high', title: 'Backup Failed', message: 'Automated backup failed for 3 tenants', scope: 'global', created_by: 1, created_at: daysAgo(0), expires_at: daysFromNow(2) },
    { id: 6, type: 'information', priority: 'low', title: 'Trial Conversion', message: '3 trials are converting to paid this week', scope: 'global', created_by: 3, created_at: daysAgo(1), expires_at: daysFromNow(7) },
  ]

  return {
    tenants, plans, subscriptions, platformUsers,
    auditLogs, featureFlags, aiUsage, systemHealth, notifications,
  }
}
