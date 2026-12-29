import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  AddRounded,
  DragIndicatorRounded,
  RemoveCircleOutlineRounded,
} from '@mui/icons-material'
import {
  Box,
  Chip,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  PriorityChip,
  StatusChip,
  TruncatedText,
} from '../../components/SharedBadges'
import {
  assignToDriver,
  reorderDriverQueue,
  unassignShipment,
} from '../../redux/features/shipments/shipments.slice'
import { useAppDispatch } from '../../redux/hooks'
import type { Shipment } from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'

const UNASSIGNED_POOL_ID = 'unassigned-pool'
const DRIVER_QUEUE_ID = 'driver-queue'

type ContainerId = typeof UNASSIGNED_POOL_ID | typeof DRIVER_QUEUE_ID

interface DispatchBoardProps {
  unassignedShipments: Shipment[]
  driverQueue: Shipment[]
  activeDriverId: string
  onViewManifest?: (shipment: Shipment) => void
}

export function DispatchBoard({
  unassignedShipments,
  driverQueue,
  activeDriverId,
  onViewManifest,
}: DispatchBoardProps) {
  const dispatch = useAppDispatch()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overContainer, setOverContainer] = useState<ContainerId | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const poolIds = unassignedShipments.map((s) => s.id)
  const queueIds = driverQueue.map((s) => s.id)

  const activeShipment = activeId
    ? [...unassignedShipments, ...driverQueue].find((s) => s.id === activeId) ??
      null
    : null

  const resolveContainer = (id: string | number | null | undefined): ContainerId | null => {
    if (id == null) return null
    const key = String(id)
    if (key === UNASSIGNED_POOL_ID) return UNASSIGNED_POOL_ID
    if (key === DRIVER_QUEUE_ID) return DRIVER_QUEUE_ID
    if (poolIds.includes(key)) return UNASSIGNED_POOL_ID
    if (queueIds.includes(key)) return DRIVER_QUEUE_ID
    return null
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
    setOverContainer(resolveContainer(event.active.id))
  }

  const handleDragOver = (event: DragOverEvent) => {
    setOverContainer(resolveContainer(event.over?.id))
  }

  const handleDragCancel = () => {
    setActiveId(null)
    setOverContainer(null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)
    setOverContainer(null)

    if (!over) return

    const draggedId = String(active.id)
    const overId = String(over.id)
    const source = resolveContainer(draggedId)
    const target = resolveContainer(overId)

    if (!source || !target) return

    if (source === UNASSIGNED_POOL_ID && target === DRIVER_QUEUE_ID) {
      const targetIndex = queueIds.indexOf(overId)
      dispatch(
        assignToDriver({
          shipmentId: draggedId,
          driverId: activeDriverId,
          targetIndex: targetIndex >= 0 ? targetIndex : undefined,
        }),
      )
      toast.success(`${draggedId} assigned to driver queue`)
      return
    }

    if (source === DRIVER_QUEUE_ID && target === UNASSIGNED_POOL_ID) {
      dispatch(unassignShipment({ shipmentId: draggedId }))
      toast.success(`${draggedId} returned to unassigned pool`)
      return
    }

    if (source === DRIVER_QUEUE_ID && target === DRIVER_QUEUE_ID) {
      if (draggedId === overId) return
      const oldIndex = queueIds.indexOf(draggedId)
      const newIndex = queueIds.indexOf(overId)
      if (oldIndex < 0 || newIndex < 0) return
      const orderedIds = arrayMove(queueIds, oldIndex, newIndex)
      dispatch(reorderDriverQueue({ orderedIds }))
      toast.success(`${draggedId} moved to stop #${newIndex + 1}`)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 2,
          alignItems: 'stretch',
        }}
      >
        <DropZoneColumn
          id={UNASSIGNED_POOL_ID}
          title="Unassigned shipments pool"
          subtitle="Drag a shipment to the right to assign it"
          count={unassignedShipments.length}
          isOver={
            overContainer === UNASSIGNED_POOL_ID &&
            activeId !== null &&
            queueIds.includes(activeId)
          }
          emptyMessage="All shipments are currently assigned."
        >
          <Stack spacing={1}>
            {unassignedShipments.map((shipment) => (
              <DraggablePoolCard
                key={shipment.id}
                shipment={shipment}
                onQuickAssign={() => {
                  dispatch(
                    assignToDriver({
                      shipmentId: shipment.id,
                      driverId: activeDriverId,
                    }),
                  )
                  toast.success(`${shipment.trackingId} assigned to driver queue`)
                }}
                onViewManifest={onViewManifest}
              />
            ))}
          </Stack>
        </DropZoneColumn>

        <DropZoneColumn
          id={DRIVER_QUEUE_ID}
          title="Active driver queue"
          subtitle={activeDriverId}
          count={driverQueue.length}
          accent="primary"
          isOver={
            overContainer === DRIVER_QUEUE_ID &&
            activeId !== null &&
            (poolIds.includes(activeId) || queueIds.includes(activeId))
          }
          emptyMessage="Drop unassigned shipments here to build this driver's route."
        >
          <SortableContext
            items={queueIds}
            strategy={verticalListSortingStrategy}
          >
            <Stack spacing={1}>
              {driverQueue.map((shipment) => (
                <SortableQueueCard
                  key={shipment.id}
                  shipment={shipment}
                  onQuickUnassign={() => {
                    dispatch(unassignShipment({ shipmentId: shipment.id }))
                    toast.success(
                      `${shipment.trackingId} returned to unassigned pool`,
                    )
                  }}
                  onViewManifest={onViewManifest}
                />
              ))}
            </Stack>
          </SortableContext>
        </DropZoneColumn>
      </Box>

      <DragOverlay dropAnimation={{ duration: 160, easing: 'ease' }}>
        {activeShipment ? (
          <DispatchCardBody
            shipment={activeShipment}
            showRouteOrder={queueIds.includes(activeShipment.id)}
            isOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function DropZoneColumn({
  id,
  title,
  subtitle,
  count,
  accent,
  isOver,
  emptyMessage,
  children,
}: {
  id: ContainerId
  title: string
  subtitle: string
  count: number
  accent?: 'primary'
  isOver: boolean
  emptyMessage: string
  children: React.ReactNode
}) {
  const { setNodeRef } = useDroppable({ id })

  return (
    <Paper
      ref={setNodeRef}
      elevation={0}
      sx={(theme) => ({
        border: 1,
        borderColor: isOver ? 'primary.main' : 'divider',
        borderStyle: isOver ? 'dashed' : 'solid',
        borderRadius: 2,
        bgcolor: isOver
          ? alpha(theme.palette.primary.main, 0.04)
          : 'background.paper',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        transition: 'border-color 140ms ease, background-color 140ms ease',
      })}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          <TruncatedText
            text={subtitle}
            variant="caption"
            color="text.secondary"
          />
        </Box>

        <Chip
          label={count}
          size="small"
          color={accent === 'primary' ? 'primary' : 'default'}
          variant={accent === 'primary' ? 'filled' : 'outlined'}
          sx={{ fontVariantNumeric: 'tabular-nums', minWidth: 34 }}
        />
      </Stack>

      <Box
        sx={{
          p: 1.5,
          height: { xs: 300, lg: 360 },
          overflowY: 'auto',
        }}
      >
        {count === 0 ? (
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              px: 3,
              border: 1,
              borderStyle: 'dashed',
              borderColor: isOver ? 'primary.main' : 'divider',
              borderRadius: 1.5,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {emptyMessage}
            </Typography>
          </Box>
        ) : (
          children
        )}
      </Box>
    </Paper>
  )
}

function DraggablePoolCard({
  shipment,
  onQuickAssign,
  onViewManifest,
}: {
  shipment: Shipment
  onQuickAssign: () => void
  onViewManifest?: (shipment: Shipment) => void
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: shipment.id })

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined

  return (
    <Box
      ref={setNodeRef}
      style={style}
      sx={{ opacity: isDragging ? 0.35 : 1 }}
    >
      <DispatchCardBody
        shipment={shipment}
        dragHandleProps={{ ...attributes, ...listeners }}
        action={
          <Tooltip title="Assign to driver queue">
            <IconButton
              size="small"
              aria-label={`Assign ${shipment.trackingId} to driver queue`}
              onClick={(e) => {
                e.stopPropagation()
                onQuickAssign()
              }}
              sx={{ color: 'primary.main' }}
            >
              <AddRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        }
        onViewManifest={onViewManifest}
      />
    </Box>
  )
}

function SortableQueueCard({
  shipment,
  onQuickUnassign,
  onViewManifest,
}: {
  shipment: Shipment
  onQuickUnassign: () => void
  onViewManifest?: (shipment: Shipment) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: shipment.id })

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
      <DispatchCardBody
        shipment={shipment}
        showRouteOrder
        dragHandleProps={{ ...attributes, ...listeners }}
        action={
          <Tooltip title="Return to unassigned pool">
            <IconButton
              size="small"
              aria-label={`Unassign ${shipment.trackingId}`}
              onClick={(e) => {
                e.stopPropagation()
                onQuickUnassign()
              }}
              sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
            >
              <RemoveCircleOutlineRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        }
        onViewManifest={onViewManifest}
      />
    </Box>
  )
}

function DispatchCardBody({
  shipment,
  showRouteOrder = false,
  isOverlay = false,
  dragHandleProps,
  action,
  onViewManifest,
}: {
  shipment: Shipment
  showRouteOrder?: boolean
  isOverlay?: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
  action?: React.ReactNode
  onViewManifest?: (shipment: Shipment) => void
}) {
  return (
    <Paper
      variant="outlined"
      sx={(theme) => ({
        px: 1.25,
        py: 1,
        borderRadius: 1.5,
        bgcolor: 'background.paper',
        borderColor: isOverlay ? 'primary.main' : 'divider',
        boxShadow: isOverlay ? theme.shadows[6] : 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minWidth: 0,
      })}
    >
      <Box
        {...dragHandleProps}
        aria-label={`Drag ${shipment.trackingId}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          color: 'text.disabled',
          cursor: isOverlay ? 'grabbing' : 'grab',
          touchAction: 'none',
          flexShrink: 0,
          '&:hover': { color: 'text.secondary' },
        }}
      >
        <DragIndicatorRounded fontSize="small" />
      </Box>

      {showRouteOrder && (
        <Box
          sx={{
            minWidth: 28,
            height: 24,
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
            #{shipment.routeOrder}
          </Typography>
        </Box>
      )}

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}
        >
          <Typography
            variant="body2"
            component={onViewManifest ? 'button' : 'span'}
            onClick={
              onViewManifest ? () => onViewManifest(shipment) : undefined
            }
            sx={{
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              border: 0,
              p: 0,
              bgcolor: 'transparent',
              color: onViewManifest ? 'primary.main' : 'text.primary',
              cursor: onViewManifest ? 'pointer' : 'default',
              fontFamily: 'inherit',
              fontSize: 'inherit',
              '&:hover': onViewManifest
                ? { textDecoration: 'underline' }
                : undefined,
            }}
          >
            {shipment.trackingId}
          </Typography>
          <PriorityChip priority={shipment.priority} />
          {showRouteOrder && <StatusChip status={shipment.status} />}
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 0.25 }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <TruncatedText
              text={`${shipment.recipient.fullName} — ${shipment.recipient.address.city}`}
              variant="caption"
              color="text.secondary"
            />
          </Box>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {formatCurrency(shipment.codTotal)}
          </Typography>
        </Stack>
      </Box>

      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Paper>
  )
}
