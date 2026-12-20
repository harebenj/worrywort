"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CloudQueueRoundedIcon from "@mui/icons-material/CloudQueueRounded";
import PsychologyRoundedIcon from "@mui/icons-material/PsychologyRounded";
import PastPerspectivesPanel from "@/components/worry-detail/PastPerspectivesPanel";
import type { WorryCategory } from "@/lib/types";
import { SELECTOR_CHIP_SX } from "@/theme/chipStyles";

const NON_ACTIONABLE_PROMPTS = [
  "Is this happening right now, or is it a 'what if'?",
  "What would I tell a close friend with this worry?",
  "What is a realistic middle-ground outcome?",
] as const;

interface WorryCategorySectionProps {
  worryId: number;
  category: WorryCategory;
  isCompleted: boolean;
  onCategoryChange: (category: WorryCategory) => Promise<void>;
  onAppendToNotes: (snippet: string, trailingNewline?: boolean) => void;
}

export default function WorryCategorySection({
  worryId,
  category,
  isCompleted,
  onCategoryChange,
  onAppendToNotes,
}: WorryCategorySectionProps) {
  return (
    <Box
      sx={
        category === null
          ? {
              p: 2,
              borderRadius: "12px",
              bgcolor: "#FAF6F7",
              border: "1px dashed #D7A8B4",
            }
          : undefined
      }
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.75 }}>
        <PsychologyRoundedIcon fontSize="small" color="primary" />
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          {category === null
            ? "Is this actionable or hypothetical?"
            : "Worry Type"}
        </Typography>
      </Stack>

      {category === null && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Choose how to handle this during Worry Period so we can guide the next
          step:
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
              category === "actionable" ? null : "actionable"
            )
          }
          color={category === "actionable" ? "primary" : "default"}
          variant={category === "actionable" ? "filled" : "outlined"}
          sx={SELECTOR_CHIP_SX}
        />
        <Chip
          icon={<CloudQueueRoundedIcon fontSize="small" />}
          label="Hypothetical / Out of my control"
          clickable
          onClick={() =>
            void onCategoryChange(
              category === "non_actionable" ? null : "non_actionable"
            )
          }
          color={category === "non_actionable" ? "secondary" : "default"}
          variant={category === "non_actionable" ? "filled" : "outlined"}
          sx={SELECTOR_CHIP_SX}
        />
      </Stack>

      {category === "actionable" && (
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
            Pick one realistic next step or break this into smaller sub-worries
            below, or reschedule it once you’ve thought it through.
          </Typography>
          {!isCompleted && (
            <PastPerspectivesPanel
              worryId={worryId}
              variant="actionable"
              onCopyToNotes={(text) => onAppendToNotes(text)}
            />
          )}
        </Box>
      )}

      {category === "non_actionable" && (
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
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Hypothetical or uncontrollable worries can’t be fixed on a to-do
            list. Try reflecting on one of these below, then tap{" "}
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
                onClick={() => onAppendToNotes(prompt, true)}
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
              worryId={worryId}
              variant="non_actionable"
              onCopyToNotes={(text) => onAppendToNotes(text)}
            />
          )}
        </Box>
      )}
    </Box>
  );
}
