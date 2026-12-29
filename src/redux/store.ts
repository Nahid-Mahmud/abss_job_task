import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from './baseApi'
import authReducer from './features/auth/auth.slice'
import shipmentsReducer, {
  hydrateFromStorage,
} from './features/shipments/shipments.slice'
import {
  STORAGE_KEY,
  loadPersistedShipments,
  savePersistedShipments,
} from './persistence'

const persistedShipments = loadPersistedShipments()

const store = configureStore({
  reducer: {
    auth: authReducer,
    shipments: shipmentsReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
  preloadedState: persistedShipments
    ? {
        shipments: {
          ids: persistedShipments.ids,
          entities: persistedShipments.entities,
          seeded: persistedShipments.seeded,
          activeDriverId: persistedShipments.activeDriverId,
          loadStatus: 'succeeded' as const,
          error: null,
          filters: {
            search: '',
            status: 'ALL' as const,
            priority: 'ALL' as const,
            city: 'ALL' as const,
          },
        },
      }
    : undefined,
})

setupListeners(store.dispatch)

let lastSavedSnapshot = ''

store.subscribe(() => {
  const { shipments } = store.getState()
  if (!shipments.seeded) return

  const payload = {
    version: 1 as const,
    seeded: shipments.seeded,
    activeDriverId: shipments.activeDriverId,
    ids: shipments.ids,
    entities: shipments.entities,
  }

  const serialized = JSON.stringify(payload)
  if (serialized === lastSavedSnapshot) return
  lastSavedSnapshot = serialized

  savePersistedShipments(payload)
})

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY || !event.newValue) return
  const next = loadPersistedShipments()
  if (next && next.seeded) {
    lastSavedSnapshot = JSON.stringify(next)
    store.dispatch(hydrateFromStorage(next))
  }
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export default store
