"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import NotesRoundedIcon from "@mui/icons-material/NotesRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import DatePickerField from "@/components/DatePickerField";
import { useWorryApp } from "@/components/WorryProvider";
import { fetchWorry, suggestSubWorries } from "@/lib/api";
import {
  formatScheduledDateLabel,
  isScheduledForFuture,
  toLocalDateKey,
} from "@/lib/time";
import type { SuggestionTiming, Worry } from "@/lib/types";

interface EditableSuggestion {
  key: string;
  selected: boolean;
  content: string;
  timing: SuggestionTiming;
}

export default function WorryDetailView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { schedule, addWorry, patchWorry, toggleWorry, removeWorry } =
    useWorryApp();

  const worryId = Number(params.id);

  const [worry, setWorry] = React.useState<Worry | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [editingTitle, setEditingTitle] = React.useState(false);
  const [titleDraft, setTitleDraft] = React.useState("");
  const [notesDraft, setNotesDraft] = React.useState<string | null>(null);
  const [customDateOpen, setCustomDateOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const [subContent, setSubContent] = React.useState("");
  const [subScheduleMode, setSubScheduleMode] = React.useState<
    "today" | "tomorrow" | "custom"
  >("today");
  const [subCustomDate, setSubCustomDate] = React.useState("");
  const [subSubmitting, setSubSubmitting] = React.useState(false);
  const [subError, setSubError] = React.useState<string | null>(null);

  const [suggestionsLoading, setSuggestionsLoading] = React.useState(false);
  const [suggestionsError, setSuggestionsError] = React.useState<string | null>(
    null
  );
  const [suggestions, setSuggestions] = React.useState<EditableSuggestion[]>(
    []
  );
  const [addingSuggestions, setAddingSuggestions] = React.useState(false);

  const todayKey = schedule.todayKey;
  const tomorrowKey = React.useMemo(() => {
    const [y, m, d] = todayKey.split("-").map(Number);
    if (!y || !m || !d) return "";
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + 1);
    return toLocalDateKey(dt);
  }, [todayKey]);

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
      setLoadError(
        err instanceof Error ? err.message : "Could not load worry."
      );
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
        setNotesDraft(null);
        setEditingTitle(false);
        setSuggestions([]);
        setSuggestionsError(null);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load worry."
        );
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
    () => subWorries.filter((sw) => sw.status === "pending").length,
    [subWorries]
  );

  const allSubWorriesCompleted =
    subWorries.length > 0 && openSubCount === 0;

  const currentNotes = notesDraft ?? worry?.notes ?? "";
  const notesDirty =
    notesDraft !== null && notesDraft !== (worry?.notes ?? "");

  const executeToggleMain = async () => {
    if (!worry) return;
    const wasCompleted = worry.status === "completed";
    setBusy(true);
    try {
      await toggleWorry(worry);
      await loadDetail();
      if (wasCompleted) {
        setToast("Moved back to active Worry Period");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMain = () => {
    if (!worry) return;
    if (worry.status === "pending" && openSubCount > 0) {
      setConfirmCompleteOpen(true);
      return;
    }
    void executeToggleMain();
  };

  const handleSaveTitle = async () => {
    if (!worry) return;
    const trimmed = titleDraft.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await patchWorry(worry.id, { content: trimmed });
      setEditingTitle(false);
      await loadDetail();
      setToast("Worry updated");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!worry) return;
    setBusy(true);
    try {
      await patchWorry(worry.id, {
        notes: currentNotes.trim() ? currentNotes : null,
      });
      setNotesDraft(null);
      await loadDetail();
      setToast("Notes saved");
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleChange = async (scheduledFor: string | null) => {
    if (!worry) return;
    setBusy(true);
    try {
      await patchWorry(worry.id, { scheduled_for: scheduledFor });
      await loadDetail();
      setToast(
        scheduledFor && scheduledFor > todayKey
          ? `Scheduled for ${formatScheduledDateLabel(scheduledFor, todayKey)}`
          : "Scheduled for current Worry Period"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMain = async () => {
    if (!worry) return;
    setBusy(true);
    const parentId = worry.parent_id;
    try {
      await removeWorry(worry.id);
      router.push(parentId ? `/worries/${parentId}` : "/worry-period");
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubWorry = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!worry) return;
    const trimmed = subContent.trim();
    if (!trimmed) {
      setSubError("Write a small concrete step first.");
      return;
    }

    let scheduledFor: string | null = null;
    if (subScheduleMode === "tomorrow") {
      scheduledFor = tomorrowKey || null;
    } else if (subScheduleMode === "custom") {
      if (!subCustomDate) {
        setSubError("Pick a date for this sub-worry.");
        return;
      }
      scheduledFor = subCustomDate;
    }

    setSubSubmitting(true);
    setSubError(null);
    try {
      await addWorry({
        content: trimmed,
        parent_id: worry.id,
        scheduled_for: scheduledFor,
      });
      setSubContent("");
      setSubScheduleMode("today");
      setSubCustomDate("");
      await loadDetail();
      setToast(
        scheduledFor && scheduledFor > todayKey
          ? `Sub-worry scheduled for ${formatScheduledDateLabel(scheduledFor, todayKey)}`
          : "Sub-worry added to current Worry Period"
      );
    } catch (err) {
      setSubError(
        err instanceof Error ? err.message : "Could not add sub-worry."
      );
    } finally {
      setSubSubmitting(false);
    }
  };

  const handleToggleSubWorry = async (sub: Worry) => {
    setBusy(true);
    try {
      await toggleWorry(sub);
      await loadDetail();
    } finally {
      setBusy(false);
    }
  };

  const handleSuggestSteps = async () => {
    if (!worry || suggestionsLoading) return;
    setSuggestionsLoading(true);
    setSuggestionsError(null);
    try {
      const items = await suggestSubWorries(worry.id);
      const stamp = Date.now();
      const mapped: EditableSuggestion[] = items.map((item, idx) => ({
        key: `${stamp}-${idx}`,
        selected: false,
        content: item.content,
        timing: item.timing,
      }));
      setSuggestions(mapped);
      if (mapped.length === 0) {
        setSuggestionsError(
          "No new suggestions right now. Try adding a bit more detail in your notes or add a step manually."
        );
      }
    } catch (err) {
      setSuggestionsError(
        err instanceof Error ? err.message : "Could not generate suggestions."
      );
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const handleToggleSuggestion = (key: string) => {
    setSuggestions((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleUpdateSuggestionContent = (key: string, content: string) => {
    setSuggestions((prev) =>
      prev.map((item) => (item.key === key ? { ...item, content } : item))
    );
  };

  const handleUpdateSuggestionTiming = (
    key: string,
    timing: SuggestionTiming
  ) => {
    setSuggestions((prev) =>
      prev.map((item) => (item.key === key ? { ...item, timing } : item))
    );
  };

  const selectedSuggestionCount = suggestions.filter(
    (s) => s.selected && s.content.trim().length > 0
  ).length;

  const nonEmptySuggestionCount = suggestions.filter(
    (s) => s.content.trim().length > 0
  ).length;

  const addSuggestionItems = async (itemsToAdd: EditableSuggestion[]) => {
    if (!worry || addingSuggestions || itemsToAdd.length === 0) return;

    setAddingSuggestions(true);
    setSuggestionsError(null);
    try {
      for (const item of itemsToAdd) {
        await addWorry({
          content: item.content.trim(),
          parent_id: worry.id,
          scheduled_for:
            item.timing === "next_period" ? tomorrowKey || null : null,
        });
      }
      setSuggestions([]);
      await loadDetail();
      setToast(
        `${itemsToAdd.length} suggested ${
          itemsToAdd.length === 1 ? "sub-worry" : "sub-worries"
        } added`
      );
    } catch (err) {
      setSuggestionsError(
        err instanceof Error ? err.message : "Could not add sub-worries."
      );
    } finally {
      setAddingSuggestions(false);
    }
  };

  const handleAddSelectedSuggestions = () => {
    const toAdd = suggestions.filter(
      (s) => s.selected && s.content.trim().length > 0
    );
    void addSuggestionItems(toAdd);
  };

  const handleAddAllSuggestions = () => {
    const toAdd = suggestions.filter((s) => s.content.trim().length > 0);
    void addSuggestionItems(toAdd);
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

  const isCompleted = worry.status === "completed";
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
                    component={Link}
                    href={`/worries/${worry.parent.id}`}
                    variant="body2"
                    color="primary.main"
                    sx={{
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

      {/* Main Worry Detail Card */}
      <Card
        sx={
          isCompleted
            ? {
                bgcolor: "#F4F8F5",
                borderColor: "#C7DFCD",
              }
            : undefined
        }
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={2.5}>
            <Stack spacing={1.75}>
              <Stack
                direction="row"
                spacing={1.25}
                sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
              >
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  {editingTitle ? (
                    <Stack spacing={1.25}>
                      <TextField
                        fullWidth
                        multiline
                        minRows={2}
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        autoFocus
                      />
                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<CheckRoundedIcon />}
                          disabled={busy || !titleDraft.trim()}
                          onClick={() => void handleSaveTitle()}
                        >
                          Save
                        </Button>
                        <Button
                          size="small"
                          color="inherit"
                          startIcon={<CloseRoundedIcon />}
                          onClick={() => setEditingTitle(false)}
                        >
                          Cancel
                        </Button>
                      </Stack>
                    </Stack>
                  ) : (
                    <Typography
                      variant="h5"
                      component="h1"
                      color="text.primary"
                      sx={{ wordBreak: "break-word" }}
                    >
                      {worry.content}
                    </Typography>
                  )}
                </Box>

                {!editingTitle && (
                  <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                    <IconButton
                      size="small"
                      aria-label="Edit worry"
                      onClick={() => {
                        setTitleDraft(worry.content);
                        setEditingTitle(true);
                      }}
                    >
                      <EditRoundedIcon fontSize="small" />
                    </IconButton>
                    <Tooltip
                      title={
                        subWorries.length > 0
                          ? "Worries with sub-worries can’t be deleted — resolve them instead"
                          : "Delete worry"
                      }
                    >
                      <span>
                        <IconButton
                          size="small"
                          color="error"
                          aria-label="Delete worry"
                          disabled={subWorries.length > 0}
                          onClick={() => setConfirmDeleteOpen(true)}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                )}
              </Stack>

              {!editingTitle && (
                <Stack
                  direction="row"
                  spacing={1.25}
                  useFlexGap
                  sx={{ flexWrap: "wrap", alignItems: "center" }}
                >
                  {isCompleted ? (
                    <>
                      <Chip
                        size="small"
                        color="success"
                        icon={<CheckCircleRoundedIcon />}
                        label={
                          worry.completed_at
                            ? `Resolved ${new Date(
                                worry.completed_at
                              ).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}`
                            : "Resolved"
                        }
                      />
                      <Button
                        variant="outlined"
                        color="primary"
                        size="small"
                        disabled={busy}
                        startIcon={<ReplayRoundedIcon />}
                        onClick={() => void handleToggleMain()}
                        sx={{ minHeight: 36 }}
                      >
                        Reworry
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      disabled={busy}
                      startIcon={<CheckRoundedIcon />}
                      onClick={() => void handleToggleMain()}
                      sx={{ minHeight: 36 }}
                    >
                      Resolve Worry
                    </Button>
                  )}
                </Stack>
              )}
            </Stack>

            {!isCompleted && allSubWorriesCompleted && (
              <Alert
                severity="success"
                icon={<CheckCircleRoundedIcon />}
                sx={{ borderRadius: "12px" }}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => void handleToggleMain()}
                    disabled={busy}
                  >
                    Resolve Worry
                  </Button>
                }
              >
                All {subWorries.length} sub-worries are resolved—ready to close
                this worry?
              </Alert>
            )}

            <Divider />

            {/* Schedule for Worry Period */}
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", mb: 1 }}
              >
                <EventRoundedIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Worry Period Schedule
                </Typography>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ flexWrap: "wrap", alignItems: "center" }}
              >
                <Chip
                  label="Current Worry Period"
                  clickable
                  disabled={busy}
                  onClick={() => {
                    setCustomDateOpen(false);
                    void handleScheduleChange(null);
                  }}
                  color={!isFuture ? "primary" : "default"}
                  variant={!isFuture ? "filled" : "outlined"}
                />
                {tomorrowKey && (
                  <Chip
                    label={formatScheduledDateLabel(tomorrowKey, todayKey)}
                    clickable
                    disabled={busy}
                    onClick={() => {
                      setCustomDateOpen(false);
                      void handleScheduleChange(tomorrowKey);
                    }}
                    color={
                      worry.scheduled_for === tomorrowKey
                        ? "primary"
                        : "default"
                    }
                    variant={
                      worry.scheduled_for === tomorrowKey
                        ? "filled"
                        : "outlined"
                    }
                  />
                )}
                <Chip
                  label={
                    isFuture && worry.scheduled_for !== tomorrowKey
                      ? formatScheduledDateLabel(worry.scheduled_for, todayKey)
                      : "Pick date"
                  }
                  clickable
                  disabled={busy}
                  onClick={() => setCustomDateOpen((prev) => !prev)}
                  color={
                    customDateOpen ||
                    (isFuture && worry.scheduled_for !== tomorrowKey)
                      ? "primary"
                      : "default"
                  }
                  variant={
                    customDateOpen ||
                    (isFuture && worry.scheduled_for !== tomorrowKey)
                      ? "filled"
                      : "outlined"
                  }
                />
              </Stack>

              {customDateOpen && (
                <Box sx={{ mt: 1.5, maxWidth: 260 }}>
                  <DatePickerField
                    label="Schedule date"
                    value={worry.scheduled_for ?? todayKey}
                    minDate={todayKey}
                    todayDate={todayKey}
                    disabled={busy}
                    onChange={(dateKey) => {
                      if (dateKey) {
                        void handleScheduleChange(dateKey);
                      }
                    }}
                  />
                </Box>
              )}
            </Box>

            {/* Notes */}
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", mb: 1 }}
              >
                <NotesRoundedIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Notes & Next Thoughts
                </Typography>
              </Stack>
              <TextField
                multiline
                minRows={3}
                maxRows={8}
                fullWidth
                placeholder="Jot down context, options, or what you've already tried..."
                value={currentNotes}
                onChange={(e) => setNotesDraft(e.target.value)}
              />
              {notesDirty && (
                <Box sx={{ mt: 1.25 }}>
                  <Button
                    variant="contained"
                    size="small"
                    disabled={busy}
                    onClick={() => void handleSaveNotes()}
                  >
                    Save Notes
                  </Button>
                </Box>
              )}
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Break Down Into Sub-Worries Card */}
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
              }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <AccountTreeRoundedIcon color="primary" />
                <Box>
                  <Typography variant="h6">
                    Break Down Into Sub-Worries
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Split this worry into smaller actionable steps for now or a
                    later Worry Period.
                  </Typography>
                </Box>
              </Stack>

              <Button
                variant="outlined"
                size="small"
                startIcon={
                  suggestionsLoading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <AutoAwesomeRoundedIcon fontSize="small" />
                  )
                }
                onClick={handleSuggestSteps}
                disabled={suggestionsLoading || addingSuggestions || busy}
                sx={{ flexShrink: 0, borderRadius: "10px" }}
              >
                {suggestionsLoading
                  ? "Thinking..."
                  : suggestions.length > 0
                  ? "Suggest again"
                  : "Suggest steps"}
              </Button>
            </Stack>

            {suggestionsError && (
              <Alert
                severity="error"
                onClose={() => setSuggestionsError(null)}
                sx={{ borderRadius: "12px" }}
              >
                {suggestionsError}
              </Alert>
            )}

            {suggestions.length > 0 && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: "12px",
                  bgcolor: "#FBF5F6",
                  border: "1px solid #E2C6CC",
                }}
              >
                <Stack spacing={1.5}>
                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: "primary.main" }}
                    >
                      Suggested steps
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Select any steps you want to add, or edit text and timing
                      before saving.
                    </Typography>
                  </Box>

                  <Stack spacing={1}>
                    {suggestions.map((item) => (
                      <Box
                        key={item.key}
                        sx={{
                          p: 1.25,
                          borderRadius: "10px",
                          bgcolor: "#FFFFFF",
                          border: "1px solid",
                          borderColor: item.selected
                            ? "primary.main"
                            : "#EAE0E3",
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "flex-start" }}
                        >
                          <Checkbox
                            size="small"
                            checked={item.selected}
                            onChange={() => handleToggleSuggestion(item.key)}
                            disabled={addingSuggestions}
                            sx={{ p: 0.5, mt: 0.25 }}
                          />
                          <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                            <TextField
                              size="small"
                              fullWidth
                              multiline
                              minRows={1}
                              maxRows={4}
                              value={item.content}
                              onChange={(e) =>
                                handleUpdateSuggestionContent(
                                  item.key,
                                  e.target.value
                                )
                              }
                              disabled={addingSuggestions}
                              sx={{ bgcolor: "#FFFFFF" }}
                            />
                            <Stack
                              direction="row"
                              spacing={0.75}
                              sx={{ flexWrap: "wrap", gap: 0.75 }}
                            >
                              <Chip
                                size="small"
                                label="This Worry Period"
                                clickable
                                color={
                                  item.timing === "this_period"
                                    ? "primary"
                                    : "default"
                                }
                                variant={
                                  item.timing === "this_period"
                                    ? "filled"
                                    : "outlined"
                                }
                                onClick={() =>
                                  handleUpdateSuggestionTiming(
                                    item.key,
                                    "this_period"
                                  )
                                }
                              />
                              <Chip
                                size="small"
                                label="Tomorrow"
                                clickable
                                color={
                                  item.timing === "next_period"
                                    ? "primary"
                                    : "default"
                                }
                                variant={
                                  item.timing === "next_period"
                                    ? "filled"
                                    : "outlined"
                                }
                                onClick={() =>
                                  handleUpdateSuggestionTiming(
                                    item.key,
                                    "next_period"
                                  )
                                }
                              />
                            </Stack>
                          </Stack>
                        </Stack>
                      </Box>
                    ))}
                  </Stack>

                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Button
                      size="small"
                      variant="text"
                      onClick={() => setSuggestions([])}
                      disabled={addingSuggestions}
                    >
                      Dismiss
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={
                        nonEmptySuggestionCount === 0 || addingSuggestions
                      }
                      onClick={handleAddAllSuggestions}
                    >
                      Add all
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      disabled={
                        selectedSuggestionCount === 0 || addingSuggestions
                      }
                      onClick={handleAddSelectedSuggestions}
                      startIcon={
                        addingSuggestions ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          <AddRoundedIcon fontSize="small" />
                        )
                      }
                    >
                      {addingSuggestions
                        ? "Adding..."
                        : `Add (${selectedSuggestionCount})`}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}

            <Box
              component="form"
              onSubmit={handleAddSubWorry}
              sx={{
                p: 2,
                borderRadius: "12px",
                bgcolor: "#FAF6F7",
                border: "1px solid #EFE3E6",
              }}
            >
              <Stack spacing={1.5}>
                {subError && (
                  <Alert severity="error" sx={{ borderRadius: "12px" }}>
                    {subError}
                  </Alert>
                )}

                <TextField
                  label="New sub-worry or smaller step"
                  placeholder="e.g., Text Tanya about job, Book florist call..."
                  multiline
                  minRows={2}
                  maxRows={6}
                  fullWidth
                  value={subContent}
                  onChange={(e) => setSubContent(e.target.value)}
                  sx={{ bgcolor: "#FFFFFF", borderRadius: "16px" }}
                />

                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap", alignItems: "center" }}
                >
                  <Chip
                    size="small"
                    label="This Worry Period"
                    clickable
                    onClick={() => setSubScheduleMode("today")}
                    color={subScheduleMode === "today" ? "primary" : "default"}
                    variant={
                      subScheduleMode === "today" ? "filled" : "outlined"
                    }
                  />
                  {tomorrowKey && (
                    <Chip
                      size="small"
                      label={`Next (${formatScheduledDateLabel(tomorrowKey, todayKey)})`}
                      clickable
                      onClick={() => setSubScheduleMode("tomorrow")}
                      color={
                        subScheduleMode === "tomorrow" ? "primary" : "default"
                      }
                      variant={
                        subScheduleMode === "tomorrow" ? "filled" : "outlined"
                      }
                    />
                  )}
                  <Chip
                    size="small"
                    label="Pick date"
                    clickable
                    onClick={() => {
                      setSubScheduleMode("custom");
                      if (!subCustomDate && (tomorrowKey || todayKey)) {
                        setSubCustomDate(tomorrowKey || todayKey);
                      }
                    }}
                    color={subScheduleMode === "custom" ? "primary" : "default"}
                    variant={
                      subScheduleMode === "custom" ? "filled" : "outlined"
                    }
                  />
                </Stack>

                {subScheduleMode === "custom" && (
                  <Box sx={{ maxWidth: 260 }}>
                    <DatePickerField
                      label="Date"
                      value={subCustomDate}
                      minDate={todayKey}
                      todayDate={todayKey}
                      disabled={subSubmitting}
                      onChange={(dateKey) => setSubCustomDate(dateKey)}
                    />
                  </Box>
                )}

                <Box>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="small"
                    disabled={subSubmitting}
                    startIcon={
                      subSubmitting ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <AddRoundedIcon />
                      )
                    }
                  >
                    {subSubmitting ? "Adding..." : "Add Sub-Worry"}
                  </Button>
                </Box>
              </Stack>
            </Box>

            {subWorries.length > 0 && (
              <Stack spacing={1}>
                {subWorries.map((sub) => {
                  const subDone = sub.status === "completed";
                  const subFuture = isScheduledForFuture(
                    sub.scheduled_for,
                    todayKey
                  );

                  return (
                    <Box
                      key={sub.id}
                      sx={{
                        px: 1.5,
                        py: 1.25,
                        borderRadius: "12px",
                        border: "1px solid",
                        borderColor: subDone ? "#EFE3E6" : "#E5CDD3",
                        bgcolor: subDone ? "#FAF6F7" : "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                      }}
                    >
                      <Checkbox
                        size="small"
                        checked={subDone}
                        disabled={busy}
                        onChange={() => void handleToggleSubWorry(sub)}
                        color="primary"
                        slotProps={{
                          input: {
                            "aria-label": `Mark "${sub.content}" as ${subDone ? "pending" : "resolved"}`,
                          },
                        }}
                      />

                      <Box
                        component={Link}
                        href={`/worries/${sub.id}`}
                        sx={{
                          flexGrow: 1,
                          minWidth: 0,
                          textDecoration: "none",
                          color: "inherit",
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            textDecoration: subDone ? "line-through" : "none",
                            color: subDone ? "text.secondary" : "text.primary",
                            fontWeight: 500,
                            wordBreak: "break-word",
                          }}
                        >
                          {sub.content}
                        </Typography>

                        <Stack
                          direction="row"
                          spacing={0.75}
                          useFlexGap
                          sx={{ mt: 0.5, flexWrap: "wrap", alignItems: "center" }}
                        >
                          {subFuture && (
                            <Chip
                              size="small"
                              label={formatScheduledDateLabel(
                                sub.scheduled_for,
                                todayKey
                              )}
                              sx={{
                                height: 20,
                                fontSize: "0.7rem",
                                bgcolor: "#F6E5E9",
                                color: "#520E20",
                              }}
                            />
                          )}
                          {sub.sub_worry_counts.total > 0 && (
                            <Chip
                              size="small"
                              label={`${sub.sub_worry_counts.completed}/${sub.sub_worry_counts.total} steps`}
                              variant="outlined"
                              sx={{ height: 20, fontSize: "0.7rem" }}
                            />
                          )}
                        </Stack>
                      </Box>

                      <IconButton
                        component={Link}
                        href={`/worries/${sub.id}`}
                        size="small"
                        aria-label={`Open ${sub.content}`}
                      >
                        <ChevronRightRoundedIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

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

      <Dialog
        open={confirmCompleteOpen}
        onClose={() => !busy && setConfirmCompleteOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Resolve worry with open sub-worries?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This worry still has {openSubCount} open sub-
            {openSubCount === 1 ? "worry" : "worries"}. Resolving it will keep{" "}
            {openSubCount === 1
              ? "that step as a standalone worry"
              : "those steps as standalone worries"}{" "}
            in your active list.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmCompleteOpen(false)}
            color="inherit"
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={busy}
            onClick={() => {
              void executeToggleMain().then(() => {
                setConfirmCompleteOpen(false);
                setToast(
                  "Resolved — open sub-worries kept as standalone worries"
                );
              });
            }}
          >
            {busy ? "Resolving..." : "Resolve Worry"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        message={toast}
      />
    </Stack>
  );
}
