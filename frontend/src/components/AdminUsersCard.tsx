"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import PasswordField from "@/components/PasswordField";
import { useWorryApp } from "@/components/WorryProvider";
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
} from "@/lib/api";
import type { AdminUser } from "@/lib/types";
import { READONLY_BADGE_SX, ROSE_BADGE_SX } from "@/theme/chipStyles";

export default function AdminUsersCard({
  onNotify,
}: {
  onNotify: (message: string) => void;
}) {
  const { user: currentUser } = useWorryApp();

  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [makeAdmin, setMakeAdmin] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = React.useState<AdminUser | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    if (!currentUser?.admin) return;
    let active = true;
    fetchAdminUsers()
      .then((loaded) => {
        if (!active) return;
        setUsers(loaded);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load users."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUser?.admin]);

  if (!currentUser?.admin) {
    return null;
  }

  const handleCreateUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!name.trim() || !email.trim() || !password) {
      setFormError("Please enter a name, email, and initial password.");
      return;
    }
    if (password.length < 8) {
      setFormError("Initial password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminUser({
        name: name.trim(),
        email: email.trim(),
        password,
        admin: makeAdmin,
      });
      setUsers((prev) => [...prev, created]);
      setName("");
      setEmail("");
      setPassword("");
      setMakeAdmin(false);
      setFormOpen(false);
      onNotify(`Added account for ${created.name}`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create user."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteAdminUser(confirmDelete.id);
      setUsers((prev) => prev.filter((u) => u.id !== confirmDelete.id));
      onNotify(`Removed ${confirmDelete.name}`);
      setConfirmDelete(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not remove user."
      );
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <AdminPanelSettingsRoundedIcon color="primary" />
                <Box>
                  <Typography variant="h6">Admin · Manage Users</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add or remove accounts. Each person’s worries remain private
                    to their login.
                  </Typography>
                </Box>
              </Stack>

              <Button
                variant={formOpen ? "outlined" : "contained"}
                color="primary"
                size="small"
                startIcon={<PersonAddRoundedIcon />}
                onClick={() => {
                  setFormError(null);
                  setFormOpen((prev) => !prev);
                }}
              >
                {formOpen ? "Cancel" : "Add User"}
              </Button>
            </Stack>

            <Collapse in={formOpen}>
              <Box
                component="form"
                autoComplete="off"
                onSubmit={handleCreateUser}
                sx={{
                  p: 2.25,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Stack spacing={2}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    New Account
                  </Typography>

                  {formError && (
                    <Alert severity="error" sx={{ borderRadius: "12px" }}>
                      {formError}
                    </Alert>
                  )}

                  <TextField
                    label="Name"
                    name="admin_create_name"
                    autoComplete="off"
                    size="small"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    label="Email"
                    name="admin_create_contact"
                    type="text"
                    autoComplete="one-time-code"
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    slotProps={{
                      htmlInput: {
                        inputMode: "email",
                        autoCapitalize: "none",
                        autoCorrect: "off",
                        spellCheck: false,
                        "data-lpignore": "true",
                        "data-1p-ignore": "true",
                      },
                    }}
                    fullWidth
                  />
                  <PasswordField
                    key={formOpen ? "open" : "closed"}
                    label="Initial password"
                    name="admin_create_secret"
                    autoComplete="new-password"
                    size="small"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    helperText="Minimum 8 characters (they can change it in Settings)"
                    fullWidth
                  />

                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={makeAdmin}
                        onChange={(e) => setMakeAdmin(e.target.checked)}
                        color="primary"
                        size="small"
                      />
                    }
                    label="Grant admin access"
                  />

                  <Box>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      disabled={submitting}
                      startIcon={
                        submitting ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : undefined
                      }
                    >
                      {submitting ? "Creating..." : "Create Account"}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </Collapse>

            {loadError && (
              <Alert severity="error" sx={{ borderRadius: "12px" }}>
                {loadError}
              </Alert>
            )}

            <Divider />

            {loading ? (
              <Stack spacing={1}>
                <Skeleton variant="rounded" height={52} />
                <Skeleton variant="rounded" height={52} />
              </Stack>
            ) : (
              <Stack spacing={1}>
                {users.map((entry) => {
                  const isSelf = entry.id === currentUser.id;
                  return (
                    <Box
                      key={entry.id}
                      sx={{
                        px: 2,
                        py: 1.25,
                        borderRadius: "12px",
                        bgcolor: "#FAF6F7",
                        border: "1px solid #EFE3E6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1.5,
                      }}
                    >
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          useFlexGap
                          sx={{ alignItems: "center", flexWrap: "wrap" }}
                        >
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {entry.name}
                          </Typography>
                          {entry.admin && (
                            <Chip
                              label="Admin"
                              size="small"
                              color="primary"
                              variant="outlined"
                              sx={READONLY_BADGE_SX}
                            />
                          )}
                          {isSelf && (
                            <Chip label="You" size="small" sx={ROSE_BADGE_SX} />
                          )}
                        </Stack>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ wordBreak: "break-all" }}
                        >
                          {entry.email}
                        </Typography>
                      </Box>

                      {!isSelf && (
                        <Tooltip title="Remove user">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Remove ${entry.name}`}
                            onClick={() => setConfirmDelete(entry)}
                            sx={{
                              border: "1px solid rgba(211, 47, 47, 0.35)",
                              "&:hover": {
                                borderColor: "error.main",
                                bgcolor: "rgba(211, 47, 47, 0.08)",
                              },
                            }}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(confirmDelete)}
        onClose={() => !deleting && setConfirmDelete(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Remove user account?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete{" "}
            <strong>{confirmDelete?.name}</strong> ({confirmDelete?.email}) and
            all of their saved worries and settings.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmDelete(null)}
            color="inherit"
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting}
            onClick={() => void handleDeleteUser()}
          >
            {deleting ? "Removing..." : "Remove User"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
