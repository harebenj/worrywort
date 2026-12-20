"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import DatePickerField from "@/components/DatePickerField";
import SubWorrySuggestionsPanel, {
  type EditableSuggestion,
} from "@/components/worry-detail/SubWorrySuggestionsPanel";
import { getErrorMessage, suggestSubWorries } from "@/lib/api";
import { formatScheduledDateLabel, isScheduledForFuture } from "@/lib/time";
import type { SuggestionTiming, Worry } from "@/lib/types";

interface WorryBreakdownCardProps {
  worryId: number;
  allowCreate?: boolean;
  subWorries: Worry[];
  todayKey: string;
  tomorrowKey: string;
  parentBusy: boolean;
  onAddSubWorry: (input: {
    content: string;
    parent_id: number;
    scheduled_for: string | null;
  }) => Promise<Worry>;
  onToggleSubWorry: (sub: Worry) => Promise<void>;
  onReload: () => Promise<void>;
  onToast: (message: string) => void;
}

const SELECTOR_CHIP_SX = {
  height: 36,
  borderRadius: 999,
  px: 0.75,
} as const;

export default function WorryBreakdownCard({
  worryId,
  allowCreate = true,
  subWorries,
  todayKey,
  tomorrowKey,
  parentBusy,
  onAddSubWorry,
  onToggleSubWorry,
  onReload,
  onToast,
}: WorryBreakdownCardProps) {
  const [subContent, setSubContent] = React.useState("");
  const [subScheduleMode, setSubScheduleMode] = React.useState<
    "today" | "tomorrow" | "custom"
  >("today");
  const [subCustomDate, setSubCustomDate] = React.useState("");
  const [subSubmitting, setSubSubmitting] = React.useState(false);
  const [subError, setSubError] = React.useState<string | null>(null);

  const [suggestionsLoading, setSuggestionsLoading] = React.useState(false);
  const [suggestionsError, setSuggestionsError] = React.useState<string | null>(
    null
  );
  const [suggestions, setSuggestions] = React.useState<EditableSuggestion[]>(
    []
  );
  const [addingSuggestions, setAddingSuggestions] = React.useState(false);

  const handleManualSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = subContent.trim();
    if (!trimmed) {
      setSubError("Write a small concrete step first.");
      return;
    }

    let scheduledFor: string | null = null;
    if (subScheduleMode === "tomorrow") {
      scheduledFor = tomorrowKey || null;
    } else if (subScheduleMode === "custom") {
      if (!subCustomDate) {
        setSubError("Pick a date for this sub-worry.");
        return;
      }
      scheduledFor = subCustomDate;
    }

    setSubSubmitting(true);
    setSubError(null);
    try {
      await onAddSubWorry({
        content: trimmed,
        parent_id: worryId,
        scheduled_for: scheduledFor,
      });
      setSubContent("");
      setSubScheduleMode("today");
      setSubCustomDate("");
      await onReload();
      onToast(
        scheduledFor && scheduledFor > todayKey
          ? `Sub-worry scheduled for ${formatScheduledDateLabel(scheduledFor, todayKey)}`
          : "Sub-worry added to current Worry Period"
      );
    } catch (err) {
      setSubError(getErrorMessage(err, "Could not add sub-worry."));
    } finally {
      setSubSubmitting(false);
    }
  };

  const handleSuggestSteps = async () => {
    if (suggestionsLoading) return;
    setSuggestionsLoading(true);
    setSuggestionsError(null);
    try {
      const items = await suggestSubWorries(worryId);
      const stamp = Date.now();
      const mapped: EditableSuggestion[] = items.map((item, idx) => ({
        key: `${stamp}-${idx}`,
        selected: false,
        content: item.content,
        timing: item.timing,
      }));
      setSuggestions(mapped);
      if (mapped.length === 0) {
        setSuggestionsError(
          "No new suggestions right now. Try adding a bit more detail in your notes or add a step manually."
        );
      }
    } catch (err) {
      setSuggestionsError(
        getErrorMessage(err, "Could not generate suggestions.")
      );
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const handleToggleSuggestion = (key: string) => {
    setSuggestions((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleUpdateSuggestionContent = (key: string, content: string) => {
    setSuggestions((prev) =>
      prev.map((item) => (item.key === key ? { ...item, content } : item))
    );
  };

  const handleUpdateSuggestionTiming = (
    key: string,
    timing: SuggestionTiming
  ) => {
    setSuggestions((prev) =>
      prev.map((item) => (item.key === key ? { ...item, timing } : item))
    );
  };

  const addSuggestionItems = async (itemsToAdd: EditableSuggestion[]) => {
    if (addingSuggestions || itemsToAdd.length === 0) return;

    setAddingSuggestions(true);
    setSuggestionsError(null);
    try {
      for (const item of itemsToAdd) {
        await onAddSubWorry({
          content: item.content.trim(),
          parent_id: worryId,
          scheduled_for:
            item.timing === "next_period" ? tomorrowKey || null : null,
        });
      }
      setSuggestions([]);
      await onReload();
      onToast(
        `${itemsToAdd.length} suggested ${
          itemsToAdd.length === 1 ? "sub-worry" : "sub-worries"
        } added`
      );
    } catch (err) {
      setSuggestionsError(getErrorMessage(err, "Could not add sub-worries."));
    } finally {
      setAddingSuggestions(false);
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{
              alignItems: { xs: "flex-start", sm: "center" },
              justifyContent: "space-between",
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <AccountTreeRoundedIcon color="primary" />
              <Box>
                <Typography variant="h6">
                  {allowCreate ? "Break Down Into Sub-Worries" : "Existing Sub-Worries"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {allowCreate
                    ? "Split this worry into smaller actionable steps for now or a later Worry Period."
                    : "Earlier steps linked to this worry—switch back to Actionable if you want to add more."}
                </Typography>
              </Box>
            </Stack>

            {allowCreate && (
              <Button
                variant="outlined"
                size="small"
                startIcon={
                  suggestionsLoading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <AutoAwesomeRoundedIcon fontSize="small" />
                  )
                }
                onClick={() => void handleSuggestSteps()}
                disabled={suggestionsLoading || addingSuggestions || parentBusy}
                sx={{ flexShrink: 0 }}
              >
                {suggestionsLoading
                  ? "Thinking..."
                  : suggestions.length > 0
                    ? "Suggest again"
                    : "Suggest steps"}
              </Button>
            )}
          </Stack>

          {allowCreate && suggestionsError && (
            <Alert
              severity="error"
              onClose={() => setSuggestionsError(null)}
              sx={{ borderRadius: "12px" }}
            >
              {suggestionsError}
            </Alert>
          )}

          {allowCreate && suggestions.length > 0 && (
            <SubWorrySuggestionsPanel
              suggestions={suggestions}
              adding={addingSuggestions}
              onToggleItem={handleToggleSuggestion}
              onUpdateContent={handleUpdateSuggestionContent}
              onUpdateTiming={handleUpdateSuggestionTiming}
              onDismiss={() => setSuggestions([])}
              onAddAll={() =>
                void addSuggestionItems(
                  suggestions.filter((s) => s.content.trim().length > 0)
                )
              }
              onAddSelected={() =>
                void addSuggestionItems(
                  suggestions.filter(
                    (s) => s.selected && s.content.trim().length > 0
                  )
                )
              }
            />
          )}

          {allowCreate && (
            <Box
              component="form"
              onSubmit={handleManualSubmit}
              sx={{
                p: 2,
                borderRadius: "12px",
                bgcolor: "#FAF6F7",
                border: "1px solid #EFE3E6",
              }}
            >
              <Stack spacing={1.5}>
                {subError && (
                  <Alert severity="error" sx={{ borderRadius: "12px" }}>
                    {subError}
                  </Alert>
                )}

                <TextField
                  label="New sub-worry or smaller step"
                  placeholder="e.g., Text about job, Book florist call..."
                  multiline
                  minRows={2}
                  maxRows={6}
                  fullWidth
                  value={subContent}
                  onChange={(e) => setSubContent(e.target.value)}
                  sx={{ bgcolor: "#FFFFFF", borderRadius: "16px" }}
                />

                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap", alignItems: "center" }}
                >
                  <Chip
                    label="This Worry Period"
                    clickable
                    onClick={() => setSubScheduleMode("today")}
                    color={subScheduleMode === "today" ? "primary" : "default"}
                    variant={
                      subScheduleMode === "today" ? "filled" : "outlined"
                    }
                    sx={SELECTOR_CHIP_SX}
                  />
                  {tomorrowKey && (
                    <Chip
                      label={`Next (${formatScheduledDateLabel(tomorrowKey, todayKey)})`}
                      clickable
                      onClick={() => setSubScheduleMode("tomorrow")}
                      color={
                        subScheduleMode === "tomorrow" ? "primary" : "default"
                      }
                      variant={
                        subScheduleMode === "tomorrow" ? "filled" : "outlined"
                      }
                      sx={SELECTOR_CHIP_SX}
                    />
                  )}
                  <Chip
                    label="Pick date"
                    clickable
                    onClick={() => {
                      setSubScheduleMode("custom");
                      if (!subCustomDate && (tomorrowKey || todayKey)) {
                        setSubCustomDate(tomorrowKey || todayKey);
                      }
                    }}
                    color={subScheduleMode === "custom" ? "primary" : "default"}
                    variant={
                      subScheduleMode === "custom" ? "filled" : "outlined"
                    }
                    sx={SELECTOR_CHIP_SX}
                  />
                </Stack>

                {subScheduleMode === "custom" && (
                  <Box sx={{ maxWidth: 260 }}>
                    <DatePickerField
                      label="Date"
                      value={subCustomDate}
                      minDate={todayKey}
                      todayDate={todayKey}
                      disabled={subSubmitting}
                      onChange={(dateKey) => setSubCustomDate(dateKey)}
                    />
                  </Box>
                )}

                <Box>
                  <Button
                    type="submit"
                    variant="outlined"
                    color="primary"
                    size="small"
                    disabled={subSubmitting}
                    sx={{ bgcolor: "#FFFFFF" }}
                    startIcon={
                      subSubmitting ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <AddRoundedIcon />
                      )
                    }
                  >
                    {subSubmitting ? "Adding..." : "Add Sub-Worry"}
                  </Button>
                </Box>
              </Stack>
            </Box>
          )}

          {subWorries.length > 0 && (
            <Stack spacing={1}>
              {subWorries.map((sub) => {
                const subDone = sub.status === "completed";
                const subFuture = isScheduledForFuture(
                  sub.scheduled_for,
                  todayKey
                );

                return (
                  <Box
                    key={sub.id}
                    sx={{
                      px: 1.5,
                      py: 1.25,
                      borderRadius: "12px",
                      border: "1px solid",
                      borderColor: subDone ? "#EFE3E6" : "#E5CDD3",
                      bgcolor: subDone ? "#FAF6F7" : "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked={subDone}
                      disabled={parentBusy}
                      onChange={() => void onToggleSubWorry(sub)}
                      color="primary"
                      slotProps={{
                        input: {
                          "aria-label": `Mark "${sub.content}" as ${subDone ? "pending" : "resolved"}`,
                        },
                      }}
                    />

                    <Box
                      component={Link}
                      href={`/worries/${sub.id}`}
                      sx={{
                        flexGrow: 1,
                        minWidth: 0,
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          textDecoration: subDone ? "line-through" : "none",
                          color: subDone ? "text.secondary" : "text.primary",
                          fontWeight: 500,
                          wordBreak: "break-word",
                        }}
                      >
                        {sub.content}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        useFlexGap
                        sx={{ mt: 0.4, flexWrap: "wrap", alignItems: "center" }}
                      >
                        {subFuture && (
                          <Chip
                            size="small"
                            label={formatScheduledDateLabel(
                              sub.scheduled_for,
                              todayKey
                            )}
                            sx={{
                              height: 20,
                              fontSize: "0.7rem",
                              bgcolor: "#F6E5E9",
                              color: "#520E20",
                            }}
                          />
                        )}
                        {sub.sub_worry_counts.total > 0 && (
                          <Chip
                            size="small"
                            label={`${sub.sub_worry_counts.completed}/${sub.sub_worry_counts.total} steps`}
                            variant="outlined"
                            sx={{ height: 20, fontSize: "0.7rem" }}
                          />
                        )}
                      </Stack>
                    </Box>

                    <IconButton
                      component={Link}
                      href={`/worries/${sub.id}`}
                      size="small"
                      aria-label={`Open ${sub.content}`}
                    >
                      <ChevronRightRoundedIcon fontSize="small" />
                    </IconButton>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
