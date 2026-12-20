"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

interface IntensityPickerProps {
  label: string;
  value: number | null;
  referenceValue?: number | null;
  disabled?: boolean;
  onChange: (nextValue: number | null) => void;
}

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function getLevelColors(
  level: number,
  selected: boolean,
  isReference: boolean
) {
  if (!selected && isReference) {
    return {
      bgcolor: "#F6E5E9",
      borderColor: "#A34157",
      color: "#520E20",
      hoverBg: "#EED7DD",
    };
  }
  if (!selected) {
    return {
      bgcolor: "#FFFFFF",
      borderColor: "#E3D6DA",
      color: "text.primary",
      hoverBg: "#FAF6F7",
    };
  }
  if (level <= 3) {
    return {
      bgcolor: "#2E6F40",
      borderColor: "#2E6F40",
      color: "#FFFFFF",
      hoverBg: "#245832",
    };
  }
  if (level <= 6) {
    return {
      bgcolor: "#B26A00",
      borderColor: "#B26A00",
      color: "#FFFFFF",
      hoverBg: "#8F5400",
    };
  }
  return {
    bgcolor: "#7A1C33",
    borderColor: "#7A1C33",
    color: "#FFFFFF",
    hoverBg: "#520E20",
  };
}

export default function IntensityPicker({
  label,
  value,
  referenceValue = null,
  disabled = false,
  onChange,
}: IntensityPickerProps) {
  return (
    <Box>
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          mb: 0.75,
          gap: 1,
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {label}
        </Typography>
        {value !== null && (
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color:
                value <= 3
                  ? "#2E6F40"
                  : value <= 6
                    ? "#9A5B00"
                    : "primary.main",
            }}
          >
            {value}/10
          </Typography>
        )}
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(5, 1fr)", sm: "repeat(10, 1fr)" },
          gap: 0.75,
        }}
      >
        {LEVELS.map((level) => {
          const selected = value === level;
          const isReference = referenceValue === level;
          const colors = getLevelColors(level, selected, isReference);
          return (
            <ButtonBase
              key={level}
              type="button"
              disabled={disabled}
              aria-label={`Intensity ${level} out of 10${isReference && !selected ? " (at capture)" : ""}`}
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : level)}
              sx={{
                height: 36,
                borderRadius: "10px",
                border: isReference && !selected ? "1.5px solid" : "1px solid",
                borderColor: colors.borderColor,
                bgcolor: colors.bgcolor,
                color: colors.color,
                fontWeight: selected || isReference ? 700 : 500,
                fontSize: "0.875rem",
                transition:
                  "background-color 0.15s ease, border-color 0.15s ease",
                "&:hover": disabled
                  ? undefined
                  : {
                      bgcolor: colors.hoverBg,
                      borderColor: selected ? colors.borderColor : "primary.main",
                    },
              }}
            >
              {level}
            </ButtonBase>
          );
        })}
      </Box>

      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", mt: 0.5 }}
      >
        <Typography variant="caption" color="text.secondary">
          1 · Calm / low
        </Typography>
        <Typography variant="caption" color="text.secondary">
          10 · Overwhelming
        </Typography>
      </Stack>
    </Box>
  );
}
