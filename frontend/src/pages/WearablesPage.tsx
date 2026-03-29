import { Box, Card, CardContent, Stack, Typography, alpha, useTheme } from "@mui/material";
import WatchIcon from "@mui/icons-material/Watch";
import BluetoothSearchingIcon from "@mui/icons-material/BluetoothSearching";
import PageHeader from "../components/PageHeader";

export default function WearablesPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  return (
    <Stack spacing={3} maxWidth={880}>
      <PageHeader
        title="Wearables"
        subtitle="Connect devices to enrich vitals and activity context."
        icon={<WatchIcon fontSize="large" />}
        accentColor="#0ea5e9"
      />

      <Card
        sx={{
          borderTop: `4px solid ${theme.palette.secondary.main}`,
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          "&:hover": {
            transform: "translateY(-3px)",
            boxShadow: `0 12px 40px ${alpha(theme.palette.primary.main, isDark ? 0.2 : 0.12)}`,
          },
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack direction="row" alignItems="center" spacing={2} mb={2}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: alpha(theme.palette.primary.main, 0.12),
                color: "primary.main",
              }}
            >
              <BluetoothSearchingIcon fontSize="large" />
            </Box>
            <Typography variant="h6" fontWeight={800}>
              Integration roadmap
            </Typography>
          </Stack>
          <Typography paragraph sx={{ fontSize: "1.05rem", lineHeight: 1.7 }}>
            Wearable device integration is currently under development.
          </Typography>
          <Typography paragraph color="text.secondary" sx={{ lineHeight: 1.7 }}>
            Future versions will support syncing with devices such as Apple Watch, Fitbit, and other health trackers —
            bringing steps, heart rate zones, sleep, and SpO₂ into PraxiaOne automatically.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
