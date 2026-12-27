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
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import NotesRoundedIcon from "@mui/icons-material/NotesRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import AutosaveStatus from "@/components/AutosaveStatus";
import IntensityPicker from "@/components/IntensityPicker";
import DistressSkillsCallout from "@/components/worry-detail/DistressSkillsCallout";
import WorryCategorySection from "@/components/worry-detail/WorryCategorySection";
import WorryScheduleSection from "@/components/worry-detail/WorryScheduleSection";
import { useAutosavedText } from "@/hooks/useAutosavedText";
import { formatIntensitySummary } from "@/lib/intensity";
import type { Worry, WorryCategory } from "@/lib/types";
import { ROSE_BADGE_SX, SAGE_BADGE_SX } from "@/theme/chipStyles";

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

  const notesField = useAutosavedText({
    initialValue: worry.notes,
    onSave: onSaveNotes,
  });

  const isCompleted = worry.status === "completed";
  const isHypothetical = worry.category === "non_actionable";
  const resolveActionLabel = isHypothetical ? "Let It Go" : "Resolve Worry";
  const showNotesSection =
    isCompleted ||
    worry.category !== null ||
    notesField.value.trim().length > 0;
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

  const handleAppendToNotes = (snippet: string, trailingNewline = false) => {
    notesField.append(snippet, { trailingNewline });
  };

  const handleResolveWithFlush = async () => {
    await notesField.flush();
    onToggleResolve();
  };

  const handleFadeWithFlush = async () => {
    await notesField.flush();
    onMarkFaded();
  };

  const handleScheduleWithFlush = async (scheduledFor: string | null) => {
    await notesField.flush();
    await onScheduleChange(scheduledFor);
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
                      sx={ROSE_BADGE_SX}
                    />
                  )}
                  {intensityDelta !== null && intensityDelta > 0 && (
                    <Chip
                      size="small"
                      label={`↓ Dropped ${intensityDelta}`}
                      sx={SAGE_BADGE_SX}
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
                onClick={() => void handleFadeWithFlush()}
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

          <WorryCategorySection
            worryId={worry.id}
            category={worry.category}
            isCompleted={isCompleted}
            onCategoryChange={onCategoryChange}
            onAppendToNotes={handleAppendToNotes}
          />

          {/* Notes */}
          {showNotesSection && (
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1,
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <NotesRoundedIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {isHypothetical
                      ? "Notes & Reality-Check"
                      : "Notes & Next Thoughts"}
                  </Typography>
                </Stack>
                <AutosaveStatus state={notesField.saveState} />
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
                value={notesField.value}
                onChange={(e) => notesField.setValue(e.target.value)}
                onBlur={() => void notesField.flush()}
              />
            </Box>
          )}

          {showScheduleSection && (
            <WorryScheduleSection
              scheduledFor={worry.scheduled_for}
              todayKey={todayKey}
              tomorrowKey={tomorrowKey}
              isFuture={isFuture}
              isHypothetical={isHypothetical}
              busy={busy}
              onScheduleChange={handleScheduleWithFlush}
            />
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
                  onClick={() => void handleResolveWithFlush()}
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
                  onClick={() => void handleResolveWithFlush()}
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
