"use client";

import * as React from "react";
import Link from "next/link";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import { formatIntensitySummary } from "@/lib/intensity";
import type { Appraisal } from "@/lib/types";
import {
  PLUM_BADGE_SX,
  READONLY_BADGE_SX,
  ROSE_BADGE_SX,
  SAGE_BADGE_SX,
} from "@/theme/chipStyles";

interface CompletedAppraisalsSectionProps {
  completedAppraisals: Appraisal[];
  busy: boolean;
  onReopen: (appraisal: Appraisal) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function CompletedAppraisalsSection({
  completedAppraisals,
  busy,
  onReopen,
  onDelete,
}: CompletedAppraisalsSectionProps) {
  if (completedAppraisals.length === 0) return null;

  return (
    <Accordion
      defaultExpanded={false}
      disableGutters
      elevation={0}
      sx={{
        bgcolor: "#FFFFFF",
        border: "1px solid #EFE3E6",
        borderRadius: "20px !important",
        overflow: "hidden",
        "&::before": { display: "none" },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreRoundedIcon color="primary" />}
        sx={{ px: 3, py: 1 }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", width: "100%", pr: 1 }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Completed Reappraisals
          </Typography>
          <Chip
            size="small"
            label={completedAppraisals.length}
            sx={SAGE_BADGE_SX}
          />
        </Stack>
      </AccordionSummary>

      <AccordionDetails sx={{ px: 3, pt: 0, pb: 2.5 }}>
        <Stack spacing={1.5}>
          {completedAppraisals.map((item) => {
            const intensityLabel = formatIntensitySummary(
              item.initial_intensity,
              item.review_intensity
            );
            const classificationLabel =
              item.classification === "fact"
                ? item.fact_response === "problem_solve"
                  ? "Fact · Problem-Solve"
                  : "Fact · Accept"
                : "Opinion · Reappraised";

            return (
              <Box
                key={item.id}
                sx={{
                  p: 1.75,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Stack spacing={1}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={0.75}
                      useFlexGap
                      sx={{ flexWrap: "wrap", alignItems: "center" }}
                    >
                      <Chip
                        size="small"
                        label={classificationLabel}
                        sx={SAGE_BADGE_SX}
                      />
                      <Chip
                        size="small"
                        label={item.emotion}
                        sx={PLUM_BADGE_SX}
                      />
                      {intensityLabel && (
                        <Chip
                          size="small"
                          label={intensityLabel}
                          sx={ROSE_BADGE_SX}
                        />
                      )}
                      {item.completed_at && (
                        <Chip
                          size="small"
                          variant="outlined"
                          label={new Date(item.completed_at).toLocaleDateString(
                            [],
                            { month: "short", day: "numeric" }
                          )}
                          sx={READONLY_BADGE_SX}
                        />
                      )}
                    </Stack>

                    <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                      <Tooltip title="Review again">
                        <IconButton
                          size="small"
                          color="primary"
                          aria-label="Review appraisal again"
                          disabled={busy}
                          onClick={() => void onReopen(item)}
                        >
                          <ReplayRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete appraisal">
                        <IconButton
                          size="small"
                          color="error"
                          aria-label="Delete completed appraisal"
                          disabled={busy}
                          onClick={() => void onDelete(item.id)}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>

                  <Typography variant="caption" color="text.secondary">
                    Trigger: {item.situation}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    “{item.automatic_appraisal}”
                  </Typography>

                  {item.reappraisal && (
                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: "10px",
                        bgcolor: "#FFFFFF",
                        border: "1px solid #EAE0E3",
                      }}
                    >
                      <Typography
                        variant="body2"
                        color="text.primary"
                        sx={{ whiteSpace: "pre-line" }}
                      >
                        {item.reappraisal}
                      </Typography>
                    </Box>
                  )}

                  {item.additional_evidence && (
                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: "10px",
                        bgcolor: "#FFFFFF",
                        border: "1px solid #EAE0E3",
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontWeight: 700, display: "block", mb: 0.25 }}
                      >
                        Supporting Evidence
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.primary"
                        sx={{ whiteSpace: "pre-line" }}
                      >
                        {item.additional_evidence}
                      </Typography>
                    </Box>
                  )}

                  {item.coping_statement && (
                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: "10px",
                        bgcolor: "#FFFFFF",
                        border: "1px solid #EAE0E3",
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="primary.dark"
                        sx={{ fontWeight: 700, display: "block", mb: 0.25 }}
                      >
                        Coping Plan
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.primary"
                        sx={{ whiteSpace: "pre-line" }}
                      >
                        {item.coping_statement}
                      </Typography>
                    </Box>
                  )}

                  {item.linked_worry && (
                    <Box>
                      <Button
                        component={Link}
                        href={`/worries/${item.linked_worry.id}`}
                        size="small"
                        variant="text"
                        color="primary"
                        endIcon={<OpenInNewRoundedIcon fontSize="small" />}
                      >
                        Worry Period: {item.linked_worry.content}
                      </Button>
                    </Box>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
