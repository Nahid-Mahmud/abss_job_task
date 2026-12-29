import { Box, Button, Stack, Typography } from '@mui/material'
import { signOut } from 'firebase/auth'
import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { auth } from './config/firebase'
import { LoginPage } from './features/auth/LoginPage'
import {
  PublicOnlyRoute,
  RequireAuth,
  RequireRole,
  RoleRedirect,
} from './features/auth/RouteGuards'
import { useAppSelector } from './redux/hooks'

function TempWorkspaceView({ title }: { title: string }) {
  const { user, role } = useAppSelector((state) => state.auth)
  const { ids, loadStatus } = useAppSelector((state) => state.shipments)

  return (
    <Box sx={{ p: 4 }}>
      <Stack spacing={2} alignItems="flex-start">
        <Typography variant="h5" fontWeight={700}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Signed in as {user?.email} (role: {role}) | Shipments: {ids.length} ({loadStatus})
        </Typography>
        <Button variant="outlined" onClick={() => void signOut(auth)}>
          Logout
        </Button>
      </Stack>
    </Box>
  )
}

const routes: RouteObject[] = [
  {
    path: '/login',
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: '/workspace',
    element: (
      <RequireAuth>
        <RequireRole allowedRoles={['user']}>
          <TempWorkspaceView title="Driver Workspace (/workspace)" />
        </RequireRole>
      </RequireAuth>
    ),
  },
  {
    path: '/admin',
    element: (
      <RequireAuth>
        <RequireRole allowedRoles={['admin']}>
          <TempWorkspaceView title="Admin Console (/admin)" />
        </RequireRole>
      </RequireAuth>
    ),
  },
  {
    path: '/',
    element: <RoleRedirect />,
  },
  {
    path: '*',
    element: <RoleRedirect />,
  },
]

export const router = createBrowserRouter(routes)
