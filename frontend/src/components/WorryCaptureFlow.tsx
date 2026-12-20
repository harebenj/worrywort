"use client";

import * as React from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import IntensityPicker from "@/components/IntensityPicker";
import { useWorryApp } from "@/components/WorryProvider";
import { formatTime12h } from "@/lib/time";

type CaptureStep = "triage" | "action_now" | "write_worry" | "saved";

export default function WorryCaptureFlow() {
  const { addWorry, settings } = useWorryApp();
  const [step, setStep] = React.useState<CaptureStep>("triage");
  const [worryText, setWorryText] = React.useState("");
  const [initialIntensity, setInitialIntensity] = React.useState<number | null>(
    null
  );
  const [savedText, setSavedText] = React.useState("");
  const [savedIntensity, setSavedIntensity] = React.useState<number | null>(
    null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const handleSaveWorry = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = worryText.trim();
    if (!trimmed) {
      setSubmitError("Please write a short note about what you’re worried about.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await addWorry({
        content: trimmed,
        initial_intensity: initialIntensity,
      });
      setSavedText(trimmed);
      setSavedIntensity(initialIntensity);
      setWorryText("");
      setInitialIntensity(null);
      setStep("saved");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not save worry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = React.useCallback(() => {
    setWorryText("");
    setInitialIntensity(null);
    setSavedText("");
    setSavedIntensity(null);
    setSubmitError(null);
    setSubmitting(false);
    setStep("triage");
  }, []);

  // Next.js 16 Cache Components keeps hidden routes mounted via <Activity>.
  // Reset when leaving /capture so the next visit starts fresh at Step 1.
  React.useEffect(() => {
    return () => {
      resetFlow();
    };
  }, [resetFlow]);

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 640, mx: "auto", width: "100%" }}>
      <Box>
        <Button
          component={Link}
          href="/"
          startIcon={<ArrowBackRoundedIcon />}
          color="primary"
        >
          Back to Tracker
        </Button>
      </Box>

      {step === "triage" && (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Chip
                label="Step 1 · Worry Check"
                size="small"
                sx={{
                  alignSelf: "flex-start",
                  bgcolor: "#F6E5E9",
                  color: "#520E20",
                }}
              />

              <Box>
                <Typography variant="h5" component="h1" gutterBottom>
                  Is this a real worry I can do something about right now?
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Take one slow breath. Decide whether there is a concrete
                  action you can take right in this moment—or if it belongs in
                  your Worry Period later.
                </Typography>
              </Box>

              <Stack spacing={1.5} sx={{ pt: 1 }}>
                <Button
                  variant="outlined"
                  color="primary"
                  size="large"
                  startIcon={<BoltRoundedIcon />}
                  onClick={() => setStep("action_now")}
                  sx={{
                    justifyContent: "flex-start",
                    py: 1.75,
                    px: 2.5,
                    textAlign: "left",
                    borderWidth: 1.5,
                    "&:hover": { borderWidth: 1.5, bgcolor: "#FAF0F2" },
                  }}
                >
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Yes — I can do something right now
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      It’s a current, actionable problem I can tackle immediately
                    </Typography>
                  </Box>
                </Button>

                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  startIcon={<EventNoteRoundedIcon />}
                  onClick={() => setStep("write_worry")}
                  sx={{
                    justifyContent: "flex-start",
                    py: 1.75,
                    px: 2.5,
                    textAlign: "left",
                  }}
                >
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      No — Postpone it to Worry Period
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: "rgba(255,255,255,0.85)" }}
                    >
                      I can’t act right now, or it’s a “what if” worry to review at{" "}
                      {formatTime12h(settings.worry_time)}
                    </Typography>
                  </Box>
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}

      {step === "action_now" && (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Chip
                icon={<BoltRoundedIcon sx={{ fontSize: 18 }} />}
                label="Actionable Now"
                size="small"
                sx={{
                  alignSelf: "flex-start",
                  bgcolor: "#F6E5E9",
                  color: "#520E20",
                }}
              />

              <Box>
                <Typography variant="h5" component="h1" gutterBottom>
                  Take action right now
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Pick the smallest concrete next step and take care of it now.
                  Once you act, give yourself permission to let the worry go.
                </Typography>
              </Box>

              <Box
                sx={{
                  p: 2,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Typography
                  variant="caption"
                  color="primary.dark"
                  sx={{ fontWeight: 700, display: "block", mb: 0.5 }}
                >
                  Quick check before you act
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Is this a concrete 2-minute task—or an urge to check, search,
                  or ask someone just to feel certain right now? If it’s
                  reassurance-seeking, postpone it to your Worry Period instead.
                </Typography>
              </Box>

              <Typography variant="caption" color="text.secondary">
                Soon Worrywort will also help draft and carry out immediate
                actions directly from here.
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  component={Link}
                  href="/"
                  variant="contained"
                  color="primary"
                >
                  Done — Back to Tracker
                </Button>
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => setStep("write_worry")}
                >
                  Actually, postpone it instead
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}

      {step === "write_worry" && (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box component="form" onSubmit={handleSaveWorry}>
              <Stack spacing={2.5}>
                <Chip
                  label="Step 2 · Park for Worry Period"
                  size="small"
                  sx={{
                    alignSelf: "flex-start",
                    bgcolor: "#F6E5E9",
                    color: "#520E20",
                  }}
                />

                <Box>
                  <Typography variant="h5" component="h1" gutterBottom>
                    What is the worry?
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Write it down briefly so your mind can let go of it until{" "}
                    <strong>{formatTime12h(settings.worry_time)}</strong>.
                  </Typography>
                </Box>

                {submitError && <Alert severity="error">{submitError}</Alert>}

                <TextField
                  label="Describe your worry"
                  placeholder="e.g., What if the presentation tomorrow goes badly..."
                  multiline
                  minRows={4}
                  maxRows={8}
                  fullWidth
                  autoFocus
                  value={worryText}
                  onChange={(e) => setWorryText(e.target.value)}
                  slotProps={{ htmlInput: { maxLength: 2000 } }}
                  helperText={`${worryText.length}/2000 characters`}
                />

                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: "12px",
                    bgcolor: "#FAF6F7",
                    border: "1px solid #EFE3E6",
                  }}
                >
                  <IntensityPicker
                    label="How intense does this feel right now? (Optional)"
                    value={initialIntensity}
                    disabled={submitting}
                    onChange={setInitialIntensity}
                  />
                </Box>

                <Stack
                  direction={{ xs: "column-reverse", sm: "row" }}
                  spacing={1.5}
                  sx={{ justifyContent: "space-between" }}
                >
                  <Button
                    variant="text"
                    color="inherit"
                    onClick={() => {
                      setSubmitError(null);
                      setStep("triage");
                    }}
                    disabled={submitting}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    disabled={submitting}
                    startIcon={
                      submitting ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : undefined
                    }
                  >
                    {submitting ? "Saving..." : "Add to Worry List"}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      )}

      {step === "saved" && (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <CheckCircleRoundedIcon color="success" fontSize="large" />
                <Typography variant="h5" component="h1">
                  Saved for Worry Period
                </Typography>
              </Stack>

              <Box
                sx={{
                  p: 2,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  “{savedText}”
                </Typography>
                {savedIntensity !== null && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 0.5 }}
                  >
                    Recorded at {savedIntensity}/10 intensity
                  </Typography>
                )}
              </Box>

              <Typography variant="body1" color="text.secondary">
                This worry is safely stored for your{" "}
                <strong>{formatTime12h(settings.worry_time)}</strong> Worry
                Period ({settings.worry_duration_minutes} minutes). You can let
                it rest for now and come back to what you were doing.
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  component={Link}
                  href="/"
                  variant="contained"
                  color="primary"
                >
                  Back to Tracker
                </Button>
                <Button variant="outlined" color="primary" onClick={resetFlow}>
                  Log another worry
                </Button>
                <Button component={Link} href="/worry-period" color="primary">
                  View Worry List
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
