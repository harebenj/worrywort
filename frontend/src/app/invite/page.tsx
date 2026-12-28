import * as React from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import InviteAcceptView from "@/components/InviteAcceptView";

export const instant = false;

export default function InvitePage() {
  return (
    <React.Suspense
      fallback={
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress color="primary" />
        </Box>
      }
    >
      <InviteAcceptView />
    </React.Suspense>
  );
}
