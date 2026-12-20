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
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import NotesRoundedIcon from "@mui/icons-material/NotesRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import DatePickerField from "@/components/DatePickerField";
import { formatScheduledDateLabel } from "@/lib/time";
import type { Worry } from "@/lib/types";

interface WorryMainCardProps {
  worry: Worry;
  subWorryCount: number;
  allSubWorriesResolved: boolean;
  todayKey: string;
  tomorrowKey: string;
  isFuture: boolean;
  busy: boolean;
  onToggleResolve: () => void;
  onRequestDelete: () => void;
  onSaveTitle: (content: string) => Promise<boolean>;
  onSaveNotes: (notes: string | null) => Promise<boolean>;
  onScheduleChange: (scheduledFor: string | null) => Promise<void>;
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
  onRequestDelete,
  onSaveTitle,
  onSaveNotes,
  onScheduleChange,
}: WorryMainCardProps) {
  const [editingTitle, setEditingTitle] = React.useState(false);
  const [titleDraft, setTitleDraft] = React.useState(worry.content);
  const [notesDraft, setNotesDraft] = React.useState<string | null>(null);
  const [customDateOpen, setCustomDateOpen] = React.useState(false);

  const isCompleted = worry.status === "completed";
  const currentNotes = notesDraft ?? worry.notes ?? "";
  const notesDirty =
    notesDraft !== null && notesDraft !== (worry.notes ?? "");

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
                      onClick={onToggleResolve}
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
                    onClick={onToggleResolve}
                    sx={{ minHeight: 36 }}
                  >
                    Resolve Worry
                  </Button>
                )}
              </Stack>
            )}
          </Stack>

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
                  Resolve Worry
                </Button>
              }
            >
              All {subWorryCount} sub-worries are resolved—ready to close this
              worry?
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
                  void onScheduleChange(null);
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
                    void onScheduleChange(tomorrowKey);
                  }}
                  color={
                    worry.scheduled_for === tomorrowKey ? "primary" : "default"
                  }
                  variant={
                    worry.scheduled_for === tomorrowKey ? "filled" : "outlined"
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
                      void onScheduleChange(dateKey);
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
                  onClick={() => void handleConfirmNotes()}
                >
                  Save Notes
                </Button>
              </Box>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
