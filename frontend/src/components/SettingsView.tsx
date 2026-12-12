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
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import NotificationsOffRoundedIcon from "@mui/icons-material/NotificationsOffRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AdminUsersCard from "@/components/AdminUsersCard";
import { useWorryApp } from "@/components/WorryProvider";
import { fetchPushConfig, sendTestPush, updatePassword } from "@/lib/api";
import {
  getBrowserTimeZone,
  getExistingPushSubscription,
  isPushSupported,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
} from "@/lib/push";
import { formatTime12h } from "@/lib/time";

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
  const { user, settings, saveSettings, logout } = useWorryApp();

  const [draftTime, setDraftTime] = React.useState<string | null>(null);
  const [draftDuration, setDraftDuration] = React.useState<number | null>(null);
  const [draftTimezone, setDraftTimezone] = React.useState<string | null>(null);
  const [draftPushEnabled, setDraftPushEnabled] = React.useState<boolean | null>(
    null
  );
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [savedToast, setSavedToast] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState("");

  const [deviceSubscribed, setDeviceSubscribed] = React.useState(false);
  const [serverSubCount, setServerSubCount] = React.useState(0);
  const [pushSupported, setPushSupported] = React.useState(false);
  const [pushBusy, setPushBusy] = React.useState(false);
  const [pushError, setPushError] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwSaving, setPwSaving] = React.useState(false);
  const [pwError, setPwError] = React.useState<string | null>(null);

  const worryTime = draftTime ?? settings.worry_time;
  const durationMinutes = draftDuration ?? settings.worry_duration_minutes;
  const timezone = draftTimezone ?? settings.timezone;
  const pushEnabled = draftPushEnabled ?? settings.push_enabled;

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

  const notificationPermission = React.useSyncExternalStore(
    subscribeNotifications,
    getNotificationPermissionSnapshot,
    getNotificationServerSnapshot
  );

  const refreshPushState = React.useCallback(async () => {
    const supported = isPushSupported();
    try {
      const [sub, config] = await Promise.all([
        supported ? getExistingPushSubscription() : Promise.resolve(null),
        fetchPushConfig(),
      ]);
      setPushSupported(supported);
      setDeviceSubscribed(Boolean(sub));
      setServerSubCount(config.subscription_count);
    } catch {
      setPushSupported(supported);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const supported = isPushSupported();
    Promise.all([
      supported ? getExistingPushSubscription() : Promise.resolve(null),
      fetchPushConfig(),
    ])
      .then(([sub, config]) => {
        if (!active) return;
        setPushSupported(supported);
        setDeviceSubscribed(Boolean(sub));
        setServerSubCount(config.subscription_count);
      })
      .catch(() => {
        if (!active) return;
        setPushSupported(supported);
      });

    return () => {
      active = false;
    };
  }, []);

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
      await saveSettings({
        worry_time: worryTime,
        worry_duration_minutes: roundedDuration,
        timezone,
        push_enabled: pushEnabled,
      });
      setDraftTime(null);
      setDraftDuration(null);
      setDraftTimezone(null);
      setDraftPushEnabled(null);
      setToastMessage(
        `Saved: ${formatTime12h(worryTime)} (${roundedDuration}m · ${timezone})`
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

  const handleTogglePushEnabled = async (checked: boolean) => {
    setDraftPushEnabled(checked);
    try {
      await saveSettings({
        worry_time: worryTime,
        worry_duration_minutes: durationMinutes,
        timezone,
        push_enabled: checked,
      });
      setDraftPushEnabled(null);
      setToastMessage(
        checked
          ? "Daily push reminders enabled"
          : "Daily push reminders paused"
      );
      setSavedToast(true);
    } catch (err) {
      setDraftPushEnabled(null);
      setPushError(
        err instanceof Error ? err.message : "Could not update reminder setting."
      );
    }
  };

  const handleEnableDevicePush = async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      const result = await subscribeDeviceToPush();
      setDeviceSubscribed(result.subscribed);
      setServerSubCount(result.subscriptionCount);
      for (const listener of notificationListeners) {
        listener();
      }
      // Also align server timezone to this device's timezone if not customized yet
      if (browserTimezone && browserTimezone !== settings.timezone) {
        await saveSettings({
          worry_time: settings.worry_time,
          worry_duration_minutes: settings.worry_duration_minutes,
          timezone: browserTimezone,
          push_enabled: true,
        });
      }
      setToastMessage("Push notifications enabled on this device");
      setSavedToast(true);
    } catch (err) {
      for (const listener of notificationListeners) {
        listener();
      }
      setPushError(
        err instanceof Error
          ? err.message
          : "Could not enable push notifications."
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisableDevicePush = async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      await unsubscribeDeviceFromPush();
      setDeviceSubscribed(false);
      await refreshPushState();
      setToastMessage("Push notifications removed from this device");
      setSavedToast(true);
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : "Could not disable push notifications."
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTest = async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      const result = await sendTestPush();
      setToastMessage(
        `Sent test notification to ${result.sent} ${result.sent === 1 ? "device" : "devices"}`
      );
      setSavedToast(true);
    } catch (err) {
      setPushError(
        err instanceof Error ? err.message : "Could not send test notification."
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPwError(null);

    if (!currentPassword || !newPassword) {
      setPwError("Please fill out your current and new password.");
      return;
    }

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    setPwSaving(true);
    try {
      await updatePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToastMessage("Password updated");
      setSavedToast(true);
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : "Could not update password."
      );
    } finally {
      setPwSaving(false);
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
            <Stack
              direction="row"
              sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <NotificationsRoundedIcon color="primary" />
                <Typography variant="h6">Push Notifications</Typography>
              </Stack>

              <Chip
                size="small"
                color={deviceSubscribed ? "success" : "default"}
                icon={
                  deviceSubscribed ? (
                    <NotificationsActiveRoundedIcon />
                  ) : (
                    <NotificationsOffRoundedIcon />
                  )
                }
                label={
                  deviceSubscribed ? "Active on device" : "Not enabled here"
                }
              />
            </Stack>

            <Typography variant="body2" color="text.secondary">
              Receive a push notification on your Android phone (or desktop) at{" "}
              <strong>{formatTime12h(worryTime)}</strong> ({timezone})—even when
              Worrywort is closed.
            </Typography>

            {pushError && (
              <Alert severity="error" sx={{ borderRadius: "12px" }}>
                {pushError}
              </Alert>
            )}

            {notificationPermission === "denied" && (
              <Alert severity="warning" sx={{ borderRadius: "12px" }}>
                Notifications are currently blocked for this site in your
                browser/Android site settings. Allow notifications there, then
                tap Enable below.
              </Alert>
            )}

            <FormControlLabel
              control={
                <Switch
                  checked={pushEnabled}
                  color="primary"
                  onChange={(e) => void handleTogglePushEnabled(e.target.checked)}
                />
              }
              label={`Send daily reminder at ${formatTime12h(worryTime)}`}
            />

            <Divider />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              useFlexGap
              sx={{ flexWrap: "wrap", alignItems: { xs: "stretch", sm: "center" } }}
            >
              {pushSupported ? (
                deviceSubscribed ? (
                  <>
                    <Button
                      variant="contained"
                      color="primary"
                      disabled={pushBusy}
                      startIcon={
                        pushBusy ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <SendRoundedIcon />
                        )
                      }
                      onClick={() => void handleSendTest()}
                    >
                      Send Test Notification
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      disabled={pushBusy}
                      onClick={() => void handleDisableDevicePush()}
                    >
                      Turn Off on This Device
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="contained"
                    color="primary"
                    disabled={pushBusy}
                    startIcon={
                      pushBusy ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <NotificationsActiveRoundedIcon />
                      )
                    }
                    onClick={() => void handleEnableDevicePush()}
                  >
                    Enable Push on This Device
                  </Button>
                )
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Push notifications aren’t supported in this browser (on
                  Android, open Worrywort in Chrome or install it to your home
                  screen over HTTPS).
                </Typography>
              )}
            </Stack>

            <Typography variant="caption" color="text.secondary">
              Registered devices on your account: {serverSubCount}
            </Typography>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <PersonRoundedIcon color="primary" />
                <Box>
                  <Typography variant="h6">Account</Typography>
                  {user && (
                    <Typography variant="body2" color="text.secondary">
                      {user.name} · {user.email}
                    </Typography>
                  )}
                </Box>
              </Stack>

              <Button
                variant="outlined"
                color="primary"
                startIcon={<LogoutRoundedIcon />}
                onClick={() => void logout()}
              >
                Sign Out
              </Button>
            </Stack>

            <Divider />

            <Box component="form" onSubmit={handlePasswordChange}>
              <Stack spacing={2}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Change Password
                </Typography>

                {pwError && (
                  <Alert severity="error" sx={{ borderRadius: "12px" }}>
                    {pwError}
                  </Alert>
                )}

                <TextField
                  label="Current password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  fullWidth
                />
                <TextField
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  helperText="Minimum 8 characters"
                  fullWidth
                />
                <TextField
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  fullWidth
                />

                <Box>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={pwSaving}
                    startIcon={
                      pwSaving ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : undefined
                    }
                  >
                    {pwSaving ? "Updating..." : "Update Password"}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {user?.admin && (
        <AdminUsersCard
          onNotify={(message) => {
            setToastMessage(message);
            setSavedToast(true);
          }}
        />
      )}

      <Snackbar
        open={savedToast}
        autoHideDuration={3000}
        onClose={() => setSavedToast(false)}
        message={toastMessage}
      />
    </Stack>
  );
}
