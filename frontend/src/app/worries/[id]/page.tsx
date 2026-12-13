import * as React from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import WorryDetailView from "@/components/WorryDetailView";

export const instant = false;

export default function WorryDetailPage() {
  return (
    <React.Suspense
      fallback={
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress color="primary" />
        </Box>
      }
    >
      <WorryDetailView />
    </React.Suspense>
  );
}
