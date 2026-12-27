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
import { findAppraisalProof, getErrorMessage } from "@/lib/api";
import { formatIntensitySummary } from "@/lib/intensity";
import type {
  AppraisalProofMatch,
  AppraisalProofResult,
  SimilarWorryMatch,
} from "@/lib/types";
import {
  PLUM_BADGE_SX,
  READONLY_BADGE_SX,
  ROSE_BADGE_SX,
  SAGE_BADGE_SX,
  SELECTOR_CHIP_SX,
} from "@/theme/chipStyles";

interface PastProofPanelProps {
  appraisalId: number;
  onUseAsProof: (snippet: string) => void;
}

function toSimilarWorryMatch(match: AppraisalProofMatch): SimilarWorryMatch {
  return {
    id: match.id,
    content: match.title,
    category: match.category,
    resolution_type: match.resolution_type,
    notes: match.notes,
    initial_intensity: match.initial_intensity,
    review_intensity: match.review_intensity,
    completed_at: match.completed_at,
    reason: match.reason,
  };
}

export default function PastProofPanel({
  appraisalId,
  onUseAsProof,
}: PastProofPanelProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AppraisalProofResult | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [copiedRef, setCopiedRef] = React.useState<string | null>(null);
  const [inspectWorry, setInspectWorry] =
    React.useState<SimilarWorryMatch | null>(null);

  const handleTrigger = async () => {
    if (loading) return;
    if (result) {
      setExpanded((prev) => !prev);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await findAppraisalProof(appraisalId);
      setResult(data);
      setExpanded(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Could not search past worries & appraisals.")
      );
    } finally {
      setLoading(false);
    }
  };

  const chipLabel = loading
    ? "Checking past worries & appraisals..."
    : !result
      ? "Find proof from past worries & appraisals"
      : expanded
        ? result.matches.length > 0
          ? `Hide past proof (${result.matches.length})`
          : "Hide past check"
        : result.matches.length > 0
          ? `Past proof (${result.matches.length})`
          : "No related past proof found";

  return (
    <Box>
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
          borderColor: "#D2C8E0",
          color: "#4A3B5C",
          "& .MuiChip-icon": { color: "#4A3B5C" },
          "&:hover": {
            bgcolor: "#FFFFFF",
            borderColor: "#4A3B5C",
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
                border: "1px solid #DFD8EA",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {result.checked_count === 0
                  ? "No completed worries or appraisals to compare yet. As you work through entries, real precedent will appear here."
                  : `Checked ${result.checked_count} past ${
                      result.checked_count === 1 ? "entry" : "entries"
                    } — none closely matched this trigger yet.`}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Lived proof from your past worries & appraisals:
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
                    key={match.ref}
                    sx={{
                      p: 1.5,
                      borderRadius: "10px",
                      bgcolor: "#FFFFFF",
                      border: "1px solid #DFD8EA",
                    }}
                  >
                    <Stack spacing={0.75}>
                      <Typography
                        variant="body2"
                        color="text.primary"
                        sx={{ fontWeight: 600 }}
                      >
                        {match.source_type === "appraisal"
                          ? `“${match.title}”`
                          : match.title}
                      </Typography>

                      {match.subtitle && (
                        <Typography variant="caption" color="text.secondary">
                          Trigger: {match.subtitle}
                        </Typography>
                      )}

                      <Stack
                        direction="row"
                        spacing={0.75}
                        useFlexGap
                        sx={{ flexWrap: "wrap", alignItems: "center" }}
                      >
                        <Chip
                          size="small"
                          label={
                            match.source_type === "worry"
                              ? "Past worry"
                              : "Past appraisal"
                          }
                          variant="outlined"
                          sx={READONLY_BADGE_SX}
                        />
                        <Chip
                          size="small"
                          label={match.resolution_label}
                          sx={SAGE_BADGE_SX}
                        />
                        {match.emotion && (
                          <Chip
                            size="small"
                            label={match.emotion}
                            sx={PLUM_BADGE_SX}
                          />
                        )}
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
                            borderLeft: "3px solid #D2C8E0",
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
                        {match.source_type === "worry" && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="inherit"
                            startIcon={
                              <VisibilityOutlinedIcon fontSize="small" />
                            }
                            onClick={() =>
                              setInspectWorry(toSimilarWorryMatch(match))
                            }
                            sx={{
                              borderColor: "#D2C8E0",
                              color: "#4A3B5C",
                              bgcolor: "#FFFFFF",
                            }}
                          >
                            View details
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="outlined"
                          color="inherit"
                          startIcon={<ContentCopyRoundedIcon fontSize="small" />}
                          onClick={() => {
                            const detailLine = match.notes ?? match.reason;
                            onUseAsProof(
                              `Past proof (${match.title}${
                                intensityLabel ? ` · ${intensityLabel}` : ""
                              }):\n${detailLine}`
                            );
                            setCopiedRef(match.ref);
                          }}
                          sx={{
                            borderColor: "#D2C8E0",
                            color: "#4A3B5C",
                            bgcolor: "#FFFFFF",
                          }}
                        >
                          {copiedRef === match.ref
                            ? "Added to evidence"
                            : "Use as proof"}
                        </Button>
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
        match={inspectWorry}
        onClose={() => setInspectWorry(null)}
        onCopyToNotes={onUseAsProof}
      />
    </Box>
  );
}
