import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import {
  LocalShippingRounded,
  LoginRounded,
  VisibilityOffRounded,
  VisibilityRounded,
} from '@mui/icons-material'
import { FirebaseError } from 'firebase/app'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { toast } from 'sonner'
import { DEMO_ACCOUNTS, resolveUserRole } from '../../config/authConfig'
import { auth } from '../../config/firebase'
import { setAuthError } from '../../redux/features/auth/auth.slice'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'

function mapFirebaseError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password.'
      case 'auth/invalid-email':
        return 'Please enter a valid email address.'
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.'
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection.'
      default:
        return error.message || 'Sign-in failed. Please try again.'
    }
  }
  return 'Sign-in failed. Please try again.'
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getEmailError(email: string): string | null {
  if (!email) return 'Email is required.'
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.'
  return null
}

export function LoginPage() {
  const dispatch = useAppDispatch()
  const authError = useAppSelector((state) => state.auth.error)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [touched, setTouched] = useState({ email: false, password: false })

  const trimmedEmail = email.trim()
  const emailError = getEmailError(trimmedEmail)
  const passwordError = password ? null : 'Password is required.'

  const handleFill = (role: 'admin' | 'user') => {
    const account = DEMO_ACCOUNTS[role]
    setEmail(account.email)
    setPassword(account.password)
    setTouched({ email: false, password: false })
    dispatch(setAuthError(null))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    setTouched({ email: true, password: true })
    if (emailError || passwordError) return

    setSubmitting(true)
    dispatch(setAuthError(null))

    try {
      const { user } = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password,
      )
      // The auth listener rejects and signs out accounts without a role.
      if (resolveUserRole(user.email)) toast.success('Signed in successfully')
    } catch (error) {
      const message = mapFirebaseError(error)
      dispatch(setAuthError(message))
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        px: 2,
        py: 4,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 3, sm: 4 },
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Stack spacing={3}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <LocalShippingRounded />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 700, lineHeight: 1.2 }}
              >
                DispatchFlow
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Logistics & Delivery Route Console
              </Typography>
            </Box>
          </Stack>

          {authError && (
            <Alert severity="error" onClose={() => dispatch(setAuthError(null))}>
              {authError}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2}>
              <TextField
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                error={touched.email && Boolean(emailError)}
                helperText={touched.email ? emailError : null}
                autoComplete="email"
                fullWidth
                required
                disabled={submitting}
              />

              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() =>
                  setTouched((prev) => ({ ...prev, password: true }))
                }
                error={touched.password && Boolean(passwordError)}
                helperText={touched.password ? passwordError : null}
                autoComplete="current-password"
                fullWidth
                required
                disabled={submitting}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          onClick={() => setShowPassword((prev) => !prev)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? (
                            <VisibilityOffRounded fontSize="small" />
                          ) : (
                            <VisibilityRounded fontSize="small" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                loading={submitting}
                loadingPosition="start"
                startIcon={<LoginRounded />}
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </Stack>
          </Box>

          <Divider>
            <Typography variant="caption" color="textSecondary">
              FILL DEMO CREDENTIALS
            </Typography>
          </Divider>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              variant="outlined"
              fullWidth
              disabled={submitting}
              onClick={() => handleFill('admin')}
            >
              Fill Admin Demo
            </Button>
            <Button
              variant="outlined"
              fullWidth
              disabled={submitting}
              onClick={() => handleFill('user')}
            >
              Fill Driver Demo
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  )
}
