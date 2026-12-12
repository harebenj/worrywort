"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import { useWorryApp } from "@/components/WorryProvider";
import { formatTime12h } from "@/lib/time";

const DURATION_PRESETS = [15, 20, 30, 45, 60];
const notificationListeners = new Set<() => void>();

function subscribeNotifications(listener: () => void) {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

function getNotificationPermissionSnapshot(): string {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function getNotificationServerSnapshot(): string {
  return "unsupported";
}

export default function SettingsView() {
  const { settings, saveSettings } = useWorryApp();

  const [draftTime, setDraftTime] = React.useState<string | null>(null);
  const [draftDuration, setDraftDuration] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [savedToast, setSavedToast] = React.useState(false);
  const [lastSavedSummary, setLastSavedSummary] = React.useState("");

  const worryTime = draftTime ?? settings.worry_time;
  const durationMinutes = draftDuration ?? settings.worry_duration_minutes;

  const notificationPermission = React.useSyncExternalStore(
    subscribeNotifications,
    getNotificationPermissionSnapshot,
    getNotificationServerSnapshot
  );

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
      await saveSettings(worryTime, roundedDuration);
      setDraftTime(null);
      setDraftDuration(null);
      setLastSavedSummary(
        `Saved: ${formatTime12h(worryTime)} for ${roundedDuration} minutes`
      );
      setSavedToast(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to update settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    await Notification.requestPermission();
    for (const listener of notificationListeners) {
      listener();
    }
  };

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 640, mx: "auto", width: "100%" }}>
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
                label="Daily Worry Time"
                type="time"
                value={worryTime}
                onChange={(e) => setDraftTime(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText={`Currently set to ${formatTime12h(worryTime)}`}
                fullWidth
              />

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
                      variant={
                        durationMinutes === preset ? "filled" : "outlined"
                      }
                    />
                  ))}
                </Stack>

                <TextField
                  label="Custom duration (minutes)"
                  type="number"
                  value={durationMinutes}
                  onChange={(e) =>
                    setDraftDuration(
                      Number.parseInt(e.target.value || "0", 10)
                    )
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

      <Card>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <NotificationsRoundedIcon color="primary" />
              <Typography variant="h6">Worry Time Prompts</Typography>
            </Stack>

            <Typography variant="body2" color="text.secondary">
              While Worrywort is open in your browser or installed PWA, it will
              prompt you when {formatTime12h(worryTime)} arrives.
            </Typography>

            <Divider />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Browser Notification Permission
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Status: <strong>{notificationPermission}</strong>
                </Typography>
              </Box>

              {notificationPermission === "default" && (
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => void requestNotificationPermission()}
                >
                  Allow Notifications
                </Button>
              )}
              {notificationPermission === "granted" && (
                <Chip label="Enabled" color="success" size="small" />
              )}
            </Stack>

            <Typography variant="caption" color="text.secondary">
              For background reminders on your Android phone even when the app
              is closed, we can add PWA Web Push notifications (Service Worker +
              Rails push keys) in a next step.
            </Typography>
          </Stack>
        </CardContent>
      </Card>

      <Snackbar
        open={savedToast}
        autoHideDuration={3000}
        onClose={() => setSavedToast(false)}
        message={lastSavedSummary}
      />
    </Stack>
  );
}
