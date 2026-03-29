import { useEffect, useState } from "react";
import {
  alpha,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

type DashboardData = {
  metrics: {
    trends?: {
      labs: {
        date: string;
        blood_sugar: number | null;
        cholesterol: number | null;
        weight: number | null;
        blood_pressure_systolic: number | null;
        blood_pressure_diastolic: number | null;
      }[];
      vitals: {
        date: string;
        blood_sugar: number | null;
        weight: number | null;
        blood_pressure_systolic: number | null;
        blood_pressure_diastolic: number | null;
      }[];
    };
  };
};

export default function ProgressPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardData>("/dashboard")
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LinearProgress />;

  const labs = data?.metrics.trends?.labs || [];
  const vitals = data?.metrics.trends?.vitals || [];

  const labChart = labs.map((l) => ({
    label: l.date.slice(0, 10),
    blood_sugar: l.blood_sugar,
    cholesterol: l.cholesterol,
    weight: l.weight,
  }));

  const bpChart = labs.map((l) => ({
    label: l.date.slice(0, 10),
    systolic: l.blood_pressure_systolic,
    diastolic: l.blood_pressure_diastolic,
  }));

  const vitalChart = vitals.map((v) => ({
    label: v.date.slice(0, 10),
    blood_sugar: v.blood_sugar,
    weight: v.weight,
  }));

  const tooltipStyles = {
    contentStyle: {
      background: isDark ? "#1e293b" : "#ffffff",
      border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
      borderRadius: 12,
      boxShadow: isDark ? "0 8px 32px rgba(0,0,0,0.45)" : "0 8px 32px rgba(15,23,42,0.12)",
    },
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Progress tracking"
        subtitle="Trends for blood sugar, cholesterol, weight, and blood pressure over time."
        icon={<ShowChartIcon fontSize="large" />}
        accentColor="#7c3aed"
      />

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card sx={{ minHeight: 340 }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" fontWeight={800} gutterBottom color="primary">
                Blood sugar &amp; lipids
              </Typography>
              {labChart.length === 0 ? (
                <Typography color="text.secondary">No lab history.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={labChart}>
                    <defs>
                      <linearGradient id="progG" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                      <linearGradient id="progC" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.6)} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <YAxis tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <Tooltip {...tooltipStyles} />
                    <Legend />
                    <Line type="natural" dataKey="blood_sugar" name="Glucose" stroke="url(#progG)" strokeWidth={2.5} dot={false} />
                    <Line type="natural" dataKey="cholesterol" name="Cholesterol" stroke="url(#progC)" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card sx={{ minHeight: 340 }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" fontWeight={800} gutterBottom color="secondary">
                Weight
              </Typography>
              {labChart.length === 0 && vitalChart.length === 0 ? (
                <Typography color="text.secondary">No data.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={labChart.length ? labChart : vitalChart}>
                    <defs>
                      <linearGradient id="progW" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#dc2626" />
                        <stop offset="100%" stopColor="#fb923c" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.6)} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <YAxis tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <Tooltip {...tooltipStyles} />
                    <Legend />
                    <Line type="natural" dataKey="weight" name="Weight (kg)" stroke="url(#progW)" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}>
          <Card sx={{ minHeight: 340 }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" fontWeight={800} gutterBottom>
                Blood pressure
              </Typography>
              {bpChart.length === 0 ? (
                <Typography color="text.secondary">No BP in lab history.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={bpChart}>
                    <defs>
                      <linearGradient id="progS" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7c3aed" />
                        <stop offset="100%" stopColor="#c084fc" />
                      </linearGradient>
                      <linearGradient id="progD" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0d9488" />
                        <stop offset="100%" stopColor="#5eead4" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.6)} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <YAxis tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <Tooltip {...tooltipStyles} />
                    <Legend />
                    <Line type="natural" dataKey="systolic" name="Systolic" stroke="url(#progS)" strokeWidth={2.5} dot={false} />
                    <Line type="natural" dataKey="diastolic" name="Diastolic" stroke="url(#progD)" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
