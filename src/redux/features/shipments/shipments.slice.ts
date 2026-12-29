import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { ACTIVE_DRIVER_ID } from '../../../config/authConfig'
import type {
  Shipment,
  ShipmentFilters,
  ShipmentPriority,
  ShipmentStatus,
} from '../../../types/shipment'
import type { PersistedShipmentsPayload } from '../../persistence'

export interface ShipmentsState {
  ids: string[]
  entities: Record<string, Shipment>
  loadStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
  seeded: boolean
  activeDriverId: string
  filters: ShipmentFilters
}

const initialFilters: ShipmentFilters = {
  search: '',
  status: 'ALL',
  priority: 'ALL',
  city: 'ALL',
}

const initialState: ShipmentsState = {
  ids: [],
  entities: {},
  loadStatus: 'idle',
  error: null,
  seeded: false,
  activeDriverId: ACTIVE_DRIVER_ID,
  filters: initialFilters,
}

function getDriverQueueIds(state: ShipmentsState, driverId: string): string[] {
  return state.ids
    .filter((id) => state.entities[id]?.assignedDriverId === driverId)
    .sort((a, b) => state.entities[a].routeOrder - state.entities[b].routeOrder)
}

function reindexDriverQueue(
  state: ShipmentsState,
  driverId: string,
  orderedIds?: string[],
): void {
  const queueIds = orderedIds ?? getDriverQueueIds(state, driverId)
  queueIds.forEach((id, index) => {
    const shipment = state.entities[id]
    if (shipment) {
      shipment.routeOrder = index + 1
    }
  })
}

const shipmentsSlice = createSlice({
  name: 'shipments',
  initialState,
  reducers: {
    setSeedLoading(state) {
      state.loadStatus = 'loading'
      state.error = null
    },
    setSeedError(state, action: PayloadAction<string>) {
      state.loadStatus = 'failed'
      state.error = action.payload
    },
    hydrateSeedShipments(
      state,
      action: PayloadAction<{ shipments: Shipment[]; force?: boolean }>,
    ) {
      const { shipments, force = false } = action.payload
      if (!force && state.seeded && state.ids.length > 0) return

      state.ids = []
      state.entities = {}
      shipments.forEach((shipment) => {
        state.ids.push(shipment.id)
        state.entities[shipment.id] = shipment
      })
      state.seeded = true
      state.loadStatus = 'succeeded'
      state.error = null
    },
    hydrateFromStorage(state, action: PayloadAction<PersistedShipmentsPayload>) {
      state.ids = action.payload.ids
      state.entities = action.payload.entities
      state.seeded = action.payload.seeded
      state.activeDriverId = action.payload.activeDriverId
      state.loadStatus = 'succeeded'
      state.error = null
    },
    assignToDriver(
      state,
      action: PayloadAction<{
        shipmentId: string
        driverId: string
        targetIndex?: number
      }>,
    ) {
      const { shipmentId, driverId, targetIndex } = action.payload
      const shipment = state.entities[shipmentId]
      if (!shipment) return

      const currentQueue = getDriverQueueIds(state, driverId).filter(
        (id) => id !== shipmentId,
      )
      const insertAt =
        targetIndex !== undefined
          ? Math.max(0, Math.min(targetIndex, currentQueue.length))
          : currentQueue.length
      currentQueue.splice(insertAt, 0, shipmentId)

      shipment.assignedDriverId = driverId
      if (shipment.status === 'Unassigned') {
        shipment.status = 'Out for Delivery'
      }
      shipment.updatedAt = new Date().toISOString()

      reindexDriverQueue(state, driverId, currentQueue)
    },
    unassignShipment(state, action: PayloadAction<{ shipmentId: string }>) {
      const shipment = state.entities[action.payload.shipmentId]
      if (!shipment) return

      const prevDriverId = shipment.assignedDriverId
      shipment.assignedDriverId = null
      shipment.status = 'Unassigned'
      shipment.routeOrder = 0
      shipment.updatedAt = new Date().toISOString()

      if (prevDriverId) {
        reindexDriverQueue(state, prevDriverId)
      }
    },
    reorderDriverQueue(state, action: PayloadAction<{ orderedIds: string[] }>) {
      const now = new Date().toISOString()
      action.payload.orderedIds.forEach((id, index) => {
        const shipment = state.entities[id]
        if (shipment) {
          shipment.routeOrder = index + 1
          shipment.updatedAt = now
        }
      })
    },
    updateShipmentStatus(
      state,
      action: PayloadAction<{
        shipmentId: string
        status: ShipmentStatus
        driverNote?: string
      }>,
    ) {
      const { shipmentId, status, driverNote } = action.payload
      const shipment = state.entities[shipmentId]
      if (!shipment) return

      const prevDriverId = shipment.assignedDriverId
      shipment.status = status
      if (driverNote !== undefined) {
        shipment.driverNote = driverNote
      }
      shipment.updatedAt = new Date().toISOString()

      if (status === 'Unassigned') {
        shipment.assignedDriverId = null
        shipment.routeOrder = 0
        if (prevDriverId) reindexDriverQueue(state, prevDriverId)
      } else if (!shipment.assignedDriverId) {
        shipment.assignedDriverId = state.activeDriverId
        const queue = getDriverQueueIds(state, state.activeDriverId)
        reindexDriverQueue(state, state.activeDriverId, queue)
      }
    },
    updateShipmentPriority(
      state,
      action: PayloadAction<{ shipmentId: string; priority: ShipmentPriority }>,
    ) {
      const shipment = state.entities[action.payload.shipmentId]
      if (!shipment) return
      shipment.priority = action.payload.priority
      shipment.updatedAt = new Date().toISOString()
    },
    setFilters(state, action: PayloadAction<Partial<ShipmentFilters>>) {
      state.filters = { ...state.filters, ...action.payload }
    },
    resetFilters(state) {
      state.filters = initialFilters
    },
    resetShipmentsState() {
      return initialState
    },
  },
})

export const {
  setSeedLoading,
  setSeedError,
  hydrateSeedShipments,
  hydrateFromStorage,
  assignToDriver,
  unassignShipment,
  reorderDriverQueue,
  updateShipmentStatus,
  updateShipmentPriority,
  setFilters,
  resetFilters,
  resetShipmentsState,
} = shipmentsSlice.actions

export default shipmentsSlice.reducer
