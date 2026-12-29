import type { ApiError } from '../types/shipment'

export function getErrorStatus(error: unknown) {
  return (error as ApiError | undefined)?.status
}

export function getErrorMessage(error: unknown, fallback: string) {
  const err = error as Partial<ApiError> | undefined
  return err?.data?.message || fallback
}
