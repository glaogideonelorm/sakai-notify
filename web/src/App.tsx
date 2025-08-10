import React, { useEffect, useState } from "react";
import { ThemeProvider } from "./contexts/ThemeContext";
import { db, Item } from "./lib/db";
import { fetchItems, getUserId } from "./lib/api";
import { Onboarding } from "./components/Onboarding";
import { Settings } from "./components/Settings";
import { Dashboard } from "./components/Dashboard";
import { Header } from "./components/Header";

type AppState = "onboarding" | "dashboard";

function AppContent() {
  const [appState, setAppState] = useState<AppState>("onboarding");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);

  // Check if user has completed onboarding
  useEffect(() => {
    checkOnboardingStatus();
    loadCachedData();
    registerServiceWorker();
    setupMessageListener();
  }, []);

  // Auto-sync every 30 minutes when app is active
  useEffect(() => {
    const interval = setInterval(() => {
      if (appState === "dashboard" && !loading) {
        syncWithServer();
      }
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, [appState, loading]);

  const checkOnboardingStatus = async () => {
    try {
      await db.init();
      const prefs = await db.getPreferences();
      const storedUserId = localStorage.getItem("duesoon-user-id");

      // User has completed onboarding if they have preferences and user ID
      if (prefs && storedUserId) {
        setAppState("dashboard");
      }
    } catch (error) {
      console.error("Error checking onboarding status:", error);
    }
  };

  const loadCachedData = async () => {
    try {
      const cachedItems = await db.getAllItems();
      setItems(cachedItems);

      const syncTime = await db.getLastSyncTime();
      setLastSync(syncTime);
    } catch (error) {
      console.error("Error loading cached data:", error);
    }
  };

  const syncWithServer = async (force = false) => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const userId = getUserId();
      const sinceTime = force ? undefined : await db.getLastSyncTime();

      console.log("Syncing with server...", { userId, since: sinceTime });

      // Fetch from server
      const response = await fetchItems(userId, sinceTime || undefined);

      // Sync with local database
      const syncResult = await db.syncItems(response.items);

      // Update local state
      const allItems = await db.getAllItems();
      setItems(allItems);

      // Update sync timestamp
      await db.setLastSyncTime(response.serverTime);
      setLastSync(response.serverTime);

      console.log("Sync completed:", syncResult);

      if (syncResult.added > 0 || syncResult.updated > 0) {
        // Show subtle feedback for changes
        setError(`Synced: +${syncResult.added} ~${syncResult.updated} items`);
        setTimeout(() => setError(null), 3000);
      }
    } catch (error) {
      console.error("Sync error:", error);
      setError(error instanceof Error ? error.message : "Sync failed");

      // Don't show persistent error if we have cached data
      if (items.length > 0) {
        setTimeout(() => setError(null), 5000);
      }
    } finally {
      setLoading(false);
    }
  };

  const registerServiceWorker = async () => {
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("Service Worker registered:", registration);

        // Listen for updates
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                // New version available
                console.log("New app version available");
              }
            });
          }
        });
      } catch (error) {
        console.error("Service Worker registration failed:", error);
      }
    }
  };

  const setupMessageListener = () => {
    // Listen for messages from service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (event) => {
        console.log("Message from service worker:", event.data);

        if (event.data.type === "BACKGROUND_SYNC") {
          // Trigger sync when requested by service worker
          syncWithServer();
        }

        if (event.data.type === "NAVIGATE") {
          // Handle navigation from notification click
          const url = new URL(event.data.url, window.location.origin);
          if (url.pathname !== window.location.pathname) {
            window.location.href = url.href;
          }
        }
      });
    }
  };

  const handleOnboardingComplete = () => {
    setAppState("dashboard");
    // Initial sync after onboarding
    syncWithServer(true);
  };

  const handleItemClick = (item: Item) => {
    // Open item URL if available
    if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleRefresh = () => {
    syncWithServer(true);
  };

  const handleLogout = async () => {
    if (
      confirm("Are you sure you want to logout? This will clear all your data.")
    ) {
      try {
        // Clear all data
        await db.clearAllItems();
        localStorage.removeItem("duesoon-user-id");

        // Reset state
        setItems([]);
        setLastSync(null);
        setAppState("onboarding");
      } catch (error) {
        console.error("Error during logout:", error);
      }
    }
  };

  // Auto-retry sync on network reconnection
  useEffect(() => {
    const handleOnline = () => {
      if (appState === "dashboard") {
        console.log("Network reconnected, syncing...");
        syncWithServer();
      }
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [appState]);

  if (appState === "onboarding") {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="app-container">
      <Header
        onRefresh={handleRefresh}
        onSettings={() => setShowSettings(true)}
        onLogout={handleLogout}
        loading={loading}
        lastSync={lastSync}
      />

      <Dashboard
        items={items}
        loading={loading}
        onItemClick={handleItemClick}
        error={error}
      />

      {showSettings && <Settings onClose={() => setShowSettings(false)} />}

      <style jsx>{`
        .app-container {
          min-height: 100vh;
          background: var(--bg-primary);
          color: var(--text-primary);
        }

        @media (max-width: 768px) {
          .app-container {
            padding-bottom: env(safe-area-inset-bottom);
          }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
