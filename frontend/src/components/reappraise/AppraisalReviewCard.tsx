"use client";

import * as React from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import BuildRoundedIcon from "@mui/icons-material/BuildRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import PsychologyRoundedIcon from "@mui/icons-material/PsychologyRounded";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import AutosaveStatus from "@/components/AutosaveStatus";
import IntensityPicker from "@/components/IntensityPicker";
import EvidenceAndCopingSection from "@/components/reappraise/EvidenceAndCopingSection";
import { useAutosavedText } from "@/hooks/useAutosavedText";
import { shouldSuggestEvidenceAndCoping } from "@/lib/intensity";
import type {
  Appraisal,
  AppraisalClassification,
  AppraisalFactResponse,
} from "@/lib/types";
import {
  PLUM_BADGE_SX,
  ROSE_BADGE_SX,
  SELECTOR_CHIP_SX,
} from "@/theme/chipStyles";

export const PSYCHOLOGIST_REAPPRAISAL_PROMPTS = [
  "Am I assuming that because I can help, I must or should help?",
  "What would I realistically expect another person to do?",
  "Am I taking responsibility for something that reasonably belongs to someone else?",
  "What is the evidence that I should have done more or that I did something wrong?",
] as const;

interface AppraisalReviewCardProps {
  appraisal: Appraisal;
  busy: boolean;
  onSaveDraft: (updates: {
    classification?: AppraisalClassification;
    fact_response?: AppraisalFactResponse;
    reappraisal?: string | null;
    additional_evidence?: string | null;
    coping_statement?: string | null;
    reappraisal_prompt_used?: string | null;
    review_intensity?: number | null;
  }) => Promise<boolean>;
  onComplete: (payload: {
    classification: Exclude<AppraisalClassification, null>;
    factResponse: AppraisalFactResponse;
    reappraisal: string | null;
    additionalEvidence: string | null;
    copingStatement: string | null;
    promptUsed: string | null;
    reviewIntensity: number | null;
    addToWorryPeriod: boolean;
    worryContent: string;
  }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function AppraisalReviewCard({
  appraisal,
  busy,
  onSaveDraft,
  onComplete,
  onDelete,
}: AppraisalReviewCardProps) {
  const [classification, setClassification] =
    React.useState<AppraisalClassification>(appraisal.classification);
  const [factResponse, setFactResponse] = React.useState<AppraisalFactResponse>(
    appraisal.fact_response
  );
  const [promptUsed, setPromptUsed] = React.useState<string | null>(
    appraisal.reappraisal_prompt_used
  );
  const [reviewIntensity, setReviewIntensity] = React.useState<number | null>(
    appraisal.review_intensity
  );
  const [addToWorryPeriod, setAddToWorryPeriod] = React.useState(false);
  const [manualDeepenOpen, setManualDeepenOpen] = React.useState(false);

  const reappraisalField = useAutosavedText({
    initialValue: appraisal.reappraisal,
    onSave: (reappraisal) => onSaveDraft({ reappraisal }),
  });

  const evidenceField = useAutosavedText({
    initialValue: appraisal.additional_evidence,
    onSave: (additional_evidence) => onSaveDraft({ additional_evidence }),
  });

  const copingField = useAutosavedText({
    initialValue: appraisal.coping_statement,
    onSave: (coping_statement) => onSaveDraft({ coping_statement }),
  });

  const hasDeepenContent =
    evidenceField.value.trim().length > 0 ||
    copingField.value.trim().length > 0;
  const showEvidenceAndCoping =
    shouldSuggestEvidenceAndCoping(
      appraisal.initial_intensity,
      reviewIntensity
    ) ||
    manualDeepenOpen ||
    hasDeepenContent;

  const handleSelectClassification = (
    next: Exclude<AppraisalClassification, null>
  ) => {
    setClassification(next);
    if (next === "opinion") {
      setFactResponse(null);
    }
    void onSaveDraft({ classification: next });
  };

  const handleSelectFactResponse = (
    next: Exclude<AppraisalFactResponse, null>
  ) => {
    setFactResponse(next);
    void onSaveDraft({ fact_response: next });
  };

  const handleReviewIntensityChange = (next: number | null) => {
    setReviewIntensity(next);
    void onSaveDraft({ review_intensity: next });
  };

  const handleInsertPrompt = (prompt: string) => {
    setPromptUsed(prompt);
    reappraisalField.append(prompt, {
      trailingNewline: true,
      skipIfPresent: true,
    });
    void onSaveDraft({ reappraisal_prompt_used: prompt });
  };

  const canSubmit =
    classification === "opinion" ||
    (classification === "fact" && factResponse !== null);

  const primaryButtonLabel =
    classification === "opinion"
      ? "Save Reappraisal"
      : factResponse === "accept"
        ? "Save & Accept"
        : addToWorryPeriod
          ? "Save & Add to Worry Period"
          : "Save & Finish";

  const handleSave = async () => {
    if (!classification || !canSubmit || busy) return;
    await Promise.all([
      reappraisalField.flush(),
      evidenceField.flush(),
      copingField.flush(),
    ]);
    const trimmedNotes = reappraisalField.value.trim();
    const trimmedEvidence = evidenceField.value.trim();
    const trimmedCoping = copingField.value.trim();
    const worryContent =
      trimmedNotes || `Follow up on: ${appraisal.situation}`;

    await onComplete({
      classification,
      factResponse: classification === "fact" ? factResponse : null,
      reappraisal: trimmedNotes ? trimmedNotes : null,
      additionalEvidence:
        classification === "opinion" && trimmedEvidence
          ? trimmedEvidence
          : null,
      copingStatement:
        classification === "opinion" && trimmedCoping ? trimmedCoping : null,
      promptUsed: classification === "opinion" ? promptUsed : null,
      reviewIntensity,
      addToWorryPeriod:
        classification === "fact" &&
        factResponse === "problem_solve" &&
        addToWorryPeriod,
      worryContent,
    });
  };

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        <Stack spacing={2.5}>
          {/* Trigger + Automatic Appraisal Snapshot */}
          <Box
            sx={{
              p: 2,
              borderRadius: "12px",
              bgcolor: "#FAF6F7",
              border: "1px solid #EFE3E6",
            }}
          >
            <Stack spacing={1.25}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
              >
                <Stack
                  direction="row"
                  spacing={0.75}
                  useFlexGap
                  sx={{ flexWrap: "wrap", alignItems: "center" }}
                >
                  <Chip
                    size="small"
                    label={appraisal.emotion}
                    sx={PLUM_BADGE_SX}
                  />
                  {appraisal.initial_intensity !== null && (
                    <Chip
                      size="small"
                      label={`At capture: ${appraisal.initial_intensity}/10`}
                      sx={ROSE_BADGE_SX}
                    />
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {new Date(appraisal.created_at).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Typography>
                </Stack>

                <Tooltip title="Delete appraisal">
                  <IconButton
                    size="small"
                    color="error"
                    aria-label="Delete appraisal"
                    disabled={busy}
                    onClick={() => void onDelete(appraisal.id)}
                  >
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 700, display: "block" }}
                >
                  Situation / Trigger
                </Typography>
                <Typography variant="body2" color="text.primary">
                  {appraisal.situation}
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
                <Typography variant="h6" component="p" sx={{ lineHeight: 1.35 }}>
                  “{appraisal.automatic_appraisal}”
                </Typography>
              </Box>
            </Stack>
          </Box>

          {/* Step 1: Fact vs Opinion */}
          <Box>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", mb: 0.75 }}
            >
              <FactCheckRoundedIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Is this automatic appraisal a fact or an opinion?
              </Typography>
            </Stack>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 1.25 }}
            >
              A <strong>fact</strong> is objectively observable. An{" "}
              <strong>opinion</strong> includes mind-reading, predictions, or
              “should / must” rules.
            </Typography>

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: "wrap" }}
            >
              <Chip
                icon={<FactCheckRoundedIcon fontSize="small" />}
                label="Fact"
                clickable
                onClick={() => handleSelectClassification("fact")}
                color={classification === "fact" ? "primary" : "default"}
                variant={classification === "fact" ? "filled" : "outlined"}
                sx={SELECTOR_CHIP_SX}
              />
              <Chip
                icon={<PsychologyRoundedIcon fontSize="small" />}
                label="Opinion / Interpretation"
                clickable
                onClick={() => handleSelectClassification("opinion")}
                color={classification === "opinion" ? "secondary" : "default"}
                variant={classification === "opinion" ? "filled" : "outlined"}
                sx={SELECTOR_CHIP_SX}
              />
            </Stack>
          </Box>

          {/* Branch A: Fact -> Problem-Solve or Accept */}
          {classification === "fact" && (
            <Stack spacing={2}>
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: "12px",
                  bgcolor: "#FAF6F7",
                  border: "1px solid #EFE3E6",
                }}
              >
                <Typography
                  variant="subtitle2"
                  color="primary.dark"
                  sx={{ fontWeight: 700, mb: 0.5 }}
                >
                  If it’s a fact, how do you want to respond?
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1.25 }}
                >
                  Facts can’t be argued away—you can either take practical
                  action or practice accepting what is outside your control.
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap" }}
                >
                  <Chip
                    icon={<BuildRoundedIcon fontSize="small" />}
                    label="Problem-Solve"
                    clickable
                    onClick={() => handleSelectFactResponse("problem_solve")}
                    color={
                      factResponse === "problem_solve" ? "primary" : "default"
                    }
                    variant={
                      factResponse === "problem_solve" ? "filled" : "outlined"
                    }
                    sx={SELECTOR_CHIP_SX}
                  />
                  <Chip
                    icon={<SpaRoundedIcon fontSize="small" />}
                    label="Accept"
                    clickable
                    onClick={() => handleSelectFactResponse("accept")}
                    color={factResponse === "accept" ? "primary" : "default"}
                    variant={factResponse === "accept" ? "filled" : "outlined"}
                    sx={SELECTOR_CHIP_SX}
                  />
                </Stack>
              </Box>

              {factResponse !== null && (
                <Box>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                      mb: 0.75,
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {factResponse === "problem_solve"
                        ? "Concrete next step"
                        : "Acceptance reflection"}
                    </Typography>
                    <AutosaveStatus state={reappraisalField.saveState} />
                  </Stack>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    maxRows={6}
                    placeholder={
                      factResponse === "problem_solve"
                        ? "What is one realistic, fair step you want to take?"
                        : "Acknowledge the reality as-is without piling on extra responsibility or blame..."
                    }
                    value={reappraisalField.value}
                    onChange={(e) => reappraisalField.setValue(e.target.value)}
                    onBlur={() => void reappraisalField.flush()}
                  />

                  {factResponse === "problem_solve" && !appraisal.linked_worry_id && (
                    <Box sx={{ mt: 1 }}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            color="primary"
                            checked={addToWorryPeriod}
                            onChange={(e) =>
                              setAddToWorryPeriod(e.target.checked)
                            }
                          />
                        }
                        label="Also add this to Worry Period as an Actionable worry"
                      />
                    </Box>
                  )}

                  {appraisal.linked_worry && (
                    <Alert
                      severity="info"
                      sx={{ mt: 1.25, borderRadius: "10px" }}
                    >
                      Already linked to Worry Period: “
                      {appraisal.linked_worry.content}”
                    </Alert>
                  )}
                </Box>
              )}
            </Stack>
          )}

          {/* Branch B: Opinion -> Guided Reappraisal */}
          {classification === "opinion" && (
            <Stack spacing={2}>
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: "12px",
                  bgcolor: "#F5F3F8",
                  border: "1px solid #DFD8EA",
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: "#4A3B5C", display: "block" }}
                >
                  Reappraisal Prompts
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1.25 }}
                >
                  Tap any question that helps you test this assumption and find
                  a more realistic view:
                </Typography>
                <Stack
                  direction="row"
                  spacing={0.75}
                  useFlexGap
                  sx={{ flexWrap: "wrap" }}
                >
                  {PSYCHOLOGIST_REAPPRAISAL_PROMPTS.map((prompt) => {
                    const selected = promptUsed === prompt;
                    return (
                      <Chip
                        key={prompt}
                        size="small"
                        icon={<AddRoundedIcon fontSize="small" />}
                        label={prompt}
                        clickable
                        onClick={() => handleInsertPrompt(prompt)}
                        variant={selected ? "filled" : "outlined"}
                        color={selected ? "secondary" : "default"}
                        sx={{
                          bgcolor: selected ? undefined : "#FFFFFF",
                          borderColor: "#D2C8E0",
                          height: "auto",
                          py: 0.45,
                          "& .MuiChip-label": {
                            whiteSpace: "normal",
                          },
                        }}
                      />
                    );
                  })}
                </Stack>
              </Box>

              <Box>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 0.75,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Balanced reappraisal
                  </Typography>
                  <AutosaveStatus state={reappraisalField.saveState} />
                </Stack>
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  maxRows={8}
                  placeholder="Write a fairer, grounded alternative way to view this situation..."
                  value={reappraisalField.value}
                  onChange={(e) => reappraisalField.setValue(e.target.value)}
                  onBlur={() => void reappraisalField.flush()}
                />
              </Box>

              <IntensityPicker
                label={`How intense does ${appraisal.emotion.toLowerCase()} feel now? (Optional)`}
                value={reviewIntensity}
                referenceValue={appraisal.initial_intensity}
                onChange={handleReviewIntensityChange}
              />

              {showEvidenceAndCoping ? (
                <EvidenceAndCopingSection
                  appraisalId={appraisal.id}
                  evidenceField={evidenceField}
                  copingField={copingField}
                />
              ) : (
                <Box>
                  <Chip
                    icon={<AddRoundedIcon fontSize="small" />}
                    label="Still feeling stuck? Add more evidence & a coping plan"
                    clickable
                    variant="outlined"
                    onClick={() => setManualDeepenOpen(true)}
                    sx={{
                      ...SELECTOR_CHIP_SX,
                      borderColor: "#D8C7CC",
                      color: "text.secondary",
                      "&:hover": {
                        borderColor: "primary.main",
                        color: "primary.main",
                        bgcolor: "#FAF6F7",
                      },
                    }}
                  />
                </Box>
              )}
            </Stack>
          )}

          <Divider />

          <Box
            sx={{
              display: "flex",
              justifyContent: { xs: "stretch", sm: "flex-end" },
            }}
          >
            <Button
              variant="contained"
              color="primary"
              disabled={!canSubmit || busy}
              startIcon={<CheckRoundedIcon />}
              onClick={() => void handleSave()}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              {busy ? "Saving..." : primaryButtonLabel}
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
