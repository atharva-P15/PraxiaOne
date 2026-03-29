import { alpha, createTheme, type PaletteMode } from "@mui/material/styles";

declare module "@mui/material/styles" {
  interface Palette {
    accent: { main: string; light: string; dark: string };
    gradient: { header: string; mesh: string; card: string };
  }
  interface PaletteOptions {
    accent?: { main: string; light: string; dark: string };
    gradient?: { header: string; mesh: string; card: string };
  }
}

const font = '"DM Sans", "Roboto", "Helvetica", "Arial", sans-serif';

const lightShadow =
  "0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 10px 24px -4px rgba(37, 99, 235, 0.12)";
const darkShadow = "0 8px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(94, 234, 212, 0.06)";

export function getTheme(mode: PaletteMode) {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? "#2dd4bf" : "#0284c7",
        light: isDark ? "#5eead4" : "#38bdf8",
        dark: isDark ? "#14b8a6" : "#0369a1",
        contrastText: isDark ? "#0f172a" : "#ffffff",
      },
      secondary: {
        main: isDark ? "#a78bfa" : "#0d9488",
        light: isDark ? "#c4b5fd" : "#14b8a6",
        dark: isDark ? "#7c3aed" : "#0f766e",
      },
      accent: {
        main: isDark ? "#22d3ee" : "#14b8a6",
        light: isDark ? "#67e8f9" : "#2dd4bf",
        dark: isDark ? "#06b6d4" : "#0d9488",
      },
      background: {
        default: isDark ? "#121418" : "#f4f7fb",
        paper: isDark ? "#1c1f26" : "#ffffff",
      },
      text: {
        primary: isDark ? "#f1f5f9" : "#0f172a",
        secondary: isDark ? "#94a3b8" : "#475569",
      },
      divider: isDark ? alpha("#5eead4", 0.12) : alpha("#0284c7", 0.12),
      gradient: {
        header: isDark
          ? "linear-gradient(115deg, #0f172a 0%, #1e1b4b 40%, #134e4a 100%)"
          : "linear-gradient(115deg, #ffffff 0%, #e0f2fe 45%, #ccfbf1 100%)",
        mesh: isDark
          ? "radial-gradient(ellipse 80% 60% at 20% 10%, rgba(94, 234, 212, 0.14), transparent 55%), radial-gradient(ellipse 70% 50% at 90% 80%, rgba(167, 139, 250, 0.12), transparent 50%)"
          : "radial-gradient(ellipse 80% 60% at 15% 20%, rgba(56, 189, 248, 0.2), transparent 50%), radial-gradient(ellipse 70% 50% at 85% 70%, rgba(20, 184, 166, 0.18), transparent 55%)",
        card: isDark
          ? "linear-gradient(145deg, rgba(30, 27, 75, 0.5) 0%, rgba(19, 78, 74, 0.25) 100%)"
          : "linear-gradient(145deg, rgba(255,255,255,0.95) 0%, rgba(240, 253, 250, 0.9) 100%)",
      },
    },
    typography: {
      fontFamily: font,
      h3: { fontWeight: 800, letterSpacing: "-0.02em", fontSize: "2rem" },
      h4: { fontWeight: 800, letterSpacing: "-0.02em", fontSize: "1.65rem" },
      h5: { fontWeight: 700, fontSize: "1.25rem" },
      h6: { fontWeight: 700, fontSize: "1.1rem" },
      subtitle1: { fontWeight: 600 },
      body1: { fontSize: "1rem", lineHeight: 1.6 },
    },
    shape: { borderRadius: 16 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            scrollbarColor: isDark ? `${alpha("#5eead4", 0.35)} #1c1f26` : undefined,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 12,
            transition: "transform 0.2s ease, box-shadow 0.2s ease",
            "&:hover": {
              transform: "translateY(-1px)",
              boxShadow: isDark
                ? `0 0 20px ${alpha("#5eead4", 0.35)}`
                : `0 8px 24px ${alpha("#0284c7", 0.25)}`,
            },
          },
          containedPrimary: {
            boxShadow: isDark
              ? `0 4px 20px ${alpha("#2dd4bf", 0.35)}`
              : `0 4px 20px ${alpha("#0284c7", 0.3)}`,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: `1px solid ${isDark ? alpha("#5eead4", 0.08) : alpha("#0284c7", 0.1)}`,
            boxShadow: isDark ? darkShadow : lightShadow,
            backgroundImage: isDark
              ? "linear-gradient(145deg, rgba(28, 31, 38, 0.98) 0%, rgba(22, 24, 30, 0.98) 100%)"
              : undefined,
            transition: "transform 0.25s ease, box-shadow 0.25s ease",
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: isDark
                ? `0 12px 40px rgba(0,0,0,0.5), 0 0 0 1px ${alpha("#5eead4", 0.1)}`
                : `0 12px 40px ${alpha("#0284c7", 0.15)}`,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            boxShadow: isDark
              ? `0 4px 24px rgba(0,0,0,0.5)`
              : `0 4px 24px ${alpha("#0284c7", 0.12)}`,
          },
        },
      },
      MuiTextField: {
        defaultProps: { variant: "outlined" },
      },
    },
  });
}
