import {
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import {
  DarkModeRounded,
  LightModeRounded,
  LocalShippingRounded,
  LogoutRounded,
} from '@mui/icons-material'
import { signOut } from 'firebase/auth'
import { Outlet } from 'react-router'
import { auth } from '../config/firebase'
import { useAppSelector } from '../redux/hooks'

export function AppShell() {
  const { user, role } = useAppSelector((state) => state.auth)
  const { mode, systemMode, setMode } = useColorScheme()

  const resolvedMode = mode === 'system' ? systemMode : mode
  const isDark = resolvedMode === 'dark'

  const toggleTheme = () => {
    setMode(isDark ? 'light' : 'dark')
  }

  const roleLabel = role === 'admin' ? 'Dispatch Manager' : 'Delivery Driver'
  const pageSubtitle = role === 'admin' ? 'Admin Console' : 'Driver Workspace'

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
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
        <Container maxWidth={false} sx={{ px: { xs: 2, sm: 3 } }}>
          <Toolbar disableGutters sx={{ gap: 1.5, minHeight: 64 }}>
            <Stack
              direction="row"
              spacing={1.25}
              sx={{ alignItems: 'center', flexGrow: 1, minWidth: 0 }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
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
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography
                    variant="subtitle1"
                    noWrap
                    sx={{ fontWeight: 700, lineHeight: 1.2 }}
                  >
                    DispatchFlow
                  </Typography>
                  <Chip
                    label={roleLabel}
                    size="small"
                    color={role === 'admin' ? 'primary' : 'secondary'}
                    variant="outlined"
                    sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                  />
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  sx={{ display: 'block' }}
                >
                  {pageSubtitle}
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', flexShrink: 0 }}
            >
              {user?.email && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  noWrap
                  sx={{
                    display: { xs: 'none', md: 'block' },
                    maxWidth: 220,
                  }}
                >
                  {user.email}
                </Typography>
              )}

              <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
                <IconButton
                  onClick={toggleTheme}
                  size="small"
                  aria-label="Toggle color mode"
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                  }}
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
                onClick={() => void signOut(auth)}
                sx={{
                  borderColor: 'divider',
                  whiteSpace: 'nowrap',
                }}
              >
                Logout
              </Button>
            </Stack>
          </Toolbar>
        </Container>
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
  )
}
