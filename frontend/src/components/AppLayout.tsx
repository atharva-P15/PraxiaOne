import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ScienceIcon from "@mui/icons-material/Science";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import WatchIcon from "@mui/icons-material/Watch";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import LogoutIcon from "@mui/icons-material/Logout";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import { useAuth } from "../context/AuthContext";
import { useThemeMode } from "../context/ThemeModeContext";
import PraxiaLogo from "./PraxiaLogo";

const drawerWidth = 280;

const nav = [
  { to: "/", label: "Dashboard", icon: <DashboardIcon /> },
  { to: "/labs", label: "Lab Results", icon: <ScienceIcon /> },
  { to: "/records", label: "Clinical Records", icon: <FolderSharedIcon /> },
  { to: "/progress", label: "Progress", icon: <ShowChartIcon /> },
  { to: "/wearables", label: "Wearables", icon: <WatchIcon /> },
  { to: "/ai-copilot", label: "AI Health Copilot", icon: <SmartToyIcon /> },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isSm = useMediaQuery(theme.breakpoints.down("md"));
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const isDark = mode === "dark";

  const drawer = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: isDark
          ? "linear-gradient(180deg, rgba(28,31,38,0.98) 0%, rgba(18,20,26,0.98) 100%)"
          : theme.palette.gradient.card,
      }}
    >
      <Toolbar
        sx={{
          px: 2,
          py: 2,
          alignItems: "flex-start",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        <Box sx={{ width: "100%" }}>
          <PraxiaLogo variant="sidebar" showTagline={false} />
        </Box>
      </Toolbar>
      <Divider sx={{ borderColor: isDark ? "rgba(94,234,212,0.12)" : undefined }} />
      <List sx={{ flex: 1, pt: 1.5, px: 1 }}>
        {nav.map((item) => (
          <ListItemButton
            key={item.to}
            component={Link}
            to={item.to}
            selected={pathname === item.to}
            onClick={() => isSm && setMobileOpen(false)}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              "&.Mui-selected": {
                background: isDark
                  ? "linear-gradient(90deg, rgba(45,212,191,0.18) 0%, rgba(167,139,250,0.12) 100%)"
                  : "linear-gradient(90deg, rgba(2,132,199,0.14) 0%, rgba(20,184,166,0.12) 100%)",
                borderLeft: `3px solid ${theme.palette.primary.main}`,
              },
              "&:hover": {
                transform: "translateX(4px)",
                transition: "transform 0.2s ease",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 42, color: "primary.main" }}>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              primaryTypographyProps={{ fontWeight: pathname === item.to ? 700 : 600 }}
            />
          </ListItemButton>
        ))}
      </List>
      <Divider sx={{ borderColor: isDark ? "rgba(94,234,212,0.12)" : undefined }} />
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          {user?.name}
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary">
          {user?.email}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: (t) => t.zIndex.drawer + 1,
          color: isDark ? "#e2e8f0" : "#0f172a",
          background: theme.palette.gradient.header,
          borderBottom: `1px solid ${isDark ? "rgba(94,234,212,0.12)" : "rgba(2,132,199,0.12)"}`,
        }}
      >
        <Toolbar sx={{ gap: 2, minHeight: { xs: 56, md: 64 } }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(true)}
            sx={{
              mr: 0,
              display: { md: "none" },
              color: isDark ? "primary.light" : "primary.dark",
            }}
          >
            <MenuIcon />
          </IconButton>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexGrow: 1,
              gap: 2,
              minWidth: 0,
            }}
          >
            <Box sx={{ display: { xs: "none", sm: "block" }, minWidth: 0 }}>
              <PraxiaLogo variant="header" showTagline={false} />
            </Box>
            <Typography
              variant="body2"
              sx={{
                display: { xs: "block", sm: "none" },
                fontWeight: 800,
                background: isDark
                  ? "linear-gradient(120deg, #5eead4, #a78bfa)"
                  : "linear-gradient(120deg, #0369a1, #0d9488)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              PraxiaOne
            </Typography>
          </Box>
          <IconButton
            onClick={toggle}
            aria-label="toggle theme"
            sx={{
              color: isDark ? "primary.light" : "primary.dark",
              "&:hover": {
                boxShadow: isDark ? "0 0 20px rgba(94,234,212,0.35)" : undefined,
              },
            }}
          >
            {isDark ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
          <IconButton
            onClick={() => {
              logout();
              navigate("/login");
            }}
            sx={{ color: isDark ? "primary.light" : "primary.dark" }}
          >
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              borderRight: `1px solid ${isDark ? "rgba(94,234,212,0.1)" : "rgba(2,132,199,0.1)"}`,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: { xs: 7, sm: 8 },
          minHeight: "100vh",
          background: isDark ? "#121418" : "#f4f7fb",
          backgroundImage: theme.palette.gradient.mesh,
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
