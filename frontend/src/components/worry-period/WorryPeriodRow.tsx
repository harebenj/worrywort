"use client";

import * as React from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import SubdirectoryArrowRightRoundedIcon from "@mui/icons-material/SubdirectoryArrowRightRounded";
import type { Worry } from "@/lib/types";

interface WorryPeriodRowProps {
  worry: Worry;
  busy: boolean;
  onToggle: (worry: Worry) => void;
}

export default function WorryPeriodRow({
  worry,
  busy,
  onToggle,
}: WorryPeriodRowProps) {
  const isInProgressParent = worry.sub_worry_counts.total > 0;

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "12px",
        border: "1px solid",
        borderColor: isInProgressParent ? "#E3D6DA" : "#E5CDD3",
        bgcolor: isInProgressParent ? "#F6F0F2" : "#FFFFFF",
        display: "flex",
        alignItems: "flex-start",
        gap: 1,
        transition: "border-color 0.15s ease, background-color 0.15s ease",
        "&:hover": {
          borderColor: "#C58997",
          bgcolor: isInProgressParent ? "#F1E9EC" : "#FFFDFD",
        },
      }}
    >
      <Checkbox
        checked={false}
        disabled={busy}
        onChange={() => onToggle(worry)}
        color="primary"
        slotProps={{
          input: {
            "aria-label": `Mark "${worry.content}" as resolved`,
          },
        }}
        sx={{ mt: -0.5 }}
      />

      <Box
        component={Link}
        href={`/worries/${worry.id}`}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          pt: 0.25,
          textDecoration: "none",
          color: "inherit",
          display: "block",
        }}
      >
        {worry.parent && (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: "center", mb: 0.35, color: "primary.main" }}
          >
            <SubdirectoryArrowRightRoundedIcon sx={{ fontSize: 15 }} />
            <Typography
              variant="caption"
              sx={{
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              From: {worry.parent.content}
            </Typography>
          </Stack>
        )}

        <Typography variant="body1" sx={{ wordBreak: "break-word" }}>
          {worry.content}
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ mt: 0.6, flexWrap: "wrap", alignItems: "center" }}
        >
          <Typography variant="caption" color="text.secondary">
            Added{" "}
            {new Date(worry.created_at).toLocaleString([], {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </Typography>

          {worry.category === "actionable" && (
            <Chip
              size="small"
              label="Actionable"
              sx={{
                height: 20,
                fontSize: "0.7rem",
                bgcolor: "#FBECEF",
                color: "primary.dark",
                fontWeight: 600,
              }}
            />
          )}

          {worry.category === "non_actionable" && (
            <Chip
              size="small"
              label="Hypothetical"
              sx={{
                height: 20,
                fontSize: "0.7rem",
                bgcolor: "#EFEAF4",
                color: "#4A3B5C",
                fontWeight: 600,
              }}
            />
          )}

          {(worry.review_intensity ?? worry.initial_intensity) !== null && (
            <Chip
              size="small"
              label={
                worry.initial_intensity !== null &&
                worry.review_intensity !== null
                  ? `${worry.initial_intensity}→${worry.review_intensity}/10`
                  : `${worry.review_intensity ?? worry.initial_intensity}/10`
              }
              variant="outlined"
              sx={{ height: 20, fontSize: "0.7rem" }}
            />
          )}

          {isInProgressParent && (
            <>
              <Chip
                size="small"
                label="In progress"
                sx={{
                  height: 20,
                  fontSize: "0.7rem",
                  bgcolor: "#EADCE0",
                  color: "#520E20",
                  fontWeight: 600,
                }}
              />
              <Chip
                size="small"
                icon={<AccountTreeRoundedIcon sx={{ fontSize: 13 }} />}
                label={`${worry.sub_worry_counts.completed}/${worry.sub_worry_counts.total} steps`}
                variant="outlined"
                sx={{ height: 20, fontSize: "0.7rem" }}
              />
            </>
          )}
        </Stack>
      </Box>

      <IconButton
        component={Link}
        href={`/worries/${worry.id}`}
        size="small"
        aria-label={`Open details for "${worry.content}"`}
        sx={{ color: "text.secondary", alignSelf: "center" }}
      >
        <ChevronRightRoundedIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
