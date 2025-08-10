import { Item } from "./db";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/.netlify/functions";

/**
 * Save user credentials (encrypted on server)
 */
export async function saveCredentials(
  userId: string,
  username: string,
  password: string
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/save-credentials`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId, username, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to save credentials");
    }

    const result = await response.json();
    return result.ok;
  } catch (error) {
    console.error("Error saving credentials:", error);
    throw error;
  }
}

/**
 * Subscribe to push notifications
 */
export async function subscribeToPush(userId: string): Promise<boolean> {
  try {
    // Check if service worker is supported
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      throw new Error("Push notifications are not supported");
    }

    // Get service worker registration
    const registration = await navigator.serviceWorker.ready;

    // Check if already subscribed
    const existingSubscription =
      await registration.pushManager.getSubscription();
    if (existingSubscription) {
      // Send existing subscription to server
      return await sendSubscriptionToServer(userId, existingSubscription);
    }

    // Get VAPID public key
    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      throw new Error("VAPID public key not configured");
    }

    // Subscribe to push notifications
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey).buffer,
    });

    // Send subscription to server
    return await sendSubscriptionToServer(userId, subscription);
  } catch (error) {
    console.error("Error subscribing to push:", error);
    throw error;
  }
}

/**
 * Send subscription to server
 */
async function sendSubscriptionToServer(
  userId: string,
  subscription: PushSubscription
): Promise<boolean> {
  const response = await fetch(`${API_BASE_URL}/subscribe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userId,
      subscription: subscription.toJSON(),
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to save subscription");
  }

  const result = await response.json();
  return result.ok;
}

/**
 * Fetch items from server
 */
export async function fetchItems(
  userId: string,
  since?: string
): Promise<{ items: Item[]; serverTime: string }> {
  try {
    const params = new URLSearchParams({ userId });
    if (since) {
      params.append("since", since);
    }

    const response = await fetch(`${API_BASE_URL}/items?${params}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("No credentials found. Please login first.");
      }
      if (response.status === 401) {
        throw new Error("Sakai login failed. Please check your credentials.");
      }

      const error = await response.json();
      throw new Error(error.error || "Failed to fetch items");
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching items:", error);
    throw error;
  }
}

/**
 * Send test push notification
 */
export async function sendTestPush(userId: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/test-push?userId=${userId}`, {
      method: "POST",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to send test push");
    }

    return true;
  } catch (error) {
    console.error("Error sending test push:", error);
    throw error;
  }
}

/**
 * Check if push notifications are supported and permission status
 */
export function getPushStatus(): {
  supported: boolean;
  permission: NotificationPermission;
  canSubscribe: boolean;
} {
  const supported = "serviceWorker" in navigator && "PushManager" in window;
  const permission = supported ? Notification.permission : "denied";
  const canSubscribe = supported && permission !== "denied";

  return { supported, permission, canSubscribe };
}

/**
 * Request notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) {
    throw new Error("Notifications not supported");
  }

  const permission = await Notification.requestPermission();
  return permission;
}

/**
 * Check if app is running as PWA
 */
export function isPWA(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone ||
    document.referrer.includes("android-app://")
  );
}

/**
 * Trigger PWA install prompt
 */
export async function installPWA(): Promise<boolean> {
  // This will be handled by the beforeinstallprompt event in the main app
  const event = (window as any).deferredPrompt;

  if (!event) {
    throw new Error("Install prompt not available");
  }

  event.prompt();
  const { outcome } = await event.userChoice;

  if (outcome === "accepted") {
    (window as any).deferredPrompt = null;
    return true;
  }

  return false;
}

/**
 * Utility: Convert VAPID key to Uint8Array
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

/**
 * Generate a user ID (for first-time users)
 */
export function generateUserId(): string {
  return "user_" + crypto.randomUUID();
}

/**
 * Get or create user ID from localStorage
 */
export function getUserId(): string {
  const stored = localStorage.getItem("duesoon-user-id");
  if (stored) {
    return stored;
  }

  const newId = generateUserId();
  localStorage.setItem("duesoon-user-id", newId);
  return newId;
}
