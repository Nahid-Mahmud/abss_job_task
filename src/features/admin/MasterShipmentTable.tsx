import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import {
  ClearRounded,
  FilterAltOffRounded,
  Inventory2Outlined,
  RestartAltRounded,
  SearchRounded,
} from '@mui/icons-material'
import { toast } from 'sonner'
import { TruncatedText } from '../../components/SharedBadges'
import { useAppDispatch } from '../../redux/hooks'
import {
  resetFilters,
  setFilters,
  updateShipmentPriority,
  updateShipmentStatus,
} from '../../redux/features/shipments/shipments.slice'
import type {
  Shipment,
  ShipmentFilters,
  ShipmentPriority,
  ShipmentStatus,
} from '../../types/shipment'
import { formatCurrency } from '../../utils/formatters'

const PRIORITY_OPTIONS: ShipmentPriority[] = ['Standard', 'Express', 'Fragile']
const STATUS_OPTIONS: ShipmentStatus[] = [
  'Unassigned',
  'Out for Delivery',
  'Delivered',
  'Failed',
]

function buildManifestSummary(shipment: Shipment): string {
  if (shipment.products.length === 0) return 'No items'
  const titles = shipment.products.map((p) => `${p.title} (x${p.quantity})`)
  return `${shipment.itemCount} items: ${titles.join(', ')}`
}

interface MasterShipmentTableProps {
  rows: Shipment[]
  totalCount: number
  cities: string[]
  filters: ShipmentFilters
  onRequestFailNote: (shipment: Shipment) => void
  onRequestResetDemo: () => void
  resetting?: boolean
}

export function MasterShipmentTable({
  rows,
  totalCount,
  cities,
  filters,
  onRequestFailNote,
  onRequestResetDemo,
  resetting = false,
}: MasterShipmentTableProps) {
  const dispatch = useAppDispatch()

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'ALL' ||
    filters.priority !== 'ALL' ||
    filters.city !== 'ALL'

  const handleStatusChange = (shipment: Shipment, nextStatus: ShipmentStatus) => {
    if (nextStatus === 'Failed' && !shipment.driverNote.trim()) {
      onRequestFailNote(shipment)
      return
    }
    dispatch(
      updateShipmentStatus({
        shipmentId: shipment.id,
        status: nextStatus,
      }),
    )
    toast.success(`${shipment.trackingId} marked ${nextStatus}`)
  }

  const stickyLeftCellSx = {
    position: 'sticky',
    left: 0,
    zIndex: 2,
    bgcolor: 'background.paper',
    borderRight: 1,
    borderColor: 'divider',
  }

  const stickyRightCellSx = {
    position: 'sticky',
    right: 0,
    zIndex: 2,
    bgcolor: 'background.paper',
    borderLeft: 1,
    borderColor: 'divider',
  }

  return (
    <Paper
      id="master-table"
      elevation={0}
      sx={{
        border: 1,
        borderColor: 'divider',
        overflow: 'hidden',
        scrollMarginTop: 80,
      }}
    >
      <Box
        sx={{
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          sx={{
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Master shipment table
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Showing {rows.length} of {totalCount} shipments
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {hasActiveFilters && (
              <Button
                size="small"
                color="inherit"
                variant="outlined"
                startIcon={<FilterAltOffRounded fontSize="small" />}
                onClick={() => dispatch(resetFilters())}
                sx={{ borderColor: 'divider' }}
              >
                Clear filters
              </Button>
            )}
            <Button
              size="small"
              color="inherit"
              variant="outlined"
              startIcon={<RestartAltRounded fontSize="small" />}
              onClick={onRequestResetDemo}
              disabled={resetting}
              sx={{ borderColor: 'divider' }}
            >
              Reset demo data
            </Button>
          </Stack>
        </Stack>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.25}
          sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
        >
          <TextField
            size="small"
            placeholder="Search tracking ID, recipient, company, or city..."
            value={filters.search}
            onChange={(e) => dispatch(setFilters({ search: e.target.value }))}
            sx={{ flexGrow: 1, minWidth: { md: 260 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: filters.search ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear search"
                      onClick={() => dispatch(setFilters({ search: '' }))}
                    >
                      <ClearRounded fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 155 }}>
            <InputLabel id="filter-status-label">Status</InputLabel>
            <Select
              labelId="filter-status-label"
              label="Status"
              value={filters.status}
              onChange={(e) =>
                dispatch(
                  setFilters({
                    status: e.target.value as ShipmentFilters['status'],
                  }),
                )
              }
            >
              <MenuItem value="ALL">All statuses</MenuItem>
              {STATUS_OPTIONS.map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 145 }}>
            <InputLabel id="filter-priority-label">Priority</InputLabel>
            <Select
              labelId="filter-priority-label"
              label="Priority"
              value={filters.priority}
              onChange={(e) =>
                dispatch(
                  setFilters({
                    priority: e.target.value as ShipmentFilters['priority'],
                  }),
                )
              }
            >
              <MenuItem value="ALL">All priorities</MenuItem>
              {PRIORITY_OPTIONS.map((priority) => (
                <MenuItem key={priority} value={priority}>
                  {priority}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 155 }}>
            <InputLabel id="filter-city-label">City</InputLabel>
            <Select
              labelId="filter-city-label"
              label="City"
              value={filters.city}
              onChange={(e) => dispatch(setFilters({ city: e.target.value }))}
            >
              <MenuItem value="ALL">All cities</MenuItem>
              {cities.map((city) => (
                <MenuItem key={city} value={city}>
                  {city}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Box>

      <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
        <Table
          size="small"
          sx={{
            tableLayout: 'fixed',
            minWidth: 1540,
            '& .MuiTableCell-root': {
              py: 1.1,
              px: 1.5,
              height: 52,
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  ...stickyLeftCellSx,
                  zIndex: 4,
                  width: 120,
                  minWidth: 120,
                }}
              >
                Tracking ID
              </TableCell>
              <TableCell sx={{ width: 195, minWidth: 180 }}>
                Recipient & company
              </TableCell>
              <TableCell sx={{ width: 150, minWidth: 145 }}>Phone</TableCell>
              <TableCell sx={{ width: 225, minWidth: 210 }}>
                Full street address
              </TableCell>
              <TableCell sx={{ width: 155, minWidth: 150 }}>
                City / postal
              </TableCell>
              <TableCell sx={{ width: 235, minWidth: 220 }}>
                Manifest summary
              </TableCell>
              <TableCell align="right" sx={{ width: 115, minWidth: 110 }}>
                COD total
              </TableCell>
              <TableCell sx={{ width: 135, minWidth: 135 }}>Priority</TableCell>
              <TableCell sx={{ width: 165, minWidth: 165 }}>Status</TableCell>
              <TableCell
                align="center"
                sx={{
                  ...stickyRightCellSx,
                  zIndex: 4,
                  width: 115,
                  minWidth: 110,
                }}
              >
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} sx={{ py: 5, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No shipments match the current search or filter criteria.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((shipment) => (
                <TableRow
                  key={shipment.id}
                  hover
                  sx={(theme) => ({
                    '&:hover .sticky-cell': {
                      bgcolor: 'background.paper',
                      backgroundImage: `linear-gradient(${theme.palette.action.hover}, ${theme.palette.action.hover})`,
                    },
                  })}
                >
                  <TableCell className="sticky-cell" sx={stickyLeftCellSx}>
                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {shipment.trackingId}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <TruncatedText
                      text={shipment.recipient.fullName}
                      variant="body2"
                      fontWeight={600}
                    />
                    <TruncatedText
                      text={shipment.recipient.companyName}
                      variant="caption"
                      color="text.secondary"
                    />
                  </TableCell>

                  <TableCell>
                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {shipment.recipient.phone}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <TruncatedText text={shipment.recipient.address.address} />
                  </TableCell>

                  <TableCell>
                    <TruncatedText
                      text={`${shipment.recipient.address.city}, ${shipment.recipient.address.postalCode}`}
                    />
                  </TableCell>

                  <TableCell>
                    <TruncatedText text={buildManifestSummary(shipment)} />
                  </TableCell>

                  <TableCell
                    align="right"
                    sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatCurrency(shipment.codTotal)}
                  </TableCell>

                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={shipment.priority}
                      inputProps={{
                        'aria-label': `Priority for ${shipment.trackingId}`,
                      }}
                      onChange={(e) => {
                        const nextPriority = e.target.value as ShipmentPriority
                        dispatch(
                          updateShipmentPriority({
                            shipmentId: shipment.id,
                            priority: nextPriority,
                          }),
                        )
                        toast.success(
                          `${shipment.trackingId} priority set to ${nextPriority}`,
                        )
                      }}
                      sx={{
                        fontSize: '0.8rem',
                        '& .MuiSelect-select': { py: 0.55 },
                      }}
                    >
                      {PRIORITY_OPTIONS.map((priority) => (
                        <MenuItem key={priority} value={priority}>
                          {priority}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>

                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={shipment.status}
                      inputProps={{
                        'aria-label': `Status for ${shipment.trackingId}`,
                      }}
                      onChange={(e) =>
                        handleStatusChange(
                          shipment,
                          e.target.value as ShipmentStatus,
                        )
                      }
                      sx={{
                        fontSize: '0.8rem',
                        '& .MuiSelect-select': { py: 0.55 },
                      }}
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <MenuItem key={status} value={status}>
                          {status}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>

                  <TableCell
                    align="center"
                    className="sticky-cell"
                    sx={stickyRightCellSx}
                  >
                    <Button
                      size="small"
                      variant="outlined"
                      disabled
                      startIcon={<Inventory2Outlined fontSize="small" />}
                      sx={{ whiteSpace: 'nowrap', px: 1.25 }}
                    >
                      Cart
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  )
}
