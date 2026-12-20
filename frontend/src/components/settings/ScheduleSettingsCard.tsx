"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import { getErrorMessage } from "@/lib/api";
import { getBrowserTimeZone } from "@/lib/push";
import { formatTime12h } from "@/lib/time";
import type { WorrySettings } from "@/lib/types";

const DURATION_PRESETS = [15, 20, 30, 45, 60];

const QUARTER_HOUR_TIMES: string[] = Array.from({ length: 96 }, (_, idx) => {
  const totalMinutes = idx * 15;
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
});

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Anchorage",
  "Pacific/Honolulu",
  "Europe/London",
  "Europe/Paris",
  "UTC",
];

interface ScheduleSettingsCardProps {
  settings: WorrySettings;
  onSaveSettings: (updates: {
    worry_time: string;
    worry_duration_minutes: number;
    timezone?: string;
    push_enabled?: boolean;
  }) => Promise<WorrySettings>;
  onNotify: (message: string) => void;
}

export default function ScheduleSettingsCard({
  settings,
  onSaveSettings,
  onNotify,
}: ScheduleSettingsCardProps) {
  const [draftTime, setDraftTime] = React.useState<string | null>(null);
  const [draftDuration, setDraftDuration] = React.useState<number | null>(null);
  const [draftTimezone, setDraftTimezone] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const worryTime = draftTime ?? settings.worry_time;
  const durationMinutes = draftDuration ?? settings.worry_duration_minutes;
  const timezone = draftTimezone ?? settings.timezone;

  const browserTimezone = React.useMemo(() => getBrowserTimeZone(), []);
  const timeOptions = React.useMemo(() => {
    if (!worryTime || QUARTER_HOUR_TIMES.includes(worryTime)) {
      return QUARTER_HOUR_TIMES;
    }
    return [...QUARTER_HOUR_TIMES, worryTime].sort();
  }, [worryTime]);

  const timezoneOptions = React.useMemo(() => {
    const set = new Set(COMMON_TIMEZONES);
    if (timezone) set.add(timezone);
    if (browserTimezone) set.add(browserTimezone);
    return Array.from(set);
  }, [timezone, browserTimezone]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(worryTime)) {
      setFormError("Please pick a valid start time.");
      return;
    }

    if (
      Number.isNaN(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > 180
    ) {
      setFormError("Worry Period length must be between 1 and 180 minutes.");
      return;
    }

    const roundedDuration = Math.round(durationMinutes);
    setSaving(true);
    try {
      await onSaveSettings({
        worry_time: worryTime,
        worry_duration_minutes: roundedDuration,
        timezone,
        push_enabled: settings.push_enabled,
      });
      setDraftTime(null);
      setDraftDuration(null);
      setDraftTimezone(null);
      onNotify(
        `Saved: ${formatTime12h(worryTime)} (${roundedDuration}m · ${timezone})`
      );
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to update settings."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Box component="form" onSubmit={handleSave}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <ScheduleRoundedIcon color="primary" />
              <Box>
                <Typography variant="h5" component="h1">
                  Worry Period Settings
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Choose when your daily Worry Period starts and how long the
                  timer runs.
                </Typography>
              </Box>
            </Stack>

            {formError && <Alert severity="error">{formError}</Alert>}

            <TextField
              select
              label="Daily Worry Time"
              value={worryTime}
              onChange={(e) => setDraftTime(e.target.value)}
              slotProps={{
                select: {
                  MenuProps: {
                    slotProps: {
                      paper: {
                        sx: { maxHeight: 320 },
                      },
                    },
                  },
                },
              }}
              fullWidth
            >
              {timeOptions.map((time24) => (
                <MenuItem key={time24} value={time24}>
                  {formatTime12h(time24)}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Timezone"
              value={timezone}
              onChange={(e) => setDraftTimezone(e.target.value)}
              helperText={`Used to send your daily reminder at ${formatTime12h(worryTime)} local time`}
              fullWidth
            >
              {timezoneOptions.map((tz) => (
                <MenuItem key={tz} value={tz}>
                  {tz}
                </MenuItem>
              ))}
            </TextField>

            <Box>
              <Typography
                variant="subtitle2"
                gutterBottom
                sx={{ fontWeight: 700 }}
              >
                Worry Period Length (minutes)
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ mb: 1.5, flexWrap: "wrap" }}
              >
                {DURATION_PRESETS.map((preset) => (
                  <Chip
                    key={preset}
                    label={`${preset} min`}
                    clickable
                    onClick={() => setDraftDuration(preset)}
                    color={durationMinutes === preset ? "primary" : "default"}
                    variant={durationMinutes === preset ? "filled" : "outlined"}
                  />
                ))}
              </Stack>

              <TextField
                label="Custom duration (minutes)"
                type="number"
                value={durationMinutes}
                onChange={(e) =>
                  setDraftDuration(Number.parseInt(e.target.value || "0", 10))
                }
                slotProps={{ htmlInput: { min: 1, max: 180 } }}
                helperText="Default is 30 minutes (1–180 minutes allowed)"
                fullWidth
              />
            </Box>

            <Box>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                disabled={saving}
                startIcon={
                  saving ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <SaveRoundedIcon />
                  )
                }
              >
                {saving ? "Saving..." : "Save Schedule"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}
