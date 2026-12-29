import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'class',
  },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          main: '#155eef',
          dark: '#004eeb',
          light: '#528bff',
        },
        secondary: {
          main: '#475467',
        },
        success: {
          main: '#067647',
        },
        warning: {
          main: '#b54708',
        },
        error: {
          main: '#b42318',
        },
        background: {
          default: '#f4f6f9',
          paper: '#ffffff',
        },
        divider: '#e4e7ec',
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#528bff',
          dark: '#2970ff',
          light: '#84adff',
        },
        secondary: {
          main: '#98a2b3',
        },
        success: {
          main: '#47cd89',
        },
        warning: {
          main: '#fdb022',
        },
        error: {
          main: '#f97066',
        },
        background: {
          default: '#0c111d',
          paper: '#161b26',
        },
        divider: '#2a3140',
      },
    },
  },
  typography: {
    fontFamily: [
      'Inter',
      'Roboto',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          fontSize: '0.75rem',
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        },
        body: {
          fontSize: '0.84rem',
        },
      },
    },
    MuiTooltip: {
      defaultProps: {
        arrow: true,
        enterDelay: 250,
      },
      styleOverrides: {
        tooltip: {
          fontSize: '0.78rem',
          lineHeight: 1.4,
          maxWidth: 320,
        },
      },
    },
  },
})
