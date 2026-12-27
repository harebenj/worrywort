"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import ResolveWithSubWorriesDialog from "@/components/ResolveWithSubWorriesDialog";
import { useWorryApp } from "@/components/WorryProvider";
import PostWorryPeriodWrapUp from "@/components/worry-period/PostWorryPeriodWrapUp";
import WorryPeriodRow from "@/components/worry-period/WorryPeriodRow";
import WorryPeriodSecondarySections, {
  type UpcomingWorryGroup,
} from "@/components/worry-period/WorryPeriodSecondarySections";
import WorryPeriodTimerCard from "@/components/worry-period/WorryPeriodTimerCard";
import { useWorryPeriodTimer } from "@/hooks/useWorryPeriodTimer";
import { getErrorMessage } from "@/lib/api";
import { formatScheduledDateLabel } from "@/lib/time";
import type { Worry } from "@/lib/types";

export default function WorryPeriodView() {
  const {
    worries,
    pendingWorries,
    upcomingWorries,
    completedTodayWorries,
    pendingCount,
    upcomingCount,
    completedTodayCount,
    pendingAppraisalCount,
    settings,
    loading,
    schedule,
    addWorry,
    toggleWorry,
    removeWorry,
  } = useWorryApp();

  const timer = useWorryPeriodTimer(
    settings.worry_duration_minutes,
    schedule.todayKey
  );

  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [confirmCompleteWorry, setConfirmCompleteWorry] =
    React.useState<Worry | null>(null);

  const [quickAddOpen, setQuickAddOpen] = React.useState(false);
  const [quickAddText, setQuickAddText] = React.useState("");
  const [quickAddBusy, setQuickAddBusy] = React.useState(false);
  const [quickAddError, setQuickAddError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const executeToggle = async (worry: Worry): Promise<boolean> => {
    setBusyId(worry.id);
    setActionError(null);
    try {
      await toggleWorry(worry);
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not update worry."));
      return false;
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
    setActionError(null);
    try {
      await removeWorry(id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not delete worry."));
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = quickAddText.trim();
    if (!trimmed) return;
    setQuickAddBusy(true);
    setQuickAddError(null);
    try {
      await addWorry(trimmed);
      setQuickAddText("");
      setQuickAddOpen(false);
    } catch (err) {
      setQuickAddError(getErrorMessage(err, "Could not add worry."));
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

  const upcomingGroups = React.useMemo<UpcomingWorryGroup[]>(() => {
    const groups = new Map<string, UpcomingWorryGroup>();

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

  const sessionStartedAt = timer.sessionStartedAt;

  const { sessionResolvedCount, sessionFadedCount } = React.useMemo(() => {
    if (sessionStartedAt === null) {
      return { sessionResolvedCount: 0, sessionFadedCount: 0 };
    }
    let resolved = 0;
    let faded = 0;
    for (const worry of completedTodayWorries) {
      const stamp = new Date(worry.completed_at ?? worry.updated_at).getTime();
      if (!Number.isNaN(stamp) && stamp >= sessionStartedAt) {
        if (worry.resolution_type === "faded") {
          faded += 1;
        } else {
          resolved += 1;
        }
      }
    }
    return { sessionResolvedCount: resolved, sessionFadedCount: faded };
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

  const sessionDeferredCount = React.useMemo(() => {
    if (sessionStartedAt === null) return 0;
    let deferred = 0;
    for (const worry of upcomingWorries) {
      const updated = new Date(worry.updated_at).getTime();
      if (!Number.isNaN(updated) && updated >= sessionStartedAt) {
        deferred += 1;
      }
    }
    return deferred;
  }, [upcomingWorries, sessionStartedAt]);

  return (
    <Stack spacing={2.5}>
      {timer.timerStatus === "completed" ? (
        <PostWorryPeriodWrapUp
          worryDurationMinutes={settings.worry_duration_minutes}
          todayKey={schedule.todayKey}
          pendingCount={pendingCount}
          sessionResolvedCount={sessionResolvedCount}
          sessionFadedCount={sessionFadedCount}
          sessionBrokenDownCount={sessionBrokenDownCount}
          sessionDeferredCount={sessionDeferredCount}
          timer={timer}
        />
      ) : (
        <>
          <WorryPeriodTimerCard
            worryTime={settings.worry_time}
            worryDurationMinutes={settings.worry_duration_minutes}
            timer={timer}
          />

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
                    <Typography
                      variant="body1"
                      gutterBottom
                      sx={{ fontWeight: 500 }}
                    >
                      {completedTodayCount > 0
                        ? "All caught up for today!"
                        : "Your active worry list is empty"}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2 }}
                    >
                      When worries come up during the day, postpone them from
                      the Tracker tab so you can review them here.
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
                    {priorityPendingWorries.map((worry) => (
                      <WorryPeriodRow
                        key={worry.id}
                        worry={worry}
                        busy={busyId === worry.id}
                        onToggle={handleToggle}
                      />
                    ))}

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
                        {inProgressParentWorries.map((worry) => (
                          <WorryPeriodRow
                            key={worry.id}
                            worry={worry}
                            busy={busyId === worry.id}
                            onToggle={handleToggle}
                          />
                        ))}
                      </>
                    )}
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>

          <WorryPeriodSecondarySections
            loading={loading}
            upcomingCount={upcomingCount}
            upcomingGroups={upcomingGroups}
            completedTodayCount={completedTodayCount}
            completedTodayWorries={completedTodayWorries}
            busyId={busyId}
            onToggle={handleToggle}
            onDelete={(id) => void handleDelete(id)}
          />

          {pendingAppraisalCount > 0 && (
            <Card sx={{ bgcolor: "#FAF6F7", borderColor: "#EFE3E6" }}>
              <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{
                    alignItems: { xs: "flex-start", sm: "center" },
                    justifyContent: "space-between",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1.25}
                    sx={{ alignItems: "center" }}
                  >
                    <FactCheckRoundedIcon color="primary" />
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {pendingAppraisalCount}{" "}
                        {pendingAppraisalCount === 1
                          ? "appraisal"
                          : "appraisals"}{" "}
                        waiting to fact-check
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Sort facts from assumptions and reappraise triggers one
                        by one while you’re in Worry Period.
                      </Typography>
                    </Box>
                  </Stack>

                  <Button
                    component={Link}
                    href="/reappraise"
                    variant="outlined"
                    color="primary"
                    size="small"
                    sx={{ flexShrink: 0, bgcolor: "#FFFFFF" }}
                  >
                    Review One by One
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Quick Add Dialog */}
      <Dialog
        open={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setQuickAddError(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <Box component="form" onSubmit={handleQuickAdd}>
          <DialogTitle>Add a worry to this list</DialogTitle>
          <DialogContent>
            {quickAddError && (
              <Alert
                severity="error"
                onClose={() => setQuickAddError(null)}
                sx={{ mb: 1.5, borderRadius: "12px" }}
              >
                {quickAddError}
              </Alert>
            )}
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
            <Button
              onClick={() => {
                setQuickAddOpen(false);
                setQuickAddError(null);
              }}
              color="inherit"
            >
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

      <ResolveWithSubWorriesDialog
        open={Boolean(confirmCompleteWorry)}
        worryContent={confirmCompleteWorry?.content}
        openSubCount={confirmCompleteWorry?.sub_worry_counts.pending ?? 0}
        busy={Boolean(busyId)}
        onClose={() => setConfirmCompleteWorry(null)}
        onConfirm={async () => {
          const target = confirmCompleteWorry;
          if (!target) return;
          const ok = await executeToggle(target);
          if (ok) {
            setConfirmCompleteWorry(null);
          }
        }}
      />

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
