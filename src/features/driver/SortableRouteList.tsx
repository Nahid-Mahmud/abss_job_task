import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  CheckCircleOutlineRounded,
  DragIndicatorRounded,
  ErrorOutlineRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
  Inventory2Outlined,
  LocationOnOutlined,
  PhoneOutlined,
  ReplayRounded,
} from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  Collapse,
  Divider,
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
import { useState } from 'react'
import { toast } from 'sonner'
import {
  PriorityChip,
  StatusChip,
  TruncatedText,
} from '../../components/SharedBadges'
import {
  reorderDriverQueue,
  updateShipmentStatus,
} from '../../redux/features/shipments/shipments.slice'
import { useAppDispatch } from '../../redux/hooks'
import type { Shipment } from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'

interface SortableRouteListProps {
  stops: Shipment[]
  onRequestFailNote: (shipment: Shipment) => void
}

export function SortableRouteList({
  stops,
  onRequestFailNote,
}: SortableRouteListProps) {
  const dispatch = useAppDispatch()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const orderedIds = stops.map((s) => s.id)
  const activeStop = activeId
    ? stops.find((s) => s.id === activeId) ?? null
    : null

  const toggleManifest = (shipmentId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [shipmentId]: !prev[shipmentId],
    }))
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    const oldIndex = orderedIds.indexOf(String(active.id))
    const newIndex = orderedIds.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return

    const nextIds = arrayMove(orderedIds, oldIndex, newIndex)
    dispatch(reorderDriverQueue({ orderedIds: nextIds }))
    toast.success(`${String(active.id)} moved to stop #${newIndex + 1}`)
  }

  if (stops.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: { xs: 4, sm: 6 },
          textAlign: 'center',
          border: 1,
          borderStyle: 'dashed',
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
          No deliveries assigned yet
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Ask the Dispatch Manager to assign stops from the admin board.
        </Typography>
      </Paper>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext
        items={orderedIds}
        strategy={verticalListSortingStrategy}
      >
        <Stack spacing={1.5}>
          {stops.map((stop) => (
            <SortableStopCard
              key={stop.id}
              stop={stop}
              expanded={Boolean(expandedIds[stop.id])}
              onToggleManifest={() => toggleManifest(stop.id)}
              onDeliver={() => {
                dispatch(
                  updateShipmentStatus({
                    shipmentId: stop.id,
                    status: 'Delivered',
                  }),
                )
                toast.success(`${stop.trackingId} marked Delivered`)
              }}
              onFail={() => onRequestFailNote(stop)}
              onReopen={() => {
                dispatch(
                  updateShipmentStatus({
                    shipmentId: stop.id,
                    status: 'Out for Delivery',
                  }),
                )
                toast.success(`${stop.trackingId} reopened to Out for Delivery`)
              }}
            />
          ))}
        </Stack>
      </SortableContext>

      <DragOverlay dropAnimation={{ duration: 160, easing: 'ease' }}>
        {activeStop ? (
          <StopCardShell stop={activeStop} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function SortableStopCard({
  stop,
  expanded,
  onToggleManifest,
  onDeliver,
  onFail,
  onReopen,
}: {
  stop: Shipment
  expanded: boolean
  onToggleManifest: () => void
  onDeliver: () => void
  onFail: () => void
  onReopen: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stop.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <Box
      ref={setNodeRef}
      style={style}
      sx={{ opacity: isDragging ? 0.35 : 1 }}
    >
      <StopCardShell
        stop={stop}
        expanded={expanded}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggleManifest={onToggleManifest}
        onDeliver={onDeliver}
        onFail={onFail}
        onReopen={onReopen}
      />
    </Box>
  )
}

function StopCardShell({
  stop,
  expanded = false,
  isOverlay = false,
  dragHandleProps,
  onToggleManifest,
  onDeliver,
  onFail,
  onReopen,
}: {
  stop: Shipment
  expanded?: boolean
  isOverlay?: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
  onToggleManifest?: () => void
  onDeliver?: () => void
  onFail?: () => void
  onReopen?: () => void
}) {
  const fullAddress = `${stop.recipient.address.address}, ${stop.recipient.address.city}, ${stop.recipient.address.state} ${stop.recipient.address.postalCode}`
  const isCompleted = stop.status === 'Delivered'
  const isFailed = stop.status === 'Failed'

  return (
    <Paper
      elevation={0}
      sx={(theme) => ({
        border: 1,
        borderColor: isOverlay ? 'primary.main' : 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        boxShadow: isOverlay ? theme.shadows[6] : 'none',
        overflow: 'hidden',
      })}
    >
      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Stack spacing={1.25}>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: 'flex-start', minWidth: 0 }}
          >
            <Box
              {...dragHandleProps}
              aria-label={`Drag ${stop.trackingId}`}
              sx={{
                display: 'flex',
                alignItems: 'center',
                color: 'text.disabled',
                cursor: isOverlay ? 'grabbing' : 'grab',
                touchAction: 'none',
                mt: 0.25,
                flexShrink: 0,
                '&:hover': { color: 'text.secondary' },
              }}
            >
              <DragIndicatorRounded fontSize="small" />
            </Box>

            <Box
              sx={{
                minWidth: 32,
                height: 28,
                px: 0.75,
                borderRadius: 1,
                bgcolor: 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
              >
                #{stop.routeOrder}
              </Typography>
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={0.75}
                sx={{
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  justifyContent: 'space-between',
                }}
              >
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {stop.trackingId}
                  </Typography>
                  <PriorityChip priority={stop.priority} />
                  <StatusChip status={stop.status} />
                </Stack>

                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatCurrency(stop.codTotal)}
                </Typography>
              </Stack>

              <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                {stop.recipient.fullName}
              </Typography>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={{ xs: 0.5, sm: 2 }}
                sx={{ mt: 0.5, color: 'text.secondary' }}
              >
                <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}
                >
                  <LocationOnOutlined sx={{ fontSize: 15, flexShrink: 0 }} />
                  <TruncatedText
                    text={fullAddress}
                    variant="caption"
                    color="text.secondary"
                  />
                </Stack>

                <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ alignItems: 'center', flexShrink: 0 }}
                >
                  <PhoneOutlined sx={{ fontSize: 15 }} />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {stop.recipient.phone}
                  </Typography>
                </Stack>
              </Stack>
            </Box>
          </Stack>

          {stop.driverNote.trim() !== '' && (
            <Alert
              severity={isFailed ? 'error' : 'warning'}
              variant="outlined"
              sx={{ py: 0.5, px: 1.5 }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                Note:{' '}
              </Typography>
              <Typography variant="caption">{stop.driverNote}</Typography>
            </Alert>
          )}

          {!isOverlay && (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{
                pt: 0.5,
                alignItems: { xs: 'stretch', sm: 'center' },
                justifyContent: 'space-between',
              }}
            >
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={onToggleManifest}
                startIcon={<Inventory2Outlined fontSize="small" />}
                endIcon={
                  expanded ? (
                    <ExpandLessRounded fontSize="small" />
                  ) : (
                    <ExpandMoreRounded fontSize="small" />
                  )
                }
                sx={{ borderColor: 'divider' }}
              >
                Manifest ({stop.itemCount})
              </Button>

              <Stack
                direction="row"
                spacing={1}
                sx={{ justifyContent: { xs: 'stretch', sm: 'flex-end' } }}
              >
                {isCompleted || isFailed ? (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={onReopen}
                    startIcon={<ReplayRounded fontSize="small" />}
                    fullWidth={false}
                    sx={{ flex: { xs: 1, sm: 'none' } }}
                  >
                    Reopen
                  </Button>
                ) : (
                  <>
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      onClick={onDeliver}
                      startIcon={
                        <CheckCircleOutlineRounded fontSize="small" />
                      }
                      sx={{ flex: { xs: 1, sm: 'none' } }}
                    >
                      Deliver
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={onFail}
                      startIcon={<ErrorOutlineRounded fontSize="small" />}
                      sx={{ flex: { xs: 1, sm: 'none' } }}
                    >
                      Fail
                    </Button>
                  </>
                )}
              </Stack>
            </Stack>
          )}
        </Stack>
      </Box>

      {!isOverlay && (
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Divider />
          <Box sx={{ bgcolor: 'background.default', p: { xs: 1.5, sm: 2 } }}>
            <TableContainer
              component={Paper}
              variant="outlined"
              sx={{ borderRadius: 1.5, overflowX: 'auto' }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell>Item</TableCell>
                    <TableCell align="right" sx={{ width: 64 }}>
                      Qty
                    </TableCell>
                    <TableCell align="right" sx={{ width: 96 }}>
                      Unit price
                    </TableCell>
                    <TableCell align="right" sx={{ width: 104 }}>
                      Subtotal
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stop.products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>{product.title}</TableCell>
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
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell sx={{ fontWeight: 700 }}>
                      Total ({stop.itemCount}{' '}
                      {stop.itemCount === 1 ? 'item' : 'items'})
                    </TableCell>
                    <TableCell />
                    <TableCell
                      align="right"
                      sx={{
                        color: 'text.secondary',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      COD
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatCurrency(stop.codTotal)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Collapse>
      )}
    </Paper>
  )
}
