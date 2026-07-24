declare module '@mepos/auth' {
  export function hashPassword(password: string, bcrypt: any): Promise<string>;
  export function verifyPassword(password: string, hash: string, bcrypt: any): Promise<boolean>;
  export function toSafeUser(user: any): {
    id: number;
    username: string;
    role: string;
    first_name: string;
    last_name: string;
    tenantId?: number;
  };
  export function signToken(user: any, jwt: any, expiresIn?: string): string;
  export function verifyToken(token: string, jwt: any): any;
  export function getStoredUser(): any;
  export function getStoredToken(): string | null;
  export function storeSession(user: any, token: string): void;
  export function clearSession(): void;
}

declare module '@mepos/constants' {
  export const ROLES: { ADMIN: string; MANAGER: string; COOK: string };
  export const PERMISSIONS: Record<string, string[]>;
  export const APP_NAME: string;
}

declare module '@mepos/event-contracts' {
  export const Events: Record<string, string>;
}

declare module '@mepos/config' {
  export function getBackendConfig(): any;
  export function getAppConfig(): any;
}

declare module '@mepos/utils' {
  export function formatCurrency(amount: number, currency?: string): string;
  export function formatDate(date: Date | string, locale?: string): string;
  export function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): (...args: Parameters<T>) => void;
  export function clamp(value: number, min: number, max: number): number;
}

declare module '@mepos/validation' {
  export function isEmail(value: string): boolean;
  export function isRequired(value: any): boolean;
  export function isNumeric(value: any): boolean;
}

declare module '@mepos/permissions' {
  export function canAccessRoute(user: any, meta?: any): boolean;
  export function hasPermission(user: any, permission: string): boolean;
  export function tenantContextMiddleware(req: any, res: any, next: any): void;
}
