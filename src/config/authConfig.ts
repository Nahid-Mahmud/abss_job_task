import type { UserRole } from '../types/shipment'

export interface DemoAccount {
  email: string
  password: string
  role: UserRole
  label: string
  route: '/admin' | '/workspace'
}

export const DEMO_ACCOUNTS: Record<UserRole, DemoAccount> = {
  admin: {
    email: 'admin@dispatch.demo',
    password: 'Admin123!',
    role: 'admin',
    label: 'Dispatch Manager',
    route: '/admin',
  },
  user: {
    email: 'driver@dispatch.demo',
    password: 'Driver123!',
    role: 'user',
    label: 'Delivery Driver',
    route: '/workspace',
  },
}

const ROLE_ALLOWLIST: Record<string, UserRole> = {
  [DEMO_ACCOUNTS.admin.email.toLowerCase()]: 'admin',
  [DEMO_ACCOUNTS.user.email.toLowerCase()]: 'user',
}

/**
 * Canonical driver identifier used for seeded shipments and cross-role sync.
 * Keyed to normalized email so routes stay linked even if Firebase UIDs change.
 */
export const ACTIVE_DRIVER_ID = DEMO_ACCOUNTS.user.email.toLowerCase()

/**
 * Explicit allowlist resolver.
 * Returns null for any Firebase account that is not in ROLE_ALLOWLIST so
 * authentication remains separate from application authorization.
 */
export function resolveUserRole(email: string | null): UserRole | null {
  if (!email) return null
  const normalized = email.trim().toLowerCase()
  return ROLE_ALLOWLIST[normalized] ?? null
}

export function getDefaultRouteForRole(role: UserRole): '/admin' | '/workspace' {
  return role === 'admin' ? '/admin' : '/workspace'
}
