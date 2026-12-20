"use client";

import * as React from "react";
import Link from "next/link";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import TimerRoundedIcon from "@mui/icons-material/TimerRounded";
import { useWorryApp } from "@/components/WorryProvider";
import {
  formatCountdownMMSS,
  formatScheduledDateLabel,
  formatTime12h,
} from "@/lib/time";
import {
  getLocalTodayKey,
  getTimerServerSnapshot,
  getTimerSnapshot,
  startNewWorryPeriodTimer,
  subscribeTimerStore,
  writeTimerState,
  type TimerStatus,
} from "@/lib/timerStore";
import type { Worry } from "@/lib/types";

const ENCOURAGEMENT_MESSAGES_WITH_PROGRESS = [
  "Way to go! Putting boundaries around worry time takes real practice.",
  "Nice work—anything still on your list can wait safely until tomorrow.",
  "Solid effort today. Every Worry Period teaches your brain it doesn’t need to panic right now.",
  "Well done! Breaking big worries into concrete steps makes tomorrow feel much lighter.",
  "Great job showing up. You gave these thoughts their scheduled space—now go enjoy the rest of your day.",
  "Progress over perfection. Building a steady Worry Period habit is how anxiety loses its grip.",
  "You handled today’s session well—close the list and let your mind take a breather.",
] as const;

const ENCOURAGEMENT_MESSAGES_QUIET = [
  "Way to go! Showing up—even on a quiet day—builds the habit of keeping worries in their place.",
  "Nice work checking in. Any worries left waiting can safely sit until tomorrow’s Worry Period.",
  "Great job honoring your Worry Time boundary today. You’re free to step away and focus on your day.",
  "Consistency matters more than checking boxes. Giving yourself this calm check-in is real CBT progress.",
] as const;

function pickDailyIndex(dateKey: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

function buildPeriodSummary(
  resolvedCount: number,
  brokenDownCount: number,
  dateKey: string
): { headline: string; encouragement: string } {
  const resolvedLabel =
    resolvedCount === 1 ? "1 worry" : `${resolvedCount} worries`;
  const brokenLabel =
    brokenDownCount === 1 ? "1 worry" : `${brokenDownCount} worries`;

  if (resolvedCount > 0 && brokenDownCount > 0) {
    return {
      headline: `You resolved ${resolvedLabel} and broke down ${brokenDownCount} into smaller steps!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  if (resolvedCount > 0) {
    return {
      headline: `You resolved ${resolvedLabel} today!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  if (brokenDownCount > 0) {
    return {
      headline: `You broke down ${brokenLabel} into smaller steps today!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  return {
    headline: "You completed today’s Worry Period!",
    encouragement:
      ENCOURAGEMENT_MESSAGES_QUIET[
        pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_QUIET.length)
      ],
  };
}

export default function WorryPeriodView() {
  const {
    worries,
    pendingWorries,
    upcomingWorries,
    completedTodayWorries,
    pendingCount,
    upcomingCount,
    completedTodayCount,
    settings,
    loading,
    schedule,
    addWorry,
    toggleWorry,
    removeWorry,
  } = useWorryApp();

  const configuredSeconds = settings.worry_duration_minutes * 60;

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      startNewWorryPeriodTimer(settings.worry_duration_minutes);
      window.history.replaceState({}, "", "/worry-period");
    }
  }, [settings.worry_duration_minutes]);

  const rawStoredTimer = React.useSyncExternalStore(
    subscribeTimerStore,
    getTimerSnapshot,
    getTimerServerSnapshot
  );

  // Reset yesterday's timer automatically when the local day changes
  const isStaleDayTimer = Boolean(
    rawStoredTimer &&
      schedule.todayKey &&
      rawStoredTimer.dateKey !== schedule.todayKey
  );

  React.useEffect(() => {
    if (isStaleDayTimer) {
      writeTimerState(null);
    }
  }, [isStaleDayTimer]);

  const storedTimer = isStaleDayTimer ? null : rawStoredTimer;

  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [confirmCompleteWorry, setConfirmCompleteWorry] =
    React.useState<Worry | null>(null);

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
    const isFreshSession =
      timerStatus === "idle" || timerStatus === "completed";
    const baseSeconds = isFreshSession ? configuredSeconds : remainingSeconds;
    const total = isFreshSession ? configuredSeconds : sessionTotalSeconds;
    const now = Date.now();
    const startedAt = isFreshSession ? now : storedTimer?.startedAt ?? now;
    setNowMs(now);
    writeTimerState({
      status: "running",
      durationSeconds: total,
      remainingSeconds: baseSeconds,
      endAt: now + baseSeconds * 1000,
      startedAt,
      dateKey: schedule.todayKey || getLocalTodayKey(),
    });
  };

  const pauseTimer = () => {
    writeTimerState({
      status: "paused",
      durationSeconds: sessionTotalSeconds,
      remainingSeconds,
      endAt: null,
      startedAt: storedTimer?.startedAt ?? Date.now(),
      dateKey: schedule.todayKey || getLocalTodayKey(),
    });
  };

  const resetTimer = () => {
    writeTimerState(null);
  };

  const finishPeriod = () => {
    const now = Date.now();
    setNowMs(now);
    writeTimerState({
      status: "completed",
      durationSeconds: sessionTotalSeconds,
      remainingSeconds: 0,
      endAt: null,
      startedAt: storedTimer?.startedAt ?? now,
      dateKey: schedule.todayKey || getLocalTodayKey(),
    });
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
      startedAt: storedTimer?.startedAt ?? now,
      dateKey: schedule.todayKey || getLocalTodayKey(),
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

  const executeToggle = async (worry: Worry) => {
    setBusyId(worry.id);
    try {
      await toggleWorry(worry);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = (worry: Worry) => {
    if (worry.status === "pending" && worry.sub_worry_counts.pending > 0) {
      setConfirmCompleteWorry(worry);
      return;
    }
    void executeToggle(worry);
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

  const { priorityPendingWorries, inProgressParentWorries } = React.useMemo(() => {
    const priority: Worry[] = [];
    const inProgress: Worry[] = [];
    for (const worry of pendingWorries) {
      if (worry.sub_worry_counts.total > 0) {
        inProgress.push(worry);
      } else {
        priority.push(worry);
      }
    }
    return {
      priorityPendingWorries: priority,
      inProgressParentWorries: inProgress,
    };
  }, [pendingWorries]);

  const upcomingGroups = React.useMemo(() => {
    const groups = new Map<
      string,
      { dateKey: string; label: string; items: Worry[] }
    >();

    for (const worry of upcomingWorries) {
      const dateKey = worry.scheduled_for ?? "unscheduled";
      let existing = groups.get(dateKey);
      if (!existing) {
        existing = {
          dateKey,
          label: formatScheduledDateLabel(dateKey, schedule.todayKey),
          items: [],
        };
        groups.set(dateKey, existing);
      }
      existing.items.push(worry);
    }

    return Array.from(groups.values());
  }, [upcomingWorries, schedule.todayKey]);

  const sessionStartedAt = storedTimer?.startedAt ?? null;

  const sessionResolvedCount = React.useMemo(() => {
    if (sessionStartedAt === null) return 0;
    let count = 0;
    for (const worry of completedTodayWorries) {
      const stamp = new Date(worry.completed_at ?? worry.updated_at).getTime();
      if (!Number.isNaN(stamp) && stamp >= sessionStartedAt) {
        count += 1;
      }
    }
    return count;
  }, [completedTodayWorries, sessionStartedAt]);

  const sessionBrokenDownCount = React.useMemo(() => {
    if (sessionStartedAt === null) return 0;
    const parentIds = new Set<number>();
    for (const worry of worries) {
      if (worry.parent_id === null) continue;
      const created = new Date(worry.created_at).getTime();
      if (!Number.isNaN(created) && created >= sessionStartedAt) {
        parentIds.add(worry.parent_id);
      }
    }
    return parentIds.size;
  }, [worries, sessionStartedAt]);

  const periodFeedback = React.useMemo(
    () =>
      buildPeriodSummary(
        sessionResolvedCount,
        sessionBrokenDownCount,
        schedule.todayKey || "today"
      ),
    [sessionResolvedCount, sessionBrokenDownCount, schedule.todayKey]
  );

  const renderActiveRow = (worry: Worry) => {
    const isBusy = busyId === worry.id;
    const isInProgressParent = worry.sub_worry_counts.total > 0;

    return (
      <Box
        key={worry.id}
        sx={{
          p: 1.5,
          borderRadius: "12px",
          border: "1px solid",
          borderColor: isInProgressParent ? "#E3D6DA" : "#E5CDD3",
          bgcolor: isInProgressParent ? "#F6F0F2" : "#FFFFFF",
          display: "flex",
          alignItems: "flex-start",
          gap: 1,
          transition: "border-color 0.15s ease, background-color 0.15s ease",
          "&:hover": {
            borderColor: "#C58997",
            bgcolor: isInProgressParent ? "#F1E9EC" : "#FFFDFD",
          },
        }}
      >
        <Checkbox
          checked={false}
          disabled={isBusy}
          onChange={() => void handleToggle(worry)}
          color="primary"
          slotProps={{
            input: {
              "aria-label": `Mark "${worry.content}" as resolved`,
            },
          }}
          sx={{ mt: -0.5 }}
        />

        <Box
          component={Link}
          href={`/worries/${worry.id}`}
          sx={{
            flexGrow: 1,
            minWidth: 0,
            pt: 0.25,
            textDecoration: "none",
            color: "inherit",
            display: "block",
          }}
        >
          {worry.parent && (
            <Stack
              direction="row"
              spacing={0.5}
              sx={{ alignItems: "center", mb: 0.35, color: "primary.main" }}
            >
              <SubdirectoryArrowRightRoundedIcon sx={{ fontSize: 15 }} />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                From: {worry.parent.content}
              </Typography>
            </Stack>
          )}

          <Typography variant="body1" sx={{ wordBreak: "break-word" }}>
            {worry.content}
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ mt: 0.6, flexWrap: "wrap", alignItems: "center" }}
          >
            <Typography variant="caption" color="text.secondary">
              Added{" "}
              {new Date(worry.created_at).toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </Typography>

            {worry.sub_worry_counts.total > 0 && (
              <>
                <Chip
                  size="small"
                  label="In progress"
                  sx={{
                    height: 20,
                    fontSize: "0.7rem",
                    bgcolor: "#EADCE0",
                    color: "#520E20",
                    fontWeight: 600,
                  }}
                />
                <Chip
                  size="small"
                  icon={<AccountTreeRoundedIcon sx={{ fontSize: 13 }} />}
                  label={`${worry.sub_worry_counts.completed}/${worry.sub_worry_counts.total} steps`}
                  variant="outlined"
                  sx={{ height: 20, fontSize: "0.7rem" }}
                />
              </>
            )}
          </Stack>
        </Box>

        <IconButton
          component={Link}
          href={`/worries/${worry.id}`}
          size="small"
          aria-label={`Open details for "${worry.content}"`}
          sx={{ color: "text.secondary", alignSelf: "center" }}
        >
          <ChevronRightRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
    );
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
                  "Session complete — great job containing your worries to this period"}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <LinearProgress
                variant="determinate"
                value={progressPercent}
                sx={{
                  flex: 1,
                  height: 8,
                  borderRadius: 999,
                  bgcolor: "#F3E4E8",
                  "& .MuiLinearProgress-bar": {
                    borderRadius: 999,
                  },
                }}
              />
              {timerStatus !== "idle" && (
                <Tooltip title="Reset timer">
                  <IconButton
                    size="small"
                    color="primary"
                    aria-label="Reset timer"
                    onClick={resetTimer}
                    sx={{ flexShrink: 0 }}
                  >
                    <ReplayRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>

            {timerStatus === "completed" && (
              <Alert
                severity="success"
                sx={{ borderRadius: "12px", alignItems: "flex-start" }}
                action={
                  <Button
                    variant="outlined"
                    color="success"
                    size="small"
                    onClick={extendFiveMinutes}
                    sx={{
                      flexShrink: 0,
                      minHeight: 36,
                      px: 1.75,
                      whiteSpace: "nowrap",
                      bgcolor: "rgba(255, 255, 255, 0.72)",
                      borderColor: "rgba(46, 111, 64, 0.45)",
                      "&:hover": {
                        bgcolor: "#FFFFFF",
                        borderColor: "success.main",
                      },
                    }}
                  >
                    +5 min
                  </Button>
                }
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {periodFeedback.headline}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.25 }}>
                  {periodFeedback.encouragement}
                </Typography>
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

              {(timerStatus === "running" || timerStatus === "paused") && (
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<CheckRoundedIcon />}
                  onClick={finishPeriod}
                >
                  Finish Period
                </Button>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Active Worry List Card */}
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
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <Typography variant="h6">To Work On</Typography>
                  <Chip
                    size="small"
                    label={pendingCount}
                    sx={{ bgcolor: "#F6E5E9", color: "#520E20" }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Check off simple items, or tap a worry to break it down and
                  schedule steps.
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

            <Divider />

            {loading ? (
              <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={64} />
                <Skeleton variant="rounded" height={64} />
              </Stack>
            ) : pendingWorries.length === 0 ? (
              <Box
                sx={{
                  py: 4,
                  px: 2,
                  textAlign: "center",
                  bgcolor: "#FAF6F7",
                  borderRadius: "12px",
                  border: "1px dashed #DFB7C2",
                }}
              >
                <Typography variant="body1" gutterBottom sx={{ fontWeight: 500 }}>
                  {completedTodayCount > 0
                    ? "All caught up for today!"
                    : "Your active worry list is empty"}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  When worries come up during the day, postpone them from the
                  Tracker tab so you can review them here.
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
                {priorityPendingWorries.map((worry) => renderActiveRow(worry))}

                {inProgressParentWorries.length > 0 && (
                  <>
                    {priorityPendingWorries.length > 0 && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontWeight: 600, pt: 0.75 }}
                      >
                        In progress · broken into sub-worries
                      </Typography>
                    )}
                    {inProgressParentWorries.map((worry) =>
                      renderActiveRow(worry)
                    )}
                  </>
                )}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Quiet Secondary Section: Scheduled for Upcoming Worry Periods */}
      {!loading && upcomingCount > 0 && (
        <Accordion
          defaultExpanded={false}
          disableGutters
          elevation={0}
          sx={{
            bgcolor: "#F5EFF1",
            border: "1px solid #EAE0E3",
            borderRadius: "16px !important",
            "&::before": { display: "none" },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon sx={{ color: "text.secondary" }} />}
            sx={{ px: 2.5, py: 0.5 }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <EventRoundedIcon
                fontSize="small"
                sx={{ color: "text.secondary" }}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Scheduled for upcoming periods ({upcomingCount})
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            <Stack spacing={1}>
              {upcomingGroups.map((group) => (
                <Accordion
                  key={group.dateKey}
                  defaultExpanded={false}
                  disableGutters
                  elevation={0}
                  sx={{
                    bgcolor: "#FFFFFF",
                    border: "1px solid #EAE0E3",
                    borderRadius: "12px !important",
                    overflow: "hidden",
                    "&::before": { display: "none" },
                  }}
                >
                  <AccordionSummary
                    expandIcon={
                      <ExpandMoreRoundedIcon
                        fontSize="small"
                        sx={{ color: "text.secondary" }}
                      />
                    }
                    sx={{ px: 2, py: 0.25 }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {group.label} ({group.items.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 1.5, pt: 0, pb: 1.5 }}>
                    <Stack spacing={1}>
                      {group.items.map((worry) => renderActiveRow(worry))}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Quiet Secondary Section: Resolved Today */}
      {!loading && completedTodayCount > 0 && (
        <Accordion
          defaultExpanded={false}
          disableGutters
          elevation={0}
          sx={{
            bgcolor: "#F5EFF1",
            border: "1px solid #EAE0E3",
            borderRadius: "16px !important",
            "&::before": { display: "none" },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon sx={{ color: "text.secondary" }} />}
            sx={{ px: 2.5, py: 0.5 }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <CheckCircleOutlineRoundedIcon
                fontSize="small"
                sx={{ color: "text.secondary" }}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Resolved today ({completedTodayCount})
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2.5, pt: 0, pb: 2 }}>
            <Stack spacing={1}>
              {completedTodayWorries.map((worry) => {
                const isBusy = busyId === worry.id;
                return (
                  <Box
                    key={worry.id}
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: "12px",
                      bgcolor: "rgba(255,255,255,0.7)",
                      border: "1px solid #EAE0E3",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked
                      disabled={isBusy}
                      onChange={() => void handleToggle(worry)}
                      color="primary"
                      slotProps={{
                        input: {
                          "aria-label": `Reopen "${worry.content}"`,
                        },
                      }}
                    />
                    <Box
                      component={Link}
                      href={`/worries/${worry.id}`}
                      sx={{
                        flexGrow: 1,
                        minWidth: 0,
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      {worry.parent && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block" }}
                        >
                          ↳ From: {worry.parent.content}
                        </Typography>
                      )}
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          textDecoration: "line-through",
                          wordBreak: "break-word",
                        }}
                      >
                        {worry.content}
                      </Typography>
                      {worry.completed_at && (
                        <Typography variant="caption" color="text.secondary">
                          Resolved at{" "}
                          {new Date(worry.completed_at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </Typography>
                      )}
                    </Box>
                    <Tooltip
                      title={
                        worry.sub_worry_counts.total > 0
                          ? "Worries with sub-worries can’t be deleted"
                          : "Delete"
                      }
                    >
                      <span>
                        <IconButton
                          size="small"
                          aria-label="Delete resolved worry"
                          disabled={isBusy || worry.sub_worry_counts.total > 0}
                          onClick={() => void handleDelete(worry.id)}
                          sx={{ color: "text.secondary" }}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                );
              })}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Subtle link to Resolved Archive (prior dates) */}
      <Box sx={{ display: "flex", justifyContent: "center", pt: 0.5 }}>
        <Button
          component={Link}
          href="/worry-period/archive"
          size="small"
          color="inherit"
          startIcon={<HistoryRoundedIcon fontSize="small" />}
          sx={{ color: "text.secondary" }}
        >
          Resolved Archive
        </Button>
      </Box>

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

      {/* Confirm Orphaning Open Sub-Worries Dialog */}
      <Dialog
        open={Boolean(confirmCompleteWorry)}
        onClose={() => !busyId && setConfirmCompleteWorry(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Resolve worry with open sub-worries?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            <strong>“{confirmCompleteWorry?.content}”</strong> still has{" "}
            {confirmCompleteWorry?.sub_worry_counts.pending} open sub-
            {confirmCompleteWorry?.sub_worry_counts.pending === 1
              ? "worry"
              : "worries"}
            . Resolving it will keep those steps as standalone worries in your
            active list.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmCompleteWorry(null)}
            color="inherit"
            disabled={Boolean(busyId)}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={Boolean(busyId)}
            onClick={() => {
              const target = confirmCompleteWorry;
              if (!target) return;
              void executeToggle(target).then(() =>
                setConfirmCompleteWorry(null)
              );
            }}
          >
            {busyId ? "Resolving..." : "Resolve Worry"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
