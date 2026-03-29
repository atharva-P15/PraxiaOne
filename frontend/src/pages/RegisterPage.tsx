import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  CardContent,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import PraxiaLogo from "../components/PraxiaLogo";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const theme = useTheme();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState(30);
  const [gender, setGender] = useState("unspecified");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await register({ name, email, password, age, gender });
      navigate("/");
    } catch (ex: unknown) {
      const d = (ex as { response?: { data?: unknown } })?.response?.data;
      const msg =
        typeof d === "object" && d && "detail" in d
          ? JSON.stringify((d as { detail: unknown }).detail)
          : "Registration failed";
      setErr(String(msg));
    } finally {
      setLoading(false);
    }
  }

  const glassBg =
    theme.palette.mode === "dark"
      ? alpha("#1c1f26", 0.65)
      : alpha("#ffffff", 0.78);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, sm: 3 },
        position: "relative",
        overflow: "hidden",
        background:
          theme.palette.mode === "dark"
            ? "linear-gradient(165deg, #0b0f14 0%, #1e1b4b 42%, #134e4a 100%)"
            : "linear-gradient(165deg, #f0f9ff 0%, #ecfeff 38%, #f8fafc 100%)",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: theme.palette.gradient.mesh,
          pointerEvents: "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          width: "140%",
          height: "140%",
          left: "-20%",
          top: "-20%",
          background:
            theme.palette.mode === "dark"
              ? "radial-gradient(circle at 25% 15%, rgba(94,234,212,0.28), transparent 42%), radial-gradient(circle at 85% 75%, rgba(167,139,250,0.22), transparent 48%)"
              : "radial-gradient(circle at 28% 18%, rgba(56,189,248,0.45), transparent 45%), radial-gradient(circle at 82% 72%, rgba(20,184,166,0.35), transparent 50%)",
          filter: "blur(56px)",
          pointerEvents: "none",
        }}
      />

      <Box sx={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 520 }}>
        <PraxiaLogo variant="hero" />
        <Typography
          variant="subtitle1"
          align="center"
          color="text.secondary"
          sx={{ mt: 1, fontWeight: 600 }}
        >
          Create your account
        </Typography>

        <Card
          elevation={0}
          sx={{
            mt: 3,
            borderRadius: 3,
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            background: glassBg,
            border: `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.22 : 0.18)}`,
            boxShadow:
              theme.palette.mode === "dark"
                ? "0 24px 64px rgba(0,0,0,0.55), 0 0 0 1px rgba(94,234,212,0.06)"
                : "0 24px 64px rgba(15,23,42,0.12), 0 0 0 1px rgba(2,132,199,0.08)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <form onSubmit={onSubmit}>
              <Stack spacing={2}>
                {err && <Alert severity="error">{err}</Alert>}
                <TextField
                  label="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: alpha(theme.palette.background.paper, 0.5),
                    },
                  }}
                />
                <TextField
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  fullWidth
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: alpha(theme.palette.background.paper, 0.5),
                    },
                  }}
                />
                <TextField
                  label="Password (min 8 chars)"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  fullWidth
                  inputProps={{ minLength: 8 }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: alpha(theme.palette.background.paper, 0.5),
                    },
                  }}
                />
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <TextField
                    label="Age"
                    type="number"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    required
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: alpha(theme.palette.background.paper, 0.5),
                      },
                    }}
                  />
                  <TextField
                    select
                    label="Gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: alpha(theme.palette.background.paper, 0.5),
                      },
                    }}
                  >
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                    <MenuItem value="unspecified">Prefer not to say</MenuItem>
                  </TextField>
                </Stack>
                <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ py: 1.25, mt: 1 }}>
                  {loading ? "Creating…" : "Register"}
                </Button>
                <Typography variant="body2" textAlign="center" color="text.secondary">
                  Already have an account?{" "}
                  <Link component={RouterLink} to="/login" fontWeight={700}>
                    Sign in
                  </Link>
                </Typography>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
