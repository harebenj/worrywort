"use client";

import * as React from "react";
import { fetchPushConfig, getErrorMessage, sendTestPush } from "@/lib/api";
import {
  getBrowserTimeZone,
  getExistingPushSubscription,
  isPushSupported,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
} from "@/lib/push";
import type { WorrySettings } from "@/lib/types";

const notificationListeners = new Set<() => void>();

function subscribeNotifications(listener: () => void) {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

function notifyPermissionListeners() {
  for (const listener of notificationListeners) {
    listener();
  }
}

function getNotificationPermissionSnapshot(): string {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function getNotificationServerSnapshot(): string {
  return "unsupported";
}

interface UsePushNotificationsOptions {
  settings: WorrySettings;
  saveSettings: (updates: {
    worry_time: string;
    worry_duration_minutes: number;
    timezone?: string;
    push_enabled?: boolean;
  }) => Promise<WorrySettings>;
  onNotify: (message: string) => void;
}

export interface PushNotificationsState {
  notificationPermission: string;
  deviceSubscribed: boolean;
  serverSubCount: number;
  pushSupported: boolean;
  pushBusy: boolean;
  pushError: string | null;
  clearPushError: () => void;
  setPushError: (message: string | null) => void;
  enableDevicePush: () => Promise<void>;
  disableDevicePush: () => Promise<void>;
  sendTestNotification: () => Promise<void>;
}

export function usePushNotifications({
  settings,
  saveSettings,
  onNotify,
}: UsePushNotificationsOptions): PushNotificationsState {
  const [deviceSubscribed, setDeviceSubscribed] = React.useState(false);
  const [serverSubCount, setServerSubCount] = React.useState(0);
  const [pushSupported, setPushSupported] = React.useState(false);
  const [pushBusy, setPushBusy] = React.useState(false);
  const [pushError, setPushError] = React.useState<string | null>(null);

  const browserTimezone = React.useMemo(() => getBrowserTimeZone(), []);

  const notificationPermission = React.useSyncExternalStore(
    subscribeNotifications,
    getNotificationPermissionSnapshot,
    getNotificationServerSnapshot
  );

  const refreshPushState = React.useCallback(async () => {
    const supported = isPushSupported();
    try {
      const [sub, config] = await Promise.all([
        supported ? getExistingPushSubscription() : Promise.resolve(null),
        fetchPushConfig(),
      ]);
      setPushSupported(supported);
      setDeviceSubscribed(Boolean(sub));
      setServerSubCount(config.subscription_count);
    } catch {
      setPushSupported(supported);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const supported = isPushSupported();
    Promise.all([
      supported ? getExistingPushSubscription() : Promise.resolve(null),
      fetchPushConfig(),
    ])
      .then(([sub, config]) => {
        if (!active) return;
        setPushSupported(supported);
        setDeviceSubscribed(Boolean(sub));
        setServerSubCount(config.subscription_count);
      })
      .catch(() => {
        if (!active) return;
        setPushSupported(supported);
      });

    return () => {
      active = false;
    };
  }, []);

  const enableDevicePush = React.useCallback(async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      const result = await subscribeDeviceToPush();
      setDeviceSubscribed(result.subscribed);
      setServerSubCount(result.subscriptionCount);
      notifyPermissionListeners();
      // Also align server timezone to this device's timezone if not customized yet
      if (browserTimezone && browserTimezone !== settings.timezone) {
        await saveSettings({
          worry_time: settings.worry_time,
          worry_duration_minutes: settings.worry_duration_minutes,
          timezone: browserTimezone,
          push_enabled: true,
        });
      }
      onNotify("Push notifications enabled on this device");
    } catch (err) {
      notifyPermissionListeners();
      setPushError(
        getErrorMessage(err, "Could not enable push notifications.")
      );
    } finally {
      setPushBusy(false);
    }
  }, [browserTimezone, settings, saveSettings, onNotify]);

  const disableDevicePush = React.useCallback(async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      await unsubscribeDeviceFromPush();
      setDeviceSubscribed(false);
      await refreshPushState();
      onNotify("Push notifications removed from this device");
    } catch (err) {
      setPushError(
        getErrorMessage(err, "Could not disable push notifications.")
      );
    } finally {
      setPushBusy(false);
    }
  }, [refreshPushState, onNotify]);

  const sendTestNotification = React.useCallback(async () => {
    setPushError(null);
    setPushBusy(true);
    try {
      const result = await sendTestPush();
      onNotify(
        `Sent test notification to ${result.sent} ${
          result.sent === 1 ? "device" : "devices"
        }`
      );
    } catch (err) {
      setPushError(
        getErrorMessage(err, "Could not send test notification.")
      );
    } finally {
      setPushBusy(false);
    }
  }, [onNotify]);

  return {
    notificationPermission,
    deviceSubscribed,
    serverSubCount,
    pushSupported,
    pushBusy,
    pushError,
    clearPushError: () => setPushError(null),
    setPushError,
    enableDevicePush,
    disableDevicePush,
    sendTestNotification,
  };
}
