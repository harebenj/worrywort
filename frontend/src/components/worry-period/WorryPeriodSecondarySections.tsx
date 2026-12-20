"use client";

import * as React from "react";
import Link from "next/link";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import WorryPeriodRow from "@/components/worry-period/WorryPeriodRow";
import type { Worry } from "@/lib/types";

export interface UpcomingWorryGroup {
  dateKey: string;
  label: string;
  items: Worry[];
}

interface WorryPeriodSecondarySectionsProps {
  loading: boolean;
  upcomingCount: number;
  upcomingGroups: UpcomingWorryGroup[];
  completedTodayCount: number;
  completedTodayWorries: Worry[];
  busyId: number | null;
  onToggle: (worry: Worry) => void;
  onDelete: (id: number) => void;
}

export default function WorryPeriodSecondarySections({
  loading,
  upcomingCount,
  upcomingGroups,
  completedTodayCount,
  completedTodayWorries,
  busyId,
  onToggle,
  onDelete,
}: WorryPeriodSecondarySectionsProps) {
  return (
    <>
      {/* Scheduled for Upcoming Worry Periods */}
      {!loading && upcomingCount > 0 && (
        <Accordion
          defaultExpanded={false}
          disableGutters
          elevation={0}
          sx={{
            bgcolor: "#F5EFF1",
            border: "1px solid #EAE0E3",
            borderRadius: "16px !important",
            "&::before": { display: "none" },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon sx={{ color: "text.secondary" }} />}
            sx={{ px: 2.5, py: 0.5 }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <EventRoundedIcon
                fontSize="small"
                sx={{ color: "text.secondary" }}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Scheduled for upcoming periods ({upcomingCount})
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            <Stack spacing={1}>
              {upcomingGroups.map((group) => (
                <Accordion
                  key={group.dateKey}
                  defaultExpanded={false}
                  disableGutters
                  elevation={0}
                  sx={{
                    bgcolor: "#FFFFFF",
                    border: "1px solid #EAE0E3",
                    borderRadius: "12px !important",
                    overflow: "hidden",
                    "&::before": { display: "none" },
                  }}
                >
                  <AccordionSummary
                    expandIcon={
                      <ExpandMoreRoundedIcon
                        fontSize="small"
                        sx={{ color: "text.secondary" }}
                      />
                    }
                    sx={{ px: 2, py: 0.25 }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {group.label} ({group.items.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 1.5, pt: 0, pb: 1.5 }}>
                    <Stack spacing={1}>
                      {group.items.map((worry) => (
                        <WorryPeriodRow
                          key={worry.id}
                          worry={worry}
                          busy={busyId === worry.id}
                          onToggle={onToggle}
                        />
                      ))}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Resolved Today */}
      {!loading && completedTodayCount > 0 && (
        <Accordion
          defaultExpanded={false}
          disableGutters
          elevation={0}
          sx={{
            bgcolor: "#F5EFF1",
            border: "1px solid #EAE0E3",
            borderRadius: "16px !important",
            "&::before": { display: "none" },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon sx={{ color: "text.secondary" }} />}
            sx={{ px: 2.5, py: 0.5 }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <CheckCircleOutlineRoundedIcon
                fontSize="small"
                sx={{ color: "text.secondary" }}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontWeight: 600 }}
              >
                Resolved today ({completedTodayCount})
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2.5, pt: 0, pb: 2 }}>
            <Stack spacing={1}>
              {completedTodayWorries.map((worry) => {
                const isBusy = busyId === worry.id;
                return (
                  <Box
                    key={worry.id}
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: "12px",
                      bgcolor: "rgba(255,255,255,0.7)",
                      border: "1px solid #EAE0E3",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked
                      disabled={isBusy}
                      onChange={() => onToggle(worry)}
                      color="primary"
                      slotProps={{
                        input: {
                          "aria-label": `Reopen "${worry.content}"`,
                        },
                      }}
                    />
                    <Box
                      component={Link}
                      href={`/worries/${worry.id}`}
                      sx={{
                        flexGrow: 1,
                        minWidth: 0,
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      {worry.parent && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block" }}
                        >
                          ↳ From: {worry.parent.content}
                        </Typography>
                      )}
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          textDecoration: "line-through",
                          wordBreak: "break-word",
                        }}
                      >
                        {worry.content}
                      </Typography>
                      {worry.completed_at && (
                        <Typography variant="caption" color="text.secondary">
                          {worry.resolution_type === "faded"
                            ? "Faded on its own at "
                            : "Resolved at "}
                          {new Date(worry.completed_at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </Typography>
                      )}
                    </Box>
                    <Tooltip
                      title={
                        worry.sub_worry_counts.total > 0
                          ? "Worries with sub-worries can’t be deleted"
                          : "Delete"
                      }
                    >
                      <span>
                        <IconButton
                          size="small"
                          aria-label="Delete resolved worry"
                          disabled={isBusy || worry.sub_worry_counts.total > 0}
                          onClick={() => onDelete(worry.id)}
                          sx={{ color: "text.secondary" }}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                );
              })}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Subtle link to Resolved Archive (prior dates) */}
      <Box sx={{ display: "flex", justifyContent: "center", pt: 0.5 }}>
        <Button
          component={Link}
          href="/worry-period/archive"
          size="small"
          color="inherit"
          startIcon={<HistoryRoundedIcon fontSize="small" />}
          sx={{ color: "text.secondary" }}
        >
          Resolved Archive
        </Button>
      </Box>
    </>
  );
}
