import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser, UserRole } from '../../../types/shipment'

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated'

export interface AuthState {
  user: AuthUser | null
  role: UserRole | null
  status: AuthStatus
  error: string | null
}

const initialState: AuthState = {
  user: null,
  role: null,
  status: 'initializing',
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthUser(
      state,
      action: PayloadAction<{ user: AuthUser; role: UserRole }>,
    ) {
      state.user = action.payload.user
      state.role = action.payload.role
      state.status = 'authenticated'
      state.error = null
    },
    clearAuthUser(state) {
      state.user = null
      state.role = null
      state.status = 'unauthenticated'
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
  },
})

export const { setAuthUser, clearAuthUser, setAuthError } = authSlice.actions

export default authSlice.reducer
