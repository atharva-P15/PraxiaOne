import { useEffect, useState } from "react";
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import ScienceIcon from "@mui/icons-material/Science";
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

type Lab = {
  id: string;
  cholesterol: number | null;
  blood_sugar: number | null;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  hba1c: number | null;
  weight: number | null;
  date_recorded: string;
};

export default function LabsPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [cholesterol, setCholesterol] = useState("");
  const [bloodSugar, setBloodSugar] = useState("");
  const [bpSys, setBpSys] = useState("");
  const [bpDia, setBpDia] = useState("");
  const [hba1c, setHba1c] = useState("");
  const [weight, setWeight] = useState("");

  async function refresh() {
    setErr(null);
    try {
      const { data } = await api.get<Lab[]>("/labs");
      setLabs(data);
    } catch {
      setErr("Failed to load labs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      await api.post("/labs/add", {
        cholesterol: cholesterol ? Number(cholesterol) : null,
        blood_sugar: bloodSugar ? Number(bloodSugar) : null,
        blood_pressure_systolic: bpSys ? Number(bpSys) : null,
        blood_pressure_diastolic: bpDia ? Number(bpDia) : null,
        hba1c: hba1c ? Number(hba1c) : null,
        weight: weight ? Number(weight) : null,
      });
      setCholesterol("");
      setBloodSugar("");
      setBpSys("");
      setBpDia("");
      setHba1c("");
      setWeight("");
      await refresh();
    } catch {
      setErr("Could not save lab entry");
    } finally {
      setSaving(false);
    }
  }

  const chartData = [...labs]
    .sort((a, b) => new Date(a.date_recorded).getTime() - new Date(b.date_recorded).getTime())
    .map((l) => ({
      label: l.date_recorded.slice(0, 10),
      blood_sugar: l.blood_sugar,
      cholesterol: l.cholesterol,
      weight: l.weight,
      hba1c: l.hba1c,
      bp: l.blood_pressure_systolic,
    }));

  const tooltipStyles = {
    contentStyle: {
      background: isDark ? "#1e293b" : "#ffffff",
      border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
      borderRadius: 12,
      boxShadow: isDark ? "0 8px 32px rgba(0,0,0,0.45)" : "0 8px 32px rgba(15,23,42,0.12)",
    },
  };

  if (loading) return <LinearProgress />;

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Lab results"
        subtitle="Log values and track how your markers change over time."
        icon={<ScienceIcon fontSize="large" />}
        accentColor="#0284c7"
      />
      {err && <Alert severity="error">{err}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" fontWeight={800} gutterBottom color="primary">
                Add results
              </Typography>
              <form onSubmit={submit}>
                <Stack spacing={2}>
                  <TextField
                    label="Cholesterol (mg/dL)"
                    value={cholesterol}
                    onChange={(e) => setCholesterol(e.target.value)}
                    type="number"
                    fullWidth
                  />
                  <TextField
                    label="Blood sugar (mg/dL)"
                    value={bloodSugar}
                    onChange={(e) => setBloodSugar(e.target.value)}
                    type="number"
                    fullWidth
                  />
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label="BP systolic"
                      value={bpSys}
                      onChange={(e) => setBpSys(e.target.value)}
                      type="number"
                      fullWidth
                    />
                    <TextField
                      label="BP diastolic"
                      value={bpDia}
                      onChange={(e) => setBpDia(e.target.value)}
                      type="number"
                      fullWidth
                    />
                  </Stack>
                  <TextField
                    label="HbA1c (%)"
                    value={hba1c}
                    onChange={(e) => setHba1c(e.target.value)}
                    type="number"
                    fullWidth
                  />
                  <TextField
                    label="Weight (kg)"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    type="number"
                    fullWidth
                  />
                  <Button type="submit" variant="contained" disabled={saving}>
                    {saving ? "Saving…" : "Save entry"}
                  </Button>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={7}>
          <Card sx={{ minHeight: 380 }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" fontWeight={800} gutterBottom color="secondary">
                Trends
              </Typography>
              {chartData.length === 0 ? (
                <Typography color="text.secondary">No data yet.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <defs>
                      <linearGradient id="labsG" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                      <linearGradient id="labsC" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                      <linearGradient id="labsW" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#dc2626" />
                        <stop offset="100%" stopColor="#f87171" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={alpha(theme.palette.divider, 0.6)} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <YAxis tick={{ fontSize: 11, fill: theme.palette.text.secondary }} />
                    <Tooltip {...tooltipStyles} />
                    <Legend />
                    <Line type="natural" dataKey="blood_sugar" name="Glucose" stroke="url(#labsG)" strokeWidth={2.5} dot={false} />
                    <Line type="natural" dataKey="cholesterol" name="Cholesterol" stroke="url(#labsC)" strokeWidth={2.5} dot={false} />
                    <Line type="natural" dataKey="weight" name="Weight" stroke="url(#labsW)" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>
            History
          </Typography>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Chol</TableCell>
                  <TableCell>Glucose</TableCell>
                  <TableCell>BP</TableCell>
                  <TableCell>HbA1c</TableCell>
                  <TableCell>Weight</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {labs.map((l) => (
                  <TableRow
                    key={l.id}
                    hover
                    sx={{ "&:last-child td": { border: 0 }, transition: "background 0.2s ease" }}
                  >
                    <TableCell>{new Date(l.date_recorded).toLocaleString()}</TableCell>
                    <TableCell>{l.cholesterol ?? "—"}</TableCell>
                    <TableCell>{l.blood_sugar ?? "—"}</TableCell>
                    <TableCell>
                      {l.blood_pressure_systolic != null && l.blood_pressure_diastolic != null
                        ? `${l.blood_pressure_systolic}/${l.blood_pressure_diastolic}`
                        : "—"}
                    </TableCell>
                    <TableCell>{l.hba1c ?? "—"}</TableCell>
                    <TableCell>{l.weight ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
