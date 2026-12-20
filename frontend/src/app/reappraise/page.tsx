import * as React from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import ReappraiseView from "@/components/ReappraiseView";

export const instant = false;

export default function ReappraisePage() {
  return (
    <React.Suspense
      fallback={
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress color="primary" />
        </Box>
      }
    >
      <ReappraiseView />
    </React.Suspense>
  );
}
