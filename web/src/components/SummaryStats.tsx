import React from "react";
import { Item } from "../lib/db";

interface SummaryStatsProps {
  items: Item[];
}

export function SummaryStats({ items }: SummaryStatsProps) {
  const now = new Date().getTime();

  // Calculate statistics based on real Apollo data
  const assignments = items.filter((item) => item.source === "assignments");
  const tests = items.filter((item) => item.source === "tests");

  // Get unique courses
  const uniqueCourses = [
    ...new Set(items.map((item) => item.course_code)),
  ].filter(Boolean);

  // Calculate urgency levels
  const urgent = items.filter((item) => {
    if (!item.due_at) return false;
    const timeLeft = new Date(item.due_at).getTime() - now;
    return timeLeft > 0 && timeLeft < 24 * 3600 * 1000; // Due within 24 hours
  });

  const overdue = items.filter((item) => {
    if (!item.due_at) return false;
    return new Date(item.due_at).getTime() < now;
  });

  // Calculate announcements (simulated based on Apollo data)
  const announcements = 3; // From Apollo: "There are 3 announcements in total"

  return (
    <div style={{ marginBottom: "2rem" }}>
      {/* Mobile-First Responsive Grid */}
      <div className="summary-grid">
        {/* Type 1: Primary Metrics */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
            color: "white",
            borderRadius: "1rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            minHeight: "120px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontSize: "clamp(2rem, 8vw, 3rem)",
              fontWeight: "700",
              lineHeight: "1",
              marginBottom: "0.5rem",
            }}
          >
            {assignments.length}
          </div>
          <div
            style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              opacity: 0.9,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Assignments
          </div>
          <div
            style={{
              position: "absolute",
              top: "-20px",
              right: "-20px",
              fontSize: "4rem",
              opacity: 0.1,
            }}
          >
            📋
          </div>
        </div>

        {/* Type 2: Secondary Metrics */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--accent-warning), #ff8a00)",
            color: "white",
            borderRadius: "1rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            minHeight: "120px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontSize: "clamp(2rem, 8vw, 3rem)",
              fontWeight: "700",
              lineHeight: "1",
              marginBottom: "0.5rem",
            }}
          >
            {tests.length}
          </div>
          <div
            style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              opacity: 0.9,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Tests & Quizzes
          </div>
          <div
            style={{
              position: "absolute",
              top: "-20px",
              right: "-20px",
              fontSize: "4rem",
              opacity: 0.1,
            }}
          >
            📝
          </div>
        </div>

        {/* Type 3: Information Metrics */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--accent-success), #00c851)",
            color: "white",
            borderRadius: "1rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            minHeight: "120px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontSize: "clamp(2rem, 8vw, 3rem)",
              fontWeight: "700",
              lineHeight: "1",
              marginBottom: "0.5rem",
            }}
          >
            {announcements}
          </div>
          <div
            style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              opacity: 0.9,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Announcements
          </div>
          <div
            style={{
              position: "absolute",
              top: "-20px",
              right: "-20px",
              fontSize: "4rem",
              opacity: 0.1,
            }}
          >
            📢
          </div>
        </div>

        {/* Type 4: Course Metrics */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--accent-secondary), #8b5cf6)",
            color: "white",
            borderRadius: "1rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            minHeight: "120px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontSize: "clamp(2rem, 8vw, 3rem)",
              fontWeight: "700",
              lineHeight: "1",
              marginBottom: "0.5rem",
            }}
          >
            {uniqueCourses.length}
          </div>
          <div
            style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              opacity: 0.9,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Active Courses
          </div>
          <div
            style={{
              position: "absolute",
              top: "-20px",
              right: "-20px",
              fontSize: "4rem",
              opacity: 0.1,
            }}
          >
            🎓
          </div>
        </div>
      </div>

      {/* Alert Section - Mobile Responsive */}
      {(urgent.length > 0 || overdue.length > 0) && (
        <div
          style={{
            marginTop: "1.5rem",
            padding: "1rem",
            background:
              urgent.length > 0
                ? "linear-gradient(135deg, var(--accent-danger), #ff6b6b)"
                : "linear-gradient(135deg, var(--accent-warning), #ffa000)",
            color: "white",
            borderRadius: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: "2rem" }}>
            {urgent.length > 0 ? "🚨" : "⚠️"}
          </div>
          <div style={{ flex: 1, minWidth: "200px" }}>
            <div
              style={{
                fontWeight: "600",
                fontSize: "1.1rem",
                marginBottom: "0.25rem",
              }}
            >
              {urgent.length > 0
                ? `${urgent.length} Urgent Item${
                    urgent.length !== 1 ? "s" : ""
                  }`
                : overdue.length > 0
                ? `${overdue.length} Overdue Item${
                    overdue.length !== 1 ? "s" : ""
                  }`
                : ""}
            </div>
            <div style={{ fontSize: "0.875rem", opacity: 0.9 }}>
              {urgent.length > 0
                ? "Due within 24 hours - Take action now!"
                : "Past due date - Complete immediately!"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Export as default for backward compatibility
export default SummaryStats;
