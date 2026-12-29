import {
  Box,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { toast } from 'sonner'
import { ErrorState } from '../../components/ErrorState'
import { seedShipmentsIfNeeded } from '../../redux/features/auth/auth.listener'
import {
  selectDriverKpis,
  selectDriverQueue,
  selectShipmentsState,
} from '../../redux/features/shipments/shipments.selectors'
import { updateShipmentStatus } from '../../redux/features/shipments/shipments.slice'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import store from '../../redux/store'
import type { Shipment } from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'
import { FailureNoteDialog } from './FailureNoteDialog'
import { SortableRouteList } from './SortableRouteList'

export function DriverWorkspacePage() {
  const dispatch = useAppDispatch()
  const { loadStatus, error, seeded } = useAppSelector(selectShipmentsState)
  const driverQueue = useAppSelector(selectDriverQueue)
  const kpis = useAppSelector(selectDriverKpis)

  const [failTarget, setFailTarget] = useState<Shipment | null>(null)

  const handleRetrySeed = () => {
    void seedShipmentsIfNeeded(dispatch, store.getState, { force: true })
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
          Loading assigned route...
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
      <div>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}
        >
          My route
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Drag stops to reorder your sequence, inspect manifests, and update
          delivery outcomes.
        </Typography>
      </div>

      {loadStatus === 'failed' && error && (
        <ErrorState message={error} onRetry={handleRetrySeed} />
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr 1fr',
            md: 'repeat(4, 1fr)',
          },
          gap: 1.5,
        }}
      >
        <KpiCard
          label="Assigned stops"
          value={String(kpis.assignedStops)}
          helper={`${kpis.pending} out for delivery`}
        />

        <Paper
          elevation={0}
          sx={{
            p: 2,
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            bgcolor: 'background.paper',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Completed deliveries
          </Typography>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: 'success.main',
              fontVariantNumeric: 'tabular-nums',
              mt: 0.25,
            }}
          >
            {kpis.completed} / {kpis.assignedStops}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={kpis.progressPercent}
            color="success"
            sx={{ mt: 1, height: 6, borderRadius: 3 }}
          />
        </Paper>

        <KpiCard
          label="Remaining COD cash"
          value={formatCurrency(kpis.remainingCod)}
          helper={`Collected ${formatCurrency(kpis.collectedCod)}`}
        />

        <KpiCard
          label="Failed stops"
          value={String(kpis.failed)}
          helper={kpis.failed === 1 ? 'Needs follow-up' : 'Exceptions logged'}
          valueColor={kpis.failed > 0 ? 'error.main' : 'text.primary'}
        />
      </Box>

      <SortableRouteList
        stops={driverQueue}
        onRequestFailNote={(shipment) => setFailTarget(shipment)}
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
    </Stack>
  )
}

function KpiCard({
  label,
  value,
  helper,
  valueColor,
}: {
  label: string
  value: string
  helper: string
  valueColor?: string
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="h6"
        sx={{
          fontWeight: 700,
          color: valueColor ?? 'text.primary',
          fontVariantNumeric: 'tabular-nums',
          mt: 0.25,
        }}
      >
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {helper}
      </Typography>
    </Paper>
  )
}
