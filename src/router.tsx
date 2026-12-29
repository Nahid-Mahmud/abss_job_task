import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { AppShell } from './components/AppShell'
import { AdminConsolePage } from './features/admin/AdminConsolePage'
import { LoginPage } from './features/auth/LoginPage'
import { DriverWorkspacePage } from './features/driver/DriverWorkspacePage'
import {
  PublicOnlyRoute,
  RequireAuth,
  RequireRole,
  RoleRedirect,
} from './features/auth/RouteGuards'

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
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      {
        path: '/workspace',
        element: (
          <RequireRole allowedRoles={['user']}>
            <DriverWorkspacePage />
          </RequireRole>
        ),
      },
      {
        path: '/admin',
        element: (
          <RequireRole allowedRoles={['admin']}>
            <AdminConsolePage />
          </RequireRole>
        ),
      },
    ],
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
