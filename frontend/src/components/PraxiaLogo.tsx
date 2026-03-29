import { Box, Typography, useTheme } from "@mui/material";

export type PraxiaLogoVariant = "hero" | "header" | "sidebar";

type Props = {
  variant?: PraxiaLogoVariant;
  showTagline?: boolean;
};

const TAGLINE = "Turning Health Data Into Preventive Action";

export default function PraxiaLogo({ variant = "hero", showTagline = true }: Props) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const titleSize =
    variant === "hero" ? { xs: "2.25rem", sm: "3rem", md: "3.5rem" } : variant === "header" ? "1.15rem" : "1rem";
  const taglineSize = variant === "hero" ? { xs: "0.95rem", sm: "1.05rem" } : "0.7rem";

  const gradient =
    isDark
      ? "linear-gradient(120deg, #5eead4 0%, #22d3ee 35%, #a78bfa 90%)"
      : "linear-gradient(120deg, #0284c7 0%, #0d9488 45%, #2563eb 100%)";

  const glow =
    isDark
      ? "0 0 28px rgba(45, 212, 191, 0.45), 0 0 48px rgba(167, 139, 250, 0.25)"
      : "none";

  return (
    <Box
      sx={{
        textAlign: variant === "hero" ? "center" : "left",
        py: variant === "hero" ? 0 : 0.5,
      }}
    >
      <Typography
        component="div"
        sx={{
          fontWeight: 800,
          letterSpacing: variant === "hero" ? "-0.03em" : "-0.02em",
          lineHeight: 1.1,
          fontSize: titleSize,
          background: gradient,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          filter: isDark ? "drop-shadow(0 0 1px rgba(94, 234, 212, 0.4))" : undefined,
          textShadow: glow,
        }}
      >
        PraxiaOne
      </Typography>
      {showTagline && (
        <Typography
          variant={variant === "hero" ? "body1" : "caption"}
          sx={{
            mt: variant === "hero" ? 1.5 : 0.5,
            fontWeight: 500,
            color: "text.secondary",
            maxWidth: variant === "hero" ? 520 : "none",
            mx: variant === "hero" ? "auto" : 0,
            fontSize: taglineSize,
            lineHeight: 1.45,
          }}
        >
          {TAGLINE}
        </Typography>
      )}
    </Box>
  );
}
