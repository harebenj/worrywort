"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import { getErrorMessage, updatePassword } from "@/lib/api";
import type { User } from "@/lib/types";

interface AccountSettingsCardProps {
  user: User | null;
  onLogout: () => Promise<void>;
  onNotify: (message: string) => void;
}

export default function AccountSettingsCard({
  user,
  onLogout,
  onNotify,
}: AccountSettingsCardProps) {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwSaving, setPwSaving] = React.useState(false);
  const [pwError, setPwError] = React.useState<string | null>(null);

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
      onNotify("Password updated");
    } catch (err) {
      setPwError(getErrorMessage(err, "Could not update password."));
    } finally {
      setPwSaving(false);
    }
  };

  return (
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
              onClick={() => void onLogout()}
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
  );
}
