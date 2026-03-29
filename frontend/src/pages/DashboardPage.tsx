import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FavoriteIcon from "@mui/icons-material/Favorite";
import BloodtypeIcon from "@mui/icons-material/Bloodtype";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import MonitorWeightIcon from "@mui/icons-material/MonitorWeight";
import AirIcon from "@mui/icons-material/Air";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

type LabTrend = {
  date: string;
  blood_sugar: number | null;
  cholesterol: number | null;
  weight: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
};

type DashboardData = {
  metrics: Record<string, unknown> & {
    trends?: { labs: LabTrend[]; vitals: { date: string; blood_sugar?: number | null }[] };
  };
  last_risk_scores: {
    prediabetes_risk: number;
    cardiovascular_risk: number;
    metabolic_syndrome_risk: number;
  } | null;
  recent_labs: unknown[];
  weekly_actions: {
    id: string;
    action_text: string;
    status: string;
    week_start: string;
    week_end: string;
  }[];
  ai_summary: string | null;
  last_insight_at: string | null;
};

export default function DashboardPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [insightMsg, setInsightMsg] = useState<string | null>(null);
  const [hr, setHr] = useState("");
  const [bpSys, setBpSys] = useState("");
  const [bpDia, setBpDia] = useState("");
  const [bs, setBs] = useState("");
  const [wt, setWt] = useState("");
  const [ox, setOx] = useState("");
  const [metricSaving, setMetricSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data: d } = await api.get<DashboardData>("/dashboard");
      setData(d);
    } catch {
      setError("Could not load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function generateInsights() {
    setAiLoading(true);
    setInsightMsg(null);
    try {
      await api.post("/ai/generate-insights");
      setInsightMsg("Insights generated. MED-BERT risks + Gemini summary saved.");
      await load();
    } catch {
      setInsightMsg("Insight generation failed. Check API keys / data.");
    } finally {
      setAiLoading(false);
    }
  }

  async function logVitals(e: React.FormEvent) {
    e.preventDefault();
    setMetricSaving(true);
    try {
      await api.post("/metrics/log", {
        heart_rate: hr ? Number(hr) : null,
        blood_pressure_systolic: bpSys ? Number(bpSys) : null,
        blood_pressure_diastolic: bpDia ? Number(bpDia) : null,
        blood_sugar: bs ? Number(bs) : null,
        weight: wt ? Number(wt) : null,
        spo2: ox ? Number(ox) : null,
      });
      setHr("");
      setBpSys("");
      setBpDia("");
      setBs("");
      setWt("");
      setOx("");
      await load();
    } finally {
      setMetricSaving(false);
    }
  }

  async function toggleAction(id: string, status: string) {
    const next = status === "completed" ? "pending" : "completed";
    await api.post("/actions/update", { action_id: id, status: next });
    await load();
  }

  const tooltipStyles = {
    contentStyle: {
      background: isDark ? "#1e293b" : "#ffffff",
      border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
      borderRadius: 12,
      boxShadow: isDark ? "0 8px 32px rgba(0,0,0,0.45)" : "0 8px 32px rgba(15,23,42,0.12)",
    },
    labelStyle: { fontWeight: 700 },
  };

  if (loading) {
    return (
      <Box sx={{ width: "100%" }}>
        <LinearProgress />
      </Box>
    );
  }

  if (!data) {
    return <Alert severity="error">{error || "No data"}</Alert>;
  }

  const m = data.metrics;
  const trends = m.trends?.labs || [];
  const chartData = trends.map((t) => ({
    ...t,
    label: t.date.slice(0, 10),
    bp: t.blood_pressure_systolic,
  }));

  const vitalDefs = [
    {
      label: "Heart rate",
      value: m.heart_rate,
      unit: "bpm",
      icon: <FavoriteIcon />,
      accent: "#ef4444",
    },
    {
      label: "Blood pressure",
      value:
        m.blood_pressure_systolic != null && m.blood_pressure_diastolic != null
          ? `${m.blood_pressure_systolic}/${m.blood_pressure_diastolic}`
          : null,
      unit: "mmHg",
      icon: <BloodtypeIcon />,
      accent: "#9333ea",
    },
    {
      label: "Blood sugar",
      value: m.blood_sugar,
      unit: "mg/dL",
      icon: <WaterDropIcon />,
      accent: "#f97316",
    },
    {
      label: "Weight",
      value: m.weight,
      unit: "kg",
      icon: <MonitorWeightIcon />,
      accent: "#2563eb",
    },
    {
      label: "SpO₂",
      value: m.spo2,
      unit: "%",
      icon: <AirIcon />,
      accent: "#14b8a6",
    },
  ];

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Health dashboard"
        subtitle="AI-driven summary, trends, and weekly actions"
        icon={<AutoAwesomeIcon fontSize="large" />}
      />

      {error && <Alert severity="warning">{error}</Alert>}

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>
            Log vitals
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Optional readings for heart rate, BP, glucose, weight, SpO₂ — used in dashboard cards and trends.
          </Typography>
          <form onSubmit={logVitals}>
            <Grid container spacing={2}>
              <Grid item xs={6} md={2}>
                <TextField
                  label="Heart rate"
                  type="number"
                  value={hr}
                  onChange={(e) => setHr(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  label="BP sys"
                  type="number"
                  value={bpSys}
                  onChange={(e) => setBpSys(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  label="BP dia"
                  type="number"
                  value={bpDia}
                  onChange={(e) => setBpDia(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  label="Glucose"
                  type="number"
                  value={bs}
                  onChange={(e) => setBs(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  label="Weight"
                  type="number"
                  value={wt}
                  onChange={(e) => setWt(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  label="SpO₂"
                  type="number"
                  value={ox}
                  onChange={(e) => setOx(e.target.value)}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={12}>
                <Button type="submit" variant="contained" disabled={metricSaving}>
                  {metricSaving ? "Saving…" : "Save vitals"}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        {vitalDefs.map((w) => (
          <Grid item xs={12} sm={6} md={4} key={w.label}>
            <Card
              sx={{
                height: "100%",
                borderTop: `4px solid ${w.accent}`,
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: `0 12px 32px ${alpha(w.accent, isDark ? 0.25 : 0.2)}`,
                },
              }}
            >
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      color: w.accent,
                      background: alpha(w.accent, 0.12),
                    }}
                  >
                    {w.icon}
                  </Box>
                  <Typography color="text.secondary" variant="subtitle2" fontWeight={700}>
                    {w.label}
                  </Typography>
                </Stack>
                <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em" }}>
                  {w.value != null && w.value !== "" ? `${w.value} ${w.unit}` : "—"}
                </Typography>
                <Box
                  sx={{
                    mt: 1,
                    height: 6,
                    borderRadius: 3,
                    background: `linear-gradient(90deg, ${alpha(w.accent, 0.35)} 0%, ${alpha(w.accent, 0.05)} 100%)`,
                  }}
                />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction="row" alignItems="center" spacing={1} mb={2}>
            <AutoAwesomeIcon color="primary" />
            <Typography variant="h6" fontWeight={800}>
              AI health summary
            </Typography>
          </Stack>
          {data.last_risk_scores && (
            <Box mb={2}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={700}>
                Predicted health risks (model estimates)
              </Typography>
              <Typography variant="body2">
                Prediabetes: {data.last_risk_scores.prediabetes_risk.toFixed(2)} · Cardiovascular:{" "}
                {data.last_risk_scores.cardiovascular_risk.toFixed(2)} · Metabolic syndrome:{" "}
                {data.last_risk_scores.metabolic_syndrome_risk.toFixed(2)}
              </Typography>
            </Box>
          )}
          <Typography paragraph sx={{ fontSize: "1.05rem", lineHeight: 1.7 }}>
            {data.ai_summary ||
              "Run “Generate insights” to combine MED-BERT risk scores with Gemini explanations."}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AutoAwesomeIcon />}
            onClick={generateInsights}
            disabled={aiLoading}
          >
            {aiLoading ? "Generating…" : "Generate insights"}
          </Button>
          {insightMsg && (
            <Typography variant="body2" color="text.secondary" mt={1}>
              {insightMsg}
            </Typography>
          )}
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Card sx={{ height: 400 }}>
            <CardContent sx={{ height: "100%" }}>
              <Typography variant="h6" fontWeight={800} gutterBottom>
                Lab trends
              </Typography>
              {chartData.length === 0 ? (
                <Typography color="text.secondary">Add lab results to see trends.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <defs>
                      <linearGradient id="gradGlucose" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                      <linearGradient id="gradChol" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                      <linearGradient id="gradWt" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#dc2626" />
                        <stop offset="100%" stopColor="#f87171" />
                      </linearGradient>
                      <linearGradient id="gradBp" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7c3aed" />
                        <stop offset="100%" stopColor="#c084fc" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.6)} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <YAxis tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <Tooltip {...tooltipStyles} />
                    <Legend />
                    <Line
                      type="natural"
                      dataKey="blood_sugar"
                      name="Glucose"
                      stroke="url(#gradGlucose)"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="natural"
                      dataKey="cholesterol"
                      name="Chol."
                      stroke="url(#gradChol)"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="natural"
                      dataKey="weight"
                      name="Weight"
                      stroke="url(#gradWt)"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="natural"
                      dataKey="bp"
                      name="SBP"
                      stroke="url(#gradBp)"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={5}>
          <Card sx={{ height: 400 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={800} gutterBottom>
                Weekly action plan
              </Typography>
              <Stack spacing={1}>
                {data.weekly_actions.length === 0 && (
                  <Typography color="text.secondary">No actions yet.</Typography>
                )}
                {data.weekly_actions.map((a) => (
                  <Stack
                    key={a.id}
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{
                      py: 1,
                      px: 1,
                      borderRadius: 2,
                      transition: "background 0.2s ease",
                      "&:hover": { background: alpha(theme.palette.primary.main, 0.06) },
                    }}
                  >
                    <Checkbox
                      checked={a.status === "completed"}
                      onChange={() => toggleAction(a.id, a.status)}
                    />
                    <Typography
                      sx={{
                        textDecoration: a.status === "completed" ? "line-through" : "none",
                        flex: 1,
                      }}
                    >
                      {a.action_text}
                    </Typography>
                    <Chip size="small" label={a.status} color={a.status === "completed" ? "success" : "default"} />
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle1" fontWeight={800} gutterBottom>
            Recent lab entries
          </Typography>
          {data.recent_labs.length === 0 ? (
            <Typography color="text.secondary">No labs logged.</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {data.recent_labs.length} recent record(s) — see Lab Results for full history.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
