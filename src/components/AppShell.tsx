import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import {
  AssignmentOutlined,
  CheckCircleOutlineRounded,
  DarkModeRounded,
  DashboardOutlined,
  ErrorOutlineRounded,
  LightModeRounded,
  LocalShippingRounded,
  LogoutRounded,
  MenuRounded,
  PendingActionsOutlined,
  RouteOutlined,
} from '@mui/icons-material'
import { signOut } from 'firebase/auth'
import { useState } from 'react'
import { Outlet, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { auth } from '../config/firebase'
import {
  selectAllShipments,
  selectDriverKpis,
  selectShipmentFilters,
  selectUnassignedShipments,
} from '../redux/features/shipments/shipments.selectors'
import { setFilters } from '../redux/features/shipments/shipments.slice'
import { useAppDispatch, useAppSelector } from '../redux/hooks'
import type { DriverRouteView, ShipmentStatus } from '../types/shipment'

const SIDEBAR_WIDTH = 248

interface SidebarNavItem {
  id: string
  label: string
  icon: React.ReactNode
  count?: number
  statusFilter?: ShipmentStatus | 'ALL'
  active: boolean
  onClick: () => void
}

export function AppShell() {
  const dispatch = useAppDispatch()
  const { user, role } = useAppSelector((state) => state.auth)
  const allShipments = useAppSelector(selectAllShipments)
  const unassigned = useAppSelector(selectUnassignedShipments)
  const kpis = useAppSelector(selectDriverKpis)
  const filters = useAppSelector(selectShipmentFilters)
  const { mode, systemMode, setMode } = useColorScheme()
  const [searchParams, setSearchParams] = useSearchParams()

  const [mobileOpen, setMobileOpen] = useState(false)

  const resolvedMode = mode === 'system' ? systemMode : mode
  const isDark = resolvedMode === 'dark'
  const isAdmin = role === 'admin'

  const rawView = searchParams.get('view')
  const driverView: DriverRouteView =
    rawView === 'pending' || rawView === 'completed' || rawView === 'failed'
      ? rawView
      : 'route'

  const toggleTheme = () => {
    setMode(isDark ? 'light' : 'dark')
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      toast.success('Signed out')
    } catch {
      toast.error('Could not sign out. Please try again.')
    }
  }

  const roleLabel = isAdmin ? 'Dispatch Manager' : 'Delivery Driver'
  const pageTitle = isAdmin ? 'Admin Console' : 'Driver Workspace'
  const avatarLetter = (user?.email?.[0] ?? (isAdmin ? 'A' : 'D')).toUpperCase()

  const handleAdminFilter = (status: ShipmentStatus | 'ALL') => {
    dispatch(setFilters({ status }))
    setMobileOpen(false)
    const tableEl = document.getElementById('master-table')
    if (tableEl) {
      tableEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleDriverView = (view: DriverRouteView) => {
    setSearchParams(view === 'route' ? {} : { view })
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navItems: SidebarNavItem[] = isAdmin
    ? [
        {
          id: 'all',
          label: 'All shipments',
          icon: <DashboardOutlined fontSize="small" />,
          count: allShipments.length,
          statusFilter: 'ALL',
          active: filters.status === 'ALL',
          onClick: () => handleAdminFilter('ALL'),
        },
        {
          id: 'out-for-delivery',
          label: 'Active queue',
          icon: <RouteOutlined fontSize="small" />,
          count: kpis.pending,
          statusFilter: 'Out for Delivery',
          active: filters.status === 'Out for Delivery',
          onClick: () => handleAdminFilter('Out for Delivery'),
        },
        {
          id: 'unassigned',
          label: 'Unassigned pool',
          icon: <PendingActionsOutlined fontSize="small" />,
          count: unassigned.length,
          statusFilter: 'Unassigned',
          active: filters.status === 'Unassigned',
          onClick: () => handleAdminFilter('Unassigned'),
        },
        {
          id: 'delivered',
          label: 'Delivered',
          icon: <CheckCircleOutlineRounded fontSize="small" />,
          count: allShipments.filter((s) => s.status === 'Delivered').length,
          statusFilter: 'Delivered',
          active: filters.status === 'Delivered',
          onClick: () => handleAdminFilter('Delivered'),
        },
        {
          id: 'failed',
          label: 'Failed attempts',
          icon: <ErrorOutlineRounded fontSize="small" />,
          count: allShipments.filter((s) => s.status === 'Failed').length,
          statusFilter: 'Failed',
          active: filters.status === 'Failed',
          onClick: () => handleAdminFilter('Failed'),
        },
      ]
    : [
        {
          id: 'driver-route',
          label: 'Assigned route',
          icon: <RouteOutlined fontSize="small" />,
          count: kpis.assignedStops,
          active: driverView === 'route',
          onClick: () => handleDriverView('route'),
        },
        {
          id: 'driver-pending',
          label: 'Pending stops',
          icon: <AssignmentOutlined fontSize="small" />,
          count: kpis.pending,
          active: driverView === 'pending',
          onClick: () => handleDriverView('pending'),
        },
        {
          id: 'driver-delivered',
          label: 'Completed',
          icon: <CheckCircleOutlineRounded fontSize="small" />,
          count: kpis.completed,
          active: driverView === 'completed',
          onClick: () => handleDriverView('completed'),
        },
        {
          id: 'driver-failed',
          label: 'Failed',
          icon: <ErrorOutlineRounded fontSize="small" />,
          count: kpis.failed,
          active: driverView === 'failed',
          onClick: () => handleDriverView('failed'),
        },
      ]

  const sidebarContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
      }}
    >
      <Box
        sx={{
          px: 2.25,
          height: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: 1.5,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <LocalShippingRounded fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            noWrap
            sx={{ fontWeight: 700, lineHeight: 1.15 }}
          >
            DispatchFlow
          </Typography>
          <Typography variant="caption" color="textSecondary" noWrap>
            {isAdmin ? 'Admin console' : 'Driver workspace'}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1.5, py: 2 }}>
        <Typography
          variant="caption"
          color="textSecondary"
          sx={{ px: 1.25, mb: 1, display: 'block', fontWeight: 600 }}
        >
          {isAdmin ? 'Shipments' : 'Today'}
        </Typography>

        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {navItems.map((item) => (
            <ListItemButton
              key={item.id}
              selected={item.active}
              onClick={item.onClick}
              sx={{
                borderRadius: 1.5,
                py: 0.9,
                px: 1.25,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  '& .MuiListItemIcon-root': {
                    color: 'primary.main',
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{
                  primary: {
                    variant: 'body2',
                    noWrap: true,
                    sx: { fontWeight: item.active ? 600 : 500 },
                  },
                }}
              />
              {item.count !== undefined && (
                <Chip
                  label={item.count}
                  size="small"
                  color={
                    item.id === 'failed' && item.count > 0
                      ? 'error'
                      : item.active
                        ? 'primary'
                        : 'default'
                  }
                  variant={item.active ? 'filled' : 'outlined'}
                  sx={{
                    height: 20,
                    minWidth: 26,
                    fontSize: '0.72rem',
                    fontVariantNumeric: 'tabular-nums',
                    ml: 1,
                  }}
                />
              )}
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Divider />

      <Box sx={{ p: 2 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar
            sx={{
              width: 34,
              height: 34,
              fontSize: '0.85rem',
              fontWeight: 700,
              bgcolor: isAdmin ? 'primary.main' : 'secondary.main',
            }}
          >
            {avatarLetter}
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
              {roleLabel}
            </Typography>
            <Typography variant="caption" color="textSecondary" noWrap>
              {user?.email ?? ''}
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  )

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="nav"
        aria-label="Sidebar navigation"
        sx={{
          width: { md: SIDEBAR_WIDTH },
          flexShrink: { md: 0 },
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          slotProps={{
            paper: {
              sx: { width: SIDEBAR_WIDTH, boxSizing: 'border-box' },
            },
          }}
          sx={{ display: { xs: 'block', md: 'none' } }}
        >
          {sidebarContent}
        </Drawer>

        <Drawer
          variant="permanent"
          open
          slotProps={{
            paper: {
              sx: {
                width: SIDEBAR_WIDTH,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
              },
            },
          }}
          sx={{ display: { xs: 'none', md: 'block' } }}
        >
          {sidebarContent}
        </Drawer>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Toolbar sx={{ minHeight: 64, px: { xs: 2, sm: 3 }, gap: 1.5 }}>
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              edge="start"
              sx={{ display: { md: 'none' } }}
            >
              <MenuRounded />
            </IconButton>

            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontWeight: 700, flexGrow: 1 }}
            >
              {pageTitle}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Chip
                label={roleLabel}
                size="small"
                color={isAdmin ? 'primary' : 'secondary'}
                variant="outlined"
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              />
              <Typography
                variant="body2"
                color="textSecondary"
                noWrap
                sx={{ display: { xs: 'none', md: 'block' }, maxWidth: 240 }}
              >
                {user?.email ?? ''}
              </Typography>
              <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
                <IconButton
                  onClick={toggleTheme}
                  size="small"
                  aria-label="Toggle color mode"
                  sx={{ border: 1, borderColor: 'divider' }}
                >
                  {isDark ? (
                    <LightModeRounded fontSize="small" />
                  ) : (
                    <DarkModeRounded fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                startIcon={<LogoutRounded fontSize="small" />}
                onClick={handleLogout}
                sx={{
                  borderColor: 'divider',
                  display: { xs: 'none', sm: 'inline-flex' },
                }}
              >
                Logout
              </Button>
              <Tooltip title="Logout">
                <IconButton
                  onClick={handleLogout}
                  size="small"
                  aria-label="Logout"
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                    display: { sm: 'none' },
                  }}
                >
                  <LogoutRounded fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
          <Container
            maxWidth={false}
            sx={{
              px: { xs: 2, sm: 3 },
              py: { xs: 2, sm: 3 },
            }}
          >
            <Outlet />
          </Container>
        </Box>
      </Box>
    </Box>
  )
}
