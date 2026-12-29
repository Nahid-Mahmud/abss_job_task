import {
  Alert,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import {
  BusinessOutlined,
  CloseRounded,
  LocationOnOutlined,
  PhoneOutlined,
} from '@mui/icons-material'
import { PriorityChip, StatusChip } from '../../components/SharedBadges'
import type { Shipment } from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'

interface ManifestDrawerProps {
  shipment: Shipment | null
  onClose: () => void
}

export function ManifestDrawer({ shipment, onClose }: ManifestDrawerProps) {
  const grossSubtotal = shipment
    ? shipment.products.reduce((sum, item) => sum + item.total, 0)
    : 0
  const discountSaved = shipment
    ? Math.max(0, grossSubtotal - shipment.codTotal)
    : 0

  return (
    <Drawer
      anchor="right"
      open={Boolean(shipment)}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 480 },
            maxWidth: '100vw',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper',
          },
        },
      }}
    >
      {shipment && (
        <>
          <Box
            sx={{
              px: 2.5,
              py: 2,
              borderBottom: 1,
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Stack spacing={1} sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    letterSpacing: '-0.015em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {shipment.trackingId}
                </Typography>
                {shipment.assignedDriverId && shipment.routeOrder > 0 && (
                  <Chip
                    label={`Stop #${shipment.routeOrder}`}
                    size="small"
                    variant="outlined"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  />
                )}
              </Stack>

              <Stack
                direction="row"
                spacing={0.75}
                sx={{ flexWrap: 'wrap', gap: 0.75 }}
              >
                <StatusChip status={shipment.status} />
                <PriorityChip priority={shipment.priority} />
              </Stack>
            </Stack>

            <IconButton
              aria-label="Close manifest drawer"
              onClick={onClose}
              size="small"
              sx={{ mt: -0.25, mr: -0.5 }}
            >
              <CloseRounded fontSize="small" />
            </IconButton>
          </Box>

          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              px: 2.5,
              py: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5,
            }}
          >
            {shipment.driverNote.trim() !== '' && (
              <Alert
                severity={shipment.status === 'Failed' ? 'error' : 'warning'}
                variant="outlined"
              >
                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                  Driver note
                </Typography>
                <Typography variant="body2">{shipment.driverNote}</Typography>
              </Alert>
            )}

            <Stack spacing={1.25}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Recipient details
              </Typography>

              <Paper
                variant="outlined"
                sx={{ p: 1.75, borderRadius: 1.5, bgcolor: 'background.default' }}
              >
                <Stack spacing={1}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {shipment.recipient.fullName}
                  </Typography>

                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', color: 'text.secondary' }}
                  >
                    <BusinessOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
                    <Typography variant="body2">
                      {shipment.recipient.companyName}
                    </Typography>
                  </Stack>

                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', color: 'text.secondary' }}
                  >
                    <PhoneOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
                    <Typography
                      variant="body2"
                      sx={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {shipment.recipient.phone}
                    </Typography>
                  </Stack>

                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'flex-start', color: 'text.secondary' }}
                  >
                    <LocationOnOutlined
                      sx={{ fontSize: 16, mt: 0.25, flexShrink: 0 }}
                    />
                    <Typography variant="body2">
                      {shipment.recipient.address.address},{' '}
                      {shipment.recipient.address.city},{' '}
                      {shipment.recipient.address.state}{' '}
                      {shipment.recipient.address.postalCode}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>
            </Stack>

            <Stack spacing={1.25}>
              <Stack
                direction="row"
                sx={{
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Parcel manifest
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {shipment.itemCount} {shipment.itemCount === 1 ? 'unit' : 'units'} across{' '}
                  {shipment.products.length}{' '}
                  {shipment.products.length === 1 ? 'SKU' : 'SKUs'}
                </Typography>
              </Stack>

              {shipment.products.length === 0 ? (
                <Paper
                  variant="outlined"
                  sx={{ p: 3, textAlign: 'center', borderRadius: 1.5 }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No items recorded in this cart.
                  </Typography>
                </Paper>
              ) : (
                <TableContainer
                  component={Paper}
                  variant="outlined"
                  sx={{ borderRadius: 1.5, overflowX: 'auto' }}
                >
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell>Item</TableCell>
                        <TableCell align="right" sx={{ width: 52 }}>
                          Qty
                        </TableCell>
                        <TableCell align="right" sx={{ width: 88 }}>
                          Price
                        </TableCell>
                        <TableCell align="right" sx={{ width: 92 }}>
                          Total
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {shipment.products.map((product) => (
                        <TableRow key={product.id} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                          <TableCell>
                            <Stack
                              direction="row"
                              spacing={1.25}
                              sx={{ alignItems: 'center', minWidth: 150 }}
                            >
                              <Box
                                component="img"
                                src={product.thumbnail}
                                alt={product.title}
                                sx={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 1,
                                  objectFit: 'cover',
                                  border: 1,
                                  borderColor: 'divider',
                                  flexShrink: 0,
                                  bgcolor: 'background.default',
                                }}
                              />
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 500, lineHeight: 1.3 }}
                              >
                                {product.title}
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {product.quantity}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              color: 'text.secondary',
                              fontVariantNumeric: 'tabular-nums',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatCurrency(product.price)}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 600,
                              fontVariantNumeric: 'tabular-nums',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatCurrency(product.discountedTotal)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Stack>
          </Box>

          <Box
            sx={{
              px: 2.5,
              py: 2,
              borderTop: 1,
              borderColor: 'divider',
              bgcolor: 'background.default',
            }}
          >
            <Stack spacing={0.75}>
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', color: 'text.secondary' }}
              >
                <Typography variant="body2">Subtotal</Typography>
                <Typography
                  variant="body2"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCurrency(grossSubtotal)}
                </Typography>
              </Stack>

              {discountSaved > 0.005 && (
                <Stack
                  direction="row"
                  sx={{ justifyContent: 'space-between', color: 'success.main' }}
                >
                  <Typography variant="body2">Discount applied</Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    -{formatCurrency(discountSaved)}
                  </Typography>
                </Stack>
              )}

              <Divider sx={{ my: 0.5 }} />

              <Stack
                direction="row"
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  COD total
                </Typography>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCurrency(shipment.codTotal)}
                </Typography>
              </Stack>
            </Stack>
          </Box>
        </>
      )}
    </Drawer>
  )
}
