import { useState, type ReactNode } from "react";
import {
  saveCredentials,
  subscribeToPush,
  getUserId,
  requestNotificationPermission,
  getPushStatus,
} from "../lib/api";

interface OnboardingProps {
  onComplete: () => void;
}

interface StepProps {
  title: string;
  description: string;
  children: ReactNode;
  onNext?: () => void;
  nextLabel?: string;
  isLoading?: boolean;
  canProceed?: boolean;
}

function Step({
  title,
  description,
  children,
  onNext,
  nextLabel = "Continue",
  isLoading = false,
  canProceed = true,
}: StepProps) {
  return (
    <div className="onboarding-step">
      <div className="step-header">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <div className="step-content">{children}</div>

      {onNext && (
        <div className="step-actions">
          <button
            onClick={onNext}
            disabled={!canProceed || isLoading}
            className="btn btn-primary"
          >
            {isLoading ? "Working..." : nextLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form data
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pushStatus, setPushStatus] = useState(getPushStatus());

  const handleCredentialsSubmit = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const userId = getUserId();
      await saveCredentials(userId, username.trim(), password);
      setCurrentStep(1);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to save credentials"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleNotificationSetup = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Request notification permission
      const permission = await requestNotificationPermission();

      if (permission === "granted") {
        // Subscribe to push notifications
        const userId = getUserId();
        await subscribeToPush(userId);
        setPushStatus(getPushStatus());
        setCurrentStep(2);
      } else {
        setError("Notification permission is required for assignment alerts");
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to enable notifications"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const steps = [
    // Step 1: Sakai Credentials
    <Step
      key="credentials"
      title="🎓 Connect to Sakai"
      description="Enter your Sakai credentials to fetch your assignments and tests securely."
      onNext={handleCredentialsSubmit}
      nextLabel="Save Credentials"
      isLoading={isLoading}
      canProceed={Boolean(username.trim() && password.trim())}
    >
      <div className="credentials-form">
        {error && <div className="error-message">⚠️ {error}</div>}

        <div className="form-group">
          <label htmlFor="username">Sakai Username</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your Sakai username"
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </div>

        <div className="security-note">
          🔒 Your credentials are encrypted and stored securely. We only use
          them to fetch your assignment data.
        </div>
      </div>
    </Step>,

    // Step 2: Push Notifications
    <Step
      key="notifications"
      title="🔔 Enable Notifications"
      description="Get notified when new assignments are posted or when deadlines are approaching."
      onNext={
        pushStatus.permission === "granted"
          ? () => setCurrentStep(2)
          : handleNotificationSetup
      }
      nextLabel={
        pushStatus.permission === "granted"
          ? "Continue"
          : "Enable Notifications"
      }
      isLoading={isLoading}
    >
      <div className="notification-setup">
        {error && <div className="error-message">⚠️ {error}</div>}

        <div className="notification-benefits">
          <h3>Why enable notifications?</h3>
          <ul>
            <li>📝 Get alerts for new assignments</li>
            <li>⏰ Reminders 24 hours before due dates</li>
            <li>🚨 Final alerts 1 hour before deadlines</li>
            <li>📅 Notifications when due dates change</li>
          </ul>
        </div>

        <div className="permission-status">
          <div
            className={`status-item ${
              pushStatus.permission === "granted" ? "granted" : "pending"
            }`}
          >
            {pushStatus.permission === "granted" ? "✅" : "⏳"}
            Notification Permission: {pushStatus.permission}
          </div>

          <div
            className={`status-item ${
              pushStatus.supported ? "supported" : "unsupported"
            }`}
          >
            {pushStatus.supported ? "✅" : "❌"}
            Push Support: {pushStatus.supported ? "Available" : "Not Supported"}
          </div>
        </div>

        {!pushStatus.supported && (
          <div className="warning-message">
            Push notifications are not supported in this browser. You can still
            use the app, but won't receive alerts.
          </div>
        )}
      </div>
    </Step>,

    // Step 3: PWA Installation (iOS specific)
    <Step
      key="installation"
      title="📱 Add to Home Screen"
      description="Install DueSoon as an app for the best experience and reliable notifications."
      onNext={onComplete}
      nextLabel="Get Started"
    >
      <div className="installation-guide">
        <div className="ios-instructions">
          <h3>📱 On iPhone/iPad:</h3>
          <ol>
            <li>
              Tap the <strong>Share</strong> button (box with arrow)
            </li>
            <li>
              Scroll down and tap <strong>"Add to Home Screen"</strong>
            </li>
            <li>
              Tap <strong>"Add"</strong> to install
            </li>
          </ol>
        </div>

        <div className="android-instructions">
          <h3>🤖 On Android:</h3>
          <ol>
            <li>Tap the menu (⋮) in your browser</li>
            <li>
              Tap <strong>"Add to Home Screen"</strong> or{" "}
              <strong>"Install App"</strong>
            </li>
            <li>
              Tap <strong>"Add"</strong> or <strong>"Install"</strong>
            </li>
          </ol>
        </div>

        <div className="benefits">
          <h3>Why install?</h3>
          <ul>
            <li>🚀 Faster loading and better performance</li>
            <li>🔔 More reliable push notifications</li>
            <li>📱 Works offline when no internet</li>
            <li>🎯 Quick access from your home screen</li>
          </ul>
        </div>

        <div className="skip-note">
          You can skip this step and install later from the header menu.
        </div>
      </div>
    </Step>,
  ];

  return (
    <div className="onboarding">
      <div className="onboarding-container">
        <div className="onboarding-header">
          <h1>⏰ Welcome to DueSoon</h1>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            />
          </div>
          <p className="step-indicator">
            Step {currentStep + 1} of {steps.length}
          </p>
        </div>

        {steps[currentStep]}
      </div>

      <style>{`
        .onboarding {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          background: linear-gradient(
            135deg,
            var(--primary-color) 0%,
            var(--accent-color) 100%
          );
        }

        .onboarding-container {
          background: var(--bg-primary);
          border-radius: 16px;
          padding: 2rem;
          max-width: 500px;
          width: 100%;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
        }

        .onboarding-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .onboarding-header h1 {
          margin: 0 0 1rem 0;
          color: var(--text-primary);
          font-size: 1.75rem;
        }

        .progress-bar {
          height: 4px;
          background: var(--bg-secondary);
          border-radius: 2px;
          overflow: hidden;
          margin-bottom: 0.5rem;
        }

        .progress-fill {
          height: 100%;
          background: var(--primary-color);
          transition: width 0.3s ease;
        }

        .step-indicator {
          margin: 0;
          color: var(--text-secondary);
          font-size: 0.875rem;
        }

        .onboarding-step {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .step-header h2 {
          margin: 0 0 0.5rem 0;
          color: var(--text-primary);
          font-size: 1.25rem;
        }

        .step-header p {
          margin: 0;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .form-group label {
          font-weight: 500;
          color: var(--text-primary);
        }

        .form-group input {
          padding: 0.75rem;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 1rem;
        }

        .form-group input:focus {
          outline: none;
          border-color: var(--primary-color);
          box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
        }

        .security-note,
        .warning-message,
        .skip-note {
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.875rem;
          line-height: 1.4;
        }

        .security-note {
          background: rgba(34, 197, 94, 0.1);
          color: var(--text-secondary);
          border: 1px solid rgba(34, 197, 94, 0.2);
        }

        .warning-message {
          background: rgba(251, 191, 36, 0.1);
          color: var(--text-secondary);
          border: 1px solid rgba(251, 191, 36, 0.2);
        }

        .skip-note {
          background: var(--bg-secondary);
          color: var(--text-secondary);
          text-align: center;
          font-style: italic;
        }

        .error-message {
          padding: 0.75rem;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 8px;
          font-size: 0.875rem;
        }

        .notification-benefits h3,
        .installation-guide h3 {
          margin: 0 0 0.75rem 0;
          color: var(--text-primary);
          font-size: 1rem;
        }

        .notification-benefits ul,
        .benefits ul,
        .ios-instructions ol,
        .android-instructions ol {
          margin: 0;
          padding-left: 1.25rem;
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .permission-status {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin: 1rem 0;
        }

        .status-item {
          padding: 0.5rem;
          border-radius: 6px;
          font-size: 0.875rem;
        }

        .status-item.granted,
        .status-item.supported {
          background: rgba(34, 197, 94, 0.1);
          color: #22c55e;
        }

        .status-item.pending,
        .status-item.unsupported {
          background: rgba(251, 191, 36, 0.1);
          color: #f59e0b;
        }

        .installation-guide {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .step-actions {
          display: flex;
          justify-content: center;
        }

        .btn {
          padding: 0.75rem 2rem;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          font-size: 1rem;
        }

        .btn-primary {
          background: var(--primary-color);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: var(--primary-hover);
          transform: translateY(-1px);
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        @media (max-width: 640px) {
          .onboarding-container {
            padding: 1.5rem;
            margin: 0.5rem;
          }

          .onboarding-header h1 {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
}
