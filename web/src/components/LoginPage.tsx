import React, { useState } from "react";
import { useTheme } from "../contexts/ThemeContext";

interface LoginPageProps {
  onLogin: (studentId: string, pin: string) => void;
  loading?: boolean;
  error?: string | null;
}

export default function LoginPage({
  onLogin,
  loading = false,
  error,
}: LoginPageProps) {
  const [studentId, setStudentId] = useState("");
  const [pin, setPin] = useState("");
  const { theme, toggleTheme, isDark } = useTheme();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentId.trim() && pin.trim()) {
      onLogin(studentId.trim(), pin.trim());
    }
  };

  return (
    <div className="login-container">
      <div className="login-card fade-in">
        <div className="login-header">
          <div className="flex justify-between items-center mb-4">
            <h1 className="login-title">Sakai Notify</h1>
            <button
              onClick={toggleTheme}
              className="theme-toggle"
              title={`Switch to ${isDark ? "light" : "dark"} mode`}
            >
              {isDark ? "☀️" : "🌙"}
            </button>
          </div>
          <p className="login-subtitle">
            Stay updated with your assignments and tests
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="studentId" className="form-label">
              Student ID
            </label>
            <input
              id="studentId"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="form-input"
              placeholder="e.g., 22128981"
              disabled={loading}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="pin" className="form-label">
              PIN
            </label>
            <input
              id="pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="form-input"
              placeholder="Your Sakai PIN"
              disabled={loading}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div
              className="card"
              style={{
                background: "var(--accent-danger)",
                color: "var(--text-inverse)",
                padding: "0.75rem",
                marginBottom: "1rem",
                borderRadius: "0.5rem",
              }}
            >
              <p className="text-center mb-0">{error}</p>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={loading || !studentId.trim() || !pin.trim()}
          >
            {loading ? (
              <>
                <div
                  className="spinner"
                  style={{ width: "1rem", height: "1rem", borderWidth: "2px" }}
                ></div>
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="text-center mt-4">
          <p style={{ color: "var(--text-tertiary)", fontSize: "0.75rem" }}>
            Your credentials are encrypted and stored securely
          </p>
          <div
            className="card mt-3"
            style={{
              background: "var(--bg-secondary)",
              padding: "0.75rem",
              border: "1px solid var(--border-primary)",
            }}
          >
            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.75rem",
                marginBottom: "0.5rem",
              }}
            >
              💡 <strong>Demo Mode:</strong> Use "demo" as either StudentID or
              PIN to test the UI
            </p>
            <p style={{ color: "var(--text-tertiary)", fontSize: "0.7rem" }}>
              Perfect for exploring the interface without backend setup
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
