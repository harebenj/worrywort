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
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import { useWorryApp } from "@/components/WorryProvider";
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
  getErrorMessage,
  reissueAdminUserInvite,
} from "@/lib/api";
import type { AdminUser } from "@/lib/types";
import {
  PLUM_BADGE_SX,
  READONLY_BADGE_SX,
  ROSE_BADGE_SX,
} from "@/theme/chipStyles";

interface ActiveInvite {
  user: AdminUser;
  url: string;
}

const emptySubscribe = () => () => {};

function buildInviteUrl(token: string): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/invite?token=${encodeURIComponent(token)}`;
}

export default function AdminUsersCard({
  onNotify,
}: {
  onNotify: (message: string) => void;
}) {
  const { user: currentUser } = useWorryApp();
  const canShare = React.useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function",
    () => false
  );

  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [makeAdmin, setMakeAdmin] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [activeInvite, setActiveInvite] = React.useState<ActiveInvite | null>(
    null
  );
  const [copiedUrl, setCopiedUrl] = React.useState(false);
  const [reinvitingId, setReinvitingId] = React.useState<number | null>(null);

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
        setLoadError(getErrorMessage(err, "Could not load users."));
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

    if (!name.trim() || !email.trim()) {
      setFormError("Please enter a name and email.");
      return;
    }

    setSubmitting(true);
    try {
      const { user: created, invite_token } = await createAdminUser({
        name: name.trim(),
        email: email.trim(),
        admin: makeAdmin,
      });
      setUsers((prev) => [...prev, created]);
      setName("");
      setEmail("");
      setMakeAdmin(false);
      setFormOpen(false);
      if (invite_token) {
        setActiveInvite({
          user: created,
          url: buildInviteUrl(invite_token),
        });
        setCopiedUrl(false);
      }
      onNotify(`Created invite for ${created.name}`);
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not create user."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReissueInvite = async (entry: AdminUser) => {
    setReinvitingId(entry.id);
    setLoadError(null);
    try {
      const { user: updated, invite_token } = await reissueAdminUserInvite(
        entry.id
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      setActiveInvite({
        user: updated,
        url: buildInviteUrl(invite_token),
      });
      setCopiedUrl(false);
      onNotify(`Generated fresh invite link for ${updated.name}`);
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not generate invite link."));
    } finally {
      setReinvitingId(null);
    }
  };

  const handleCopyInvite = async () => {
    if (!activeInvite) return;
    try {
      await navigator.clipboard.writeText(activeInvite.url);
      setCopiedUrl(true);
      onNotify("Invite link copied");
    } catch {
      onNotify("Select and copy the link above");
    }
  };

  const handleShareInvite = async () => {
    if (!activeInvite || !canShare) return;
    try {
      await navigator.share({
        title: "Join Worrywort",
        text: `Hi ${activeInvite.user.name}, set up your Worrywort account here (valid for 7 days):`,
        url: activeInvite.url,
      });
    } catch {
      // Ignore cancelled share sheets
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteAdminUser(confirmDelete.id);
      setUsers((prev) => prev.filter((u) => u.id !== confirmDelete.id));
      if (activeInvite?.user.id === confirmDelete.id) {
        setActiveInvite(null);
      }
      onNotify(`Removed ${confirmDelete.name}`);
      setConfirmDelete(null);
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not remove user."));
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const mailtoHref = activeInvite
    ? `mailto:${encodeURIComponent(
        activeInvite.user.email
      )}?subject=${encodeURIComponent(
        "Your Worrywort invite"
      )}&body=${encodeURIComponent(
        `Hi ${activeInvite.user.name},\n\nUse this one-time link to set your password and sign in to Worrywort (valid for 7 days):\n${activeInvite.url}\n`
      )}`
    : "";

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
                {formOpen ? "Cancel" : "Invite User"}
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
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      New Invite
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Creates their account and gives you a one-time link so
                      they can set their own password.
                    </Typography>
                  </Box>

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
                        ) : (
                          <LinkRoundedIcon />
                        )
                      }
                    >
                      {submitting
                        ? "Creating..."
                        : "Create & Generate Invite Link"}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </Collapse>

            {activeInvite && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: "12px",
                  bgcolor: "#F4F8F5",
                  border: "1px solid #C7DFCD",
                }}
              >
                <Stack spacing={1.25}>
                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: "#1E4D2B" }}
                    >
                      Invite link ready for {activeInvite.user.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      One-time link · expires in 7 days. Send it over text,
                      email, or your preferred app.
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      p: 1.25,
                      borderRadius: "10px",
                      bgcolor: "#FFFFFF",
                      border: "1px solid #D3E6D8",
                      wordBreak: "break-all",
                      fontFamily: "monospace",
                      fontSize: "0.78rem",
                      userSelect: "all",
                    }}
                  >
                    {activeInvite.url}
                  </Box>

                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{ flexWrap: "wrap", alignItems: "center" }}
                  >
                    <Button
                      size="small"
                      variant="outlined"
                      color="primary"
                      startIcon={
                        copiedUrl ? (
                          <CheckRoundedIcon fontSize="small" />
                        ) : (
                          <ContentCopyRoundedIcon fontSize="small" />
                        )
                      }
                      onClick={() => void handleCopyInvite()}
                      sx={{ bgcolor: "#FFFFFF" }}
                    >
                      {copiedUrl ? "Copied" : "Copy link"}
                    </Button>

                    {canShare && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="primary"
                        startIcon={<ShareRoundedIcon fontSize="small" />}
                        onClick={() => void handleShareInvite()}
                        sx={{ bgcolor: "#FFFFFF" }}
                      >
                        Share
                      </Button>
                    )}

                    <Button
                      component="a"
                      href={mailtoHref}
                      size="small"
                      variant="outlined"
                      color="primary"
                      startIcon={<EmailRoundedIcon fontSize="small" />}
                      sx={{ bgcolor: "#FFFFFF" }}
                    >
                      Email draft
                    </Button>

                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => setActiveInvite(null)}
                    >
                      Dismiss
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}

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
                  const isReinviting = reinvitingId === entry.id;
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
                          {entry.invite_pending && (
                            <Chip
                              label="Invite pending"
                              size="small"
                              sx={PLUM_BADGE_SX}
                            />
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
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ alignItems: "center", flexShrink: 0 }}
                        >
                          {entry.invite_pending && (
                            <Tooltip title="Generate fresh invite link">
                              <span>
                                <IconButton
                                  size="small"
                                  color="primary"
                                  aria-label={`New invite link for ${entry.name}`}
                                  disabled={isReinviting}
                                  onClick={() =>
                                    void handleReissueInvite(entry)
                                  }
                                  sx={{
                                    border:
                                      "1px solid rgba(122, 28, 51, 0.35)",
                                    "&:hover": {
                                      borderColor: "primary.main",
                                      bgcolor: "rgba(122, 28, 51, 0.08)",
                                    },
                                  }}
                                >
                                  {isReinviting ? (
                                    <CircularProgress size={16} />
                                  ) : (
                                    <LinkRoundedIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}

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
                        </Stack>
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
