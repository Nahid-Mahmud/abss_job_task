import type { Shipment } from '../types/shipment'

export const STORAGE_KEY = 'dispatchflow_state_v1'

export interface PersistedShipmentsPayload {
  version: 1
  seeded: boolean
  activeDriverId: string
  ids: string[]
  entities: Record<string, Shipment>
}

export function loadPersistedShipments(): PersistedShipmentsPayload | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null

    const data = parsed as Partial<PersistedShipmentsPayload>
    if (
      data.version !== 1 ||
      typeof data.seeded !== 'boolean' ||
      typeof data.activeDriverId !== 'string' ||
      !Array.isArray(data.ids) ||
      !data.entities ||
      typeof data.entities !== 'object'
    ) {
      return null
    }

    return data as PersistedShipmentsPayload
  } catch {
    return null
  }
}

export function savePersistedShipments(payload: PersistedShipmentsPayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearPersistedShipments(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
