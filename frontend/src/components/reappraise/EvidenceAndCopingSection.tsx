"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import AutosaveStatus from "@/components/AutosaveStatus";
import PastProofPanel from "@/components/reappraise/PastProofPanel";
import type { AutosaveState } from "@/lib/autosave";

const EVIDENCE_PROMPTS = [
  "Objective facts that point against this thought:",
  "Times a similar situation went okay without me taking over:",
] as const;

const COPING_AFFIRMATIONS = [
  "Feeling guilt or anxiety doesn’t mean I actually did something wrong.",
  "I can tolerate someone feeling disappointed without fixing it for them.",
  "I don’t need 100% certainty to move forward with my day.",
  "Even if the worst-case happens, I’ve handled hard moments before and will figure out the next step.",
] as const;

interface AutosavedFieldHandle {
  value: string;
  saveState: AutosaveState;
  setValue: (next: string) => void;
  append: (
    snippet: string,
    options?: { trailingNewline?: boolean; skipIfPresent?: boolean }
  ) => void;
  flush: () => Promise<boolean>;
}

interface EvidenceAndCopingSectionProps {
  appraisalId: number;
  evidenceField: AutosavedFieldHandle;
  copingField: AutosavedFieldHandle;
}

export default function EvidenceAndCopingSection({
  appraisalId,
  evidenceField,
  copingField,
}: EvidenceAndCopingSectionProps) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: "12px",
        bgcolor: "#FAF6F7",
        border: "1px solid #DFB7C2",
      }}
    >
      <Stack spacing={2}>
        <Box>
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ alignItems: "center", mb: 0.5 }}
          >
            <ShieldRoundedIcon fontSize="small" color="primary" />
            <Typography
              variant="subtitle2"
              color="primary.dark"
              sx={{ fontWeight: 700 }}
            >
              Still feeling sticky? Add evidence & plan to cope
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            When distress stays high after an initial reappraisal, ground
            yourself in concrete counter-evidence and name how you’ll handle
            any remaining uncertainty.
          </Typography>
        </Box>

        {/* Part A: Concrete counter-evidence + past proof */}
        <Stack spacing={1.25}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              1. More counter-evidence & past proof
            </Typography>
            <AutosaveStatus state={evidenceField.saveState} />
          </Stack>

          <Stack
            direction="row"
            spacing={0.75}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            {EVIDENCE_PROMPTS.map((prompt) => (
              <Chip
                key={prompt}
                size="small"
                icon={<AddRoundedIcon fontSize="small" />}
                label={prompt}
                clickable
                variant="outlined"
                onClick={() =>
                  evidenceField.append(prompt, {
                    trailingNewline: true,
                    skipIfPresent: true,
                  })
                }
                sx={{
                  bgcolor: "#FFFFFF",
                  borderColor: "#D8C7CC",
                  height: "auto",
                  py: 0.4,
                  "& .MuiChip-label": { whiteSpace: "normal" },
                }}
              />
            ))}
          </Stack>

          <PastProofPanel
            appraisalId={appraisalId}
            onUseAsProof={(snippet) => evidenceField.append(snippet)}
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            placeholder="List concrete facts against the automatic thought—or pull lived proof from above..."
            value={evidenceField.value}
            onChange={(e) => evidenceField.setValue(e.target.value)}
            onBlur={() => void evidenceField.flush()}
            sx={{ bgcolor: "#FFFFFF", borderRadius: "12px" }}
          />
        </Stack>

        <Divider />

        {/* Part B: Coping with remaining uncertainty */}
        <Stack spacing={1.25}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <VerifiedUserRoundedIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                2. How I’ll cope with remaining uncertainty
              </Typography>
            </Stack>
            <AutosaveStatus state={copingField.saveState} />
          </Stack>

          <Stack
            direction="row"
            spacing={0.75}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            {COPING_AFFIRMATIONS.map((affirmation) => (
              <Chip
                key={affirmation}
                size="small"
                icon={<AddRoundedIcon fontSize="small" />}
                label={affirmation}
                clickable
                variant="outlined"
                onClick={() =>
                  copingField.append(affirmation, { skipIfPresent: true })
                }
                sx={{
                  bgcolor: "#FFFFFF",
                  borderColor: "#D2C8E0",
                  height: "auto",
                  py: 0.4,
                  "& .MuiChip-label": { whiteSpace: "normal" },
                }}
              />
            ))}
          </Stack>

          <TextField
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            placeholder="Even if the uncertain outcome happens, I will cope by..."
            value={copingField.value}
            onChange={(e) => copingField.setValue(e.target.value)}
            onBlur={() => void copingField.flush()}
            sx={{ bgcolor: "#FFFFFF", borderRadius: "12px" }}
          />

          <Typography variant="caption" color="text.secondary">
            Once you’ve named how you’ll cope, you can update the intensity
            rating above if it feels lighter.
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
}
