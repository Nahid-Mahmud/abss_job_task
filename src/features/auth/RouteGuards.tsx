import type { ReactNode } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'
import { Navigate } from 'react-router'
import { getDefaultRouteForRole } from '../../config/authConfig'
import { useAppSelector } from '../../redux/hooks'
import type { UserRole } from '../../types/shipment'

function AuthLoader() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        bgcolor: 'background.default',
      }}
    >
      <CircularProgress size={36} />
      <Typography variant="body2" color="text.secondary">
        Checking session...
      </Typography>
    </Box>
  )
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <AuthLoader />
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
    return <AuthLoader />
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
    return <AuthLoader />
  }

  if (status === 'authenticated' && role) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />
  }

  return <>{children}</>
}

export function RoleRedirect() {
  const { status, role } = useAppSelector((state) => state.auth)

  if (status === 'initializing') {
    return <AuthLoader />
  }

  if (status === 'authenticated' && role) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />
  }

  return <Navigate to="/login" replace />
}
