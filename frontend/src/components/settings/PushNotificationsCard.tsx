"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import NotificationsOffRoundedIcon from "@mui/icons-material/NotificationsOffRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { getErrorMessage } from "@/lib/api";
import { formatTime12h } from "@/lib/time";
import type { WorrySettings } from "@/lib/types";

interface PushNotificationsCardProps {
  settings: WorrySettings;
  onSaveSettings: (updates: {
    worry_time: string;
    worry_duration_minutes: number;
    timezone?: string;
    push_enabled?: boolean;
  }) => Promise<WorrySettings>;
  onNotify: (message: string) => void;
}

export default function PushNotificationsCard({
  settings,
  onSaveSettings,
  onNotify,
}: PushNotificationsCardProps) {
  const [draftPushEnabled, setDraftPushEnabled] = React.useState<boolean | null>(
    null
  );
  const pushEnabled = draftPushEnabled ?? settings.push_enabled;

  const {
    notificationPermission,
    deviceSubscribed,
    serverSubCount,
    pushSupported,
    pushBusy,
    pushError,
    setPushError,
    enableDevicePush,
    disableDevicePush,
    sendTestNotification,
  } = usePushNotifications({
    settings,
    saveSettings: onSaveSettings,
    onNotify,
  });

  const handleTogglePushEnabled = async (checked: boolean) => {
    setDraftPushEnabled(checked);
    try {
      await onSaveSettings({
        worry_time: settings.worry_time,
        worry_duration_minutes: settings.worry_duration_minutes,
        timezone: settings.timezone,
        push_enabled: checked,
      });
      setDraftPushEnabled(null);
      onNotify(
        checked ? "Daily push reminders enabled" : "Daily push reminders paused"
      );
    } catch (err) {
      setDraftPushEnabled(null);
      setPushError(
        getErrorMessage(err, "Could not update reminder setting.")
      );
    }
  };

  return (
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
              label={deviceSubscribed ? "Active on device" : "Not enabled here"}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Receive a push notification on your Android phone (or desktop) at{" "}
            <strong>{formatTime12h(settings.worry_time)}</strong> (
            {settings.timezone})—even when Worrywort is closed.
          </Typography>

          {pushError && (
            <Alert severity="error" sx={{ borderRadius: "12px" }}>
              {pushError}
            </Alert>
          )}

          {notificationPermission === "denied" && (
            <Alert severity="warning" sx={{ borderRadius: "12px" }}>
              Notifications are currently blocked for this site in your
              browser/Android site settings. Allow notifications there, then tap
              Enable below.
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
            label={`Send daily reminder at ${formatTime12h(settings.worry_time)}`}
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
                    onClick={() => void sendTestNotification()}
                  >
                    Send Test Notification
                  </Button>
                  <Button
                    variant="outlined"
                    color="inherit"
                    disabled={pushBusy}
                    onClick={() => void disableDevicePush()}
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
                  onClick={() => void enableDevicePush()}
                >
                  Enable Push on This Device
                </Button>
              )
            ) : (
              <Typography variant="body2" color="text.secondary">
                Push notifications aren’t supported in this browser (on Android,
                open Worrywort in Chrome or install it to your home screen over
                HTTPS).
              </Typography>
            )}
          </Stack>

          <Typography variant="caption" color="text.secondary">
            Registered devices on your account: {serverSubCount}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
