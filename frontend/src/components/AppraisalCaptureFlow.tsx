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
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PsychologyAltRoundedIcon from "@mui/icons-material/PsychologyAltRounded";
import IntensityPicker from "@/components/IntensityPicker";
import { useWorryApp } from "@/components/WorryProvider";
import { getErrorMessage } from "@/lib/api";
import type { Appraisal } from "@/lib/types";
import { PLUM_BADGE_SX, ROSE_BADGE_SX, SELECTOR_CHIP_SX } from "@/theme/chipStyles";

const PRESET_EMOTIONS = [
  "Guilt",
  "Anxiety",
  "Obligation",
  "Shame",
  "Resentment",
  "Overwhelm",
  "Sadness",
  "Anger",
] as const;

export default function AppraisalCaptureFlow() {
  const { addAppraisal } = useWorryApp();

  const [situation, setSituation] = React.useState("");
  const [automaticAppraisal, setAutomaticAppraisal] = React.useState("");
  const [emotion, setEmotion] = React.useState("");
  const [initialIntensity, setInitialIntensity] = React.useState<number | null>(
    null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [savedAppraisal, setSavedAppraisal] = React.useState<Appraisal | null>(
    null
  );

  const resetFlow = React.useCallback(() => {
    setSituation("");
    setAutomaticAppraisal("");
    setEmotion("");
    setInitialIntensity(null);
    setSubmitting(false);
    setSubmitError(null);
    setSavedAppraisal(null);
  }, []);

  React.useEffect(() => {
    return () => {
      resetFlow();
    };
  }, [resetFlow]);

  const canSubmit =
    Boolean(situation.trim()) &&
    Boolean(automaticAppraisal.trim()) &&
    Boolean(emotion.trim()) &&
    !submitting;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await addAppraisal({
        situation: situation.trim(),
        automatic_appraisal: automaticAppraisal.trim(),
        emotion: emotion.trim(),
        initial_intensity: initialIntensity,
      });
      setSavedAppraisal(created);
    } catch (err) {
      setSubmitError(
        getErrorMessage(err, "Could not save trigger & appraisal.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 660, mx: "auto", width: "100%" }}>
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

      {savedAppraisal ? (
        <Card sx={{ bgcolor: "#F4F8F5", borderColor: "#C7DFCD" }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <CheckCircleRoundedIcon color="success" fontSize="large" />
                <Box>
                  <Typography variant="h5" component="h1">
                    Trigger & appraisal saved
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    You can let it sit until later, or fact-check it right now.
                  </Typography>
                </Box>
              </Stack>

              <Box
                sx={{
                  p: 2,
                  borderRadius: "12px",
                  bgcolor: "#FFFFFF",
                  border: "1px solid #D3E6D8",
                }}
              >
                <Stack spacing={1}>
                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontWeight: 700, display: "block" }}
                    >
                      Situation
                    </Typography>
                    <Typography variant="body2">
                      {savedAppraisal.situation}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontWeight: 700, display: "block" }}
                    >
                      Automatic Appraisal
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      “{savedAppraisal.automatic_appraisal}”
                    </Typography>
                  </Box>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    useFlexGap
                    sx={{ flexWrap: "wrap", alignItems: "center", pt: 0.25 }}
                  >
                    <Chip
                      size="small"
                      label={savedAppraisal.emotion}
                      sx={PLUM_BADGE_SX}
                    />
                    {savedAppraisal.initial_intensity !== null && (
                      <Chip
                        size="small"
                        label={`Intensity ${savedAppraisal.initial_intensity}/10`}
                        sx={ROSE_BADGE_SX}
                      />
                    )}
                  </Stack>
                </Stack>
              </Box>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                useFlexGap
                sx={{ flexWrap: "wrap" }}
              >
                <Button
                  component={Link}
                  href={`/reappraise?id=${savedAppraisal.id}`}
                  variant="contained"
                  color="primary"
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Review & Fact-Check Now
                </Button>
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={resetFlow}
                >
                  Log Another
                </Button>
                <Button component={Link} href="/" color="inherit">
                  Back to Tracker
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <PsychologyAltRoundedIcon color="primary" />
                  <Typography variant="h5" component="h1">
                    Log a Trigger & Appraisal
                  </Typography>
                </Stack>

                <Typography variant="body2" color="text.secondary">
                  Capture what happened and the automatic thought it sparked.
                  You can sort out whether it’s a fact or opinion later—or right
                  after saving.
                </Typography>

                {submitError && (
                  <Alert
                    severity="error"
                    onClose={() => setSubmitError(null)}
                    sx={{ borderRadius: "12px" }}
                  >
                    {submitError}
                  </Alert>
                )}

                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, mb: 0.5 }}
                  >
                    1. Situation or trigger
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mb: 1 }}
                  >
                    Stick to observable facts—what a camera or transcript would
                    record.
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={5}
                    placeholder="e.g. A teammate mentioned they were overwhelmed with their part of the project."
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    autoFocus
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, mb: 0.5 }}
                  >
                    2. Automatic appraisal
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mb: 1 }}
                  >
                    What story, assumption, or “should” jumped into your mind?
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={5}
                    placeholder="e.g. Because I know how to fix it, I’m supposed to take it over—if I don’t, I’m letting them down."
                    value={automaticAppraisal}
                    onChange={(e) => setAutomaticAppraisal(e.target.value)}
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, mb: 0.75 }}
                  >
                    3. Emotion triggered
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    useFlexGap
                    sx={{ flexWrap: "wrap", mb: 1.25 }}
                  >
                    {PRESET_EMOTIONS.map((preset) => (
                      <Chip
                        key={preset}
                        label={preset}
                        clickable
                        onClick={() => setEmotion(preset)}
                        color={emotion === preset ? "secondary" : "default"}
                        variant={emotion === preset ? "filled" : "outlined"}
                        sx={SELECTOR_CHIP_SX}
                      />
                    ))}
                  </Stack>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Or type the emotion in your own words..."
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value)}
                  />
                </Box>

                <IntensityPicker
                  label="How intense is that emotion right now? (Optional)"
                  value={initialIntensity}
                  onChange={setInitialIntensity}
                />

                <Box
                  sx={{
                    display: "flex",
                    justifyContent: { xs: "stretch", sm: "flex-end" },
                    pt: 0.5,
                  }}
                >
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={!canSubmit}
                    startIcon={
                      submitting ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <CheckCircleRoundedIcon />
                      )
                    }
                    sx={{ width: { xs: "100%", sm: "auto" } }}
                  >
                    {submitting ? "Saving..." : "Save Trigger & Appraisal"}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
