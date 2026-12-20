"use client";

import * as React from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ChecklistRoundedIcon from "@mui/icons-material/ChecklistRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import PsychologyRoundedIcon from "@mui/icons-material/PsychologyRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import TimerRoundedIcon from "@mui/icons-material/TimerRounded";
import { useWorryApp } from "@/components/WorryProvider";
import { formatTime12h, formatTimeUntil } from "@/lib/time";
import {
  IN_PROGRESS_BADGE_SX,
  PLUM_BADGE_SX,
  ROSE_BADGE_SX,
} from "@/theme/chipStyles";
import { startNewWorryPeriodTimer } from "@/lib/timerStore";

export default function HomeDashboard() {
  const {
    pendingWorries,
    pendingCount,
    completedTodayCount,
    pendingAppraisals,
    completedAppraisals,
    pendingAppraisalCount,
    settings,
    loading,
    schedule,
  } = useWorryApp();

  const pendingPreview = React.useMemo(() => {
    const priority = pendingWorries.filter(
      (w) => w.sub_worry_counts.total === 0
    );
    const inProgress = pendingWorries.filter(
      (w) => w.sub_worry_counts.total > 0
    );
    return [...priority, ...inProgress].slice(0, 4);
  }, [pendingWorries]);

  return (
    <Stack spacing={2.5}>
      {/* Top-level primary Worry action */}
      <Card
        elevation={0}
        sx={{
          background: "linear-gradient(135deg, #7A1C33 0%, #520E20 100%)",
          color: "#FFFFFF",
          border: "none",
          boxShadow: "0 10px 28px rgba(82, 14, 32, 0.22)",
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2}>
            <Chip
              icon={
                <PsychologyRoundedIcon
                  sx={{ color: "#FFFFFF !important", fontSize: 18 }}
                />
              }
              label="Worry Tracker · CBT Postponement"
              size="small"
              sx={{
                alignSelf: "flex-start",
                bgcolor: "rgba(255,255,255,0.16)",
                color: "#FFFFFF",
              }}
            />

            <Typography variant="h4" component="h1">
              What’s on your mind right now?
            </Typography>

            <Stack
              direction="row"
              spacing={1.5}
              useFlexGap
              sx={{ pt: 0.5, flexWrap: "wrap", alignItems: "center" }}
            >
              <Button
                component={Link}
                href="/capture"
                variant="contained"
                size="large"
                endIcon={<ArrowForwardRoundedIcon />}
                sx={{
                  bgcolor: "#FFFFFF",
                  color: "#7A1C33",
                  px: 3,
                  py: 1.4,
                  fontSize: "1rem",
                  boxShadow: "0 4px 14px rgba(0, 0, 0, 0.16)",
                  "&:hover": {
                    bgcolor: "#FAF0F2",
                    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.22)",
                  },
                }}
              >
                I’m having a worry
              </Button>
              <Button
                component={Link}
                href="/reappraise/new"
                variant="outlined"
                size="large"
                startIcon={<FactCheckRoundedIcon />}
                sx={{
                  borderColor: "rgba(255, 255, 255, 0.65)",
                  color: "#FFFFFF",
                  px: 2.5,
                  py: 1.4,
                  fontSize: "0.95rem",
                  "&:hover": {
                    borderColor: "#FFFFFF",
                    bgcolor: "rgba(255, 255, 255, 0.12)",
                  },
                }}
              >
                Log a trigger / appraisal
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Schedule & Worry Queue Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          gap: 2.5,
        }}
      >
        <Card>
          <CardContent sx={{ p: 3, height: "100%", display: "flex", flexDirection: "column" }}>
            <Stack spacing={1.5} sx={{ flexGrow: 1 }}>
              <Stack
                direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between" }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <AccessTimeRoundedIcon color="primary" />
                  <Typography variant="h6">Worry Period</Typography>
                </Stack>
                <Chip
                  size="small"
                  label={
                    schedule.isWithinWindow
                      ? "Active now"
                      : formatTimeUntil(schedule.minutesUntilNext)
                  }
                  color={schedule.isWithinWindow ? "primary" : "default"}
                  sx={
                    schedule.isWithinWindow
                      ? undefined
                      : { bgcolor: "#F6E5E9", color: "#520E20" }
                  }
                />
              </Stack>

              {loading ? (
                <Skeleton variant="text" width="70%" height={40} />
              ) : (
                <Box>
                  <Typography variant="h4" color="primary.main">
                    {formatTime12h(settings.worry_time)}
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center", mt: 0.5 }}
                  >
                    <TimerRoundedIcon
                      fontSize="small"
                      sx={{ color: "text.secondary" }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {settings.worry_duration_minutes}-minute session daily
                    </Typography>
                  </Stack>
                </Box>
              )}

              <Typography variant="body2" color="text.secondary">
                {schedule.isWithinWindow
                  ? "Your scheduled Worry Period window is open. Start the timer whenever you’re ready."
                  : "Save worries throughout the day and review them together during your scheduled window."}
              </Typography>
            </Stack>

            <Stack
              direction="row"
              spacing={1.5}
              useFlexGap
              sx={{ mt: 2.5, flexWrap: "wrap" }}
            >
              <Button
                component={Link}
                href="/worry-period"
                onClick={() => {
                  if (schedule.isWithinWindow) {
                    startNewWorryPeriodTimer(settings.worry_duration_minutes);
                  }
                }}
                variant="contained"
                color="primary"
                startIcon={<ChecklistRoundedIcon />}
              >
                {schedule.isWithinWindow ? "Start Period" : "Open Period"}
              </Button>
              <Button
                component={Link}
                href="/settings"
                variant="outlined"
                color="primary"
                startIcon={<SettingsRoundedIcon />}
              >
                Schedule
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3, height: "100%", display: "flex", flexDirection: "column" }}>
            <Stack spacing={1.5} sx={{ flexGrow: 1 }}>
              <Stack
                direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between" }}
              >
                <Typography variant="h6">Waiting List</Typography>
                <Chip
                  size="small"
                  label={`${pendingCount} pending`}
                  sx={{ bgcolor: "#F6E5E9", color: "#520E20" }}
                />
              </Stack>

              {loading ? (
                <Stack spacing={1}>
                  <Skeleton variant="rounded" height={34} />
                  <Skeleton variant="rounded" height={34} />
                </Stack>
              ) : pendingPreview.length === 0 ? (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: "12px",
                    bgcolor: "#FAF6F7",
                    border: "1px dashed #DFB7C2",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No worries waiting right now.
                    {completedTodayCount > 0
                      ? ` You’ve resolved ${completedTodayCount} ${completedTodayCount === 1 ? "worry" : "worries"} today.`
                      : " When a worry pops up, tap “I’m having a worry” above."}
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {pendingPreview.map((worry) => {
                    const isInProgressParent = worry.sub_worry_counts.total > 0;
                    return (
                      <Box
                        key={worry.id}
                        component={Link}
                        href={`/worries/${worry.id}`}
                        sx={{
                          px: 1.75,
                          py: 1.1,
                          borderRadius: "12px",
                          bgcolor: isInProgressParent ? "#EFE6E9" : "#FAF6F7",
                          border: "1px solid",
                          borderColor: isInProgressParent
                            ? "#DECED3"
                            : "#EFE3E6",
                          textDecoration: "none",
                          color: "inherit",
                          display: "block",
                          transition:
                            "border-color 0.15s ease, background-color 0.15s ease",
                          "&:hover": {
                            borderColor: "#C58997",
                            bgcolor: isInProgressParent ? "#E9DDE1" : "#F6EFF1",
                          },
                        }}
                      >
                        {worry.parent && (
                          <Typography
                            variant="caption"
                            color="primary.main"
                            sx={{
                              display: "block",
                              fontWeight: 600,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            ↳ {worry.parent.content}
                          </Typography>
                        )}
                        <Typography
                          variant="body2"
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {worry.content}
                        </Typography>
                        {isInProgressParent && (
                          <Stack
                            direction="row"
                            spacing={0.75}
                            useFlexGap
                            sx={{
                              mt: 0.5,
                              flexWrap: "wrap",
                              alignItems: "center",
                            }}
                          >
                            <Chip
                              size="small"
                              label="In progress"
                              sx={IN_PROGRESS_BADGE_SX}
                            />
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {worry.sub_worry_counts.completed}/
                              {worry.sub_worry_counts.total} steps
                            </Typography>
                          </Stack>
                        )}
                      </Box>
                    );
                  })}
                  {pendingCount > pendingPreview.length && (
                    <Typography variant="caption" color="text.secondary">
                      +{pendingCount - pendingPreview.length} more waiting for Worry Period
                    </Typography>
                  )}
                </Stack>
              )}
            </Stack>

            <Box sx={{ mt: 2.5 }}>
              <Button
                component={Link}
                href="/worry-period"
                variant="text"
                color="primary"
                endIcon={<ArrowForwardRoundedIcon />}
              >
                Open Worry Period
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Cognitive Reappraisal / Check the Facts Queue */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack spacing={1.5}>
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <FactCheckRoundedIcon color="primary" />
                <Typography variant="h6">
                  Check the Facts & Reappraise
                </Typography>
              </Stack>
              <Chip
                size="small"
                label={`${pendingAppraisalCount} pending`}
                sx={ROSE_BADGE_SX}
              />
            </Stack>

            {pendingAppraisalCount === 0 ? (
              <Typography variant="body2" color="text.secondary">
                {completedAppraisals.length > 0
                  ? `You’ve worked through ${completedAppraisals.length} ${
                      completedAppraisals.length === 1
                        ? "appraisal"
                        : "appraisals"
                    }. Use “Log a trigger / appraisal” above whenever an unhelpful story or urge to over-help comes up.`
                  : "Capture triggers, automatic appraisals, and emotions in the moment, then sort facts from assumptions one by one later."}
              </Typography>
            ) : (
              <Stack spacing={1}>
                {pendingAppraisals.slice(0, 2).map((item) => (
                  <Box
                    key={item.id}
                    component={Link}
                    href={`/reappraise?id=${item.id}`}
                    sx={{
                      px: 1.75,
                      py: 1.1,
                      borderRadius: "12px",
                      bgcolor: "#FAF6F7",
                      border: "1px solid #EFE3E6",
                      textDecoration: "none",
                      color: "inherit",
                      display: "block",
                      "&:hover": {
                        bgcolor: "#F6E5E9",
                        borderColor: "#DFB7C2",
                      },
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ alignItems: "center", mb: 0.35 }}
                    >
                      <Chip
                        size="small"
                        label={item.emotion}
                        sx={PLUM_BADGE_SX}
                      />
                      {item.initial_intensity !== null && (
                        <Typography variant="caption" color="text.secondary">
                          {item.initial_intensity}/10
                        </Typography>
                      )}
                    </Stack>
                    <Typography
                      variant="body2"
                      sx={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      “{item.automatic_appraisal}”
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: "wrap", pt: 0.5 }}
            >
              <Button
                component={Link}
                href="/reappraise"
                variant="text"
                color="primary"
                endIcon={<ArrowForwardRoundedIcon />}
              >
                {pendingAppraisalCount > 0
                  ? `Review One by One (${pendingAppraisalCount})`
                  : "Open Reappraisal Log"}
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Brief CBT Technique Reminder */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 700 }}>
            How Worry Postponement works
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>
                1. Notice & Triage
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ask if the worry is real and something you can act on right now.
              </Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>
                2. Postpone It
              </Typography>
              <Typography variant="body2" color="text.secondary">
                If not, write it down here so you don’t have to carry it mentally.
              </Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>
                3. Use Worry Period
              </Typography>
              <Typography variant="body2" color="text.secondary">
                At {formatTime12h(settings.worry_time)}, start your{" "}
                {settings.worry_duration_minutes}-minute timer and work through
                your list.
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
