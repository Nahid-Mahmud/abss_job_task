import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { FullPageLoader } from '../../components/SharedBadges'
import { getDefaultRouteForRole } from '../../config/authConfig'
import { useAppSelector } from '../../redux/hooks'
import type { UserRole } from '../../types/shipment'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <FullPageLoader message="Checking session..." />
  }

  if (status === 'unauthenticated' || !role) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export function RequireRole({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[]
  children: ReactNode
}) {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <FullPageLoader message="Checking session..." />
  }

  if (status === 'unauthenticated' || !role) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />
  }

  return <>{children}</>
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <FullPageLoader message="Checking session..." />
  }

  if (status === 'authenticated' && role) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />
  }

  return <>{children}</>
}

export function RoleRedirect() {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <FullPageLoader message="Checking session..." />
  }

  if (status === 'authenticated' && role) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />
  }

  return <Navigate to="/login" replace />
}
