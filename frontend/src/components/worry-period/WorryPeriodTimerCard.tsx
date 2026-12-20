"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import TimerRoundedIcon from "@mui/icons-material/TimerRounded";
import type { WorryPeriodTimerState } from "@/hooks/useWorryPeriodTimer";
import { formatCountdownMMSS, formatTime12h } from "@/lib/time";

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

interface WorryPeriodTimerCardProps {
  worryTime: string;
  worryDurationMinutes: number;
  todayKey: string;
  sessionResolvedCount: number;
  sessionBrokenDownCount: number;
  timer: WorryPeriodTimerState;
}

export default function WorryPeriodTimerCard({
  worryTime,
  worryDurationMinutes,
  todayKey,
  sessionResolvedCount,
  sessionBrokenDownCount,
  timer,
}: WorryPeriodTimerCardProps) {
  const {
    timerStatus,
    remainingSeconds,
    progressPercent,
    startOrResumeTimer,
    pauseTimer,
    resetTimer,
    finishPeriod,
    extendFiveMinutes,
  } = timer;

  const periodFeedback = React.useMemo(
    () =>
      buildPeriodSummary(
        sessionResolvedCount,
        sessionBrokenDownCount,
        todayKey || "today"
      ),
    [sessionResolvedCount, sessionBrokenDownCount, todayKey]
  );

  return (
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
                label={`${formatTime12h(worryTime)} · ${worryDurationMinutes} min`}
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
                `Ready for a ${worryDurationMinutes}-minute session`}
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
  );
}
