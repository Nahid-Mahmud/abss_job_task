import { onAuthStateChanged, signOut } from 'firebase/auth'
import { toast } from 'sonner'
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

/**
 * Loads seed data from DummyJSON. With `force`, existing shipments are replaced
 * only after both requests succeed. Resolves to false when loading failed.
 */
export async function seedShipmentsIfNeeded(
  dispatch: AppDispatch,
  getState: () => RootState,
  options?: { force?: boolean },
): Promise<boolean> {
  const { shipments } = getState()
  const force = options?.force ?? false

  if (!force && shipments.seeded && shipments.ids.length > 0) {
    return true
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
    return true
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : getErrorMessage(err, 'Failed to load shipment seed data from DummyJSON.')
    dispatch(setSeedError(message))
    toast.error(message)
    return false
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
      const deniedMessage =
        'Access denied. This account is not authorized for DispatchFlow.'
      dispatch(clearAuthUser())
      dispatch(setAuthError(deniedMessage))
      toast.error(deniedMessage)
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
