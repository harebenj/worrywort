"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import type { SuggestionTiming } from "@/lib/types";

export interface EditableSuggestion {
  key: string;
  selected: boolean;
  content: string;
  timing: SuggestionTiming;
}

interface SubWorrySuggestionsPanelProps {
  suggestions: EditableSuggestion[];
  adding: boolean;
  onToggleItem: (key: string) => void;
  onUpdateContent: (key: string, content: string) => void;
  onUpdateTiming: (key: string, timing: SuggestionTiming) => void;
  onDismiss: () => void;
  onAddAll: () => void;
  onAddSelected: () => void;
}

export default function SubWorrySuggestionsPanel({
  suggestions,
  adding,
  onToggleItem,
  onUpdateContent,
  onUpdateTiming,
  onDismiss,
  onAddAll,
  onAddSelected,
}: SubWorrySuggestionsPanelProps) {
  const selectedCount = suggestions.filter(
    (s) => s.selected && s.content.trim().length > 0
  ).length;

  const nonEmptyCount = suggestions.filter(
    (s) => s.content.trim().length > 0
  ).length;

  return (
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
            Select any steps you want to add, or edit text and timing before
            saving.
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
                borderColor: item.selected ? "primary.main" : "#EAE0E3",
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
                  onChange={() => onToggleItem(item.key)}
                  disabled={adding}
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
                    onChange={(e) => onUpdateContent(item.key, e.target.value)}
                    disabled={adding}
                    sx={{ bgcolor: "#FFFFFF" }}
                  />
                  <Stack
                    direction="row"
                    spacing={0.75}
                    useFlexGap
                    sx={{ flexWrap: "wrap" }}
                  >
                    <Chip
                      size="small"
                      label="This Worry Period"
                      clickable
                      color={
                        item.timing === "this_period" ? "primary" : "default"
                      }
                      variant={
                        item.timing === "this_period" ? "filled" : "outlined"
                      }
                      onClick={() => onUpdateTiming(item.key, "this_period")}
                    />
                    <Chip
                      size="small"
                      label="Tomorrow"
                      clickable
                      color={
                        item.timing === "next_period" ? "primary" : "default"
                      }
                      variant={
                        item.timing === "next_period" ? "filled" : "outlined"
                      }
                      onClick={() => onUpdateTiming(item.key, "next_period")}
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
            onClick={onDismiss}
            disabled={adding}
          >
            Dismiss
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={nonEmptyCount === 0 || adding}
            onClick={onAddAll}
          >
            Add all
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="primary"
            disabled={selectedCount === 0 || adding}
            onClick={onAddSelected}
            startIcon={
              adding ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <AddRoundedIcon fontSize="small" />
              )
            }
          >
            {adding ? "Adding..." : `Add (${selectedCount})`}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
