import { Alert, AlertTitle, Button } from '@mui/material'
import { RefreshRounded } from '@mui/icons-material'

export function ErrorState({
  title = 'Failed to load shipments',
  message,
  onRetry,
  retrying = false,
}: {
  title?: string
  message: string
  onRetry?: () => void
  retrying?: boolean
}) {
  return (
    <Alert
      severity="error"
      variant="outlined"
      action={
        onRetry ? (
          <Button
            color="error"
            size="small"
            startIcon={<RefreshRounded />}
            onClick={onRetry}
            disabled={retrying}
            sx={{ alignSelf: 'center', whiteSpace: 'nowrap' }}
          >
            {retrying ? 'Retrying...' : 'Retry'}
          </Button>
        ) : undefined
      }
      sx={{ bgcolor: 'background.paper' }}
    >
      <AlertTitle>{title}</AlertTitle>
      {message}
    </Alert>
  )
}
