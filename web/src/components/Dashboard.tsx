import React, { useState } from "react";
import { Item } from "../lib/db";
import { SummaryStats } from "./SummaryStats";
import {
  CardGridLayout,
  ListLayout,
  CalendarLayout,
  KanbanLayout,
} from "./DashboardLayouts";

interface DashboardProps {
  items: Item[];
  loading?: boolean;
  onItemClick?: (item: Item) => void;
  error?: string | null;
}

type LayoutType = "cards" | "list" | "calendar" | "kanban";

export function Dashboard({
  items,
  loading,
  onItemClick,
  error,
}: DashboardProps) {
  const [currentLayout, setCurrentLayout] = useState<LayoutType>("kanban");
  const [showAssignmentDetails, setShowAssignmentDetails] = useState(false);
  const [showTestDetails, setShowTestDetails] = useState(false);

  const layoutOptions = [
    { id: "cards", name: "📋 Cards", component: CardGridLayout },
    { id: "list", name: "📄 List", component: ListLayout },
    { id: "calendar", name: "📅 Calendar", component: CalendarLayout },
    { id: "kanban", name: "📊 Kanban", component: KanbanLayout },
  ];

  const currentLayoutComponent =
    layoutOptions.find((opt) => opt.id === currentLayout)?.component ||
    CardGridLayout;
  const LayoutComponent = currentLayoutComponent;

  const handleItemClick = (item: Item) => {
    if (onItemClick) {
      onItemClick(item);
    } else if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  };

  // Calculate assignment statistics
  const assignments = items.filter((item) => item.source === "assignments");
  const tests = items.filter((item) => item.source === "tests");
  const today = new Date();

  const urgentItems = items.filter((item) => {
    if (!item.due_at) return false;
    const dueDate = new Date(item.due_at);
    const hoursDiff = (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60);
    return hoursDiff > 0 && hoursDiff <= 24;
  });

  return (
    <main className="dashboard">
      <div className="page-container">
        {/* Error Message */}
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button onClick={() => {}} className="error-dismiss">
              ✕
            </button>
          </div>
        )}

        {/* Summary Statistics */}
        <SummaryStats items={items} />

        {/* Interactive Summary Cards */}
        <div className="interactive-summary" style={{ marginBottom: "3rem" }}>
          <div className="summary-cards">
            <div
              className="summary-card clickable"
              onClick={() => setShowAssignmentDetails(!showAssignmentDetails)}
            >
              <div className="summary-number">{assignments.length}</div>
              <div className="summary-label">Assignments</div>
              <div className="summary-icon">📝</div>
            </div>

            <div
              className="summary-card clickable"
              onClick={() => setShowTestDetails(!showTestDetails)}
            >
              <div className="summary-number">{tests.length}</div>
              <div className="summary-label">Tests & Quizzes</div>
              <div className="summary-icon">📊</div>
            </div>

            {urgentItems.length > 0 && (
              <div className="summary-card urgent">
                <div className="summary-number">{urgentItems.length}</div>
                <div className="summary-label">Urgent Items</div>
                <div className="summary-icon">🚨</div>
              </div>
            )}
          </div>
        </div>

        {/* Assignment Details Panel */}
        {showAssignmentDetails && (
          <div className="details-panel" style={{ marginBottom: "3rem" }}>
            <h3>📝 Your Assignments ({assignments.length})</h3>
            <div className="details-content">
              {assignments.length === 0 ? (
                <p className="no-items">No assignments found</p>
              ) : (
                assignments.map((item) => (
                  <div key={item.id} className="detail-item">
                    <div className="detail-main">
                      <div className="detail-title">{item.title}</div>
                      <div className="detail-course">{item.course_code}</div>
                    </div>
                    <div className="detail-meta">
                      {item.due_at && (
                        <div
                          className={`detail-due ${
                            urgentItems.some((urgent) => urgent.id === item.id)
                              ? "urgent"
                              : ""
                          }`}
                        >
                          Due: {new Date(item.due_at).toLocaleDateString()}
                        </div>
                      )}
                      {item.url && (
                        <button
                          className="detail-link"
                          onClick={() => handleItemClick(item)}
                        >
                          🔗 Open in Sakai
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Test Details Panel */}
        {showTestDetails && (
          <div className="details-panel" style={{ marginBottom: "3rem" }}>
            <h3>📊 Your Tests & Quizzes ({tests.length})</h3>
            <div className="details-content">
              {tests.length === 0 ? (
                <p className="no-items">No tests found</p>
              ) : (
                tests.map((item) => (
                  <div key={item.id} className="detail-item">
                    <div className="detail-main">
                      <div className="detail-title">{item.title}</div>
                      <div className="detail-course">{item.course_code}</div>
                    </div>
                    <div className="detail-meta">
                      {item.due_at && (
                        <div
                          className={`detail-due ${
                            urgentItems.some((urgent) => urgent.id === item.id)
                              ? "urgent"
                              : ""
                          }`}
                        >
                          Due: {new Date(item.due_at).toLocaleDateString()}
                        </div>
                      )}
                      {item.url && (
                        <button
                          className="detail-link"
                          onClick={() => handleItemClick(item)}
                        >
                          🔗 Open in Sakai
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Layout Selector */}
        <div className="layout-selector">
          {layoutOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setCurrentLayout(option.id as LayoutType)}
              className={`layout-btn ${
                currentLayout === option.id ? "active" : ""
              }`}
            >
              {option.name}
            </button>
          ))}
        </div>

        {/* Empty State */}
        {items.length === 0 && !loading && (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No assignments or tests found</h3>
            <p>
              Your assignments and tests will appear here once you sync with
              Sakai.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              🔄 Refresh
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && items.length === 0 && (
          <div className="loading-state">
            <div className="spinner-large"></div>
            <p>Loading your assignments...</p>
          </div>
        )}

        {/* Main Layout */}
        {items.length > 0 && (
          <div className="main-layout">
            <LayoutComponent items={items} onItemClick={handleItemClick} />
          </div>
        )}
      </div>

      <style jsx>{`
        .dashboard {
          min-height: calc(100vh - 80px);
          padding: 1.5rem 0;
        }

        .error-banner {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: var(--error-color);
          padding: 0.75rem 1rem;
          border-radius: 8px;
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.875rem;
        }

        .error-dismiss {
          background: none;
          border: none;
          color: var(--error-color);
          cursor: pointer;
          padding: 0.25rem;
        }

        .interactive-summary {
          margin-bottom: 2rem;
        }

        .summary-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .summary-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 1.5rem;
          text-align: center;
          position: relative;
          transition: all 0.2s ease;
        }

        .summary-card.clickable {
          cursor: pointer;
        }

        .summary-card.clickable:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          border-color: var(--primary-color);
        }

        .summary-card.urgent {
          background: rgba(239, 68, 68, 0.1);
          border-color: var(--error-color);
        }

        .summary-number {
          font-size: 2rem;
          font-weight: 700;
          color: var(--primary-color);
          margin-bottom: 0.25rem;
        }

        .summary-card.urgent .summary-number {
          color: var(--error-color);
        }

        .summary-label {
          color: var(--text-secondary);
          font-weight: 500;
        }

        .summary-icon {
          position: absolute;
          top: 1rem;
          right: 1rem;
          font-size: 1.5rem;
          opacity: 0.7;
        }

        .details-panel {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .details-panel h3 {
          margin: 0 0 1rem 0;
          color: var(--text-primary);
          font-size: 1.125rem;
        }

        .details-content {
          max-height: 400px;
          overflow-y: auto;
        }

        .detail-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          margin-bottom: 0.5rem;
          gap: 1rem;
        }

        .detail-main {
          flex: 1;
        }

        .detail-title {
          font-weight: 500;
          color: var(--text-primary);
          margin-bottom: 0.25rem;
        }

        .detail-course {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }

        .detail-meta {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-shrink: 0;
        }

        .detail-due {
          font-size: 0.875rem;
          color: var(--text-secondary);
          white-space: nowrap;
        }

        .detail-due.urgent {
          color: var(--error-color);
          font-weight: 500;
        }

        .detail-link {
          background: var(--primary-color);
          color: white;
          border: none;
          padding: 0.375rem 0.75rem;
          border-radius: 6px;
          font-size: 0.8rem;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.2s ease;
        }

        .detail-link:hover {
          background: var(--primary-hover);
        }

        .no-items {
          text-align: center;
          color: var(--text-secondary);
          font-style: italic;
          padding: 2rem;
        }

        .layout-selector {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
          justify-content: center;
        }

        .layout-btn {
          padding: 0.5rem 1rem;
          border: 1px solid var(--border-color);
          background: var(--bg-secondary);
          color: var(--text-primary);
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-weight: 500;
          font-size: 0.875rem;
          min-width: 100px;
        }

        .layout-btn:hover {
          background: var(--bg-tertiary);
          border-color: var(--primary-color);
        }

        .layout-btn.active {
          background: var(--primary-color);
          color: white;
          border-color: var(--primary-color);
        }

        .empty-state,
        .loading-state {
          text-align: center;
          padding: 4rem 2rem;
          color: var(--text-secondary);
        }

        .empty-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
        }

        .empty-state h3 {
          margin: 0 0 0.5rem 0;
          color: var(--text-primary);
        }

        .empty-state p {
          margin: 0 0 1.5rem 0;
          line-height: 1.5;
        }

        .spinner-large {
          width: 3rem;
          height: 3rem;
          border: 3px solid var(--border-color);
          border-top: 3px solid var(--primary-color);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 1rem auto;
        }

        .btn {
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .btn-primary {
          background: var(--primary-color);
          color: white;
        }

        .btn-primary:hover {
          background: var(--primary-hover);
          transform: translateY(-1px);
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 768px) {
          .dashboard {
            padding: 1rem 0;
          }

          .summary-cards {
            grid-template-columns: repeat(2, 1fr);
          }

          .detail-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.75rem;
          }

          .detail-meta {
            width: 100%;
            justify-content: space-between;
          }

          .layout-selector {
            justify-content: flex-start;
            overflow-x: auto;
            padding-bottom: 0.5rem;
          }

          .layout-btn {
            flex-shrink: 0;
          }
        }

        @media (max-width: 480px) {
          .summary-cards {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}

// Export as default for backward compatibility
export default Dashboard;
