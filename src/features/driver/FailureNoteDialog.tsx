import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'

const QUICK_REASONS = [
  'Customer unavailable at gate',
  'Incorrect or incomplete address',
  'Recipient refused delivery',
  'Cash payment not ready',
  'Business closed on arrival',
]

interface FailureNoteDialogProps {
  open: boolean
  trackingId: string | null
  initialNote?: string
  onClose: () => void
  onConfirm: (note: string) => void
}

function FailureNoteForm({
  trackingId,
  initialNote,
  onClose,
  onConfirm,
}: {
  trackingId: string | null
  initialNote: string
  onClose: () => void
  onConfirm: (note: string) => void
}) {
  const [note, setNote] = useState(initialNote)
  const [touched, setTouched] = useState(false)

  const trimmed = note.trim()
  const hasError = touched && trimmed.length === 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!trimmed) return
    onConfirm(trimmed)
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
        Mark {trackingId ?? 'shipment'} as Failed
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <Typography variant="body2" color="text.secondary">
            Record why delivery could not be completed. This note is visible in
            both the driver route and admin manifest.
          </Typography>

          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {QUICK_REASONS.map((reason) => (
              <Chip
                key={reason}
                label={reason}
                size="small"
                variant={trimmed === reason ? 'filled' : 'outlined'}
                color={trimmed === reason ? 'error' : 'default'}
                onClick={() => {
                  setNote(reason)
                  setTouched(true)
                }}
              />
            ))}
          </Stack>

          <TextField
            label="Failure note"
            placeholder="Enter delivery attempt details..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => setTouched(true)}
            multiline
            minRows={3}
            fullWidth
            required
            autoFocus
            error={hasError}
            helperText={hasError ? 'A failure note is required.' : ' '}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" variant="contained" color="error">
          Confirm failed
        </Button>
      </DialogActions>
    </form>
  )
}

export function FailureNoteDialog({
  open,
  trackingId,
  initialNote = '',
  onClose,
  onConfirm,
}: FailureNoteDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && (
        <FailureNoteForm
          key={`${trackingId ?? 'none'}-${initialNote}`}
          trackingId={trackingId}
          initialNote={initialNote}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Dialog>
  )
}
