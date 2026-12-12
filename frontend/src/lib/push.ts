import {
  deletePushSubscription,
  fetchPushConfig,
  savePushSubscription,
} from "@/lib/api";

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    return "America/New_York";
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function extractSubscriptionPayload(sub: PushSubscription): {
  endpoint: string;
  p256dh: string;
  auth: string;
} {
  return {
    endpoint: sub.endpoint,
    p256dh: arrayBufferToBase64(sub.getKey("p256dh")),
    auth: arrayBufferToBase64(sub.getKey("auth")),
  };
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  const registration = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
  });
  registration.update().catch(() => {});
  return navigator.serviceWorker.ready;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await registerServiceWorker();
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function syncExistingPushSubscription(): Promise<void> {
  if (!isPushSupported() || Notification.permission !== "granted") return;
  const sub = await getExistingPushSubscription();
  if (!sub) return;
  const payload = extractSubscriptionPayload(sub);
  if (payload.endpoint && payload.p256dh && payload.auth) {
    await savePushSubscription(payload);
  }
}

export async function subscribeDeviceToPush(): Promise<{
  subscribed: boolean;
  subscriptionCount: number;
}> {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported in this browser.");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notifications are blocked in your browser settings."
        : "Notification permission was not granted."
    );
  }

  const registration = await registerServiceWorker();
  if (!registration) {
    throw new Error("Service worker could not be registered.");
  }

  const config = await fetchPushConfig();
  if (!config.vapid_public_key) {
    throw new Error("Server VAPID push keys are not configured yet.");
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.vapid_public_key),
    });
  }

  const result = await savePushSubscription(
    extractSubscriptionPayload(subscription)
  );
  return {
    subscribed: result.subscribed,
    subscriptionCount: result.subscription_count,
  };
}

export async function unsubscribeDeviceFromPush(): Promise<void> {
  const existing = await getExistingPushSubscription();
  if (existing) {
    const endpoint = existing.endpoint;
    await existing.unsubscribe();
    await deletePushSubscription(endpoint);
  } else {
    await deletePushSubscription();
  }
}
