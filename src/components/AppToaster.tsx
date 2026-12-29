import { useColorScheme } from '@mui/material/styles'
import { Toaster } from 'sonner'
import 'sonner/dist/styles.css'

export function AppToaster() {
  const { mode, systemMode } = useColorScheme()
  const resolvedMode = mode === 'system' ? systemMode : mode

  return (
    <Toaster
      theme={resolvedMode === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      richColors
      closeButton
    />
  )
}
