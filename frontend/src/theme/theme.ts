"use client";

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#7A1C33",
      light: "#A34157",
      dark: "#520E20",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#8E4A59",
      light: "#F6E5E9",
      dark: "#632D3A",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#FAF6F7",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#231418",
      secondary: "#654C52",
    },
    divider: "#EBDCE0",
    success: {
      main: "#2E6F40",
    },
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: "var(--font-roboto), 'Roboto', system-ui, sans-serif",
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    h5: {
      fontWeight: 700,
      letterSpacing: "-0.01em",
    },
    h6: {
      fontWeight: 600,
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          minHeight: 44,
          paddingLeft: 20,
          paddingRight: 20,
        },
      },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: {
            boxShadow: "0 2px 8px rgba(122, 28, 51, 0.22)",
            "&:hover": {
              boxShadow: "0 4px 12px rgba(122, 28, 51, 0.30)",
            },
          },
        },
      ],
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          border: "1px solid #EFE3E6",
          boxShadow: "0 2px 10px rgba(82, 14, 32, 0.05)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 20,
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          boxShadow: "0 6px 18px rgba(122, 28, 51, 0.32)",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
        },
      },
    },
  },
});

export default theme;
