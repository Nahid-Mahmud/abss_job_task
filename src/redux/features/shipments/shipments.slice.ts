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

/**
 * Renumbers a driver's queue from 1. Pending stops always come before finished
 * ones, so stop #1 is the driver's next delivery in both the admin and driver
 * views. The given order is kept within each group.
 */
function reindexDriverQueue(
  state: ShipmentsState,
  driverId: string,
  orderedIds: string[] = getDriverQueueIds(state, driverId),
): void {
  const isPending = (id: string) =>
    state.entities[id].status === 'Out for Delivery'

  const queueIds = [
    ...orderedIds.filter(isPending),
    ...orderedIds.filter((id) => !isPending(id)),
  ]
  queueIds.forEach((id, index) => {
    state.entities[id].routeOrder = index + 1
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
      // A failed reset keeps the existing data usable.
      state.loadStatus = state.seeded ? 'succeeded' : 'failed'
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
      state.filters = initialFilters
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
      // Returning a delivered stop to the pool would erase the delivery.
      if (!shipment || shipment.status === 'Delivered') return

      const prevDriverId = shipment.assignedDriverId
      shipment.assignedDriverId = null
      shipment.status = 'Unassigned'
      shipment.driverNote = ''
      shipment.routeOrder = 0
      shipment.updatedAt = new Date().toISOString()

      if (prevDriverId) {
        reindexDriverQueue(state, prevDriverId)
      }
    },
    reorderDriverQueue(state, action: PayloadAction<{ orderedIds: string[] }>) {
      const now = new Date().toISOString()
      const currentIds = getDriverQueueIds(state, state.activeDriverId)
      const requestedIds = action.payload.orderedIds.filter((id) =>
        currentIds.includes(id),
      )
      const missingIds = currentIds.filter((id) => !requestedIds.includes(id))

      reindexDriverQueue(state, state.activeDriverId, [
        ...requestedIds,
        ...missingIds,
      ])
      currentIds.forEach((id) => {
        state.entities[id].updatedAt = now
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
      const statusChanged = shipment.status !== status
      shipment.status = status
      // A note describes one failed attempt, so it must not outlive it.
      shipment.driverNote =
        status === 'Failed' ? (driverNote ?? shipment.driverNote) : ''
      shipment.updatedAt = new Date().toISOString()

      if (status === 'Unassigned') {
        shipment.assignedDriverId = null
        shipment.routeOrder = 0
        if (prevDriverId) reindexDriverQueue(state, prevDriverId)
      } else if (statusChanged) {
        // Join the end of the matching group: pending or finished.
        const driverId = prevDriverId ?? state.activeDriverId
        shipment.assignedDriverId = driverId
        const otherIds = getDriverQueueIds(state, driverId).filter(
          (id) => id !== shipmentId,
        )
        reindexDriverQueue(state, driverId, [...otherIds, shipmentId])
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
} = shipmentsSlice.actions

export default shipmentsSlice.reducer
