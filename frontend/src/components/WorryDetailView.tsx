"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import ResolveWithSubWorriesDialog from "@/components/ResolveWithSubWorriesDialog";
import { useWorryApp } from "@/components/WorryProvider";
import WorryBreakdownCard from "@/components/worry-detail/WorryBreakdownCard";
import WorryMainCard from "@/components/worry-detail/WorryMainCard";
import { fetchWorry, getErrorMessage } from "@/lib/api";
import {
  addDaysToDateKey,
  formatScheduledDateLabel,
  isScheduledForFuture,
} from "@/lib/time";
import type { Worry, WorryCategory } from "@/lib/types";

export default function WorryDetailView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const worryId = Number(params.id);

  const { addWorry, patchWorry, toggleWorry, removeWorry, schedule } =
    useWorryApp();

  const [worry, setWorry] = React.useState<Worry | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [busy, setBusy] = React.useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = React.useState(false);
  const [pendingResolutionType, setPendingResolutionType] = React.useState<
    "resolved" | "faded"
  >("resolved");
  const [toast, setToast] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const todayKey = schedule.todayKey;
  const tomorrowKey = React.useMemo(
    () => addDaysToDateKey(todayKey, 1),
    [todayKey]
  );

  const loadDetail = React.useCallback(async () => {
    if (!Number.isFinite(worryId) || worryId <= 0) {
      setLoadError("Invalid worry ID.");
      setLoading(false);
      return;
    }

    try {
      const loaded = await fetchWorry(worryId);
      setWorry(loaded);
      setLoadError(null);
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not load worry."));
    } finally {
      setLoading(false);
    }
  }, [worryId]);

  React.useEffect(() => {
    let active = true;
    if (!Number.isFinite(worryId) || worryId <= 0) {
      Promise.resolve().then(() => {
        if (!active) return;
        setLoadError("Invalid worry ID.");
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    fetchWorry(worryId)
      .then((loaded) => {
        if (!active) return;
        setWorry(loaded);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getErrorMessage(err, "Could not load worry."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [worryId]);

  const subWorries = React.useMemo(
    () => worry?.sub_worries ?? [],
    [worry?.sub_worries]
  );

  const openSubCount = React.useMemo(
    () => subWorries.filter((s) => s.status === "pending").length,
    [subWorries]
  );

  const allSubWorriesResolved =
    subWorries.length > 0 && openSubCount === 0;

  const executeToggleMain = async (
    resolutionType: "resolved" | "faded" = "resolved"
  ): Promise<boolean> => {
    if (!worry) return false;
    const wasCompleted = worry.status === "completed";
    setBusy(true);
    setActionError(null);
    try {
      await toggleWorry(worry, resolutionType);
      await loadDetail();
      if (wasCompleted) {
        setToast("Moved back to active Worry Period");
      } else if (resolutionType === "faded") {
        setToast("Marked as faded on its own");
      }
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not update worry."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMain = (
    resolutionType: "resolved" | "faded" = "resolved"
  ) => {
    if (!worry) return;
    if (worry.status === "pending" && openSubCount > 0) {
      setPendingResolutionType(resolutionType);
      setConfirmCompleteOpen(true);
      return;
    }
    void executeToggleMain(resolutionType);
  };

  const handleSaveTitle = async (trimmed: string): Promise<boolean> => {
    if (!worry || !trimmed) return false;
    setBusy(true);
    setActionError(null);
    try {
      await patchWorry(worry.id, { content: trimmed });
      await loadDetail();
      setToast("Worry updated");
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not update worry title."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async (notes: string | null): Promise<boolean> => {
    if (!worry) return false;
    setActionError(null);
    try {
      const updated = await patchWorry(worry.id, { notes });
      setWorry((prev) =>
        prev
          ? { ...prev, notes: updated.notes, updated_at: updated.updated_at }
          : prev
      );
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not save notes."));
      return false;
    }
  };

  const handleScheduleChange = async (scheduledFor: string | null) => {
    if (!worry) return;
    const previousScheduledFor = worry.scheduled_for;
    setActionError(null);
    setWorry((prev) => (prev ? { ...prev, scheduled_for: scheduledFor } : prev));
    try {
      const updated = await patchWorry(worry.id, { scheduled_for: scheduledFor });
      setWorry((prev) =>
        prev ? { ...updated, sub_worries: prev.sub_worries } : prev
      );
      setToast(
        scheduledFor && scheduledFor > todayKey
          ? `Scheduled for ${formatScheduledDateLabel(scheduledFor, todayKey)}`
          : "Scheduled for current Worry Period"
      );
    } catch (err) {
      setWorry((prev) =>
        prev ? { ...prev, scheduled_for: previousScheduledFor } : prev
      );
      setActionError(getErrorMessage(err, "Could not update schedule."));
    }
  };

  const handleCategoryChange = async (category: WorryCategory) => {
    if (!worry) return;
    const previousCategory = worry.category;
    setActionError(null);
    setWorry((prev) => (prev ? { ...prev, category } : prev));
    try {
      const updated = await patchWorry(worry.id, { category });
      setWorry((prev) =>
        prev ? { ...updated, sub_worries: prev.sub_worries } : prev
      );
    } catch (err) {
      setWorry((prev) =>
        prev ? { ...prev, category: previousCategory } : prev
      );
      setActionError(getErrorMessage(err, "Could not update worry type."));
    }
  };

  const handleReviewIntensityChange = async (reviewIntensity: number | null) => {
    if (!worry) return;
    const previousReview = worry.review_intensity;
    setActionError(null);
    setWorry((prev) =>
      prev ? { ...prev, review_intensity: reviewIntensity } : prev
    );
    try {
      const updated = await patchWorry(worry.id, {
        review_intensity: reviewIntensity,
      });
      setWorry((prev) =>
        prev ? { ...updated, sub_worries: prev.sub_worries } : prev
      );
    } catch (err) {
      setWorry((prev) =>
        prev ? { ...prev, review_intensity: previousReview } : prev
      );
      setActionError(
        getErrorMessage(err, "Could not update intensity rating.")
      );
    }
  };

  const handleDeleteMain = async () => {
    if (!worry) return;
    setBusy(true);
    setActionError(null);
    const parentId = worry.parent_id;
    try {
      await removeWorry(worry.id);
      router.push(parentId ? `/worries/${parentId}` : "/worry-period");
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not delete worry."));
      setConfirmDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSubWorry = async (sub: Worry) => {
    setBusy(true);
    setActionError(null);
    try {
      await toggleWorry(sub);
      await loadDetail();
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not update sub-worry."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Stack spacing={2.5} sx={{ maxWidth: 720, mx: "auto", width: "100%" }}>
        <Skeleton variant="rounded" height={36} width={180} />
        <Skeleton variant="rounded" height={240} />
        <Skeleton variant="rounded" height={200} />
      </Stack>
    );
  }

  if (loadError || !worry) {
    return (
      <Stack spacing={2} sx={{ maxWidth: 640, mx: "auto", width: "100%" }}>
        <Box>
          <Button
            component={Link}
            href="/worry-period"
            startIcon={<ArrowBackRoundedIcon />}
          >
            Back to Worry Period
          </Button>
        </Box>
        <Alert severity="error" sx={{ borderRadius: "12px" }}>
          {loadError || "Worry not found."}
        </Alert>
      </Stack>
    );
  }

  const isFuture = isScheduledForFuture(worry.scheduled_for, todayKey);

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

      {/* Parent breadcrumb card when viewing a sub-worry */}
      {worry.parent && (
        <Card
          sx={{
            bgcolor: "#F6E5E9",
            border: "1px solid #DFB7C2",
          }}
        >
          <CardContent sx={{ py: 1.5, px: 2.25, "&:last-child": { pb: 1.5 } }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", minWidth: 0 }}
              >
                <SubdirectoryArrowRightRoundedIcon
                  fontSize="small"
                  color="primary"
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    color="primary.dark"
                    sx={{ fontWeight: 700, display: "block" }}
                  >
                    Sub-worry of
                  </Typography>
                  <Typography
                    variant="body2"
                    component={Link}
                    href={`/worries/${worry.parent.id}`}
                    sx={{
                      color: "primary.dark",
                      fontWeight: 600,
                      textDecoration: "none",
                      "&:hover": { textDecoration: "underline" },
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {worry.parent.content}
                  </Typography>
                </Box>
              </Stack>

              <Button
                component={Link}
                href={`/worries/${worry.parent.id}`}
                size="small"
                color="primary"
                endIcon={<ChevronRightRoundedIcon />}
                sx={{ flexShrink: 0 }}
              >
                Parent
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}

      <WorryMainCard
        key={worry.id}
        worry={worry}
        subWorryCount={subWorries.length}
        allSubWorriesResolved={allSubWorriesResolved}
        todayKey={todayKey}
        tomorrowKey={tomorrowKey}
        isFuture={isFuture}
        busy={busy}
        onToggleResolve={() => handleToggleMain("resolved")}
        onMarkFaded={() => handleToggleMain("faded")}
        onRequestDelete={() => setConfirmDeleteOpen(true)}
        onSaveTitle={handleSaveTitle}
        onSaveNotes={handleSaveNotes}
        onScheduleChange={handleScheduleChange}
        onCategoryChange={handleCategoryChange}
        onReviewIntensityChange={handleReviewIntensityChange}
      />

      {(worry.category === "actionable" || subWorries.length > 0) && (
        <WorryBreakdownCard
          key={`breakdown-${worry.id}`}
          worryId={worry.id}
          allowCreate={worry.category === "actionable"}
          subWorries={subWorries}
          todayKey={todayKey}
          tomorrowKey={tomorrowKey}
          parentBusy={busy}
          onAddSubWorry={addWorry}
          onToggleSubWorry={handleToggleSubWorry}
          onReload={loadDetail}
          onToast={setToast}
        />
      )}

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => !busy && setConfirmDeleteOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete this worry?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete this worry.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmDeleteOpen(false)}
            color="inherit"
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={busy}
            onClick={() => void handleDeleteMain()}
          >
            {busy ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <ResolveWithSubWorriesDialog
        open={confirmCompleteOpen}
        openSubCount={openSubCount}
        busy={busy}
        confirmLabel={
          pendingResolutionType === "faded"
            ? "This faded on its own"
            : worry.category === "non_actionable"
              ? "Let It Go"
              : "Resolve Worry"
        }
        onClose={() => setConfirmCompleteOpen(false)}
        onConfirm={async () => {
          const ok = await executeToggleMain(pendingResolutionType);
          if (ok) {
            setConfirmCompleteOpen(false);
            setToast(
              pendingResolutionType === "faded"
                ? "Marked as faded — open sub-worries kept as standalone worries"
                : "Resolved — open sub-worries kept as standalone worries"
            );
          }
        }}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        message={toast}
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
