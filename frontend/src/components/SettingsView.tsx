"use client";

import * as React from "react";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import AdminUsersCard from "@/components/AdminUsersCard";
import { useWorryApp } from "@/components/WorryProvider";
import AccountSettingsCard from "@/components/settings/AccountSettingsCard";
import PushNotificationsCard from "@/components/settings/PushNotificationsCard";
import ScheduleSettingsCard from "@/components/settings/ScheduleSettingsCard";

export default function SettingsView() {
  const { user, settings, saveSettings, logout } = useWorryApp();
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const handleNotify = React.useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 640, mx: "auto", width: "100%" }}>
      <ScheduleSettingsCard
        settings={settings}
        onSaveSettings={saveSettings}
        onNotify={handleNotify}
      />

      <PushNotificationsCard
        settings={settings}
        onSaveSettings={saveSettings}
        onNotify={handleNotify}
      />

      <AccountSettingsCard
        user={user}
        onLogout={logout}
        onNotify={handleNotify}
      />

      {user?.admin && <AdminUsersCard onNotify={handleNotify} />}

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={3000}
        onClose={() => setToastMessage(null)}
        message={toastMessage}
      />
    </Stack>
  );
}
