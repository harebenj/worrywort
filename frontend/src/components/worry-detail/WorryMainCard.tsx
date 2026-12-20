"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudQueueRoundedIcon from "@mui/icons-material/CloudQueueRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import NotesRoundedIcon from "@mui/icons-material/NotesRounded";
import PsychologyRoundedIcon from "@mui/icons-material/PsychologyRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import DatePickerField from "@/components/DatePickerField";
import IntensityPicker from "@/components/IntensityPicker";
import DistressSkillsCallout from "@/components/worry-detail/DistressSkillsCallout";
import PastPerspectivesPanel from "@/components/worry-detail/PastPerspectivesPanel";
import { formatIntensitySummary } from "@/lib/intensity";
import { formatScheduledDateLabel } from "@/lib/time";
import type { Worry, WorryCategory } from "@/lib/types";

const NON_ACTIONABLE_PROMPTS = [
  "Is this happening right now, or is it a 'what if'?",
  "What would I tell a close friend with this worry?",
  "What is a realistic middle-ground outcome?",
] as const;

const SELECTOR_CHIP_SX = {
  height: 36,
  borderRadius: 999,
  px: 0.75,
} as const;

interface WorryMainCardProps {
  worry: Worry;
  subWorryCount: number;
  allSubWorriesResolved: boolean;
  todayKey: string;
  tomorrowKey: string;
  isFuture: boolean;
  busy: boolean;
  onToggleResolve: () => void;
  onMarkFaded: () => void;
  onRequestDelete: () => void;
  onSaveTitle: (content: string) => Promise<boolean>;
  onSaveNotes: (notes: string | null) => Promise<boolean>;
  onScheduleChange: (scheduledFor: string | null) => Promise<void>;
  onCategoryChange: (category: WorryCategory) => Promise<void>;
  onReviewIntensityChange: (intensity: number | null) => Promise<void>;
}

export default function WorryMainCard({
  worry,
  subWorryCount,
  allSubWorriesResolved,
  todayKey,
  tomorrowKey,
  isFuture,
  busy,
  onToggleResolve,
  onMarkFaded,
  onRequestDelete,
  onSaveTitle,
  onSaveNotes,
  onScheduleChange,
  onCategoryChange,
  onReviewIntensityChange,
}: WorryMainCardProps) {
  const [editingTitle, setEditingTitle] = React.useState(false);
  const [titleDraft, setTitleDraft] = React.useState(worry.content);
  const [notesDraft, setNotesDraft] = React.useState<string | null>(null);
  const [customDateOpen, setCustomDateOpen] = React.useState(false);
  const [scheduleOpen, setScheduleOpen] = React.useState(false);

  const isCompleted = worry.status === "completed";
  const isHypothetical = worry.category === "non_actionable";
  const resolveActionLabel = isHypothetical ? "Let It Go" : "Resolve Worry";
  const currentNotes = notesDraft ?? worry.notes ?? "";
  const notesDirty =
    notesDraft !== null && notesDraft !== (worry.notes ?? "");
  const showNotesSection =
    isCompleted || worry.category !== null || currentNotes.trim().length > 0;
  const showScheduleSection =
    !isCompleted && (worry.category !== null || isFuture);
  const completedIntensityLabel = formatIntensitySummary(
    worry.initial_intensity,
    worry.review_intensity
  );

  const activeIntensity = worry.review_intensity ?? worry.initial_intensity;
  const intensityDelta =
    worry.initial_intensity !== null && worry.review_intensity !== null
      ? worry.initial_intensity - worry.review_intensity
      : null;

  const handleConfirmTitle = async () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) return;
    const ok = await onSaveTitle(trimmed);
    if (ok) {
      setEditingTitle(false);
    }
  };

  const handleConfirmNotes = async () => {
    const ok = await onSaveNotes(currentNotes.trim() ? currentNotes : null);
    if (ok) {
      setNotesDraft(null);
    }
  };

  const handleAppendToNotes = (snippet: string, trailingNewline = false) => {
    const trimmed = currentNotes.trimEnd();
    const prefix = trimmed ? `${trimmed}\n\n` : "";
    setNotesDraft(`${prefix}${snippet}${trailingNewline ? "\n" : ""}`);
  };

  return (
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
                        onClick={() => void handleConfirmTitle()}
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
                      subWorryCount > 0
                        ? "Worries with sub-worries can’t be deleted — resolve them instead"
                        : "Delete worry"
                    }
                  >
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label="Delete worry"
                        disabled={subWorryCount > 0}
                        onClick={onRequestDelete}
                      >
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              )}
            </Stack>

            {!editingTitle && isCompleted && (
              <Stack
                direction="row"
                spacing={1.25}
                useFlexGap
                sx={{ flexWrap: "wrap", alignItems: "center" }}
              >
                <Chip
                  size="small"
                  color="success"
                  icon={<CheckCircleRoundedIcon />}
                  label={(() => {
                    const verb =
                      worry.resolution_type === "faded"
                        ? "Faded on its own"
                        : "Resolved";
                    return worry.completed_at
                      ? `${verb} · ${new Date(
                          worry.completed_at
                        ).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}`
                      : verb;
                  })()}
                />
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  disabled={busy}
                  startIcon={<ReplayRoundedIcon />}
                  onClick={onToggleResolve}
                >
                  Reworry
                </Button>
                {completedIntensityLabel && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={completedIntensityLabel}
                  />
                )}
              </Stack>
            )}
          </Stack>

          <Divider />

          {/* Intensity Check-In & High-Distress DBT Callout */}
          {!isCompleted && (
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
                  <SpeedRoundedIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Intensity Check-In
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  spacing={0.75}
                  useFlexGap
                  sx={{ flexWrap: "wrap", alignItems: "center" }}
                >
                  {worry.initial_intensity !== null && (
                    <Chip
                      size="small"
                      label={`At capture: ${worry.initial_intensity}/10`}
                      sx={{
                        height: 22,
                        fontSize: "0.72rem",
                        bgcolor: "#F6E5E9",
                        color: "#520E20",
                        fontWeight: 600,
                      }}
                    />
                  )}
                  {intensityDelta !== null && intensityDelta > 0 && (
                    <Chip
                      size="small"
                      label={`↓ Dropped ${intensityDelta}`}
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
              </Stack>

              <IntensityPicker
                label={
                  worry.initial_intensity !== null
                    ? "How intense does it feel right now? (Optional)"
                    : "How intense does this feel right now? (Optional)"
                }
                value={worry.review_intensity}
                referenceValue={worry.initial_intensity}
                onChange={(val) => void onReviewIntensityChange(val)}
              />

              {activeIntensity !== null && activeIntensity >= 7 && (
                <DistressSkillsCallout intensity={activeIntensity} />
              )}
            </Stack>
          )}

          {/* Quick Check: Did this worry fade on its own? */}
          {!isCompleted && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.25}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                pt: 0.25,
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <SpaRoundedIcon fontSize="small" color="primary" />
                <Typography variant="body2" color="text.secondary">
                  Lost its urgency after waiting?
                </Typography>
              </Stack>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                disabled={busy}
                startIcon={<SpaRoundedIcon fontSize="small" />}
                onClick={onMarkFaded}
                sx={{
                  flexShrink: 0,
                  bgcolor: "#FFFFFF",
                  borderColor: "#D8C7CC",
                  color: "text.secondary",
                  "&:hover": {
                    borderColor: "primary.main",
                    color: "primary.main",
                    bgcolor: "#FAF6F7",
                  },
                }}
              >
                This faded on its own
              </Button>
            </Stack>
          )}

          {/* Worry Type (Actionable vs Hypothetical) */}
          <Box
            sx={
              worry.category === null
                ? {
                    p: 2,
                    borderRadius: "12px",
                    bgcolor: "#FAF6F7",
                    border: "1px dashed #D7A8B4",
                  }
                : undefined
            }
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", mb: 0.75 }}
            >
              <PsychologyRoundedIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {worry.category === null
                  ? "Is this actionable or hypothetical?"
                  : "Worry Type"}
              </Typography>
            </Stack>

            {worry.category === null && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 1.5 }}
              >
                Choose how to handle this during Worry Period so we can guide
                the next step:
              </Typography>
            )}

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: "wrap", alignItems: "center" }}
            >
              <Chip
                icon={<BoltRoundedIcon fontSize="small" />}
                label="Actionable"
                clickable
                onClick={() =>
                  void onCategoryChange(
                    worry.category === "actionable" ? null : "actionable"
                  )
                }
                color={worry.category === "actionable" ? "primary" : "default"}
                variant={
                  worry.category === "actionable" ? "filled" : "outlined"
                }
                sx={SELECTOR_CHIP_SX}
              />
              <Chip
                icon={<CloudQueueRoundedIcon fontSize="small" />}
                label="Hypothetical / Out of my control"
                clickable
                onClick={() =>
                  void onCategoryChange(
                    worry.category === "non_actionable"
                      ? null
                      : "non_actionable"
                  )
                }
                color={
                  worry.category === "non_actionable" ? "secondary" : "default"
                }
                variant={
                  worry.category === "non_actionable" ? "filled" : "outlined"
                }
                sx={SELECTOR_CHIP_SX}
              />
            </Stack>

            {worry.category === "actionable" && (
              <Box
                sx={{
                  mt: 1.25,
                  p: 1.5,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Typography
                  variant="caption"
                  color="primary.dark"
                  sx={{ fontWeight: 700, display: "block" }}
                >
                  Problem-Solving Focus
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pick one realistic next step or break this into smaller
                  sub-worries below, or reschedule it once you’ve thought it
                  through.
                </Typography>
                {!isCompleted && (
                  <PastPerspectivesPanel
                    worryId={worry.id}
                    variant="actionable"
                    onCopyToNotes={(text) => handleAppendToNotes(text)}
                  />
                )}
              </Box>
            )}

            {worry.category === "non_actionable" && (
              <Box
                sx={{
                  mt: 1.25,
                  p: 1.5,
                  borderRadius: "12px",
                  bgcolor: "#F5F3F8",
                  border: "1px solid #DFD8EA",
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: "#4A3B5C", display: "block" }}
                >
                  Reality-Check & Let Go
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1 }}
                >
                  Hypothetical or uncontrollable worries can’t be fixed on a
                  to-do list. Try reflecting on one of these below, then tap{" "}
                  <strong>Let It Go</strong>:
                </Typography>
                <Stack
                  direction="row"
                  spacing={0.75}
                  useFlexGap
                  sx={{ flexWrap: "wrap" }}
                >
                  {NON_ACTIONABLE_PROMPTS.map((prompt) => (
                    <Chip
                      key={prompt}
                      size="small"
                      icon={<AddRoundedIcon fontSize="small" />}
                      label={prompt}
                      clickable
                      onClick={() => handleAppendToNotes(prompt, true)}
                      variant="outlined"
                      sx={{
                        bgcolor: "#FFFFFF",
                        borderColor: "#D2C8E0",
                        height: "auto",
                        py: 0.4,
                        "& .MuiChip-label": {
                          whiteSpace: "normal",
                        },
                      }}
                    />
                  ))}
                </Stack>
                {!isCompleted && (
                  <PastPerspectivesPanel
                    worryId={worry.id}
                    variant="non_actionable"
                    onCopyToNotes={(text) => handleAppendToNotes(text)}
                  />
                )}
              </Box>
            )}
          </Box>

          {/* Notes */}
          {showNotesSection && (
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", mb: 1 }}
              >
                <NotesRoundedIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {isHypothetical
                    ? "Notes & Reality-Check"
                    : "Notes & Next Thoughts"}
                </Typography>
              </Stack>
              <TextField
                multiline
                minRows={3}
                maxRows={8}
                fullWidth
                placeholder={
                  isHypothetical
                    ? "Write out a calmer, more realistic perspective—or tap a reflection prompt above..."
                    : "Jot down context, options, or thoughts to revisit..."
                }
                value={currentNotes}
                onChange={(e) => setNotesDraft(e.target.value)}
              />
              {notesDirty && (
                <Box sx={{ mt: 1.25 }}>
                  <Button
                    variant="outlined"
                    color="primary"
                    size="small"
                    disabled={busy}
                    onClick={() => void handleConfirmNotes()}
                  >
                    Save Notes
                  </Button>
                </Box>
              )}
            </Box>
          )}

          {/* Reschedule for Later Worry Period */}
          {showScheduleSection && (
            <Box>
              {!isFuture && !scheduleOpen ? (
                <Box>
                  <Chip
                    icon={<EventRoundedIcon fontSize="small" />}
                    label="Need to defer to another Worry Period?"
                    clickable
                    variant="outlined"
                    onClick={() => setScheduleOpen(true)}
                    sx={{
                      ...SELECTOR_CHIP_SX,
                      borderColor: "#D8C7CC",
                      color: "text.secondary",
                      "&:hover": {
                        borderColor: "primary.main",
                        color: "primary.main",
                        bgcolor: "#FAF6F7",
                      },
                    }}
                  />
                </Box>
              ) : (
              <>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center", mb: 0.5 }}
                >
                  <EventRoundedIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Reschedule for Later
                  </Typography>
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mb: 1 }}
                >
                  {isHypothetical
                    ? "Try letting hypothetical worries go today if you can—or move this if your Worry Period time ran out."
                    : "Need more time to think this through or wait for a better day to act? Move it to a future Worry Period."}
                </Typography>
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
                      void onScheduleChange(null);
                    }}
                    color={!isFuture ? "primary" : "default"}
                    variant={!isFuture ? "filled" : "outlined"}
                    sx={SELECTOR_CHIP_SX}
                  />
                  {tomorrowKey && (
                    <Chip
                      label={formatScheduledDateLabel(tomorrowKey, todayKey)}
                      clickable
                      disabled={busy}
                      onClick={() => {
                        setCustomDateOpen(false);
                        void onScheduleChange(tomorrowKey);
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
                      sx={SELECTOR_CHIP_SX}
                    />
                  )}
                  <Chip
                    label={
                      isFuture && worry.scheduled_for !== tomorrowKey
                        ? formatScheduledDateLabel(
                            worry.scheduled_for,
                            todayKey
                          )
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
                    sx={SELECTOR_CHIP_SX}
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
                          void onScheduleChange(dateKey);
                        }
                      }}
                    />
                  </Box>
                )}
              </>
            )}
            </Box>
          )}

          {!isCompleted && allSubWorriesResolved && (
            <Alert
              severity="success"
              icon={<CheckCircleRoundedIcon />}
              sx={{ borderRadius: "12px" }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={onToggleResolve}
                  disabled={busy}
                >
                  {resolveActionLabel}
                </Button>
              }
            >
              All {subWorryCount} sub-worries are resolved—ready to close this
              worry?
            </Alert>
          )}

          {!isCompleted && !editingTitle && (
            <>
              <Divider />
              <Box
                sx={{
                  display: "flex",
                  justifyContent: { xs: "stretch", sm: "flex-end" },
                }}
              >
                <Button
                  variant="contained"
                  color="primary"
                  disabled={busy}
                  startIcon={<CheckRoundedIcon />}
                  onClick={onToggleResolve}
                  sx={{
                    width: { xs: "100%", sm: "auto" },
                  }}
                >
                  {resolveActionLabel}
                </Button>
              </Box>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
