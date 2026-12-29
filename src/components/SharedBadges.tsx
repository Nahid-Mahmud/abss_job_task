import {
  Box,
  Chip,
  CircularProgress,
  Tooltip,
  Typography,
} from '@mui/material'
import type { CSSProperties } from 'react'
import type { ChipProps, TypographyProps } from '@mui/material'
import type { ShipmentPriority, ShipmentStatus } from '../types/shipment'

const STATUS_COLOR_MAP: Record<ShipmentStatus, ChipProps['color']> = {
  Unassigned: 'default',
  'Out for Delivery': 'info',
  Delivered: 'success',
  Failed: 'error',
}

const PRIORITY_COLOR_MAP: Record<ShipmentPriority, ChipProps['color']> = {
  Standard: 'default',
  Express: 'warning',
  Fragile: 'error',
}

export function StatusChip({
  status,
  size = 'small',
}: {
  status: ShipmentStatus
  size?: ChipProps['size']
}) {
  return (
    <Chip
      label={status}
      color={STATUS_COLOR_MAP[status]}
      size={size}
      variant={status === 'Unassigned' ? 'outlined' : 'filled'}
    />
  )
}

export function PriorityChip({
  priority,
  size = 'small',
}: {
  priority: ShipmentPriority
  size?: ChipProps['size']
}) {
  return (
    <Chip
      label={priority}
      color={PRIORITY_COLOR_MAP[priority]}
      size={size}
      variant={priority === 'Standard' ? 'outlined' : 'filled'}
    />
  )
}

export function TruncatedText({
  text,
  maxWidth,
  variant = 'body2',
  color,
  fontWeight,
}: {
  text: string
  maxWidth?: number | string
  variant?: TypographyProps['variant']
  color?: TypographyProps['color']
  fontWeight?: CSSProperties['fontWeight']
}) {
  return (
    <Tooltip title={text} placement="top-start">
      <Typography
        variant={variant}
        color={color}
        noWrap
        sx={{
          display: 'block',
          maxWidth: maxWidth ?? '100%',
          fontWeight,
        }}
      >
        {text}
      </Typography>
    </Tooltip>
  )
}

export function FullPageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        bgcolor: 'background.default',
      }}
    >
      <CircularProgress size={36} />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  )
}
