"use client";

import * as React from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";

interface ResolveWithSubWorriesDialogProps {
  open: boolean;
  worryContent?: string;
  openSubCount: number;
  busy?: boolean;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function ResolveWithSubWorriesDialog({
  open,
  worryContent,
  openSubCount,
  busy = false,
  confirmLabel = "Resolve Worry",
  onClose,
  onConfirm,
}: ResolveWithSubWorriesDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle>Resolve worry with open sub-worries?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {worryContent ? (
            <>
              <strong>“{worryContent}”</strong> still has{" "}
            </>
          ) : (
            "This worry still has "
          )}
          {openSubCount} open sub-{openSubCount === 1 ? "worry" : "worries"}.
          Resolving it will keep{" "}
          {openSubCount === 1
            ? "that step as a standalone worry"
            : "those steps as standalone worries"}{" "}
          in your active list.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="primary"
          disabled={busy}
          onClick={() => void onConfirm()}
        >
          {busy ? "Saving..." : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
