"use client";

import * as React from "react";
import Typography from "@mui/material/Typography";
import type { AutosaveState } from "@/lib/autosave";

export default function AutosaveStatus({ state }: { state: AutosaveState }) {
  if (state !== "error") return null;

  return (
    <Typography
      variant="caption"
      sx={{ color: "error.main", fontWeight: 600 }}
      aria-live="polite"
    >
      Couldn’t save
    </Typography>
  );
}
