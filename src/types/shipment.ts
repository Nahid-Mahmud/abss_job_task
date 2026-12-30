export type UserRole = 'admin' | 'user'

export type ShipmentStatus =
  | 'Unassigned'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Failed'

export type ShipmentPriority = 'Standard' | 'Express' | 'Fragile'

export type DriverRouteView = 'route' | 'pending' | 'completed' | 'failed'

export interface CartProduct {
  id: number
  title: string
  price: number
  quantity: number
  total: number
  discountedTotal: number
  thumbnail?: string
}

export interface RecipientAddress {
  address: string
  city: string
  state: string
  postalCode: string
}

export interface Recipient {
  id: number
  firstName: string
  lastName: string
  fullName: string
  phone: string
  companyName: string
  address: RecipientAddress
}

export interface Shipment {
  id: string
  trackingId: string
  recipient: Recipient
  products: CartProduct[]
  itemCount: number
  codTotal: number
  assignedDriverId: string | null
  routeOrder: number
  status: ShipmentStatus
  priority: ShipmentPriority
  driverNote: string
  updatedAt: string
}

export interface ShipmentFilters {
  search: string
  status: ShipmentStatus | 'ALL'
  priority: ShipmentPriority | 'ALL'
  city: string | 'ALL'
}

export interface AuthUser {
  uid: string
  email: string
  displayName: string | null
}

export interface DummyUserAddress {
  address: string
  city: string
  state: string
  postalCode: string
}

export interface DummyUserCompany {
  name?: string
}

export interface DummyUser {
  id: number
  firstName: string
  lastName: string
  phone: string
  company?: DummyUserCompany
  address: DummyUserAddress
}

export interface DummyUsersResponse {
  users: DummyUser[]
  total: number
  skip: number
  limit: number
}

export interface DummyCartProduct {
  id: number
  title: string
  price: number
  quantity: number
  total: number
  discountedTotal: number
  thumbnail?: string
}

export interface DummyCart {
  id: number
  products: DummyCartProduct[]
  total: number
  discountedTotal: number
  userId: number
  totalProducts: number
  totalQuantity: number
}

export interface DummyCartsResponse {
  carts: DummyCart[]
  total: number
  skip: number
  limit: number
}

export interface ApiError {
  status: number | 'FETCH_ERROR' | 'TIMEOUT_ERROR'
  data: {
    message: string
    details?: unknown
  }
}
