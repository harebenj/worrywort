"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import AppBar from "@mui/material/AppBar";
import Badge from "@mui/material/Badge";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Fab from "@mui/material/Fab";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ChecklistRoundedIcon from "@mui/icons-material/ChecklistRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import SpaRoundedIcon from "@mui/icons-material/SpaRounded";
import LoginView from "@/components/LoginView";
import { useWorryApp } from "@/components/WorryProvider";
import { formatTime12h } from "@/lib/time";
import { startNewWorryPeriodTimer } from "@/lib/timerStore";

const NAV_ROUTES = ["/", "/worry-period", "/settings"] as const;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    authChecking,
    pendingCount,
    settings,
    error,
    schedule,
    promptOpen,
    dismissPromptForToday,
    refresh,
  } = useWorryApp();

  if (authChecking) {
    return (
      <Box
        sx={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
        }}
      >
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const currentTab =
    pathname.startsWith("/worry-period") || pathname.startsWith("/worries")
      ? "/worry-period"
      : NAV_ROUTES.includes(pathname as (typeof NAV_ROUTES)[number])
        ? pathname
        : false;

  const isCaptureRoute = pathname === "/capture";
  const isWorryPeriodRoute = pathname === "/worry-period";
  const isSettingsRoute = pathname === "/settings";
  const isWorryDetailRoute = pathname.startsWith("/worries");
  const hideLogWorryFab =
    isCaptureRoute ||
    isWorryPeriodRoute ||
    isSettingsRoute ||
    isWorryDetailRoute;

  const handleStartWorryPeriod = () => {
    dismissPromptForToday();
    startNewWorryPeriodTimer(settings.worry_duration_minutes);
    router.push("/worry-period");
  };

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.default",
        pb: { xs: "84px", md: 4 },
      }}
    >
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "primary.main",
          color: "primary.contrastText",
          borderBottom: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <Toolbar sx={{ maxWidth: 920, width: "100%", mx: "auto", gap: 2 }}>
          <Box
            component={Link}
            href="/"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              textDecoration: "none",
              color: "inherit",
              flexGrow: { xs: 1, md: 0 },
              mr: { md: 3 },
            }}
          >
            <SpaRoundedIcon />
            <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
              Worrywort
            </Typography>
          </Box>

          <Tabs
            value={currentTab}
            textColor="inherit"
            indicatorColor="secondary"
            sx={{
              display: { xs: "none", md: "flex" },
              flexGrow: 1,
              "& .MuiTabs-indicator": {
                backgroundColor: "#FFFFFF",
                height: 3,
                borderRadius: "3px 3px 0 0",
              },
              "& .MuiTab-root": {
                color: "rgba(255,255,255,0.78)",
                minHeight: 64,
                fontWeight: 600,
              },
              "& .Mui-selected": {
                color: "#FFFFFF",
              },
            }}
          >
            <Tab
              value="/"
              label="Tracker"
              icon={<HomeRoundedIcon fontSize="small" />}
              iconPosition="start"
              component={Link}
              href="/"
            />
            <Tab
              value="/worry-period"
              label={
                pendingCount > 0
                  ? `Worry Period (${pendingCount})`
                  : "Worry Period"
              }
              icon={<ChecklistRoundedIcon fontSize="small" />}
              iconPosition="start"
              component={Link}
              href="/worry-period"
            />
            <Tab
              value="/settings"
              label="Settings"
              icon={<SettingsRoundedIcon fontSize="small" />}
              iconPosition="start"
              component={Link}
              href="/settings"
            />
          </Tabs>

          <Chip
            icon={
              <AccessTimeRoundedIcon
                sx={{ color: "#FFFFFF !important", fontSize: 16 }}
              />
            }
            label={`${formatTime12h(settings.worry_time)} · ${settings.worry_duration_minutes}m`}
            component={Link}
            href="/settings"
            clickable
            size="small"
            sx={{
              bgcolor: "rgba(255,255,255,0.16)",
              color: "#FFFFFF",
              fontWeight: 600,
              "&:hover": { bgcolor: "rgba(255,255,255,0.24)" },
            }}
          />
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ pt: { xs: 2.5, sm: 3.5 }, flexGrow: 1 }}>
        <Stack spacing={2.5}>
          {error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void refresh()}>
                  Retry
                </Button>
              }
              sx={{ borderRadius: "12px" }}
            >
              {error}
            </Alert>
          )}

          {schedule.isWithinWindow && !isWorryPeriodRoute && (
            <Alert
              severity="info"
              icon={<NotificationsActiveRoundedIcon />}
              sx={{
                borderRadius: "12px",
                bgcolor: "#F6E5E9",
                color: "#520E20",
                border: "1px solid #DFB7C2",
                "& .MuiAlert-icon": { color: "#7A1C33" },
              }}
              action={
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={handleStartWorryPeriod}
                >
                  Start Period
                </Button>
              }
            >
              It’s your scheduled Worry Period ({formatTime12h(settings.worry_time)}). You have{" "}
              <strong>{pendingCount}</strong>{" "}
              {pendingCount === 1 ? "worry" : "worries"} waiting.
            </Alert>
          )}

          {children}
        </Stack>
      </Container>

      {!hideLogWorryFab && (
        <Fab
          color="primary"
          variant="extended"
          component={Link}
          href="/capture"
          aria-label="I'm having a worry"
          sx={{
            position: "fixed",
            bottom: { xs: 76, md: 28 },
            right: { xs: 16, md: 32 },
            px: 2.5,
            zIndex: 1100,
          }}
        >
          <AddRoundedIcon sx={{ mr: 1 }} />
          Log Worry
        </Fab>
      )}

      <Paper
        elevation={8}
        sx={{
          display: { xs: "block", md: "none" },
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1100,
          borderRadius: 0,
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        <BottomNavigation
          value={currentTab || "/"}
          showLabels
          sx={{
            height: 64,
            "& .Mui-selected": {
              color: "primary.main",
            },
          }}
        >
          <BottomNavigationAction
            label="Tracker"
            value="/"
            icon={<HomeRoundedIcon />}
            component={Link}
            href="/"
          />
          <BottomNavigationAction
            label="Worry Period"
            value="/worry-period"
            icon={
              <Badge badgeContent={pendingCount} color="primary" max={99}>
                <ChecklistRoundedIcon />
              </Badge>
            }
            component={Link}
            href="/worry-period"
          />
          <BottomNavigationAction
            label="Settings"
            value="/settings"
            icon={<SettingsRoundedIcon />}
            component={Link}
            href="/settings"
          />
        </BottomNavigation>
      </Paper>

      <Dialog
        open={promptOpen && !isWorryPeriodRoute}
        onClose={dismissPromptForToday}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
          <NotificationsActiveRoundedIcon color="primary" />
          Time for Worry Period
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 1.5 }}>
            It’s {formatTime12h(settings.worry_time)}. Ready to start your{" "}
            <strong>{settings.worry_duration_minutes}-minute</strong> Worry
            Period?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {pendingCount === 0
              ? "You currently have 0 worries saved—you can still open your Worry Period to review or wrap up."
              : `You have ${pendingCount} ${pendingCount === 1 ? "worry" : "worries"} saved to work through and check off.`}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={dismissPromptForToday} color="inherit">
            Not right now
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleStartWorryPeriod}
          >
            Start Worry Period
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
