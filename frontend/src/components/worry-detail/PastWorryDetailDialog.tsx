"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import NotesRoundedIcon from "@mui/icons-material/NotesRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import { fetchWorry, getErrorMessage } from "@/lib/api";
import { formatIntensitySummary } from "@/lib/intensity";
import { formatElapsedDuration, parseDateKey } from "@/lib/time";
import type { SimilarWorryMatch, Worry } from "@/lib/types";
import {
  PLUM_BADGE_SX,
  READONLY_BADGE_SX,
  ROSE_BADGE_SX,
  SAGE_BADGE_SX,
} from "@/theme/chipStyles";

interface PastWorryDetailDialogProps {
  match: SimilarWorryMatch | null;
  onClose: () => void;
  onCopyToNotes: (snippet: string) => void;
}

function formatDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDateKeyLabel(dateKey: string | null | undefined): string | null {
  if (!dateKey) return null;
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  return parsed.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function NoteQuoteBox({
  worryTitle,
  notes,
  copied,
  onCopy,
}: {
  worryTitle: string;
  notes: string;
  copied: boolean;
  onCopy: (snippet: string) => void;
}) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "10px",
        bgcolor: "#FAF8FA",
        border: "1px solid #EAE0E3",
      }}
    >
      <Typography
        variant="body2"
        color="text.primary"
        sx={{ whiteSpace: "pre-line" }}
      >
        {notes}
      </Typography>
      <Box sx={{ mt: 1 }}>
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<ContentCopyRoundedIcon fontSize="small" />}
          onClick={() =>
            onCopy(`Past perspective ("${worryTitle}"):\n${notes}`)
          }
        >
          {copied ? "Copied to notes" : "Use this perspective"}
        </Button>
      </Box>
    </Box>
  );
}

function PastWorryDetailContent({
  match,
  onClose,
  onCopyToNotes,
}: {
  match: SimilarWorryMatch;
  onClose: () => void;
  onCopyToNotes: (snippet: string) => void;
}) {
  const [detail, setDetail] = React.useState<Worry | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchWorry(match.id)
      .then((loaded) => {
        if (active) {
          setDetail(loaded);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            getErrorMessage(err, "Could not load additional worry details.")
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [match.id]);

  const effective = detail ?? match;
  const notesText = (detail?.notes ?? match.notes)?.trim() || null;
  const subWorries = detail?.sub_worries ?? [];
  const completedSubs = subWorries.filter((s) => s.status === "completed").length;
  const intensityLabel = formatIntensitySummary(
    effective.initial_intensity,
    effective.review_intensity
  );
  const intensityDrop =
    effective.initial_intensity !== null && effective.review_intensity !== null
      ? effective.initial_intensity - effective.review_intensity
      : null;
  const capturedAt = formatDateTime(detail?.created_at);
  const closedAt = formatDateTime(effective.completed_at);
  const elapsed = formatElapsedDuration(
    detail?.created_at,
    effective.completed_at
  );
  const scheduledLabel = formatDateKeyLabel(detail?.scheduled_for);

  const handleCopy = (key: string, snippet: string) => {
    onCopyToNotes(snippet);
    setCopiedKey(key);
  };

  return (
    <>
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          pb: 1,
        }}
      >
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          Past Worry Details
        </Typography>
        <IconButton
          size="small"
          aria-label="Close past worry details"
          onClick={onClose}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          {detail?.parent && (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ alignItems: "center", color: "text.secondary" }}
            >
              <SubdirectoryArrowRightRoundedIcon fontSize="small" />
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                Part of: {detail.parent.content}
              </Typography>
            </Stack>
          )}

          <Box>
            <Typography
              variant="h6"
              color="text.primary"
              sx={{ fontWeight: 700, wordBreak: "break-word", mb: 1 }}
            >
              {effective.content}
            </Typography>

            <Stack
              direction="row"
              spacing={0.75}
              useFlexGap
              sx={{ flexWrap: "wrap", alignItems: "center" }}
            >
              <Chip
                size="small"
                label={
                  effective.resolution_type === "faded"
                    ? "Faded on its own"
                    : "Resolved"
                }
                sx={SAGE_BADGE_SX}
              />
              {effective.category === "actionable" && (
                <Chip
                  size="small"
                  label="Actionable"
                  sx={{
                    ...READONLY_BADGE_SX,
                    bgcolor: "#FBECEF",
                    color: "primary.dark",
                  }}
                />
              )}
              {effective.category === "non_actionable" && (
                <Chip size="small" label="Hypothetical" sx={PLUM_BADGE_SX} />
              )}
              {intensityLabel && (
                <Chip size="small" label={intensityLabel} sx={ROSE_BADGE_SX} />
              )}
              {intensityDrop !== null && intensityDrop > 0 && (
                <Chip
                  size="small"
                  label={`↓ Dropped ${intensityDrop}`}
                  sx={SAGE_BADGE_SX}
                />
              )}
            </Stack>

            {(capturedAt || closedAt || scheduledLabel) && (
              <Stack spacing={0.25} sx={{ mt: 1 }}>
                {capturedAt && (
                  <Typography variant="caption" color="text.secondary">
                    Captured {capturedAt}
                  </Typography>
                )}
                {closedAt && (
                  <Typography variant="caption" color="text.secondary">
                    Closed {closedAt}
                    {elapsed ? ` (${elapsed})` : ""}
                  </Typography>
                )}
                {scheduledLabel && (
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: "center", color: "text.secondary" }}
                  >
                    <EventRoundedIcon sx={{ fontSize: 14 }} />
                    <Typography variant="caption">
                      Scheduled for Worry Period: {scheduledLabel}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            )}
          </Box>

          <Box
            sx={{
              p: 1.5,
              borderRadius: "10px",
              bgcolor: "#FAF6F7",
              border: "1px solid #EFE3E6",
            }}
          >
            <Typography
              variant="caption"
              color="primary.dark"
              sx={{ fontWeight: 700, display: "block", mb: 0.25 }}
            >
              Why it relates
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {match.reason}
            </Typography>
          </Box>

          <Box>
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ alignItems: "center", mb: 0.75 }}
            >
              <NotesRoundedIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Notes & perspective
              </Typography>
            </Stack>
            {notesText ? (
              <NoteQuoteBox
                worryTitle={effective.content}
                notes={notesText}
                copied={copiedKey === "main"}
                onCopy={(snippet) => handleCopy("main", snippet)}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                No notes were left on this worry.
              </Typography>
            )}
          </Box>

          {loading ? (
            <Skeleton variant="rounded" height={68} />
          ) : error ? (
            <Alert severity="warning" sx={{ borderRadius: "10px" }}>
              {error}
            </Alert>
          ) : (
            subWorries.length > 0 && (
              <Box>
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 700, mb: 0.75 }}
                >
                  Steps taken ({completedSubs}/{subWorries.length} resolved)
                </Typography>
                <Stack spacing={1}>
                  {subWorries.map((sub) => {
                    const subNotes = sub.notes?.trim() || null;
                    const subIntensity = formatIntensitySummary(
                      sub.initial_intensity,
                      sub.review_intensity
                    );
                    const subClosed = formatDateTime(sub.completed_at);

                    return (
                      <Box
                        key={sub.id}
                        sx={{
                          p: 1.25,
                          borderRadius: "10px",
                          bgcolor: "#FAF6F7",
                          border: "1px solid #EFE3E6",
                        }}
                      >
                        <Stack spacing={0.75}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 1,
                            }}
                          >
                            {sub.status === "completed" ? (
                              <CheckCircleRoundedIcon
                                fontSize="small"
                                color="success"
                                sx={{ mt: 0.15, flexShrink: 0 }}
                              />
                            ) : (
                              <RadioButtonUncheckedRoundedIcon
                                fontSize="small"
                                sx={{
                                  mt: 0.15,
                                  flexShrink: 0,
                                  color: "text.secondary",
                                }}
                              />
                            )}
                            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                              <Typography
                                variant="body2"
                                color="text.primary"
                                sx={{
                                  fontWeight: 600,
                                  wordBreak: "break-word",
                                }}
                              >
                                {sub.content}
                              </Typography>
                              <Stack
                                direction="row"
                                spacing={0.75}
                                useFlexGap
                                sx={{
                                  flexWrap: "wrap",
                                  alignItems: "center",
                                  mt: 0.4,
                                }}
                              >
                                <Chip
                                  size="small"
                                  label={
                                    sub.status === "completed"
                                      ? sub.resolution_type === "faded"
                                        ? "Faded on its own"
                                        : "Resolved"
                                      : "Still open"
                                  }
                                  sx={
                                    sub.status === "completed"
                                      ? SAGE_BADGE_SX
                                      : READONLY_BADGE_SX
                                  }
                                />
                                {subIntensity && (
                                  <Chip
                                    size="small"
                                    label={subIntensity}
                                    sx={ROSE_BADGE_SX}
                                  />
                                )}
                                {subClosed && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {subClosed}
                                  </Typography>
                                )}
                              </Stack>
                            </Box>
                          </Box>

                          {subNotes && (
                            <NoteQuoteBox
                              worryTitle={sub.content}
                              notes={subNotes}
                              copied={copiedKey === `sub-${sub.id}`}
                              onCopy={(snippet) =>
                                handleCopy(`sub-${sub.id}`, snippet)
                              }
                            />
                          )}
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            )
          )}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Button
          component={Link}
          href={`/worries/${match.id}`}
          size="small"
          color="inherit"
          endIcon={<OpenInNewRoundedIcon fontSize="small" />}
          onClick={onClose}
        >
          Open worry page
        </Button>
        <Button variant="contained" color="primary" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </>
  );
}

export default function PastWorryDetailDialog({
  match,
  onClose,
  onCopyToNotes,
}: PastWorryDetailDialogProps) {
  return (
    <Dialog open={Boolean(match)} onClose={onClose} maxWidth="sm" fullWidth>
      {match && (
        <PastWorryDetailContent
          key={match.id}
          match={match}
          onClose={onClose}
          onCopyToNotes={onCopyToNotes}
        />
      )}
    </Dialog>
  );
}
