"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import TimerRoundedIcon from "@mui/icons-material/TimerRounded";
import { useWorryApp } from "@/components/WorryProvider";
import { formatCountdownMMSS, formatTime12h } from "@/lib/time";
import {
  getTimerServerSnapshot,
  getTimerSnapshot,
  subscribeTimerStore,
  writeTimerState,
  type TimerStatus,
} from "@/lib/timerStore";
import type { Worry } from "@/lib/types";

type FilterTab = "all" | "pending" | "completed";

export default function WorryPeriodView() {
  const {
    worries,
    pendingCount,
    completedCount,
    settings,
    loading,
    addWorry,
    toggleWorry,
    editWorry,
    removeWorry,
  } = useWorryApp();

  const configuredSeconds = settings.worry_duration_minutes * 60;

  const storedTimer = React.useSyncExternalStore(
    subscribeTimerStore,
    getTimerSnapshot,
    getTimerServerSnapshot
  );

  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const [filter, setFilter] = React.useState<FilterTab>("all");
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [editingText, setEditingText] = React.useState("");
  const [busyId, setBusyId] = React.useState<number | null>(null);

  const [quickAddOpen, setQuickAddOpen] = React.useState(false);
  const [quickAddText, setQuickAddText] = React.useState("");
  const [quickAddBusy, setQuickAddBusy] = React.useState(false);

  // Tick once per second only while a session timer is actively running
  const isStoredRunning = storedTimer?.status === "running";
  React.useEffect(() => {
    if (!isStoredRunning) return;
    const immediate = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, [isStoredRunning]);

  const sessionTotalSeconds =
    storedTimer && storedTimer.status !== "idle"
      ? storedTimer.durationSeconds
      : configuredSeconds;

  const remainingSeconds = React.useMemo(() => {
    if (!storedTimer || storedTimer.status === "idle") {
      return configuredSeconds;
    }
    if (storedTimer.status === "running" && storedTimer.endAt) {
      if (nowMs === null) {
        return storedTimer.remainingSeconds;
      }
      return Math.max(0, Math.ceil((storedTimer.endAt - nowMs) / 1000));
    }
    if (storedTimer.status === "completed") {
      return 0;
    }
    return storedTimer.remainingSeconds;
  }, [storedTimer, configuredSeconds, nowMs]);

  const timerStatus: TimerStatus = React.useMemo(() => {
    if (!storedTimer) return "idle";
    if (storedTimer.status === "running" && remainingSeconds <= 0) {
      return "completed";
    }
    return storedTimer.status;
  }, [storedTimer, remainingSeconds]);

  const startOrResumeTimer = () => {
    const baseSeconds =
      timerStatus === "idle" || timerStatus === "completed"
        ? configuredSeconds
        : remainingSeconds;
    const total =
      timerStatus === "idle" || timerStatus === "completed"
        ? configuredSeconds
        : sessionTotalSeconds;
    const now = Date.now();
    setNowMs(now);
    writeTimerState({
      status: "running",
      durationSeconds: total,
      remainingSeconds: baseSeconds,
      endAt: now + baseSeconds * 1000,
    });
  };

  const pauseTimer = () => {
    writeTimerState({
      status: "paused",
      durationSeconds: sessionTotalSeconds,
      remainingSeconds,
      endAt: null,
    });
  };

  const resetTimer = () => {
    writeTimerState(null);
  };

  const extendFiveMinutes = () => {
    const extra = 5 * 60;
    const now = Date.now();
    setNowMs(now);
    writeTimerState({
      status: "running",
      durationSeconds: sessionTotalSeconds + extra,
      remainingSeconds: extra,
      endAt: now + extra * 1000,
    });
  };

  const progressPercent =
    sessionTotalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((sessionTotalSeconds - remainingSeconds) / sessionTotalSeconds) *
              100
          )
        )
      : 0;

  const filteredWorries = React.useMemo(() => {
    if (filter === "pending")
      return worries.filter((w) => w.status === "pending");
    if (filter === "completed")
      return worries.filter((w) => w.status === "completed");
    return worries;
  }, [worries, filter]);

  const handleToggle = async (worry: Worry) => {
    setBusyId(worry.id);
    try {
      await toggleWorry(worry);
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (worry: Worry) => {
    setEditingId(worry.id);
    setEditingText(worry.content);
  };

  const saveEdit = async (id: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setBusyId(id);
    try {
      await editWorry(id, trimmed);
      setEditingId(null);
      setEditingText("");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      await removeWorry(id);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = quickAddText.trim();
    if (!trimmed) return;
    setQuickAddBusy(true);
    try {
      await addWorry(trimmed);
      setQuickAddText("");
      setQuickAddOpen(false);
    } finally {
      setQuickAddBusy(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      {/* Worry Period Timer Card */}
      <Card
        sx={{
          border: "1px solid #DFB7C2",
          background:
            timerStatus === "running"
              ? "linear-gradient(180deg, #FFFFFF 0%, #FDF5F7 100%)"
              : "#FFFFFF",
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 3.5 } }}>
          <Stack spacing={2}>
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <TimerRoundedIcon color="primary" />
                <Typography variant="h6">Worry Period Timer</Typography>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Chip
                  size="small"
                  label={`${formatTime12h(settings.worry_time)} · ${settings.worry_duration_minutes} min`}
                  sx={{ bgcolor: "#F6E5E9", color: "#520E20" }}
                />
                <IconButton
                  component={Link}
                  href="/settings"
                  size="small"
                  aria-label="Timer settings"
                  color="primary"
                >
                  <SettingsRoundedIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Stack>

            <Box sx={{ textAlign: "center", py: 1 }}>
              <Typography
                variant="h2"
                component="div"
                sx={{
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  color: "primary.main",
                  fontSize: { xs: "3rem", sm: "3.75rem" },
                  lineHeight: 1.1,
                }}
              >
                {formatCountdownMMSS(remainingSeconds)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {timerStatus === "idle" &&
                  `Ready for a ${settings.worry_duration_minutes}-minute session`}
                {timerStatus === "running" &&
                  "Timer running — work through your worry list at a calm pace"}
                {timerStatus === "paused" && "Timer paused"}
                {timerStatus === "completed" &&
                  "Time’s up — great job containing your worries to this session"}
              </Typography>
            </Box>

            <LinearProgress
              variant="determinate"
              value={progressPercent}
              sx={{
                height: 8,
                borderRadius: 999,
                bgcolor: "#F3E4E8",
                "& .MuiLinearProgress-bar": {
                  borderRadius: 999,
                },
              }}
            />

            {timerStatus === "completed" && (
              <Alert
                severity="success"
                sx={{ borderRadius: 3 }}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={extendFiveMinutes}
                  >
                    +5 min
                  </Button>
                }
              >
                Your {settings.worry_duration_minutes}-minute Worry Period is
                complete. Any remaining worries can wait until tomorrow.
              </Alert>
            )}

            <Stack
              direction="row"
              spacing={1.5}
              useFlexGap
              sx={{ justifyContent: "center", flexWrap: "wrap" }}
            >
              {timerStatus === "running" ? (
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  startIcon={<PauseRoundedIcon />}
                  onClick={pauseTimer}
                >
                  Pause Timer
                </Button>
              ) : (
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  startIcon={<PlayArrowRoundedIcon />}
                  onClick={startOrResumeTimer}
                >
                  {timerStatus === "paused"
                    ? "Resume Timer"
                    : timerStatus === "completed"
                      ? "Start New Period"
                      : "Start Worry Period"}
                </Button>
              )}

              {timerStatus !== "idle" && (
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<ReplayRoundedIcon />}
                  onClick={resetTimer}
                >
                  Reset
                </Button>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Worry List Card */}
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                alignItems: { xs: "stretch", sm: "center" },
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="h6">Your Worry List</Typography>
                <Typography variant="body2" color="text.secondary">
                  Check off items as you problem-solve, plan, or let them go.
                </Typography>
              </Box>

              <Button
                variant="outlined"
                color="primary"
                startIcon={<AddRoundedIcon />}
                onClick={() => setQuickAddOpen(true)}
                sx={{ alignSelf: { xs: "flex-start", sm: "auto" } }}
              >
                Add Worry
              </Button>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: "wrap" }}
            >
              <Chip
                label={`All (${worries.length})`}
                clickable
                onClick={() => setFilter("all")}
                color={filter === "all" ? "primary" : "default"}
                variant={filter === "all" ? "filled" : "outlined"}
              />
              <Chip
                label={`To Work On (${pendingCount})`}
                clickable
                onClick={() => setFilter("pending")}
                color={filter === "pending" ? "primary" : "default"}
                variant={filter === "pending" ? "filled" : "outlined"}
              />
              <Chip
                label={`Completed (${completedCount})`}
                clickable
                onClick={() => setFilter("completed")}
                color={filter === "completed" ? "primary" : "default"}
                variant={filter === "completed" ? "filled" : "outlined"}
              />
            </Stack>

            <Divider />

            {loading ? (
              <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={64} />
                <Skeleton variant="rounded" height={64} />
                <Skeleton variant="rounded" height={64} />
              </Stack>
            ) : filteredWorries.length === 0 ? (
              <Box
                sx={{
                  py: 4,
                  px: 2,
                  textAlign: "center",
                  bgcolor: "#FAF6F7",
                  borderRadius: 3,
                  border: "1px dashed #DFB7C2",
                }}
              >
                <Typography variant="body1" gutterBottom sx={{ fontWeight: 500 }}>
                  {filter === "completed"
                    ? "No completed worries yet"
                    : filter === "pending"
                      ? "No pending worries — all caught up!"
                      : "Your worry list is empty"}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  When worries come up during the day, use “Log Worry” to
                  postpone them here.
                </Typography>
                <Button
                  component={Link}
                  href="/capture"
                  variant="contained"
                  color="primary"
                >
                  Log a Worry
                </Button>
              </Box>
            ) : (
              <Stack spacing={1.25}>
                {filteredWorries.map((worry) => {
                  const isCompleted = worry.status === "completed";
                  const isEditing = editingId === worry.id;
                  const isBusy = busyId === worry.id;

                  return (
                    <Box
                      key={worry.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 3,
                        border: "1px solid",
                        borderColor: isCompleted ? "#EFE3E6" : "#E5CDD3",
                        bgcolor: isCompleted ? "#FAF6F7" : "#FFFFFF",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 1,
                      }}
                    >
                      <Checkbox
                        checked={isCompleted}
                        disabled={isBusy}
                        onChange={() => void handleToggle(worry)}
                        color="primary"
                        slotProps={{
                          input: {
                            "aria-label": `Mark "${worry.content}" as ${isCompleted ? "pending" : "completed"}`,
                          },
                        }}
                        sx={{ mt: -0.5 }}
                      />

                      <Box sx={{ flexGrow: 1, minWidth: 0, pt: 0.25 }}>
                        {isEditing ? (
                          <Stack spacing={1}>
                            <TextField
                              fullWidth
                              multiline
                              minRows={2}
                              size="small"
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              autoFocus
                            />
                            <Stack direction="row" spacing={1}>
                              <Button
                                size="small"
                                variant="contained"
                                startIcon={<CheckRoundedIcon />}
                                disabled={isBusy || !editingText.trim()}
                                onClick={() => void saveEdit(worry.id)}
                              >
                                Save
                              </Button>
                              <Button
                                size="small"
                                color="inherit"
                                startIcon={<CloseRoundedIcon />}
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </Stack>
                          </Stack>
                        ) : (
                          <>
                            <Typography
                              variant="body1"
                              sx={{
                                textDecoration: isCompleted
                                  ? "line-through"
                                  : "none",
                                color: isCompleted
                                  ? "text.secondary"
                                  : "text.primary",
                                wordBreak: "break-word",
                              }}
                            >
                              {worry.content}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Added{" "}
                              {new Date(worry.created_at).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                              {isCompleted && worry.completed_at
                                ? ` · Completed ${new Date(
                                    worry.completed_at
                                  ).toLocaleTimeString([], {
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}`
                                : ""}
                            </Typography>
                          </>
                        )}
                      </Box>

                      {!isEditing && (
                        <Stack direction="row" spacing={0.25}>
                          <IconButton
                            size="small"
                            aria-label="Edit worry"
                            disabled={isBusy}
                            onClick={() => startEditing(worry)}
                          >
                            <EditRoundedIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            aria-label="Delete worry"
                            disabled={isBusy}
                            onClick={() => void handleDelete(worry.id)}
                            color="error"
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Quick Add Dialog */}
      <Dialog
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box component="form" onSubmit={handleQuickAdd}>
          <DialogTitle>Add a worry to this list</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              multiline
              minRows={3}
              margin="dense"
              label="What is the worry?"
              value={quickAddText}
              onChange={(e) => setQuickAddText(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setQuickAddOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={quickAddBusy || !quickAddText.trim()}
            >
              {quickAddBusy ? "Adding..." : "Add Worry"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
