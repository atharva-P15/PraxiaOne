import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  headers: { "Content-Type": "application/json" },
});

export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    localStorage.setItem("praxia_token", token);
  } else {
    delete api.defaults.headers.common.Authorization;
    localStorage.removeItem("praxia_token");
  }
}

export function loadStoredToken() {
  const t = localStorage.getItem("praxia_token");
  if (t) setAuthToken(t);
}

export default api;
