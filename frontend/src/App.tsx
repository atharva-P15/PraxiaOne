import { Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { useMemo } from "react";
import { getTheme } from "./themes/theme";
import { useThemeMode } from "./context/ThemeModeContext";
import { AuthProvider } from "./context/AuthContext";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import LabsPage from "./pages/LabsPage";
import RecordsPage from "./pages/RecordsPage";
import WearablesPage from "./pages/WearablesPage";
import ProgressPage from "./pages/ProgressPage";
import AIHealthCopilot from "./pages/AIHealthCopilot";

function ThemedRoutes() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => getTheme(mode), [mode]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/labs" element={<LabsPage />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/wearables" element={<WearablesPage />} />
              <Route path="/ai-copilot" element={<AIHealthCopilot />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default function App() {
  return <ThemedRoutes />;
}
