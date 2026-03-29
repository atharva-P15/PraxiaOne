import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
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
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

type Rec = {
  id: string;
  record_name: string;
  file_path: string;
  date_uploaded: string;
};

export default function RecordsPage() {
  const theme = useTheme();
  const [items, setItems] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");

  async function refresh() {
    setErr(null);
    try {
      const { data } = await api.get<Rec[]>("/records");
      setItems(data);
    } catch {
      setErr("Failed to load records");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr(null);
    const fd = new FormData();
    fd.append("file", file);
    if (name.trim()) fd.append("record_name", name.trim());
    try {
      await api.post("/records/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setName("");
      e.target.value = "";
      await refresh();
    } catch {
      setErr("Upload failed (PDF or image, max 15MB)");
    } finally {
      setUploading(false);
    }
  }

  async function viewRecord(id: string) {
    const token = localStorage.getItem("praxia_token");
    const res = await fetch(`/records/${id}/file`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setErr("Could not open file");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function remove(id: string) {
    if (!confirm("Delete this record?")) return;
    try {
      await api.delete(`/records/${id}`);
      await refresh();
    } catch {
      setErr("Delete failed");
    }
  }

  if (loading) return <LinearProgress />;

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Clinical records"
        subtitle="Upload PDFs or images of visit notes, reports, or other documents."
        icon={<FolderSharedIcon fontSize="large" />}
        accentColor={theme.palette.secondary.main}
      />
      {err && <Alert severity="error">{err}</Alert>}

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" fontWeight={800} gutterBottom color="primary">
            Upload (PDF or image)
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
            <TextField
              label="Display name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
            />
            <Button variant="contained" component="label" disabled={uploading} sx={{ flexShrink: 0 }}>
              {uploading ? "Uploading…" : "Choose file"}
              <input type="file" hidden accept=".pdf,image/*" onChange={onFile} />
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>
            Your records
          </Typography>
          {items.length === 0 ? (
            <Typography color="text.secondary">No documents yet.</Typography>
          ) : (
            <Box sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Uploaded</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((r) => (
                    <TableRow key={r.id} hover sx={{ "&:last-child td": { border: 0 } }}>
                      <TableCell>{r.record_name}</TableCell>
                      <TableCell>{new Date(r.date_uploaded).toLocaleString()}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => viewRecord(r.id)} aria-label="view">
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton size="small" onClick={() => remove(r.id)} aria-label="delete">
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
