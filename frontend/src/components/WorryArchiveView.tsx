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
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import { useWorryApp } from "@/components/WorryProvider";
import { computeArchiveInsights } from "@/lib/archiveInsights";
import { fetchWorryPeriodSessions, getErrorMessage } from "@/lib/api";
import { formatArchiveDayHeading, getLocalDayKey } from "@/lib/time";
import type { Worry, WorryPeriodSession } from "@/lib/types";

interface ArchiveGroup {
  dayKey: string;
  heading: string;
  items: Worry[];
}

export default function WorryArchiveView() {
  const { worries, archivedWorries, loading, now, toggleWorry, removeWorry } =
    useWorryApp();
  const [sessions, setSessions] = React.useState<WorryPeriodSession[]>([]);
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchWorryPeriodSessions()
      .then((loaded) => {
        if (active) {
          setSessions(loaded);
        }
      })
      .catch(() => {
        // Non-blocking: archive list remains usable without session stats
      });
    return () => {
      active = false;
    };
  }, []);

  const insights = React.useMemo(
    () => computeArchiveInsights(worries, sessions),
    [worries, sessions]
  );

  const summaryStats = React.useMemo(
    () => [
      {
        label: "Faded on their own",
        value:
          insights.fadedPercent !== null ? `${insights.fadedPercent}%` : "—",
        caption:
          insights.totalClosed > 0
            ? `${insights.fadedCount} of ${insights.totalClosed} closed ${
                insights.totalClosed === 1 ? "worry" : "worries"
              }`
            : "No closed worries yet",
      },
      {
        label: "Avg intensity shift",
        value:
          insights.avgInitialIntensity !== null &&
          insights.avgReviewIntensity !== null
            ? `${insights.avgInitialIntensity} → ${insights.avgReviewIntensity}/10`
            : "—",
        caption:
          insights.intensityPairsCount > 0
            ? `Across ${insights.intensityPairsCount} rated ${
                insights.intensityPairsCount === 1 ? "worry" : "worries"
              }`
            : "Rate at capture & review to track",
      },
      {
        label: "Top post-session reset",
        value: insights.topGroundingActivity
          ? insights.topGroundingActivity.title
          : insights.sessionCount > 0
            ? `${insights.sessionCount} ${
                insights.sessionCount === 1 ? "session" : "sessions"
              }`
            : "—",
        caption: insights.topGroundingActivity
          ? `Picked ${insights.topGroundingActivity.count}× across ${insights.sessionCount} ${
              insights.sessionCount === 1 ? "session" : "sessions"
            }`
          : insights.sessionCount > 0
            ? "Pick an activity in wrap-up to track"
            : "Finish a Worry Period to log resets",
        compactValue: Boolean(insights.topGroundingActivity),
      },
    ],
    [insights]
  );

  const grouped = React.useMemo<ArchiveGroup[]>(() => {
    const groups = new Map<string, ArchiveGroup>();

    for (const worry of archivedWorries) {
      const stamp = worry.completed_at ?? worry.updated_at;
      const dayKey = getLocalDayKey(stamp);
      let existing = groups.get(dayKey);
      if (!existing) {
        existing = {
          dayKey,
          heading: formatArchiveDayHeading(stamp, now),
          items: [],
        };
        groups.set(dayKey, existing);
      }
      existing.items.push(worry);
    }

    return Array.from(groups.values());
  }, [archivedWorries, now]);

  const handleRestore = async (worry: Worry) => {
    setBusyId(worry.id);
    setActionError(null);
    try {
      await toggleWorry(worry);
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not reworry item."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    setActionError(null);
    try {
      await removeWorry(id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not delete worry."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 720, mx: "auto", width: "100%" }}>
      <Box>
        <Button
          component={Link}
          href="/worry-period"
          startIcon={<ArrowBackRoundedIcon />}
          color="primary"
        >
          Back to Worry Period
        </Button>
      </Box>

      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <HistoryRoundedIcon color="primary" />
              <Box>
                <Typography variant="h5" component="h1">
                  Resolved Archive
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Worries resolved on earlier days. Use + to reworry an item
                  back into your active Worry Period list.
                </Typography>
              </Box>
            </Stack>

            <Divider />

            {!loading &&
              (insights.totalClosed > 0 || insights.sessionCount > 0) && (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                    gap: 1.5,
                  }}
                >
                  {summaryStats.map((stat) => (
                    <Box
                      key={stat.label}
                      sx={{
                        p: 1.75,
                        borderRadius: "12px",
                        bgcolor: "#FAF6F7",
                        border: "1px solid #EAE0E3",
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontWeight: 600, display: "block" }}
                      >
                        {stat.label}
                      </Typography>
                      <Typography
                        variant={stat.compactValue ? "subtitle1" : "h6"}
                        color="primary.dark"
                        sx={{
                          fontWeight: 700,
                          mt: stat.compactValue ? 0.35 : 0.25,
                          lineHeight: 1.25,
                        }}
                      >
                        {stat.value}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {stat.caption}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}

            {loading ? (
              <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={56} />
                <Skeleton variant="rounded" height={56} />
              </Stack>
            ) : grouped.length === 0 ? (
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
                  No archived worries yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Worries you resolved on previous days will automatically move
                  here so today’s Worry Period stays focused.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {grouped.map((group) => (
                  <Accordion
                    key={group.dayKey}
                    defaultExpanded={false}
                    disableGutters
                    elevation={0}
                    sx={{
                      bgcolor: "#FAF6F7",
                      border: "1px solid #EAE0E3",
                      borderRadius: "16px !important",
                      overflow: "hidden",
                      "&::before": { display: "none" },
                    }}
                  >
                    <AccordionSummary
                      expandIcon={<ExpandMoreRoundedIcon color="primary" />}
                      sx={{ px: 2.25, py: 0.5 }}
                    >
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {group.heading}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ px: 2, pt: 0.5, pb: 2 }}>
                      <Stack spacing={1}>
                        {group.items.map((worry) => {
                          const isBusy = busyId === worry.id;
                          const completedStamp =
                            worry.completed_at ?? worry.updated_at;

                          return (
                            <Box
                              key={worry.id}
                              sx={{
                                px: 2,
                                py: 1.5,
                                borderRadius: "12px",
                                bgcolor: "#FFFFFF",
                                border: "1px solid #EFE3E6",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 1.5,
                              }}
                            >
                              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                {worry.parent && (
                                  <Typography
                                    variant="caption"
                                    color="primary.main"
                                    sx={{ display: "block", fontWeight: 600 }}
                                  >
                                    ↳ From: {worry.parent.content}
                                  </Typography>
                                )}
                                <Typography
                                  variant="body1"
                                  color="text.primary"
                                  sx={{
                                    wordBreak: "break-word",
                                    lineHeight: 1.45,
                                  }}
                                >
                                  {worry.content}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  sx={{ display: "block", mt: 0.25 }}
                                >
                                  {worry.resolution_type === "faded"
                                    ? "Faded on its own · "
                                    : "Resolved "}
                                  {new Date(completedStamp).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "numeric",
                                      minute: "2-digit",
                                    }
                                  )}
                                </Typography>
                              </Box>

                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: "center", flexShrink: 0 }}
                              >
                                <Tooltip title="Reworry">
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    aria-label="Reworry"
                                    disabled={isBusy}
                                    onClick={() => void handleRestore(worry)}
                                    sx={{
                                      border: "1px solid rgba(122, 28, 51, 0.35)",
                                      "&:hover": {
                                        borderColor: "primary.main",
                                        bgcolor: "rgba(122, 28, 51, 0.08)",
                                      },
                                    }}
                                  >
                                    <AddRoundedIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>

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
                                      color="error"
                                      aria-label="Delete archived worry"
                                      disabled={
                                        isBusy ||
                                        worry.sub_worry_counts.total > 0
                                      }
                                      onClick={() => void handleDelete(worry.id)}
                                      sx={{
                                        border:
                                          "1px solid rgba(211, 47, 47, 0.35)",
                                        "&:hover": {
                                          borderColor: "error.main",
                                          bgcolor: "rgba(211, 47, 47, 0.08)",
                                        },
                                      }}
                                    >
                                      <DeleteOutlineRoundedIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              </Stack>
                            </Box>
                          );
                        })}
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Snackbar
        open={Boolean(actionError)}
        autoHideDuration={4000}
        onClose={() => setActionError(null)}
      >
        <Alert
          severity="error"
          onClose={() => setActionError(null)}
          sx={{ width: "100%", borderRadius: "12px" }}
        >
          {actionError}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
