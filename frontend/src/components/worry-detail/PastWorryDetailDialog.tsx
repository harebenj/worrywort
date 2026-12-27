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
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import { fetchWorry, getErrorMessage } from "@/lib/api";
import { formatIntensitySummary } from "@/lib/intensity";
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

function formatShortDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
  const [copied, setCopied] = React.useState(false);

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
  const notesText = detail?.notes ?? match.notes;
  const subWorries = detail?.sub_worries ?? [];
  const completedSubs = subWorries.filter((s) => s.status === "completed").length;
  const intensityLabel = formatIntensitySummary(
    effective.initial_intensity,
    effective.review_intensity
  );
  const capturedDate = formatShortDateTime(detail?.created_at);
  const closedDate = formatShortDateTime(effective.completed_at);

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
            </Stack>

            {(capturedDate || closedDate) && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.75 }}
              >
                {capturedDate && closedDate
                  ? `Captured ${capturedDate} · Closed ${closedDate}`
                  : closedDate
                    ? `Closed ${closedDate}`
                    : `Captured ${capturedDate}`}
              </Typography>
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

          {notesText && (
            <Box>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 700, mb: 0.75 }}
              >
                Saved notes & perspective
              </Typography>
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
                  {notesText}
                </Typography>
                <Box sx={{ mt: 1.25 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    startIcon={<ContentCopyRoundedIcon fontSize="small" />}
                    onClick={() => {
                      onCopyToNotes(
                        `Past perspective ("${effective.content}"):\n${notesText}`
                      );
                      setCopied(true);
                    }}
                  >
                    {copied ? "Copied to notes" : "Use this perspective"}
                  </Button>
                </Box>
              </Box>
            </Box>
          )}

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
                <Stack spacing={0.75}>
                  {subWorries.map((sub) => (
                    <Box
                      key={sub.id}
                      sx={{
                        p: 1.25,
                        borderRadius: "10px",
                        bgcolor: "#FAF6F7",
                        border: "1px solid #EFE3E6",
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
                          sx={{ wordBreak: "break-word" }}
                        >
                          {sub.content}
                        </Typography>
                        {sub.resolution_type === "faded" && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block" }}
                          >
                            Faded on its own
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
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
