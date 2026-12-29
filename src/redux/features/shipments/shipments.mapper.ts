import type {
  CartProduct,
  DummyCart,
  DummyUser,
  Shipment,
  ShipmentPriority,
  ShipmentStatus,
} from '../../../types/shipment'

const PRIORITY_ROTATION: readonly ShipmentPriority[] = [
  'Express',
  'Standard',
  'Fragile',
  'Standard',
]

const INITIAL_FAILED_NOTE =
  'Customer unavailable at gate; reschedule requested.'

export function mapDummyDataToShipments(
  users: DummyUser[],
  carts: DummyCart[],
  defaultDriverId: string,
): Shipment[] {
  if (users.length === 0 || carts.length === 0) {
    throw new Error('Cannot seed shipments from empty users or carts response.')
  }

  const now = new Date().toISOString()

  return carts.slice(0, 20).map((cart, index) => {
    const user = users[index % users.length]
    const trackingId = `TRK-${1001 + index}`

    const products: CartProduct[] = cart.products.map((product) => ({
      id: product.id,
      title: product.title,
      price: Number(product.price.toFixed(2)),
      quantity: product.quantity,
      total: Number(product.total.toFixed(2)),
      discountedTotal: Number(product.discountedTotal.toFixed(2)),
      thumbnail: product.thumbnail,
    }))

    const itemCount = products.reduce((sum, item) => sum + item.quantity, 0)
    const codTotal = Number(cart.discountedTotal.toFixed(2))

    let assignedDriverId: string | null = null
    let status: ShipmentStatus = 'Unassigned'
    let routeOrder = 0
    let driverNote = ''

    if (index < 4) {
      assignedDriverId = defaultDriverId
      routeOrder = index + 1

      if (index === 0 || index === 1) {
        status = 'Out for Delivery'
      } else if (index === 2) {
        status = 'Delivered'
      } else {
        status = 'Failed'
        driverNote = INITIAL_FAILED_NOTE
      }
    }

    return {
      id: trackingId,
      trackingId,
      recipient: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.lastName}`,
        phone: user.phone,
        companyName: user.company?.name ?? 'Independent Recipient',
        address: {
          address: user.address.address,
          city: user.address.city,
          state: user.address.state,
          postalCode: user.address.postalCode,
        },
      },
      products,
      itemCount,
      codTotal,
      assignedDriverId,
      routeOrder,
      status,
      priority: PRIORITY_ROTATION[index % PRIORITY_ROTATION.length],
      driverNote,
      updatedAt: now,
    }
  })
}
