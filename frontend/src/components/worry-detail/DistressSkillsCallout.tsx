"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SelfImprovementRoundedIcon from "@mui/icons-material/SelfImprovementRounded";

interface DistressSkillsCalloutProps {
  intensity: number;
}

type SkillKey = "tip" | "stop" | null;

const SKILLS = {
  tip: {
    title: "DBT TIP Skill · Lower physical intensity fast",
    url: "https://dbt.tools/distress_tolerance/tip.php",
    steps: [
      {
        letter: "T",
        name: "Tip the temperature",
        detail:
          "Hold a cold pack or splash cold water on your cheeks/eyes for 10–30 seconds to trigger a calming reflex.",
      },
      {
        letter: "I",
        name: "Intense exercise",
        detail:
          "Do a quick 1–2 minute burst of movement (fast walk, stairs, jumping jacks) to burn off adrenaline.",
      },
      {
        letter: "P",
        name: "Paced breathing",
        detail:
          "Breathe into your belly with an exhale longer than your inhale (e.g., 4s in, 6–7s out).",
      },
      {
        letter: "P",
        name: "Paired muscle relaxation",
        detail:
          "Tense a muscle group as you inhale, then release completely while thinking “relax” as you exhale.",
      },
    ],
  },
  stop: {
    title: "DBT STOP Skill · Pause before reacting",
    url: "https://dbt.tools/emotional_regulation/stop.php",
    steps: [
      {
        letter: "S",
        name: "Stop",
        detail:
          "Pause and freeze for a moment—don’t react impulsively to the urge to fix or check right away.",
      },
      {
        letter: "T",
        name: "Take a step back",
        detail:
          "Create physical or mental distance. Take a slow breath and remind yourself this doesn’t require a split-second reaction.",
      },
      {
        letter: "O",
        name: "Observe",
        detail:
          "Notice body sensations and anxious thoughts inside, alongside objective facts outside.",
      },
      {
        letter: "P",
        name: "Proceed mindfully",
        detail:
          "Once calmer, ask which choice genuinely helps your well-being rather than feeding urgency.",
      },
    ],
  },
} as const;

export default function DistressSkillsCallout({
  intensity,
}: DistressSkillsCalloutProps) {
  const [activeSkill, setActiveSkill] = React.useState<SkillKey>(null);

  const selected = activeSkill ? SKILLS[activeSkill] : null;

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: "12px",
        bgcolor: "#FFF8F0",
        border: "1px solid #F0D2B0",
      }}
    >
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <SelfImprovementRoundedIcon
            fontSize="small"
            sx={{ color: "#9A5B00" }}
          />
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, color: "#6E3F00" }}
          >
            High worry intensity ({intensity}/10) — pause before problem-solving
          </Typography>
        </Stack>

        <Typography variant="body2" color="text.secondary">
          When intensity is 7 or higher, trying to analyze or solve a worry
          often backfires. Lower physical intensity first with a DBT skill, then
          come back once it feels closer to 5/10 or below:
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", alignItems: "center" }}
        >
          <Button
            size="small"
            variant={activeSkill === "tip" ? "contained" : "outlined"}
            color="warning"
            onClick={() =>
              setActiveSkill((prev) => (prev === "tip" ? null : "tip"))
            }
          >
            TIP Skill
          </Button>
          <Button
            size="small"
            variant={activeSkill === "stop" ? "contained" : "outlined"}
            color="warning"
            onClick={() =>
              setActiveSkill((prev) => (prev === "stop" ? null : "stop"))
            }
          >
            STOP Skill
          </Button>
        </Stack>

        {selected && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: "10px",
              bgcolor: "#FFFFFF",
              border: "1px solid #F0D2B0",
            }}
          >
            <Stack spacing={1}>
              <Stack
                direction="row"
                sx={{
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 0.75,
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: "#6E3F00" }}
                >
                  {selected.title}
                </Typography>
                <Link
                  href={selected.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="caption"
                  sx={{ fontWeight: 600 }}
                >
                  Read full DBT guide
                </Link>
              </Stack>

              {selected.steps.map((step, idx) => (
                <Typography
                  key={`${step.letter}-${idx}`}
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", lineHeight: 1.45 }}
                >
                  <strong>
                    {step.letter} — {step.name}:
                  </strong>{" "}
                  {step.detail}
                </Typography>
              ))}
            </Stack>
          </Box>
        )}
      </Stack>
    </Box>
  );
}
