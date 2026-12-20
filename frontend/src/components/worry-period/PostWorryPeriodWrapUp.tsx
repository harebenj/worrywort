"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import type { WorryPeriodTimerState } from "@/hooks/useWorryPeriodTimer";
import {
  createWorryPeriodSession,
  getErrorMessage,
  updateWorryPeriodSession,
} from "@/lib/api";
import {
  buildPeriodSummary,
  GROUNDING_ACTIVITIES,
} from "@/lib/periodSummary";
import type { WorryPeriodSession } from "@/lib/types";

const inFlightCreates = new Map<string, Promise<WorryPeriodSession>>();

interface PostWorryPeriodWrapUpProps {
  worryDurationMinutes: number;
  todayKey: string;
  pendingCount: number;
  sessionResolvedCount: number;
  sessionFadedCount: number;
  sessionBrokenDownCount: number;
  timer: WorryPeriodTimerState;
}

export default function PostWorryPeriodWrapUp({
  worryDurationMinutes,
  todayKey,
  pendingCount,
  sessionResolvedCount,
  sessionFadedCount,
  sessionBrokenDownCount,
  timer,
}: PostWorryPeriodWrapUpProps) {
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const selectedActivityId = timer.groundingActivity;
  const sessionKey = `${todayKey || "today"}:${timer.sessionStartedAt ?? "manual"}`;
  const setSessionMetadata = timer.setSessionMetadata;

  React.useEffect(() => {
    let active = true;

    if (timer.sessionId) {
      updateWorryPeriodSession(timer.sessionId, {
        duration_minutes: worryDurationMinutes,
        resolved_count: sessionResolvedCount,
        faded_count: sessionFadedCount,
        broken_down_count: sessionBrokenDownCount,
        completed_at: new Date().toISOString(),
      }).catch((err) => {
        if (active) {
          setSaveError(getErrorMessage(err, "Could not sync session stats."));
        }
      });
      return () => {
        active = false;
      };
    }

    let pending = inFlightCreates.get(sessionKey);
    if (!pending) {
      pending = createWorryPeriodSession({
        session_date: todayKey || undefined,
        duration_minutes: worryDurationMinutes,
        resolved_count: sessionResolvedCount,
        faded_count: sessionFadedCount,
        broken_down_count: sessionBrokenDownCount,
        grounding_activity: timer.groundingActivity,
        completed_at: new Date().toISOString(),
      });
      inFlightCreates.set(sessionKey, pending);
    }

    pending
      .then((created) => {
        if (!active) return;
        setSessionMetadata({
          sessionId: created.id,
          groundingActivity:
            timer.groundingActivity ?? created.grounding_activity,
        });
      })
      .catch((err) => {
        inFlightCreates.delete(sessionKey);
        if (active) {
          setSaveError(
            getErrorMessage(err, "Could not save Worry Period session.")
          );
        }
      });

    return () => {
      active = false;
    };
    // Only run when wrap-up opens or sessionId is established/updated
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey]);

  const handleSelectActivity = async (activityId: string) => {
    const nextActivity = selectedActivityId === activityId ? null : activityId;
    setSaveError(null);
    setSessionMetadata({ groundingActivity: nextActivity });

    try {
      let targetSessionId = timer.sessionId;
      if (!targetSessionId) {
        const pending = inFlightCreates.get(sessionKey);
        if (pending) {
          const created = await pending;
          targetSessionId = created.id;
        }
      }

      if (targetSessionId) {
        await updateWorryPeriodSession(targetSessionId, {
          grounding_activity: nextActivity,
        });
      }
    } catch (err) {
      setSaveError(
        getErrorMessage(err, "Could not save follow-up activity choice.")
      );
    }
  };

  const periodFeedback = React.useMemo(
    () =>
      buildPeriodSummary(
        sessionResolvedCount,
        sessionBrokenDownCount,
        todayKey || "today",
        sessionFadedCount
      ),
    [
      sessionResolvedCount,
      sessionBrokenDownCount,
      sessionFadedCount,
      todayKey,
    ]
  );

  const selectedActivity = React.useMemo(
    () =>
      GROUNDING_ACTIVITIES.find((a) => a.id === selectedActivityId) ?? null,
    [selectedActivityId]
  );

  const hasStats =
    sessionResolvedCount > 0 ||
    sessionFadedCount > 0 ||
    sessionBrokenDownCount > 0;

  return (
    <Stack spacing={2.5}>
      {/* Session Acknowledgement Card */}
      <Card
        sx={{
          bgcolor: "#F4F8F5",
          border: "1px solid #C7DFCD",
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
                <CheckCircleRoundedIcon color="success" />
                <Typography variant="h5" component="h1">
                  Worry Period Complete
                </Typography>
              </Stack>

              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={`${worryDurationMinutes} min session`}
              />
            </Stack>

            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {periodFeedback.headline}
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                {periodFeedback.encouragement}
              </Typography>
            </Box>

            {hasStats && (
              <Stack
                direction="row"
                spacing={0.75}
                useFlexGap
                sx={{ flexWrap: "wrap" }}
              >
                {sessionResolvedCount > 0 && (
                  <Chip
                    size="small"
                    label={`${sessionResolvedCount} resolved`}
                    sx={{
                      height: 22,
                      fontSize: "0.72rem",
                      bgcolor: "#E3EFE6",
                      color: "#1E4D2B",
                      fontWeight: 600,
                    }}
                  />
                )}
                {sessionFadedCount > 0 && (
                  <Chip
                    size="small"
                    label={`${sessionFadedCount} faded on their own`}
                    sx={{
                      height: 22,
                      fontSize: "0.72rem",
                      bgcolor: "#E3EFE6",
                      color: "#1E4D2B",
                      fontWeight: 600,
                    }}
                  />
                )}
                {sessionBrokenDownCount > 0 && (
                  <Chip
                    size="small"
                    label={`${sessionBrokenDownCount} broken into steps`}
                    sx={{
                      height: 22,
                      fontSize: "0.72rem",
                      bgcolor: "#E3EFE6",
                      color: "#1E4D2B",
                      fontWeight: 600,
                    }}
                  />
                )}
              </Stack>
            )}

            <Box
              sx={{
                p: 1.5,
                borderRadius: "12px",
                bgcolor: "rgba(255, 255, 255, 0.72)",
                border: "1px solid #D3E6D8",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {pendingCount > 0
                  ? `${pendingCount} remaining ${
                      pendingCount === 1 ? "worry is" : "worries are"
                    } safely parked until tomorrow’s Worry Period—you don’t need to carry ${
                      pendingCount === 1 ? "it" : "them"
                    } right now.`
                  : "Your Worry Period list is clear for today."}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Mindful Post-Worry Period Transition Card */}
      <Card>
        <CardContent sx={{ p: { xs: 3, sm: 3.5 } }}>
          <Stack spacing={2.25}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <SpaRoundedIcon color="primary" />
              <Box>
                <Typography variant="h6">
                  Shift Gears Back Into Your Day
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Closing Worry Time works best when you immediately move your
                  attention into something concrete and absorbing. Pick one
                  activity to step into next:
                </Typography>
              </Box>
            </Stack>

            {saveError && (
              <Alert
                severity="error"
                onClose={() => setSaveError(null)}
                sx={{ borderRadius: "12px" }}
              >
                {saveError}
              </Alert>
            )}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                gap: 1.25,
              }}
            >
              {GROUNDING_ACTIVITIES.map((activity) => {
                const selected = activity.id === selectedActivityId;
                return (
                  <Box
                    key={activity.id}
                    component="button"
                    type="button"
                    onClick={() => void handleSelectActivity(activity.id)}
                    aria-pressed={selected}
                    sx={{
                      textAlign: "left",
                      p: 1.75,
                      borderRadius: "12px",
                      border: "1px solid",
                      borderColor: selected ? "primary.main" : "#EFE3E6",
                      bgcolor: selected ? "#FBF5F6" : "#FAF6F7",
                      cursor: "pointer",
                      font: "inherit",
                      transition:
                        "border-color 0.15s ease, background-color 0.15s ease",
                      "&:hover": {
                        borderColor: "primary.main",
                        bgcolor: "#F6ECEF",
                      },
                    }}
                  >
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        mb: 0.35,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        color={selected ? "primary.main" : "text.primary"}
                        sx={{ fontWeight: 700 }}
                      >
                        {activity.title}
                      </Typography>
                      {selected && (
                        <CheckCircleRoundedIcon
                          color="primary"
                          sx={{ fontSize: 18, flexShrink: 0 }}
                        />
                      )}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {activity.description}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            {selectedActivity && (
              <Alert
                severity="success"
                icon={<SpaRoundedIcon fontSize="small" />}
                sx={{ borderRadius: "12px" }}
              >
                Great choice: <strong>{selectedActivity.title}</strong>. Step
                away from your worry list and let your mind settle into it.
              </Alert>
            )}

            <Divider />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.25}
              useFlexGap
              sx={{
                alignItems: { xs: "stretch", sm: "center" },
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <Button
                component={Link}
                href="/"
                variant="contained"
                color="primary"
                startIcon={<ArrowBackRoundedIcon />}
              >
                Done — Back to Tracker
              </Button>

              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ flexWrap: "wrap", alignItems: "center" }}
              >
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={timer.extendFiveMinutes}
                >
                  +5 min
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  startIcon={<PlayArrowRoundedIcon fontSize="small" />}
                  onClick={timer.startOrResumeTimer}
                >
                  Start New Period
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  startIcon={<ReplayRoundedIcon fontSize="small" />}
                  onClick={timer.resetTimer}
                  sx={{
                    borderColor: "#D8C7CC",
                    color: "text.secondary",
                    "&:hover": {
                      borderColor: "primary.main",
                      color: "primary.main",
                      bgcolor: "#FAF6F7",
                    },
                  }}
                >
                  Back to List
                </Button>
              </Stack>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
