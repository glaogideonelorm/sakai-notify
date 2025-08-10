import React, { useState, useEffect } from "react";
import { db, UserPreferences } from "../lib/db";
import { sendTestPush, getUserId, getPushStatus } from "../lib/api";

interface SettingsProps {
  onClose: () => void;
}

export function Settings({ onClose }: SettingsProps) {
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [testPushLoading, setTestPushLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [stats, setStats] = useState<any>(null);

  const pushStatus = getPushStatus();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const prefs = await db.getPreferences();
      const dbStats = await db.getStats();

      setPreferences(
        prefs || {
          alertTimes: { alert24h: true, alert1h: true },
          theme: "system",
          defaultView: "kanban",
        }
      );
      setStats(dbStats);
    } catch (error) {
      console.error("Error loading settings:", error);
      showMessage("error", "Failed to load settings");
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!preferences) return;

    setIsSaving(true);
    try {
      await db.setPreferences(preferences);
      showMessage("success", "Settings saved successfully");
    } catch (error) {
      console.error("Error saving settings:", error);
      showMessage("error", "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const sendTestNotification = async () => {
    setTestPushLoading(true);
    try {
      const userId = getUserId();
      await sendTestPush(userId);
      showMessage(
        "success",
        "Test notification sent! Check your notifications."
      );
    } catch (error) {
      console.error("Error sending test push:", error);
      showMessage(
        "error",
        error instanceof Error
          ? error.message
          : "Failed to send test notification"
      );
    } finally {
      setTestPushLoading(false);
    }
  };

  const exportData = async () => {
    try {
      const jsonData = await db.exportToJSON();
      const blob = new Blob([jsonData], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `duesoon-export-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showMessage("success", "Data exported successfully");
    } catch (error) {
      console.error("Error exporting data:", error);
      showMessage("error", "Failed to export data");
    }
  };

  const importData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      await db.importFromJSON(text);
      await loadSettings(); // Reload to show updated stats
      showMessage("success", "Data imported successfully");
    } catch (error) {
      console.error("Error importing data:", error);
      showMessage(
        "error",
        "Failed to import data. Please check the file format."
      );
    }

    // Reset input
    event.target.value = "";
  };

  const clearAllData = async () => {
    if (
      !confirm(
        "Are you sure you want to clear all data? This cannot be undone."
      )
    ) {
      return;
    }

    try {
      await db.clearAllItems();
      await loadSettings();
      showMessage("success", "All data cleared");
    } catch (error) {
      console.error("Error clearing data:", error);
      showMessage("error", "Failed to clear data");
    }
  };

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const updatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    if (!preferences) return;
    setPreferences({ ...preferences, [key]: value });
  };

  if (isLoading) {
    return (
      <div className="settings-overlay">
        <div className="settings-container">
          <div className="loading">Loading settings...</div>
        </div>
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="settings-overlay">
        <div className="settings-container">
          <div className="error">Failed to load settings</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="settings-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="settings-container">
        <div className="settings-header">
          <h2>⚙️ Settings</h2>
          <button onClick={onClose} className="close-button">
            ✕
          </button>
        </div>

        {message && (
          <div className={`message ${message.type}`}>{message.text}</div>
        )}

        <div className="settings-content">
          {/* Alert Preferences */}
          <section className="settings-section">
            <h3>🔔 Notification Preferences</h3>

            <div className="setting-item">
              <label className="setting-label">
                <input
                  type="checkbox"
                  checked={preferences.alertTimes.alert24h}
                  onChange={(e) =>
                    updatePreference("alertTimes", {
                      ...preferences.alertTimes,
                      alert24h: e.target.checked,
                    })
                  }
                />
                <span>24-hour reminders</span>
              </label>
              <p className="setting-description">
                Get notified 24 hours before assignment due dates
              </p>
            </div>

            <div className="setting-item">
              <label className="setting-label">
                <input
                  type="checkbox"
                  checked={preferences.alertTimes.alert1h}
                  onChange={(e) =>
                    updatePreference("alertTimes", {
                      ...preferences.alertTimes,
                      alert1h: e.target.checked,
                    })
                  }
                />
                <span>1-hour reminders</span>
              </label>
              <p className="setting-description">
                Get urgent notifications 1 hour before deadlines
              </p>
            </div>

            <div className="setting-item">
              <div className="push-status">
                <div
                  className={`status-indicator ${
                    pushStatus.permission === "granted" ? "active" : "inactive"
                  }`}
                >
                  {pushStatus.permission === "granted" ? "✅" : "❌"}
                  Push notifications: {pushStatus.permission}
                </div>
                {pushStatus.permission === "granted" && (
                  <button
                    onClick={sendTestNotification}
                    disabled={testPushLoading}
                    className="btn btn-secondary"
                  >
                    {testPushLoading ? "Sending..." : "Send Test"}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Appearance */}
          <section className="settings-section">
            <h3>🎨 Appearance</h3>

            <div className="setting-item">
              <label className="setting-label">Theme</label>
              <select
                value={preferences.theme}
                onChange={(e) =>
                  updatePreference(
                    "theme",
                    e.target.value as "light" | "dark" | "system"
                  )
                }
                className="setting-select"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            <div className="setting-item">
              <label className="setting-label">Default View</label>
              <select
                value={preferences.defaultView}
                onChange={(e) =>
                  updatePreference("defaultView", e.target.value as any)
                }
                className="setting-select"
              >
                <option value="cards">Cards</option>
                <option value="list">List</option>
                <option value="calendar">Calendar</option>
                <option value="kanban">Kanban</option>
              </select>
            </div>
          </section>

          {/* Statistics */}
          {stats && (
            <section className="settings-section">
              <h3>📊 Statistics</h3>

              <div className="stats-grid">
                <div className="stat-item">
                  <div className="stat-number">{stats.totalItems}</div>
                  <div className="stat-label">Total Items</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">{stats.assignments}</div>
                  <div className="stat-label">Assignments</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">{stats.tests}</div>
                  <div className="stat-label">Tests</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">{stats.urgent}</div>
                  <div className="stat-label">Urgent</div>
                </div>
              </div>

              <div className="courses-list">
                <h4>Active Courses ({stats.courses.length})</h4>
                {stats.courses.length > 0 ? (
                  <div className="course-tags">
                    {stats.courses.map((course: string) => (
                      <span key={course} className="course-tag">
                        {course}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="no-courses">No courses found</p>
                )}
              </div>
            </section>
          )}

          {/* Data Management */}
          <section className="settings-section">
            <h3>💾 Data Management</h3>

            <div className="data-actions">
              <button onClick={exportData} className="btn btn-secondary">
                📤 Export Data
              </button>

              <label className="btn btn-secondary file-input-label">
                📥 Import Data
                <input
                  type="file"
                  accept=".json"
                  onChange={importData}
                  style={{ display: "none" }}
                />
              </label>

              <button onClick={clearAllData} className="btn btn-danger">
                🗑️ Clear All Data
              </button>
            </div>
          </section>
        </div>

        <div className="settings-footer">
          <button
            onClick={saveSettings}
            disabled={isSaving}
            className="btn btn-primary"
          >
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>

        <style jsx>{`
          .settings-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            padding: 1rem;
          }

          .settings-container {
            background: var(--bg-primary);
            border-radius: 16px;
            width: 100%;
            max-width: 600px;
            max-height: 90vh;
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }

          .settings-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1.5rem;
            border-bottom: 1px solid var(--border-color);
          }

          .settings-header h2 {
            margin: 0;
            color: var(--text-primary);
            font-size: 1.25rem;
          }

          .close-button {
            background: none;
            border: none;
            font-size: 1.25rem;
            color: var(--text-secondary);
            cursor: pointer;
            padding: 0.25rem;
            border-radius: 4px;
          }

          .close-button:hover {
            background: var(--bg-secondary);
          }

          .settings-content {
            flex: 1;
            overflow-y: auto;
            padding: 1.5rem;
          }

          .settings-section {
            margin-bottom: 2rem;
          }

          .settings-section:last-child {
            margin-bottom: 0;
          }

          .settings-section h3 {
            margin: 0 0 1rem 0;
            color: var(--text-primary);
            font-size: 1rem;
            font-weight: 600;
          }

          .setting-item {
            margin-bottom: 1.5rem;
          }

          .setting-item:last-child {
            margin-bottom: 0;
          }

          .setting-label {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            color: var(--text-primary);
            font-weight: 500;
            cursor: pointer;
          }

          .setting-label input[type="checkbox"] {
            margin: 0;
          }

          .setting-description {
            margin: 0.25rem 0 0 0;
            color: var(--text-secondary);
            font-size: 0.875rem;
            line-height: 1.4;
          }

          .setting-select {
            width: 100%;
            padding: 0.5rem;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            background: var(--bg-secondary);
            color: var(--text-primary);
            margin-top: 0.25rem;
          }

          .push-status {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.5rem;
          }

          .status-indicator {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
          }

          .status-indicator.active {
            color: var(--success-color);
          }

          .status-indicator.inactive {
            color: var(--warning-color);
          }

          .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
            gap: 1rem;
            margin-bottom: 1rem;
          }

          .stat-item {
            text-align: center;
            padding: 1rem;
            background: var(--bg-secondary);
            border-radius: 8px;
          }

          .stat-number {
            font-size: 1.5rem;
            font-weight: 600;
            color: var(--primary-color);
          }

          .stat-label {
            font-size: 0.75rem;
            color: var(--text-secondary);
            margin-top: 0.25rem;
          }

          .courses-list h4 {
            margin: 0 0 0.5rem 0;
            color: var(--text-primary);
            font-size: 0.875rem;
            font-weight: 500;
          }

          .course-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
          }

          .course-tag {
            background: var(--primary-color);
            color: white;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.75rem;
          }

          .no-courses {
            margin: 0;
            color: var(--text-secondary);
            font-size: 0.875rem;
            font-style: italic;
          }

          .data-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
          }

          .file-input-label {
            cursor: pointer;
          }

          .settings-footer {
            padding: 1.5rem;
            border-top: 1px solid var(--border-color);
            display: flex;
            justify-content: flex-end;
          }

          .message {
            padding: 0.75rem;
            border-radius: 6px;
            margin-bottom: 1rem;
            font-size: 0.875rem;
          }

          .message.success {
            background: rgba(34, 197, 94, 0.1);
            color: var(--success-color);
            border: 1px solid rgba(34, 197, 94, 0.2);
          }

          .message.error {
            background: rgba(239, 68, 68, 0.1);
            color: var(--error-color);
            border: 1px solid rgba(239, 68, 68, 0.2);
          }

          .loading,
          .error {
            text-align: center;
            padding: 2rem;
            color: var(--text-secondary);
          }

          .btn {
            padding: 0.5rem 1rem;
            border: none;
            border-radius: 6px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
            font-size: 0.875rem;
          }

          .btn-primary {
            background: var(--primary-color);
            color: white;
          }

          .btn-primary:hover:not(:disabled) {
            background: var(--primary-hover);
          }

          .btn-secondary {
            background: var(--bg-secondary);
            color: var(--text-primary);
            border: 1px solid var(--border-color);
          }

          .btn-secondary:hover:not(:disabled) {
            background: var(--bg-tertiary);
          }

          .btn-danger {
            background: var(--error-color);
            color: white;
          }

          .btn-danger:hover:not(:disabled) {
            background: #dc2626;
          }

          .btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          @media (max-width: 640px) {
            .settings-overlay {
              padding: 0.5rem;
            }

            .settings-container {
              max-height: 95vh;
            }

            .settings-header,
            .settings-content,
            .settings-footer {
              padding: 1rem;
            }

            .stats-grid {
              grid-template-columns: repeat(2, 1fr);
            }

            .data-actions {
              flex-direction: column;
            }

            .push-status {
              flex-direction: column;
              align-items: flex-start;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
