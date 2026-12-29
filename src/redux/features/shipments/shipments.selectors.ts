import { createSelector } from '@reduxjs/toolkit'
import type { Shipment } from '../../../types/shipment'
import type { RootState } from '../../store'

export const selectShipmentsState = (state: RootState) => state.shipments
export const selectShipmentFilters = (state: RootState) => state.shipments.filters
export const selectActiveDriverId = (state: RootState) =>
  state.shipments.activeDriverId

export const selectShipmentById = (
  state: RootState,
  shipmentId: string,
): Shipment | undefined => state.shipments.entities[shipmentId]

export const selectAllShipments = createSelector(
  [selectShipmentsState],
  ({ ids, entities }) =>
    ids.map((id) => entities[id]).filter((s): s is Shipment => Boolean(s)),
)

export const selectUnassignedShipments = createSelector(
  [selectAllShipments],
  (shipments) => shipments.filter((s) => s.assignedDriverId === null),
)

export const selectDriverQueue = createSelector(
  [selectAllShipments, selectActiveDriverId],
  (shipments, driverId) =>
    shipments
      .filter((s) => s.assignedDriverId === driverId)
      .sort((a, b) => a.routeOrder - b.routeOrder),
)

export const selectDriverKpis = createSelector([selectDriverQueue], (queue) => {
  let completed = 0
  let pending = 0
  let failed = 0
  let remainingCod = 0
  let collectedCod = 0

  queue.forEach((stop) => {
    if (stop.status === 'Delivered') {
      completed += 1
      collectedCod += stop.codTotal
    } else if (stop.status === 'Failed') {
      failed += 1
    } else if (stop.status === 'Out for Delivery') {
      pending += 1
      remainingCod += stop.codTotal
    }
  })

  const assignedStops = queue.length
  const progressPercent =
    assignedStops > 0 ? Math.round((completed / assignedStops) * 100) : 0

  return {
    assignedStops,
    completed,
    pending,
    failed,
    remainingCod: Number(remainingCod.toFixed(2)),
    collectedCod: Number(collectedCod.toFixed(2)),
    progressPercent,
  }
})

export const selectUniqueCities = createSelector(
  [selectAllShipments],
  (shipments) => {
    const cities = new Set<string>()
    shipments.forEach((s) => {
      if (s.recipient.address.city) {
        cities.add(s.recipient.address.city)
      }
    })
    return Array.from(cities).sort((a, b) => a.localeCompare(b))
  },
)

export const selectFilteredShipments = createSelector(
  [selectAllShipments, selectShipmentFilters],
  (shipments, filters) => {
    const query = filters.search.trim().toLowerCase()

    return shipments.filter((s) => {
      if (filters.status !== 'ALL' && s.status !== filters.status) return false
      if (filters.priority !== 'ALL' && s.priority !== filters.priority) {
        return false
      }
      if (filters.city !== 'ALL' && s.recipient.address.city !== filters.city) {
        return false
      }

      if (!query) return true

      return (
        s.trackingId.toLowerCase().includes(query) ||
        s.recipient.fullName.toLowerCase().includes(query) ||
        s.recipient.companyName.toLowerCase().includes(query) ||
        s.recipient.address.city.toLowerCase().includes(query)
      )
    })
  },
)
