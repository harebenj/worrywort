"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import { useWorryApp } from "@/components/WorryProvider";
import AppraisalReviewCard from "@/components/reappraise/AppraisalReviewCard";
import CompletedAppraisalsSection from "@/components/reappraise/CompletedAppraisalsSection";
import { getErrorMessage } from "@/lib/api";
import type {
  Appraisal,
  AppraisalClassification,
  AppraisalFactResponse,
} from "@/lib/types";
import { ROSE_BADGE_SX } from "@/theme/chipStyles";

export default function ReappraiseView() {
  const searchParams = useSearchParams();
  const requestedId = Number(searchParams.get("id"));

  const {
    pendingAppraisals,
    completedAppraisals,
    loading,
    addWorry,
    patchAppraisal,
    removeAppraisal,
  } = useWorryApp();

  const [selectedId, setSelectedId] = React.useState<number | null>(() =>
    Number.isFinite(requestedId) && requestedId > 0 ? requestedId : null
  );
  const [busy, setBusy] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const activeIndex = React.useMemo(() => {
    if (pendingAppraisals.length === 0) return -1;
    if (selectedId !== null) {
      const idx = pendingAppraisals.findIndex((a) => a.id === selectedId);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [pendingAppraisals, selectedId]);

  const activeAppraisal =
    activeIndex >= 0 ? pendingAppraisals[activeIndex] : null;

  const handleSaveDraft = async (
    appraisalId: number,
    updates: {
      classification?: AppraisalClassification;
      fact_response?: AppraisalFactResponse;
      reappraisal?: string | null;
      additional_evidence?: string | null;
      coping_statement?: string | null;
      reappraisal_prompt_used?: string | null;
      review_intensity?: number | null;
    }
  ): Promise<boolean> => {
    setActionError(null);
    try {
      await patchAppraisal(appraisalId, updates);
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not autosave draft."));
      return false;
    }
  };

  const handleComplete = async (payload: {
    classification: Exclude<AppraisalClassification, null>;
    factResponse: AppraisalFactResponse;
    reappraisal: string | null;
    additionalEvidence: string | null;
    copingStatement: string | null;
    promptUsed: string | null;
    reviewIntensity: number | null;
    addToWorryPeriod: boolean;
    worryContent: string;
  }) => {
    if (!activeAppraisal) return;
    setBusy(true);
    setActionError(null);
    try {
      let linkedWorryId: number | undefined;
      if (payload.addToWorryPeriod) {
        const createdWorry = await addWorry({
          content: payload.worryContent,
          category: "actionable",
          notes: `Trigger: ${activeAppraisal.situation}\nAutomatic appraisal: ${activeAppraisal.automatic_appraisal}`,
        });
        linkedWorryId = createdWorry.id;
      }

      await patchAppraisal(activeAppraisal.id, {
        status: "completed",
        classification: payload.classification,
        fact_response: payload.factResponse,
        reappraisal: payload.reappraisal,
        additional_evidence: payload.additionalEvidence,
        coping_statement: payload.copingStatement,
        reappraisal_prompt_used: payload.promptUsed,
        review_intensity: payload.reviewIntensity,
        ...(linkedWorryId ? { linked_worry_id: linkedWorryId } : {}),
      });

      setToast(
        linkedWorryId
          ? "Saved & added problem-solving step to Worry Period"
          : "Reappraisal saved"
      );
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not save appraisal review."));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    setBusy(true);
    setActionError(null);
    try {
      await removeAppraisal(id);
      setToast("Appraisal deleted");
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not delete appraisal."));
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async (item: Appraisal) => {
    setBusy(true);
    setActionError(null);
    try {
      await patchAppraisal(item.id, { status: "pending" });
      setSelectedId(item.id);
      setToast("Moved back to active review");
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not reopen appraisal."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 720, mx: "auto", width: "100%" }}>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Button
          component={Link}
          href="/"
          startIcon={<ArrowBackRoundedIcon />}
          color="primary"
        >
          Back to Tracker
        </Button>

        <Button
          component={Link}
          href="/reappraise/new"
          variant="outlined"
          color="primary"
          size="small"
          startIcon={<AddRoundedIcon />}
        >
          Log Trigger & Appraisal
        </Button>
      </Stack>

      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack
            direction="row"
            spacing={1.5}
            useFlexGap
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <FactCheckRoundedIcon color="primary" />
              <Box>
                <Typography variant="h5" component="h1">
                  Check the Facts & Reappraise
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Review saved triggers one by one—separate facts from
                  assumptions.
                </Typography>
              </Box>
            </Stack>

            {pendingAppraisals.length > 0 && (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Chip
                  size="small"
                  label={`${activeIndex + 1} of ${pendingAppraisals.length}`}
                  sx={ROSE_BADGE_SX}
                />
                {pendingAppraisals.length > 1 && (
                  <Stack direction="row" spacing={0.5}>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      aria-label="Previous appraisal"
                      onClick={() => {
                        const prevIdx =
                          (activeIndex - 1 + pendingAppraisals.length) %
                          pendingAppraisals.length;
                        setSelectedId(pendingAppraisals[prevIdx].id);
                      }}
                      sx={{ minWidth: 36, px: 1 }}
                    >
                      <ChevronLeftRoundedIcon fontSize="small" />
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      aria-label="Next appraisal"
                      onClick={() => {
                        const nextIdx =
                          (activeIndex + 1) % pendingAppraisals.length;
                        setSelectedId(pendingAppraisals[nextIdx].id);
                      }}
                      sx={{ minWidth: 36, px: 1 }}
                    >
                      <ChevronRightRoundedIcon fontSize="small" />
                    </Button>
                  </Stack>
                )}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton variant="rounded" height={280} />
      ) : activeAppraisal ? (
        <AppraisalReviewCard
          key={activeAppraisal.id}
          appraisal={activeAppraisal}
          busy={busy}
          onSaveDraft={(updates) =>
            handleSaveDraft(activeAppraisal.id, updates)
          }
          onComplete={handleComplete}
          onDelete={handleDelete}
        />
      ) : (
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 }, textAlign: "center" }}>
            <Box
              sx={{
                py: 3,
                px: 2,
                borderRadius: "12px",
                bgcolor: "#FAF6F7",
                border: "1px dashed #DFB7C2",
              }}
            >
              <Typography variant="h6" gutterBottom>
                All caught up on fact-checking
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2, maxWidth: 440, mx: "auto" }}
              >
                When a situation sparks guilt, anxiety, or an urge to over-help,
                log the trigger and automatic appraisal to review here later.
              </Typography>
              <Button
                component={Link}
                href="/reappraise/new"
                variant="contained"
                color="primary"
                startIcon={<AddRoundedIcon />}
              >
                Log a Trigger & Appraisal
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      <CompletedAppraisalsSection
        completedAppraisals={completedAppraisals}
        busy={busy}
        onReopen={handleReopen}
        onDelete={handleDelete}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        message={toast}
      />

      <Snackbar
        open={Boolean(actionError)}
        autoHideDuration={4000}
        onClose={() => setActionError(null)}
      >
        <Alert
          severity="error"
          onClose={() => setActionError(null)}
          sx={{ width: "100%", borderRadius: "12px" }}
        >
          {actionError}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
