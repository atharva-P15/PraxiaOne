import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  TextField,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  created_at?: string;
};

export default function AIHealthCopilot() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, scrollToBottom]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingHistory(true);
      setError(null);
      try {
        const { data } = await api.get<ChatMessage[]>("/ai/copilot/messages");
        if (!cancelled) setMessages(data || []);
      } catch {
        if (!cancelled) setError("Could not load conversation history.");
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    setMessages((m) => [...m, { role: "user", content: text }]);
    setLoading(true);
    try {
      const { data } = await api.post<{ reply: string }>("/ai/copilot", { message: text });
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch {
      setError("The assistant could not respond. Check your connection and API configuration.");
      setMessages((m) => m.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  return (
    <Stack spacing={3} sx={{ height: "calc(100vh - 120px)", minHeight: 480, maxWidth: 960, mx: "auto" }}>
      <PageHeader
        title="AI Health Copilot"
        subtitle="Ask questions grounded in your labs, vitals, records, and prior AI insights. Educational guidance only — not a diagnosis."
        icon={<SmartToyIcon fontSize="large" />}
        accentColor={theme.palette.secondary.main}
      />

      <Card
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          borderRadius: 3,
          overflow: "hidden",
          border: `1px solid ${alpha(theme.palette.primary.main, isDark ? 0.2 : 0.15)}`,
        }}
      >
        <CardContent
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            p: 0,
            minHeight: 0,
            "&:last-child": { pb: 0 },
          }}
        >
          <Box
            sx={{
              flex: 1,
              overflowY: "auto",
              p: 2,
              background: isDark
                ? alpha("#0f172a", 0.35)
                : alpha("#ffffff", 0.6),
            }}
          >
            {loadingHistory ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
                <CircularProgress size={36} />
              </Box>
            ) : messages.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                Start a conversation — for example: “Summarize my recent glucose trend” or “What should I ask my doctor
                about my labs?”
              </Typography>
            ) : (
              <Stack spacing={2}>
                {messages.map((msg, i) => (
                  <Box
                    key={`${msg.role}-${i}-${msg.created_at ?? ""}`}
                    sx={{
                      display: "flex",
                      justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                    }}
                  >
                    <Box
                      sx={{
                        maxWidth: "85%",
                        px: 2,
                        py: 1.5,
                        borderRadius: 2,
                        typography: "body2",
                        lineHeight: 1.65,
                        whiteSpace: "pre-wrap",
                        background:
                          msg.role === "user"
                            ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.95)} 0%, ${alpha(
                                theme.palette.secondary.main,
                                0.85
                              )} 100%)`
                            : isDark
                              ? alpha("#1e293b", 0.95)
                              : alpha("#f8fafc", 0.98),
                        color: msg.role === "user" ? "#ffffff" : "text.primary",
                        border:
                          msg.role === "assistant"
                            ? `1px solid ${alpha(theme.palette.primary.main, 0.15)}`
                            : "none",
                        boxShadow:
                          msg.role === "assistant" && isDark
                            ? "0 0 24px rgba(45, 212, 191, 0.08)"
                            : undefined,
                      }}
                    >
                      {msg.content}
                    </Box>
                  </Box>
                ))}
                {loading && (
                  <Box sx={{ display: "flex", justifyContent: "flex-start", alignItems: "center", gap: 1.5, pl: 1 }}>
                    <CircularProgress size={22} thickness={5} />
                    <Typography variant="body2" color="text.secondary" fontWeight={600}>
                      AI is analyzing your health data...
                    </Typography>
                  </Box>
                )}
                <div ref={bottomRef} />
              </Stack>
            )}
            {error && (
              <Typography color="error" variant="body2" sx={{ mt: 2 }}>
                {error}
              </Typography>
            )}
          </Box>

          <Box
            sx={{
              p: 2,
              borderTop: `1px solid ${alpha(theme.palette.divider, 0.9)}`,
              background: theme.palette.background.paper,
            }}
          >
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "flex-end" }}>
              <TextField
                fullWidth
                multiline
                maxRows={4}
                placeholder="Ask about your health data..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                disabled={loading}
                sx={{
                  "& .MuiOutlinedInput-root": { borderRadius: 2 },
                }}
              />
              <Button
                variant="contained"
                endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
                onClick={() => void send()}
                disabled={loading || !input.trim()}
                sx={{ minWidth: { sm: 140 }, py: 1.25 }}
              >
                Send
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
