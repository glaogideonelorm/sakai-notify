import React from "react";

interface SplashScreenProps {
  message?: string;
  progress?: number;
}

export default function SplashScreen({
  message = "Loading your assignments...",
  progress,
}: SplashScreenProps) {
  return (
    <div className="splash-container">
      <div className="splash-content fade-in">
        <div className="splash-logo">📚</div>
        <h1
          style={{
            fontSize: "2.5rem",
            fontWeight: "700",
            marginBottom: "1rem",
          }}
        >
          Sakai Notify
        </h1>
        <p className="splash-message">{message}</p>

        {progress !== undefined ? (
          <div
            style={{ width: "300px", maxWidth: "80vw", margin: "0 auto 2rem" }}
          >
            <div
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                borderRadius: "0.5rem",
                height: "0.5rem",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  background: "var(--text-inverse)",
                  height: "100%",
                  borderRadius: "0.5rem",
                  width: `${progress}%`,
                  transition: "width 0.3s ease",
                }}
              />
            </div>
            <p
              style={{
                fontSize: "0.875rem",
                opacity: 0.8,
                marginTop: "0.5rem",
                textAlign: "center",
              }}
            >
              {Math.round(progress)}% complete
            </p>
          </div>
        ) : (
          <div style={{ marginBottom: "2rem" }}>
            <div className="spinner"></div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
            fontSize: "0.875rem",
            opacity: 0.8,
            textAlign: "center",
          }}
        >
          <div>🔐 Authenticating with Sakai</div>
          <div>📊 Fetching your courses</div>
          <div>📝 Loading assignments & tests</div>
          <div>⚡ Preparing dashboard</div>
        </div>
      </div>
    </div>
  );
}
