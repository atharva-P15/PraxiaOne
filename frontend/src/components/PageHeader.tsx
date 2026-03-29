import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  accentColor?: string;
};

export default function PageHeader({ title, subtitle, icon, accentColor }: Props) {
  return (
    <Box sx={{ mb: 1 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: subtitle ? 0.5 : 0 }}>
        {icon && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              borderRadius: 2,
              background: (t) =>
                accentColor
                  ? `linear-gradient(135deg, ${accentColor}33, ${accentColor}14)`
                  : `linear-gradient(135deg, ${t.palette.primary.main}28, ${t.palette.secondary.main}18)`,
              color: accentColor || "primary.main",
              boxShadow: (t) => `0 4px 14px ${t.palette.mode === "dark" ? "rgba(0,0,0,0.35)" : "rgba(15,23,42,0.08)"}`,
            }}
          >
            {icon}
          </Box>
        )}
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
      </Box>
      {subtitle && (
        <Typography color="text.secondary" sx={{ pl: icon ? 7 : 0, maxWidth: 720 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
