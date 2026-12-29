import { Paper, Stack, Typography } from '@mui/material'
import { useAppSelector } from '../redux/hooks'

export function TempWorkspaceView({ title }: { title: string }) {
  const { ids, loadStatus } = useAppSelector((state) => state.shipments)

  return (
    <Paper elevation={0} sx={{ p: 3, border: 1, borderColor: 'divider' }}>
      <Stack spacing={1}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Shipments loaded: {ids.length} ({loadStatus})
        </Typography>
      </Stack>
    </Paper>
  )
}
