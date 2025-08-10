import React, { useState, useEffect } from "react";
import { useTheme } from "../contexts/ThemeContext";

interface HeaderProps {
  onRefresh?: () => void;
  onSettings?: () => void;
  onLogout?: () => void;
  loading?: boolean;
  lastSync?: string | null;
}

export function Header({
  onRefresh,
  onSettings,
  onLogout,
  loading,
  lastSync,
}: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      setShowInstallButton(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    // Check if already installed
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone ||
      document.referrer.includes("android-app://")
    ) {
      setShowInstallButton(false);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      // Show the prompt
      deferredPrompt.prompt();
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        console.log("User accepted the install prompt");
        setShowInstallButton(false);
      }
      // Clear the deferredPrompt
      setDeferredPrompt(null);
      setShowInstallButton(false);
    }
  };

  const formatLastSync = (timestamp: string | null) => {
    if (!timestamp) return "Never";

    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <header className="app-header">
      <div className="page-container">
        <div className="header-content">
          <div className="logo">⏰ DueSoon</div>

          <div className="header-actions">
            {showInstallButton && (
              <button
                onClick={handleInstallClick}
                className="btn btn-primary btn-sm install-btn"
                title="Install DueSoon app"
              >
                📱 Install App
              </button>
            )}

            {onRefresh && (
              <button
                onClick={onRefresh}
                className="btn btn-secondary btn-sm sync-btn"
                disabled={loading}
                title={`Last sync: ${formatLastSync(lastSync)}`}
              >
                {loading ? <div className="spinner"></div> : "🔄"}
                <span className="sync-text">
                  {loading ? "Syncing..." : "Sync"}
                </span>
                {!loading && lastSync && (
                  <span className="sync-time">{formatLastSync(lastSync)}</span>
                )}
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="theme-toggle"
              title={`Switch to ${isDark ? "light" : "dark"} mode`}
            >
              {isDark ? "☀️" : "🌙"}
            </button>

            {onSettings && (
              <button
                onClick={onSettings}
                className="btn btn-secondary btn-sm"
                title="Settings"
              >
                ⚙️
              </button>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                className="btn btn-secondary btn-sm"
                title="Sign out"
              >
                🚪
              </button>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .app-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-color);
          position: sticky;
          top: 0;
          z-index: 100;
          backdrop-filter: blur(8px);
        }

        .header-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 0;
          gap: 1rem;
        }

        .logo {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-primary);
          white-space: nowrap;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .btn {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.5rem 0.75rem;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          font-size: 0.875rem;
          white-space: nowrap;
        }

        .btn-sm {
          padding: 0.375rem 0.5rem;
          font-size: 0.8rem;
        }

        .btn-primary {
          background: var(--primary-color);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: var(--primary-hover);
          transform: translateY(-1px);
        }

        .btn-secondary {
          background: var(--bg-secondary);
          color: var(--text-primary);
          border: 1px solid var(--border-color);
        }

        .btn-secondary:hover:not(:disabled) {
          background: var(--bg-tertiary);
          transform: translateY(-1px);
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .install-btn {
          background: linear-gradient(
            135deg,
            var(--primary-color),
            var(--accent-color)
          );
          border: none;
          color: white;
          font-weight: 600;
          animation: pulse 2s infinite;
          position: relative;
          overflow: hidden;
        }

        .install-btn::before {
          content: "";
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.2),
            transparent
          );
          transition: left 0.5s;
        }

        .install-btn:hover::before {
          left: 100%;
        }

        .sync-btn {
          position: relative;
          flex-direction: column;
          align-items: center;
          min-width: 60px;
        }

        .sync-text {
          font-size: 0.75rem;
          line-height: 1;
        }

        .sync-time {
          font-size: 0.6rem;
          color: var(--text-secondary);
          line-height: 1;
          margin-top: 1px;
        }

        .spinner {
          width: 1rem;
          height: 1rem;
          border: 2px solid var(--text-secondary);
          border-top: 2px solid var(--primary-color);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .theme-toggle {
          background: none;
          border: none;
          font-size: 1.25rem;
          cursor: pointer;
          padding: 0.25rem;
          border-radius: 6px;
          transition: background-color 0.2s ease;
        }

        .theme-toggle:hover {
          background: var(--bg-secondary);
        }

        @keyframes pulse {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(59, 130, 246, 0);
          }
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 640px) {
          .header-content {
            padding: 0.75rem 0;
          }

          .logo {
            font-size: 1.25rem;
          }

          .header-actions {
            gap: 0.25rem;
          }

          .btn-sm {
            padding: 0.25rem 0.375rem;
            font-size: 0.75rem;
          }

          .sync-text {
            display: none;
          }

          .sync-time {
            display: none;
          }

          .btn span:not(.sync-time):not(.sync-text) {
            display: none;
          }

          .btn {
            min-width: 36px;
            justify-content: center;
          }
        }
      `}</style>
    </header>
  );
}

// Export as default for backward compatibility
export default Header;
