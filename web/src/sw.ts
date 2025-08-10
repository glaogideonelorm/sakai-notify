/// <reference types="vite/client" />
/// <reference lib="webworker" />

import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { NetworkFirst, StaleWhileRevalidate } from "workbox-strategies";

declare const self: ServiceWorkerGlobalScope;

// Precache all static assets
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Cache API calls with NetworkFirst strategy
registerRoute(
  ({ url }) => url.pathname.startsWith("/.netlify/functions/"),
  new NetworkFirst({
    cacheName: "api-cache",
    networkTimeoutSeconds: 10,
    plugins: [
      {
        cacheKeyWillBeUsed: async ({ request }) => {
          // Create cache key that includes userId for personalization
          const url = new URL(request.url);
          const userId = url.searchParams.get("userId");

          if (userId && url.pathname.includes("/items")) {
            // Cache items per user
            return `${request.url}-${userId}`;
          }

          return request.url;
        },
      },
    ],
  })
);

// Cache other external resources with StaleWhileRevalidate
registerRoute(
  ({ request }) =>
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "font",
  new StaleWhileRevalidate({
    cacheName: "assets-cache",
  })
);

// Push notification handling
self.addEventListener("push", (event: PushEvent) => {
  console.log("Push event received:", event);

  if (!event.data) {
    console.log("Push event but no data");
    return;
  }

  try {
    const payload = event.data.json();
    console.log("Push payload:", payload);

    const notificationOptions: NotificationOptions = {
      body: payload.body,
      icon: payload.icon || "/icons/icon-192.png",
      badge: payload.badge || "/icons/badge-72.png",
      tag: payload.tag || "default",
      data: {
        url: payload.url || "/",
        ...payload.data,
      },
      requireInteraction: payload.requireInteraction || false,
      vibrate: payload.vibrate || undefined,
      timestamp: Date.now(),
    };

    event.waitUntil(
      self.registration.showNotification(payload.title, notificationOptions)
    );
  } catch (error) {
    console.error("Error handling push event:", error);

    // Show default notification if parsing fails
    event.waitUntil(
      self.registration.showNotification("DueSoon", {
        body: "You have a new notification",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        data: { url: "/" },
      })
    );
  }
});

// Notification click handling
self.addEventListener("notificationclick", (event: NotificationEvent) => {
  console.log("Notification click:", event);

  event.notification.close();

  const action = event.action;
  const data = event.notification.data || {};
  const url = data.url || "/";

  if (action === "dismiss") {
    // Just close the notification
    return;
  }

  if (action === "snooze") {
    // Schedule a reminder (simplified - just show another notification in 1 hour)
    setTimeout(() => {
      self.registration.showNotification("⏰ Reminder", {
        body: event.notification.body,
        icon: "/icons/icon-192.png",
        tag: "reminder-" + Date.now(),
        data: data,
      });
    }, 60 * 60 * 1000); // 1 hour
    return;
  }

  // Default action: open/focus the app
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        // Try to focus existing window
        for (const client of clients) {
          if (client.url.includes(self.location.origin)) {
            if ("focus" in client) {
              client.focus();
              if (url !== "/") {
                client.postMessage({ type: "NAVIGATE", url });
              }
              return;
            }
          }
        }

        // Open new window
        if (self.clients.openWindow) {
          const targetUrl = new URL(url, self.location.origin).href;
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

// Background sync for when connection is restored
self.addEventListener("sync", (event: SyncEvent) => {
  console.log("Background sync:", event.tag);

  if (event.tag === "sync-items") {
    event.waitUntil(syncItems());
  }
});

// Background sync function
async function syncItems() {
  try {
    // Get stored user ID
    const response = await self.clients.matchAll();
    if (response.length > 0) {
      // Request sync from the main app
      response[0].postMessage({ type: "BACKGROUND_SYNC" });
    }
  } catch (error) {
    console.error("Background sync failed:", error);
  }
}

// Online/offline event handling
self.addEventListener("online", () => {
  console.log("Service worker detected online");
  // Trigger sync when back online
  if ("sync" in self.registration) {
    // @ts-expect-error Background Sync may not be in lib types
    self.registration.sync.register("sync-items").catch(console.error);
  }
});

// Message handling from main app
self.addEventListener("message", (event: ExtendableMessageEvent) => {
  console.log("Service worker received message:", event.data);

  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data && event.data.type === "GET_VERSION") {
    event.ports[0].postMessage({
      version: "1.0.0",
    });
  }
});

// Installation handling
self.addEventListener("install", () => {
  console.log("Service worker installing...");
  self.skipWaiting();
});

self.addEventListener("activate", (event: ExtendableEvent) => {
  console.log("Service worker activating...");
  event.waitUntil(self.clients.claim());
});
