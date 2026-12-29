import { onAuthStateChanged, signOut } from 'firebase/auth'
import { ACTIVE_DRIVER_ID, resolveUserRole } from '../../../config/authConfig'
import { auth } from '../../../config/firebase'
import { getErrorMessage } from '../../errors'
import type { AppDispatch, RootState } from '../../store'
import { shipmentsApi } from '../shipments/shipments.api'
import { mapDummyDataToShipments } from '../shipments/shipments.mapper'
import {
  hydrateSeedShipments,
  setSeedError,
  setSeedLoading,
} from '../shipments/shipments.slice'
import { clearAuthUser, setAuthError, setAuthUser } from './auth.slice'

export async function seedShipmentsIfNeeded(
  dispatch: AppDispatch,
  getState: () => RootState,
  options?: { force?: boolean },
): Promise<void> {
  const { shipments } = getState()
  const force = options?.force ?? false

  if (!force && shipments.seeded && shipments.ids.length > 0) {
    return
  }

  dispatch(setSeedLoading())

  try {
    const usersReq = dispatch(
      shipmentsApi.endpoints.getUsers.initiate(25, { forceRefetch: force }),
    )
    const cartsReq = dispatch(
      shipmentsApi.endpoints.getCarts.initiate(20, { forceRefetch: force }),
    )

    const [usersRes, cartsRes] = await Promise.all([
      usersReq.unwrap(),
      cartsReq.unwrap(),
    ])

    const mapped = mapDummyDataToShipments(
      usersRes.users,
      cartsRes.carts,
      ACTIVE_DRIVER_ID,
    )

    dispatch(hydrateSeedShipments({ shipments: mapped, force }))
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : getErrorMessage(err, 'Failed to load shipment seed data from DummyJSON.')
    dispatch(setSeedError(message))
  }
}

export function startAuthListener(
  dispatch: AppDispatch,
  getState: () => RootState,
): () => void {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      dispatch(clearAuthUser())
      return
    }

    const role = resolveUserRole(fbUser.email)

    if (!role) {
      dispatch(clearAuthUser())
      dispatch(
        setAuthError(
          'Access denied. This account is not authorized for DispatchFlow.',
        ),
      )
      await signOut(auth)
      return
    }

    dispatch(
      setAuthUser({
        user: {
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName: fbUser.displayName,
        },
        role,
      }),
    )

    void seedShipmentsIfNeeded(dispatch, getState)
  })
}
