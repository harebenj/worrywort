"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import { parseDateKey, toLocalDateKey } from "@/lib/time";

interface DatePickerFieldProps {
  label: string;
  value: string;
  minDate?: string;
  todayDate?: string;
  disabled?: boolean;
  placeholder?: string;
  onChange: (dateKey: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function formatFieldDate(dateKey: string): string {
  if (!dateKey) return "";
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  return parsed.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function resolveInitialMonth(value: string, minDate?: string): {
  year: number;
  month: number;
} {
  const fromValue = value ? parseDateKey(value) : null;
  if (fromValue) {
    return { year: fromValue.getFullYear(), month: fromValue.getMonth() };
  }
  const fromMin = minDate ? parseDateKey(minDate) : null;
  if (fromMin) {
    return { year: fromMin.getFullYear(), month: fromMin.getMonth() };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export default function DatePickerField({
  label,
  value,
  minDate,
  todayDate,
  disabled = false,
  placeholder = "Select date",
  onChange,
}: DatePickerFieldProps) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const initial = React.useMemo(
    () => resolveInitialMonth(value, minDate),
    [value, minDate]
  );
  const [viewYear, setViewYear] = React.useState(initial.year);
  const [viewMonth, setViewMonth] = React.useState(initial.month);

  const open = Boolean(anchorEl);

  const handleOpen = (target: HTMLElement) => {
    if (disabled) return;
    const next = resolveInitialMonth(value, minDate);
    setViewYear(next.year);
    setViewMonth(next.month);
    setAnchorEl(target);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const minParsed = minDate ? parseDateKey(minDate) : null;
  const canGoPrev =
    !minParsed ||
    viewYear > minParsed.getFullYear() ||
    (viewYear === minParsed.getFullYear() &&
      viewMonth > minParsed.getMonth());

  const monthHeading = new Date(viewYear, viewMonth, 1).toLocaleDateString([], {
    month: "long",
    year: "numeric",
  });

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<{ day: number; key: string } | null> = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = toLocalDateKey(new Date(viewYear, viewMonth, day));
    cells.push({ day, key });
  }

  const displayValue = formatFieldDate(value);

  return (
    <>
      <Box
        onClick={(e) => handleOpen(e.currentTarget)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen(e.currentTarget);
          }
        }}
        sx={{
          cursor: disabled ? "default" : "pointer",
          "& .MuiInputBase-root, & .MuiInputBase-input": {
            cursor: disabled ? "default" : "pointer",
          },
        }}
      >
        <TextField
          size="small"
          fullWidth
          label={label}
          value={displayValue}
          placeholder={placeholder}
          disabled={disabled}
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <EventRoundedIcon fontSize="small" color="primary" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ bgcolor: "#FFFFFF", borderRadius: "16px" }}
        />
      </Box>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{
          paper: {
            sx: {
              mt: 0.75,
              p: 2,
              width: 296,
              borderRadius: "16px",
              border: "1px solid #EFE3E6",
              boxShadow: "0 10px 30px rgba(82, 14, 32, 0.14)",
            },
          },
        }}
      >
        <Stack spacing={1.5}>
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <IconButton
              size="small"
              aria-label="Previous month"
              disabled={!canGoPrev}
              onClick={handlePrevMonth}
            >
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {monthHeading}
            </Typography>
            <IconButton
              size="small"
              aria-label="Next month"
              onClick={handleNextMonth}
            >
              <ChevronRightRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 0.5,
              textAlign: "center",
            }}
          >
            {WEEKDAYS.map((wd) => (
              <Typography
                key={wd}
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 600, py: 0.25 }}
              >
                {wd}
              </Typography>
            ))}

            {cells.map((cell, index) => {
              if (!cell) {
                return <Box key={`empty-${index}`} sx={{ height: 36 }} />;
              }

              const isDisabled = Boolean(minDate && cell.key < minDate);
              const isSelected = cell.key === value;
              const isToday = Boolean(todayDate && cell.key === todayDate);

              return (
                <ButtonBase
                  key={cell.key}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cell.key);
                    handleClose();
                  }}
                  aria-label={formatFieldDate(cell.key)}
                  aria-pressed={isSelected}
                  sx={{
                    width: 36,
                    height: 36,
                    mx: "auto",
                    borderRadius: "50%",
                    fontSize: "0.85rem",
                    fontWeight: isSelected || isToday ? 700 : 500,
                    bgcolor: isSelected ? "primary.main" : "transparent",
                    color: isSelected
                      ? "primary.contrastText"
                      : isDisabled
                      ? "text.disabled"
                      : isToday
                      ? "primary.main"
                      : "text.primary",
                    border:
                      isToday && !isSelected ? "1px solid" : "1px solid transparent",
                    borderColor:
                      isToday && !isSelected ? "primary.light" : "transparent",
                    opacity: isDisabled ? 0.4 : 1,
                    "&:hover": isDisabled
                      ? undefined
                      : {
                          bgcolor: isSelected ? "primary.dark" : "#F6E5E9",
                        },
                  }}
                >
                  {cell.day}
                </ButtonBase>
              );
            })}
          </Box>
        </Stack>
      </Popover>
    </>
  );
}
