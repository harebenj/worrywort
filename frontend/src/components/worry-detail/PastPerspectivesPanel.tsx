"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PastWorryDetailDialog from "@/components/worry-detail/PastWorryDetailDialog";
import { findSimilarWorries, getErrorMessage } from "@/lib/api";
import { formatIntensitySummary } from "@/lib/intensity";
import type { SimilarWorriesResult, SimilarWorryMatch } from "@/lib/types";
import {
  READONLY_BADGE_SX,
  ROSE_BADGE_SX,
  SAGE_BADGE_SX,
  SELECTOR_CHIP_SX,
} from "@/theme/chipStyles";

interface PastPerspectivesPanelProps {
  worryId: number;
  variant: "actionable" | "non_actionable";
  onCopyToNotes: (snippet: string) => void;
}

export default function PastPerspectivesPanel({
  worryId,
  variant,
  onCopyToNotes,
}: PastPerspectivesPanelProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<SimilarWorriesResult | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<number | null>(null);
  const [inspectMatch, setInspectMatch] =
    React.useState<SimilarWorryMatch | null>(null);

  const isPlum = variant === "non_actionable";
  const borderColor = isPlum ? "#D2C8E0" : "#DFC5CC";
  const accentColor = isPlum ? "#4A3B5C" : "primary.dark";

  const handleTrigger = async () => {
    if (loading) return;
    if (result) {
      setExpanded((prev) => !prev);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await findSimilarWorries(worryId);
      setResult(data);
      setExpanded(true);
    } catch (err) {
      setError(getErrorMessage(err, "Could not look up past worries right now."));
    } finally {
      setLoading(false);
    }
  };

  const chipLabel = loading
    ? "Checking past worries..."
    : !result
      ? "Check similar past worries"
      : expanded
        ? result.matches.length > 0
          ? `Hide past perspectives (${result.matches.length})`
          : "Hide past check"
        : result.matches.length > 0
          ? `Past perspectives (${result.matches.length})`
          : "No similar past worries";

  return (
    <Box sx={{ mt: 1.25 }}>
      <Chip
        icon={
          loading ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <HistoryRoundedIcon fontSize="small" />
          )
        }
        label={chipLabel}
        clickable={!loading}
        variant="outlined"
        onClick={() => void handleTrigger()}
        sx={{
          ...SELECTOR_CHIP_SX,
          bgcolor: "#FFFFFF",
          borderColor,
          color: accentColor,
          "& .MuiChip-icon": {
            color: accentColor,
          },
          "&:hover": {
            bgcolor: "#FFFFFF",
            borderColor: accentColor,
          },
        }}
      />

      {error && (
        <Alert severity="error" sx={{ mt: 1.25, borderRadius: "10px" }}>
          {error}
        </Alert>
      )}

      {expanded && result && (
        <Box sx={{ mt: 1.25 }}>
          {result.matches.length === 0 ? (
            <Box
              sx={{
                p: 1.5,
                borderRadius: "10px",
                bgcolor: "#FFFFFF",
                border: `1px solid ${borderColor}`,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {result.checked_count === 0
                  ? "No completed worries to compare yet. Once you resolve or let go of worries, similar past perspectives can appear here."
                  : `Checked ${result.checked_count} resolved ${
                      result.checked_count === 1 ? "worry" : "worries"
                    } — none felt closely related to this one.`}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Evidence from similar past worries:
              </Typography>
              {result.matches.map((match) => {
                const intensityLabel = formatIntensitySummary(
                  match.initial_intensity,
                  match.review_intensity
                );
                const dateLabel = match.completed_at
                  ? new Date(match.completed_at).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                    })
                  : null;

                return (
                  <Box
                    key={match.id}
                    sx={{
                      p: 1.5,
                      borderRadius: "10px",
                      bgcolor: "#FFFFFF",
                      border: `1px solid ${borderColor}`,
                    }}
                  >
                    <Stack spacing={0.75}>
                      <Typography
                        variant="body2"
                        color="text.primary"
                        sx={{ fontWeight: 600 }}
                      >
                        {match.content}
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
                            match.resolution_type === "faded"
                              ? "Faded on its own"
                              : "Resolved"
                          }
                          sx={SAGE_BADGE_SX}
                        />
                        {dateLabel && (
                          <Chip
                            size="small"
                            variant="outlined"
                            label={dateLabel}
                            sx={READONLY_BADGE_SX}
                          />
                        )}
                        {intensityLabel && (
                          <Chip
                            size="small"
                            label={intensityLabel}
                            sx={ROSE_BADGE_SX}
                          />
                        )}
                      </Stack>

                      <Typography variant="caption" color="text.secondary">
                        {match.reason}
                      </Typography>

                      {match.notes && (
                        <Box
                          sx={{
                            p: 1,
                            borderRadius: "8px",
                            bgcolor: "#FAF8FA",
                            borderLeft: `3px solid ${borderColor}`,
                          }}
                        >
                          <Typography
                            variant="body2"
                            color="text.primary"
                            sx={{
                              fontSize: "0.82rem",
                              whiteSpace: "pre-line",
                            }}
                          >
                            {match.notes}
                          </Typography>
                        </Box>
                      )}

                      <Stack
                        direction="row"
                        spacing={1}
                        useFlexGap
                        sx={{ flexWrap: "wrap", alignItems: "center", pt: 0.25 }}
                      >
                        <Button
                          size="small"
                          variant="outlined"
                          color="inherit"
                          startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                          onClick={() => setInspectMatch(match)}
                          sx={{
                            borderColor,
                            color: accentColor,
                            bgcolor: "#FFFFFF",
                          }}
                        >
                          View details
                        </Button>
                        {match.notes && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="inherit"
                            startIcon={
                              <ContentCopyRoundedIcon fontSize="small" />
                            }
                            onClick={() => {
                              onCopyToNotes(
                                `Past perspective ("${match.content}"):\n${match.notes}`
                              );
                              setCopiedId(match.id);
                            }}
                            sx={{
                              borderColor,
                              color: accentColor,
                              bgcolor: "#FFFFFF",
                            }}
                          >
                            {copiedId === match.id
                              ? "Copied to notes"
                              : "Use this perspective"}
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      )}
      <PastWorryDetailDialog
        match={inspectMatch}
        onClose={() => setInspectMatch(null)}
        onCopyToNotes={onCopyToNotes}
      />
    </Box>
  );
}
