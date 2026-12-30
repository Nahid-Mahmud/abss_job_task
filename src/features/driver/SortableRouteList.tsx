import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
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
  BoltRounded,
  CheckCircleOutlineRounded,
  DragIndicatorRounded,
  ErrorOutlineRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
  Inventory2Outlined,
  LocationOnOutlined,
  PhoneOutlined,
  ReplayRounded,
  VerticalAlignTopRounded,
} from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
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
  reorderDriverQueue,
  updateShipmentStatus,
} from '../../redux/features/shipments/shipments.slice'
import { useAppDispatch } from '../../redux/hooks'
import type {
  DriverRouteView,
  Shipment,
  ShipmentPriority,
} from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'

const PRIORITY_RANK: Record<ShipmentPriority, number> = {
  Express: 0,
  Fragile: 1,
  Standard: 2,
}

interface SortableRouteListProps {
  stops: Shipment[]
  view?: DriverRouteView
  onRequestFailNote: (shipment: Shipment) => void
}

export function SortableRouteList({
  stops,
  view = 'route',
  onRequestFailNote,
}: SortableRouteListProps) {
  const dispatch = useAppDispatch()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const activeStops = stops.filter((s) => s.status === 'Out for Delivery')
  const finishedStops = stops.filter((s) => s.status !== 'Out for Delivery')
  const deliveredStops = stops.filter((s) => s.status === 'Delivered')
  const failedStops = stops.filter((s) => s.status === 'Failed')
  const nextStop = activeStops[0] ?? null

  const [historyOpen, setHistoryOpen] = useState(
    () => finishedStops.length > 0,
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const activeIds = activeStops.map((s) => s.id)
  const finishedIds = finishedStops.map((s) => s.id)
  const draggedStop = activeId
    ? activeStops.find((s) => s.id === activeId) ?? null
    : null

  const toggleManifest = (shipmentId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [shipmentId]: !prev[shipmentId],
    }))
  }

  const commitActiveOrder = (nextActiveIds: string[], toastMessage: string) => {
    dispatch(reorderDriverQueue({ orderedIds: [...nextActiveIds, ...finishedIds] }))
    toast.success(toastMessage)
  }

  const handleSortExpressFirst = () => {
    const sortedActiveIds = [...activeStops]
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
      .map((s) => s.id)
    commitActiveOrder(sortedActiveIds, 'Active stops sorted: Express first')
  }

  const handleMoveToNext = (shipmentId: string) => {
    const currentIndex = activeIds.indexOf(shipmentId)
    if (currentIndex <= 0) return
    const nextOrder = arrayMove(activeIds, currentIndex, 0)
    commitActiveOrder(nextOrder, `${shipmentId} promoted to Next stop`)
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
    // Keep row heights uniform while sorting. Only the spotlight stays open.
    setExpandedIds((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([id]) => id === nextStop?.id || !activeIds.includes(id),
        ),
      ),
    )
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    const oldIndex = activeIds.indexOf(String(active.id))
    const newIndex = activeIds.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return

    const nextIds = arrayMove(activeIds, oldIndex, newIndex)
    const msg =
      newIndex === 0
        ? `${String(active.id)} promoted to Next stop`
        : `${String(active.id)} moved to stop #${newIndex + 1}`
    commitActiveOrder(nextIds, msg)
  }

  const handleDeliver = (stop: Shipment) => {
    dispatch(updateShipmentStatus({ shipmentId: stop.id, status: 'Delivered' }))
    toast.success(`${stop.trackingId} marked Delivered`)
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
        <Typography variant="body2" color="textSecondary">
          Ask the Dispatch Manager to assign stops from the admin board.
        </Typography>
      </Paper>
    )
  }

  if (view === 'completed' || view === 'failed') {
    const filteredStops = view === 'completed' ? deliveredStops : failedStops
    const sectionTitle =
      view === 'completed' ? 'Completed deliveries' : 'Failed stops'
    const emptyTitle =
      view === 'completed'
        ? 'No completed deliveries yet'
        : 'No failed deliveries'
    const emptySubtitle =
      view === 'completed'
        ? 'Stops you mark as Delivered will appear here.'
        : 'Deliveries marked as Failed with a note will appear here.'

    if (filteredStops.length === 0) {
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
            {emptyTitle}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {emptySubtitle}
          </Typography>
        </Paper>
      )
    }

    return (
      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
          overflow: 'hidden',
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: 2,
            py: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            alignItems: 'center',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {sectionTitle}
          </Typography>
          <Chip
            label={filteredStops.length}
            size="small"
            color={view === 'failed' ? 'error' : 'success'}
            variant="outlined"
            sx={{ fontVariantNumeric: 'tabular-nums', height: 22 }}
          />
        </Stack>
        <Stack divider={<Divider />}>
          {filteredStops.map((stop) => (
            <FinishedStopRow
              key={stop.id}
              stop={stop}
              expanded={Boolean(expandedIds[stop.id])}
              onToggleManifest={() => toggleManifest(stop.id)}
              onReopen={() => {
                dispatch(
                  updateShipmentStatus({
                    shipmentId: stop.id,
                    status: 'Out for Delivery',
                  }),
                )
                toast.success(
                  `${stop.trackingId} reopened to Out for Delivery`,
                )
              }}
            />
          ))}
        </Stack>
      </Paper>
    )
  }

  return (
    <Stack spacing={2.5}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: 'minmax(0, 1.15fr) minmax(0, 1fr)',
          },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {nextStop ? (
          <NextStopSpotlight
            stop={nextStop}
            expanded={Boolean(expandedIds[nextStop.id])}
            onToggleManifest={() => toggleManifest(nextStop.id)}
            onDeliver={() => handleDeliver(nextStop)}
            onFail={() => onRequestFailNote(nextStop)}
          />
        ) : (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4 },
              textAlign: 'center',
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
            }}
          >
            <CheckCircleOutlineRounded
              sx={{ fontSize: 36, color: 'success.main', mb: 1 }}
            />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
              All active stops cleared
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Reopen a stop below if another delivery attempt is needed.
            </Typography>
          </Paper>
        )}

        <Paper
          elevation={0}
          sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            bgcolor: 'background.paper',
            overflow: 'hidden',
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{
              px: 2,
              py: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Route sequence ({activeStops.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Drag any stop to #1 to make it your next delivery
              </Typography>
            </Box>

            <Button
              size="small"
              variant="outlined"
              disabled={activeStops.length < 2}
              onClick={handleSortExpressFirst}
              startIcon={<BoltRounded fontSize="small" />}
              sx={{ borderColor: 'divider', py: 0.35 }}
            >
              Express first
            </Button>
          </Stack>

          <Box sx={{ p: 1.5 }}>
            {activeStops.length === 0 ? (
              <Box
                sx={{
                  py: 4,
                  textAlign: 'center',
                  border: 1,
                  borderStyle: 'dashed',
                  borderColor: 'divider',
                  borderRadius: 1.5,
                }}
              >
                <Typography variant="body2" color="textSecondary">
                  No pending stops left in queue.
                </Typography>
              </Box>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                measuring={{
                  droppable: { strategy: MeasuringStrategy.Always },
                }}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
              >
                <SortableContext
                  items={activeIds}
                  strategy={verticalListSortingStrategy}
                >
                  <Stack spacing={1}>
                    {activeStops.map((stop, index) => (
                      <SortableCompactRow
                        key={stop.id}
                        stop={stop}
                        position={index + 1}
                        isNext={index === 0}
                        isSorting={activeId !== null}
                        expanded={Boolean(expandedIds[stop.id])}
                        onPromote={() => handleMoveToNext(stop.id)}
                        onToggleManifest={() => toggleManifest(stop.id)}
                        onDeliver={() => handleDeliver(stop)}
                        onFail={() => onRequestFailNote(stop)}
                      />
                    ))}
                  </Stack>
                </SortableContext>

                <DragOverlay dropAnimation={{ duration: 150, easing: 'ease' }}>
                  {draggedStop ? (
                    <CompactRowShell
                      stop={draggedStop}
                      position={activeIds.indexOf(draggedStop.id) + 1}
                      isNext={activeIds.indexOf(draggedStop.id) === 0}
                      isOverlay
                    />
                  ) : null}
                </DragOverlay>
              </DndContext>
            )}
          </Box>
        </Paper>
      </Box>

      {view === 'route' && finishedStops.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            bgcolor: 'background.paper',
            overflow: 'hidden',
          }}
        >
          <Stack
            component="button"
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            direction="row"
            sx={{
              width: '100%',
              px: 2,
              py: 1.5,
              border: 0,
              bgcolor: 'transparent',
              cursor: 'pointer',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left',
              color: 'inherit',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Completed &amp; failed
              </Typography>
              <Chip
                label={finishedStops.length}
                size="small"
                variant="outlined"
                sx={{ fontVariantNumeric: 'tabular-nums', height: 22 }}
              />
            </Stack>
            {historyOpen ? (
              <ExpandLessRounded fontSize="small" color="action" />
            ) : (
              <ExpandMoreRounded fontSize="small" color="action" />
            )}
          </Stack>

          <Collapse in={historyOpen} timeout="auto">
            <Divider />
            <Stack divider={<Divider />}>
              {finishedStops.map((stop) => (
                <FinishedStopRow
                  key={stop.id}
                  stop={stop}
                  expanded={Boolean(expandedIds[stop.id])}
                  onToggleManifest={() => toggleManifest(stop.id)}
                  onReopen={() => {
                    dispatch(
                      updateShipmentStatus({
                        shipmentId: stop.id,
                        status: 'Out for Delivery',
                      }),
                    )
                    toast.success(
                      `${stop.trackingId} reopened to Out for Delivery`,
                    )
                  }}
                />
              ))}
            </Stack>
          </Collapse>
        </Paper>
      )}
    </Stack>
  )
}

function NextStopSpotlight({
  stop,
  expanded,
  onToggleManifest,
  onDeliver,
  onFail,
}: {
  stop: Shipment
  expanded: boolean
  onToggleManifest: () => void
  onDeliver: () => void
  onFail: () => void
}) {
  const fullAddress = `${stop.recipient.address.address}, ${stop.recipient.address.city}, ${stop.recipient.address.state} ${stop.recipient.address.postalCode}`

  return (
    <Paper
      elevation={0}
      sx={(theme) => ({
        border: 1.5,
        borderColor: 'primary.main',
        borderRadius: 2,
        bgcolor: 'background.paper',
        overflow: 'hidden',
        boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.08)}`,
      })}
    >
      <Stack
        direction="row"
        sx={{
          px: 2.25,
          py: 1.25,
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
          borderBottom: 1,
          borderColor: (theme) => alpha(theme.palette.primary.main, 0.2),
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Chip
            label="Next stop"
            size="small"
            color="primary"
            sx={{ height: 22 }}
          />
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: 'text.secondary',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            #1 in queue
          </Typography>
        </Stack>

        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.2,
          }}
        >
          {formatCurrency(stop.codTotal)}
        </Typography>
      </Stack>

      <Box sx={{ p: { xs: 2, sm: 2.25 } }}>
        <Stack spacing={1.5}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                letterSpacing: '-0.015em',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {stop.trackingId}
            </Typography>
            <PriorityChip priority={stop.priority} />
            <StatusChip status={stop.status} />
          </Stack>

          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {stop.recipient.fullName}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {stop.recipient.companyName}
            </Typography>
          </Box>

          <Stack spacing={0.75} sx={{ color: 'text.secondary' }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'flex-start' }}
            >
              <LocationOnOutlined sx={{ fontSize: 18, mt: 0.15, flexShrink: 0 }} />
              <Typography variant="body2">{fullAddress}</Typography>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <PhoneOutlined sx={{ fontSize: 18, flexShrink: 0 }} />
              <Typography
                variant="body2"
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {stop.recipient.phone}
              </Typography>
            </Stack>
          </Stack>

          <Divider />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{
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

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                color="success"
                onClick={onDeliver}
                startIcon={<CheckCircleOutlineRounded fontSize="small" />}
                sx={{ flex: { xs: 1, sm: 'none' } }}
              >
                Deliver
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={onFail}
                startIcon={<ErrorOutlineRounded fontSize="small" />}
                sx={{ flex: { xs: 1, sm: 'none' } }}
              >
                Fail
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Box>

      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Divider />
        <ManifestTable stop={stop} />
      </Collapse>
    </Paper>
  )
}

function SortableCompactRow({
  stop,
  position,
  isNext,
  isSorting,
  expanded,
  onPromote,
  onToggleManifest,
  onDeliver,
  onFail,
}: {
  stop: Shipment
  position: number
  isNext: boolean
  isSorting: boolean
  expanded: boolean
  onPromote: () => void
  onToggleManifest: () => void
  onDeliver: () => void
  onFail: () => void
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
      sx={{ opacity: isDragging ? 0.3 : 1 }}
    >
      <CompactRowShell
        stop={stop}
        position={position}
        isNext={isNext}
        dragHandleProps={{ ...attributes, ...listeners }}
        onPromote={onPromote}
        details={
          // The spotlight card already carries these actions for stop #1.
          isNext ? undefined : (
            <>
              <Stack
                direction="row"
                sx={{
                  px: 1.25,
                  pb: 1,
                  gap: 1,
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                }}
              >
                <Button
                  size="small"
                  color="inherit"
                  onClick={onToggleManifest}
                  aria-expanded={expanded}
                  startIcon={<Inventory2Outlined fontSize="small" />}
                  endIcon={
                    expanded ? (
                      <ExpandLessRounded fontSize="small" />
                    ) : (
                      <ExpandMoreRounded fontSize="small" />
                    )
                  }
                >
                  Manifest ({stop.itemCount})
                </Button>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    aria-label={`Deliver ${stop.trackingId}`}
                    onClick={onDeliver}
                  >
                    Deliver
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    aria-label={`Fail ${stop.trackingId}`}
                    onClick={onFail}
                  >
                    Fail
                  </Button>
                </Stack>
              </Stack>
              <Collapse
                in={expanded}
                timeout={isSorting ? 0 : 'auto'}
                unmountOnExit
              >
                <Divider />
                <ManifestTable stop={stop} />
              </Collapse>
            </>
          )
        }
      />
    </Box>
  )
}

function CompactRowShell({
  stop,
  position,
  isNext,
  isOverlay = false,
  dragHandleProps,
  onPromote,
  details,
}: {
  stop: Shipment
  position: number
  isNext: boolean
  isOverlay?: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
  onPromote?: () => void
  details?: React.ReactNode
}) {
  return (
    <Paper
      variant="outlined"
      sx={(theme) => ({
        borderRadius: 1.5,
        overflow: 'hidden',
        bgcolor: isNext
          ? alpha(theme.palette.primary.main, 0.04)
          : 'background.paper',
        borderColor: isOverlay || isNext ? 'primary.main' : 'divider',
        boxShadow: isOverlay ? theme.shadows[6] : 'none',
        minWidth: 0,
      })}
    >
      <Box
        sx={{
          px: 1.25,
          py: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minWidth: 0,
        }}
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
            flexShrink: 0,
            '&:hover': { color: 'text.secondary' },
          }}
        >
          <DragIndicatorRounded fontSize="small" />
        </Box>

        <Box
          sx={{
            minWidth: 26,
            height: 24,
            px: 0.5,
            borderRadius: 1,
            bgcolor: isNext ? 'primary.main' : 'action.hover',
            color: isNext ? 'primary.contrastText' : 'text.primary',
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
            #{position}
          </Typography>
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ alignItems: 'center', minWidth: 0 }}
          >
            <Typography
              variant="body2"
              sx={{
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {stop.trackingId}
            </Typography>
            <PriorityChip priority={stop.priority} />
            {isNext && (
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: 'primary.main',
                  whiteSpace: 'nowrap',
                }}
              >
                Next
              </Typography>
            )}
          </Stack>
          <TruncatedText
            text={stop.recipient.fullName}
            variant="caption"
            fontWeight={600}
          />
          <TruncatedText
            text={`${stop.recipient.address.address}, ${stop.recipient.address.city}`}
            variant="caption"
            color="textSecondary"
          />
        </Box>

        <Typography
          variant="caption"
          sx={{
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {formatCurrency(stop.codTotal)}
        </Typography>

        {!isOverlay && !isNext && onPromote && (
          <Tooltip title="Move to Next stop (#1)">
            <IconButton
              size="small"
              aria-label={`Move ${stop.trackingId} to next stop`}
              onClick={onPromote}
              sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
            >
              <VerticalAlignTopRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {details}
    </Paper>
  )
}

function FinishedStopRow({
  stop,
  expanded,
  onToggleManifest,
  onReopen,
}: {
  stop: Shipment
  expanded: boolean
  onToggleManifest: () => void
  onReopen: () => void
}) {
  const isFailed = stop.status === 'Failed'

  return (
    <Box>
      <Box sx={{ px: 2, py: 1.25 }}>
        <Stack spacing={1}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                >
                  {stop.trackingId}
                </Typography>
                <StatusChip status={stop.status} />
                <PriorityChip priority={stop.priority} />
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCurrency(stop.codTotal)}
                </Typography>
              </Stack>

              <TruncatedText
                text={`${stop.recipient.fullName} — ${stop.recipient.address.address}, ${stop.recipient.address.city}`}
                variant="caption"
                color="textSecondary"
              />
            </Box>

            <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={onToggleManifest}
                startIcon={<Inventory2Outlined fontSize="small" />}
                sx={{ borderColor: 'divider' }}
              >
                Manifest ({stop.itemCount})
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={onReopen}
                startIcon={<ReplayRounded fontSize="small" />}
              >
                Reopen
              </Button>
            </Stack>
          </Stack>

          {stop.driverNote.trim() !== '' && (
            <Alert
              severity={isFailed ? 'error' : 'warning'}
              variant="outlined"
              sx={{ py: 0.35, px: 1.5 }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                Note:{' '}
              </Typography>
              <Typography variant="caption">{stop.driverNote}</Typography>
            </Alert>
          )}
        </Stack>
      </Box>

      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Divider />
        <ManifestTable stop={stop} />
      </Collapse>
    </Box>
  )
}

function ManifestTable({ stop }: { stop: Shipment }) {
  const grossSubtotal = stop.products.reduce((sum, item) => sum + item.total, 0)
  const discount = Math.max(0, grossSubtotal - stop.codTotal)

  return (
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
                  {formatCurrency(product.total)}
                </TableCell>
              </TableRow>
            ))}
            {discount > 0.005 && (
              <TableRow>
                <TableCell colSpan={3}>Discount applied</TableCell>
                <TableCell
                  align="right"
                  sx={{
                    color: 'success.main',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  -{formatCurrency(discount)}
                </TableCell>
              </TableRow>
            )}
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
  )
}
