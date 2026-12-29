import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import { TableRowsOutlined, ViewKanbanOutlined } from '@mui/icons-material'
import { useState } from 'react'
import { toast } from 'sonner'
import { ErrorState } from '../../components/ErrorState'
import { FailureNoteDialog } from '../driver/FailureNoteDialog'
import { seedShipmentsIfNeeded } from '../../redux/features/auth/auth.listener'
import {
  selectActiveDriverId,
  selectAllShipments,
  selectDriverQueue,
  selectFilteredShipments,
  selectShipmentFilters,
  selectShipmentsState,
  selectUnassignedShipments,
  selectUniqueCities,
} from '../../redux/features/shipments/shipments.selectors'
import {
  resetShipmentsState,
  updateShipmentStatus,
} from '../../redux/features/shipments/shipments.slice'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import { clearPersistedShipments } from '../../redux/persistence'
import store from '../../redux/store'
import type { Shipment } from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'
import { DispatchBoard } from './DispatchBoard'
import { ManifestDrawer } from './ManifestDrawer'
import { MasterShipmentTable } from './MasterShipmentTable'

export function AdminConsolePage() {
  const dispatch = useAppDispatch()
  const { loadStatus, error, seeded } = useAppSelector(selectShipmentsState)
  const allShipments = useAppSelector(selectAllShipments)
  const unassignedShipments = useAppSelector(selectUnassignedShipments)
  const driverQueue = useAppSelector(selectDriverQueue)
  const activeDriverId = useAppSelector(selectActiveDriverId)
  const filteredShipments = useAppSelector(selectFilteredShipments)
  const cities = useAppSelector(selectUniqueCities)
  const filters = useAppSelector(selectShipmentFilters)

  const [failTarget, setFailTarget] = useState<Shipment | null>(null)
  const [manifestTargetId, setManifestTargetId] = useState<string | null>(null)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [activeTab, setActiveTab] = useState<'table' | 'board'>('table')

  const manifestTarget = manifestTargetId
    ? allShipments.find((s) => s.id === manifestTargetId) ?? null
    : null

  const totalCod = allShipments.reduce((sum, s) => sum + s.codTotal, 0)
  const deliveredCount = allShipments.filter((s) => s.status === 'Delivered').length
  const failedCount = allShipments.filter((s) => s.status === 'Failed').length

  const handleRetrySeed = () => {
    void seedShipmentsIfNeeded(dispatch, store.getState, { force: true })
  }

  const handleConfirmReset = async () => {
    setResetDialogOpen(false)
    setResetting(true)
    clearPersistedShipments()
    dispatch(resetShipmentsState())
    await seedShipmentsIfNeeded(dispatch, store.getState, { force: true })
    setResetting(false)
    toast.success('Demo data restored to initial 20 shipments')
  }

  if (loadStatus === 'loading' && !seeded) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: 6,
          border: 1,
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary">
          Loading shipment manifest data...
        </Typography>
      </Paper>
    )
  }

  if (loadStatus === 'failed' && !seeded) {
    return (
      <ErrorState
        message={error ?? 'Could not load shipments from DummyJSON.'}
        onRetry={handleRetrySeed}
      />
    )
  }

  return (
    <Stack spacing={3} sx={{ minWidth: 0 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{
          alignItems: { xs: 'flex-start', md: 'flex-end' },
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <div>
          <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
            Dispatch control
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Assign routes, monitor delivery status, and inspect parcel manifests.
          </Typography>
        </div>

        <Stack
          direction="row"
          spacing={2.5}
          sx={{
            flexWrap: 'wrap',
            gap: 2,
            border: 1,
            borderColor: 'divider',
            borderRadius: 1.5,
            bgcolor: 'background.paper',
            px: 2,
            py: 1.25,
          }}
        >
          <StatInline label="Total" value={String(allShipments.length)} />
          <StatInline label="Assigned" value={String(driverQueue.length)} />
          <StatInline label="Delivered" value={String(deliveredCount)} color="success.main" />
          <StatInline label="Failed" value={String(failedCount)} color="error.main" />
          <StatInline label="COD value" value={formatCurrency(totalCod)} />
        </Stack>
      </Stack>

      {loadStatus === 'failed' && error && (
        <ErrorState message={error} onRetry={handleRetrySeed} />
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={activeTab}
          onChange={(_, next: 'table' | 'board') => setActiveTab(next)}
          aria-label="Admin console views"
        >
          <Tab
            value="table"
            label={`Master table (${allShipments.length})`}
            icon={<TableRowsOutlined fontSize="small" />}
            iconPosition="start"
            sx={{ minHeight: 44 }}
          />
          <Tab
            value="board"
            label={`Dispatch board (${driverQueue.length} assigned)`}
            icon={<ViewKanbanOutlined fontSize="small" />}
            iconPosition="start"
            sx={{ minHeight: 44 }}
          />
        </Tabs>
      </Box>

      {activeTab === 'board' ? (
        <DispatchBoard
          unassignedShipments={unassignedShipments}
          driverQueue={driverQueue}
          activeDriverId={activeDriverId}
          onViewManifest={(shipment) => setManifestTargetId(shipment.id)}
        />
      ) : (
        <MasterShipmentTable
          rows={filteredShipments}
          totalCount={allShipments.length}
          cities={cities}
          filters={filters}
          onRequestFailNote={(shipment) => setFailTarget(shipment)}
          onViewManifest={(shipment) => setManifestTargetId(shipment.id)}
          onRequestResetDemo={() => setResetDialogOpen(true)}
          resetting={resetting}
        />
      )}

      <ManifestDrawer
        shipment={manifestTarget}
        onClose={() => setManifestTargetId(null)}
      />

      <FailureNoteDialog
        open={Boolean(failTarget)}
        trackingId={failTarget?.trackingId ?? null}
        initialNote={failTarget?.driverNote ?? ''}
        onClose={() => setFailTarget(null)}
        onConfirm={(note) => {
          if (failTarget) {
            dispatch(
              updateShipmentStatus({
                shipmentId: failTarget.id,
                status: 'Failed',
                driverNote: note,
              }),
            )
            toast.success(`${failTarget.trackingId} marked Failed with note`)
          }
          setFailTarget(null)
        }}
      />

      <Dialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Reset demo data?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This clears all local edits and restores the initial 20 seeded
            shipments (4 assigned stops, 16 unassigned).
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResetDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleConfirmReset} variant="contained" color="error">
            Reset data
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function StatInline({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color?: string
}) {
  return (
    <Stack spacing={0.1}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="subtitle2"
        sx={{
          fontWeight: 700,
          color: color ?? 'text.primary',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
    </Stack>
  )
}
