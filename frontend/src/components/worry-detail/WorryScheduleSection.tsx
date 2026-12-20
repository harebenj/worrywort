"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import DatePickerField from "@/components/DatePickerField";
import { formatScheduledDateLabel } from "@/lib/time";
import { SELECTOR_CHIP_SX } from "@/theme/chipStyles";

interface WorryScheduleSectionProps {
  scheduledFor: string | null;
  todayKey: string;
  tomorrowKey: string;
  isFuture: boolean;
  isHypothetical: boolean;
  busy: boolean;
  onScheduleChange: (scheduledFor: string | null) => Promise<void>;
}

export default function WorryScheduleSection({
  scheduledFor,
  todayKey,
  tomorrowKey,
  isFuture,
  isHypothetical,
  busy,
  onScheduleChange,
}: WorryScheduleSectionProps) {
  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [customDateOpen, setCustomDateOpen] = React.useState(false);

  if (!isFuture && !scheduleOpen) {
    return (
      <Box>
        <Chip
          icon={<EventRoundedIcon fontSize="small" />}
          label="Need to defer to another Worry Period?"
          clickable
          variant="outlined"
          onClick={() => setScheduleOpen(true)}
          sx={{
            ...SELECTOR_CHIP_SX,
            borderColor: "#D8C7CC",
            color: "text.secondary",
            "&:hover": {
              borderColor: "primary.main",
              color: "primary.main",
              bgcolor: "#FAF6F7",
            },
          }}
        />
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
        <EventRoundedIcon fontSize="small" color="primary" />
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Reschedule for Later
        </Typography>
      </Stack>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mb: 1 }}
      >
        {isHypothetical
          ? "Try letting hypothetical worries go today if you can—or move this if your Worry Period time ran out."
          : "Need more time to think this through or wait for a better day to act? Move it to a future Worry Period."}
      </Typography>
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
          sx={SELECTOR_CHIP_SX}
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
            color={scheduledFor === tomorrowKey ? "primary" : "default"}
            variant={scheduledFor === tomorrowKey ? "filled" : "outlined"}
            sx={SELECTOR_CHIP_SX}
          />
        )}
        <Chip
          label={
            isFuture && scheduledFor !== tomorrowKey
              ? formatScheduledDateLabel(scheduledFor, todayKey)
              : "Pick date"
          }
          clickable
          disabled={busy}
          onClick={() => setCustomDateOpen((prev) => !prev)}
          color={
            customDateOpen || (isFuture && scheduledFor !== tomorrowKey)
              ? "primary"
              : "default"
          }
          variant={
            customDateOpen || (isFuture && scheduledFor !== tomorrowKey)
              ? "filled"
              : "outlined"
          }
          sx={SELECTOR_CHIP_SX}
        />
      </Stack>

      {customDateOpen && (
        <Box sx={{ mt: 1.5, maxWidth: 260 }}>
          <DatePickerField
            label="Schedule date"
            value={scheduledFor ?? todayKey}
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
  );
}
