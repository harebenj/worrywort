"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import PasswordField from "@/components/PasswordField";
import { useWorryApp } from "@/components/WorryProvider";
import { fetchInvite, getErrorMessage } from "@/lib/api";
import type { InvitePreview } from "@/lib/types";

function InviteAcceptContent({ token }: { token: string }) {
  const router = useRouter();
  const { completeInvite } = useWorryApp();

  const [invite, setInvite] = React.useState<InvitePreview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchInvite(token)
      .then((loaded) => {
        if (active) {
          setInvite(loaded);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            getErrorMessage(
              err,
              "This invite link is invalid or has expired."
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await completeInvite(token, password, confirmPassword);
      router.push("/");
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Could not activate your account."));
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={40} />
        <Skeleton variant="rounded" height={56} />
        <Skeleton variant="rounded" height={56} />
      </Stack>
    );
  }

  if (loadError || !invite) {
    return (
      <Stack spacing={2.5} sx={{ textAlign: "center", alignItems: "center" }}>
        <Alert severity="error" sx={{ width: "100%", borderRadius: "12px" }}>
          {loadError || "Invite link could not be verified."}
        </Alert>
        <Button component={Link} href="/" variant="outlined" color="primary">
          Go to Sign In
        </Button>
      </Stack>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={2.5}>
        <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center" }}>
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: "16px",
              bgcolor: "primary.main",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 0.5,
            }}
          >
            <SpaRoundedIcon fontSize="medium" />
          </Box>
          <Typography variant="h5" component="h1">
            Welcome to Worrywort, {invite.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Set a password to activate your account ({invite.email}).
          </Typography>
        </Stack>

        {submitError && (
          <Alert severity="error" sx={{ borderRadius: "12px" }}>
            {submitError}
          </Alert>
        )}

        <PasswordField
          label="Choose password"
          autoComplete="new-password"
          helperText="Minimum 8 characters"
          fullWidth
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          fullWidth
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <Button
          type="submit"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          disabled={submitting}
          startIcon={
            submitting ? (
              <CircularProgress size={18} color="inherit" />
            ) : undefined
          }
        >
          {submitting ? "Activating..." : "Set Password & Sign In"}
        </Button>
      </Stack>
    </Box>
  );
}

export default function InviteAcceptView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        px: 2,
        py: 4,
      }}
    >
      <Card sx={{ maxWidth: 440, width: "100%" }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          {token ? (
            <InviteAcceptContent key={token} token={token} />
          ) : (
            <Stack
              spacing={2.5}
              sx={{ textAlign: "center", alignItems: "center" }}
            >
              <Alert
                severity="error"
                sx={{ width: "100%", borderRadius: "12px" }}
              >
                This invite link is missing a token. Ask your admin for a fresh
                invite link.
              </Alert>
              <Button
                component={Link}
                href="/"
                variant="outlined"
                color="primary"
              >
                Go to Sign In
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
