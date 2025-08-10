import React, { useState } from "react";
import { Item } from "../lib/db";

interface LayoutProps {
  items: Item[];
  onItemClick?: (item: Item) => void;
}

// Layout 1: Card Grid (Default)
export function CardGridLayout({ items, onItemClick }: LayoutProps) {
  const urgent = items.filter((item) => {
    if (!item.due_at) return false;
    const timeLeft = new Date(item.due_at).getTime() - Date.now();
    return timeLeft > 0 && timeLeft < 24 * 3600 * 1000;
  });

  const upcoming = items.filter((item) => {
    if (!item.due_at) return false;
    const timeLeft = new Date(item.due_at).getTime() - Date.now();
    return timeLeft >= 24 * 3600 * 1000;
  });

  const formatTimeLeft = (due_at: string) => {
    const timeLeft = new Date(due_at).getTime() - Date.now();
    const days = Math.floor(timeLeft / (24 * 3600 * 1000));
    const hours = Math.floor((timeLeft % (24 * 3600 * 1000)) / (3600 * 1000));

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h`;
    return "< 1h";
  };

  const getItemClass = (item: Item) => {
    if (!item.due_at) return "item-card upcoming";
    const timeLeft = new Date(item.due_at).getTime() - Date.now();
    if (timeLeft < 3600000) return "item-card urgent"; // < 1 hour
    if (timeLeft < 24 * 3600000) return "item-card due-soon"; // < 24 hours
    return "item-card upcoming";
  };

  return (
    <div>
      {urgent.length > 0 && (
        <div className="mb-4">
          <h3
            style={{
              color: "var(--accent-danger)",
              marginBottom: "1rem",
              fontSize: "1.25rem",
              fontWeight: "600",
            }}
          >
            🚨 Urgent - Due Soon ({urgent.length})
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {urgent.map((item) => (
              <div
                key={item.id}
                className={getItemClass(item)}
                onClick={() => onItemClick?.(item)}
              >
                <div className="item-header">
                  <h4 className="item-title">{item.title}</h4>
                  <span className="item-type">{item.source}</span>
                </div>
                <div className="item-meta">
                  <div className="item-course">{item.course_code}</div>
                  <div className="item-due urgent">
                    ⏰ Due in {formatTimeLeft(item.due_at!)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3
          style={{
            color: "var(--accent-success)",
            marginBottom: "1rem",
            fontSize: "1.25rem",
            fontWeight: "600",
          }}
        >
          📅 Upcoming ({upcoming.length})
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {upcoming.slice(0, 9).map((item) => (
            <div
              key={item.id}
              className={getItemClass(item)}
              onClick={() => onItemClick?.(item)}
            >
              <div className="item-header">
                <h4 className="item-title">{item.title}</h4>
                <span className="item-type">{item.source}</span>
              </div>
              <div className="item-meta">
                <div className="item-course">{item.course_code}</div>
                {item.due_at && (
                  <div className="item-due">
                    📅 {new Date(item.due_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Layout 2: List View
export function ListLayout({ items, onItemClick }: LayoutProps) {
  const sortedItems = [...items].sort((a, b) => {
    if (!a.due_at && !b.due_at) return 0;
    if (!a.due_at) return 1;
    if (!b.due_at) return -1;
    return new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
  });

  const getStatusIcon = (item: Item) => {
    if (!item.due_at) return "📝";
    const timeLeft = new Date(item.due_at).getTime() - Date.now();
    if (timeLeft < 3600000) return "🚨";
    if (timeLeft < 24 * 3600000) return "⚠️";
    return "📅";
  };

  return (
    <div className="grid grid-cols-1 gap-2">
      {sortedItems.map((item) => (
        <div
          key={item.id}
          className="card"
          style={{
            padding: "1rem",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
          onClick={() => onItemClick?.(item)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <div style={{ fontSize: "1.5rem" }}>{getStatusIcon(item)}</div>
              <div className="flex-1">
                <h4 className="item-title mb-1">{item.title}</h4>
                <div className="flex items-center gap-4 text-sm">
                  <span className="item-course">{item.course_code}</span>
                  <span
                    className="item-type"
                    style={{
                      background: "var(--bg-tertiary)",
                      padding: "0.25rem 0.5rem",
                      borderRadius: "0.25rem",
                      fontSize: "0.75rem",
                    }}
                  >
                    {item.source}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              {item.due_at ? (
                <div>
                  <div
                    style={{ fontWeight: "500", color: "var(--text-primary)" }}
                  >
                    {new Date(item.due_at).toLocaleDateString()}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {new Date(item.due_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ color: "var(--text-tertiary)" }}>No due date</div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Layout 3: Calendar View (Single Month with Navigation)
export function CalendarLayout({ items, onItemClick }: LayoutProps) {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  const navigateMonth = (direction: "prev" | "next") => {
    const newDate = new Date(
      currentYear,
      currentMonth + (direction === "next" ? 1 : -1),
      1
    );
    setCurrentDate(newDate);
  };

  const getItemsForMonth = (month: Date) => {
    return items.filter((item) => {
      if (!item.due_at) return false;
      const itemDate = new Date(item.due_at);
      return (
        itemDate.getMonth() === month.getMonth() &&
        itemDate.getFullYear() === month.getFullYear()
      );
    });
  };

  const getDaysInMonth = (month: Date) => {
    const year = month.getFullYear();
    const monthNum = month.getMonth();
    const firstDay = new Date(year, monthNum, 1);
    const lastDay = new Date(year, monthNum + 1, 0);

    const days = [];
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, monthNum, day);
      const dayItems = items.filter((item) => {
        if (!item.due_at) return false;
        const itemDate = new Date(item.due_at);
        return itemDate.toDateString() === date.toDateString();
      });
      days.push({ date, items: dayItems });
    }
    return days;
  };

  const monthItems = getItemsForMonth(currentDate);
  const monthDays = getDaysInMonth(currentDate);
  const isCurrentMonth =
    currentDate.getMonth() === today.getMonth() &&
    currentDate.getFullYear() === today.getFullYear();

  return (
    <div
      className="calendar-single-month"
      style={{ maxWidth: "800px", margin: "0 auto" }}
    >
      {/* Navigation Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "2rem",
          padding: "0 1rem",
        }}
      >
        <button
          onClick={() => navigateMonth("prev")}
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-primary)",
            borderRadius: "50%",
            width: "48px",
            height: "48px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.5rem",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: "var(--text-primary)",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = "var(--bg-secondary)";
            e.currentTarget.style.transform = "scale(1.05)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = "var(--bg-card)";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          ←
        </button>

        <h2
          style={{
            fontSize: "clamp(1.5rem, 4vw, 2rem)",
            fontWeight: "700",
            color: isCurrentMonth
              ? "var(--accent-primary)"
              : "var(--text-primary)",
            textAlign: "center",
            margin: 0,
          }}
        >
          {currentDate.toLocaleDateString("en", {
            month: "long",
            year: "numeric",
          })}
        </h2>

        <button
          onClick={() => navigateMonth("next")}
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-primary)",
            borderRadius: "50%",
            width: "48px",
            height: "48px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.5rem",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: "var(--text-primary)",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = "var(--bg-secondary)";
            e.currentTarget.style.transform = "scale(1.05)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = "var(--bg-card)";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          →
        </button>
      </div>

      {/* Month Items Summary */}
      {monthItems.length > 0 && (
        <div
          style={{
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-primary)",
            borderRadius: "1rem",
            padding: "1rem",
            marginBottom: "2rem",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: "1.125rem",
              fontWeight: "600",
              color: "var(--text-primary)",
              marginBottom: "0.5rem",
            }}
          >
            📅 {monthItems.length} {monthItems.length === 1 ? "item" : "items"}{" "}
            due this month
          </div>
        </div>
      )}

      {/* Single Month Box */}
      <div
        className="month-box"
        style={{
          background: "var(--bg-card)",
          border: isCurrentMonth
            ? "2px solid var(--accent-primary)"
            : "1px solid var(--border-primary)",
          borderRadius: "1rem",
          padding: "1.5rem",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        {/* Calendar Grid Container */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: "0.5rem",
          }}
        >
          {/* Days of Week Header */}
          {[
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
          ].map((day, i) => (
            <div
              key={i}
              style={{
                textAlign: "center",
                fontSize: "0.875rem",
                fontWeight: "600",
                color: "var(--text-secondary)",
                padding: "0.75rem 0.5rem",
                borderBottom: "1px solid var(--border-primary)",
              }}
            >
              {day.slice(0, 3)} {/* Show first 3 letters */}
            </div>
          ))}

          {/* Empty cells for first week offset */}
          {Array.from(
            {
              length: new Date(
                currentDate.getFullYear(),
                currentDate.getMonth(),
                1
              ).getDay(),
            },
            (_, i) => (
              <div key={`empty-${i}`} style={{ minHeight: "60px" }} />
            )
          )}

          {/* Days with items */}
          {monthDays.map(({ date, items: dayItems }) => {
            const isToday = date.toDateString() === today.toDateString();
            const hasItems = dayItems.length > 0;

            return (
              <div
                key={date.toISOString()}
                style={{
                  textAlign: "center",
                  padding: "0.75rem 0.5rem",
                  fontSize: "0.875rem",
                  fontWeight: isToday ? "700" : hasItems ? "600" : "400",
                  background: hasItems
                    ? "var(--accent-primary)"
                    : "transparent",
                  color: hasItems
                    ? "white"
                    : isToday
                    ? "var(--accent-primary)"
                    : "var(--text-primary)",
                  borderRadius: "0.5rem",
                  position: "relative",
                  cursor: hasItems ? "pointer" : "default",
                  border: isToday
                    ? "2px solid var(--accent-primary)"
                    : "1px solid transparent",
                  minHeight: "60px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  transition: "all 0.2s ease",
                }}
                onClick={() => {
                  if (dayItems.length > 0 && onItemClick) {
                    onItemClick(dayItems[0]);
                  }
                }}
                onMouseOver={(e) => {
                  if (hasItems) {
                    e.currentTarget.style.transform = "scale(1.05)";
                    e.currentTarget.style.boxShadow = "var(--shadow-md)";
                  }
                }}
                onMouseOut={(e) => {
                  if (hasItems) {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.boxShadow = "none";
                  }
                }}
              >
                <div style={{ fontWeight: "600" }}>{date.getDate()}</div>
                {dayItems.length > 0 && (
                  <div
                    style={{
                      fontSize: "0.7rem",
                      marginTop: "0.25rem",
                      opacity: 0.9,
                    }}
                  >
                    {dayItems.length} item{dayItems.length !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            );
          })}
        </div>{" "}
        {/* Close calendar grid */}
      </div>

      {/* Month Items List */}
      {monthItems.length > 0 && (
        <div style={{ marginTop: "2rem" }}>
          <h4
            style={{
              fontSize: "1.125rem",
              fontWeight: "600",
              color: "var(--text-primary)",
              marginBottom: "1rem",
              textAlign: "center",
            }}
          >
            📋 Items Due This Month
          </h4>
          <div
            style={{
              display: "grid",
              gap: "0.75rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            }}
          >
            {monthItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onItemClick?.(item)}
                style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-primary)",
                  padding: "1rem",
                  borderRadius: "0.75rem",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "var(--bg-elevated)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "var(--shadow-md)";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "var(--bg-secondary)";
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div
                  style={{
                    fontWeight: "600",
                    marginBottom: "0.5rem",
                    color: "var(--text-primary)",
                  }}
                >
                  {item.title}
                </div>
                <div
                  style={{
                    color: "var(--text-secondary)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.875rem",
                  }}
                >
                  <span>{item.course_code}</span>
                  {item.due_at && (
                    <span
                      style={{
                        background: "var(--accent-primary)",
                        color: "white",
                        padding: "0.25rem 0.5rem",
                        borderRadius: "0.25rem",
                        fontSize: "0.75rem",
                        fontWeight: "500",
                      }}
                    >
                      {new Date(item.due_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Layout 4: Kanban Board
export function KanbanLayout({ items, onItemClick }: LayoutProps) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const overdue = items.filter((item) => {
    if (!item.due_at) return false;
    return new Date(item.due_at) < today;
  });

  const dueToday = items.filter((item) => {
    if (!item.due_at) return false;
    const dueDate = new Date(item.due_at);
    return dueDate.toDateString() === today.toDateString();
  });

  const dueTomorrow = items.filter((item) => {
    if (!item.due_at) return false;
    const dueDate = new Date(item.due_at);
    return dueDate.toDateString() === tomorrow.toDateString();
  });

  const upcoming = items.filter((item) => {
    if (!item.due_at) return false;
    const dueDate = new Date(item.due_at);
    return dueDate > tomorrow;
  });

  const noDueDate = items.filter((item) => !item.due_at);

  const Column = ({
    title,
    items: columnItems,
    color,
    icon,
    bgColor,
  }: {
    title: string;
    items: Item[];
    color: string;
    icon: string;
    bgColor?: string;
  }) => (
    <div
      className="kanban-column"
      style={{
        background: "var(--bg-card)",
        borderRadius: "0.5rem",
        border: "1px solid var(--border-primary)",
        minHeight: "500px",
        maxHeight: "70vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Column Header */}
      <div
        style={{
          background: bgColor || "var(--bg-secondary)",
          padding: "1rem",
          borderRadius: "0.5rem 0.5rem 0 0",
          borderBottom: "1px solid var(--border-primary)",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span style={{ fontSize: "1.25rem" }}>{icon}</span>
            <h3
              style={{
                color,
                fontSize: "1rem",
                fontWeight: "600",
                margin: 0,
              }}
            >
              {title}
            </h3>
          </div>
          <span
            style={{
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              padding: "0.25rem 0.5rem",
              borderRadius: "1rem",
              fontSize: "0.75rem",
              fontWeight: "600",
            }}
          >
            {columnItems.length}
          </span>
        </div>
      </div>

      {/* Column Content */}
      <div
        style={{
          padding: "1rem",
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        {columnItems.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--text-tertiary)",
              fontSize: "0.875rem",
              padding: "2rem 0",
            }}
          >
            No items
          </div>
        ) : (
          columnItems.map((item) => (
            <div
              key={item.id}
              className="kanban-card"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-primary)",
                borderRadius: "0.375rem",
                padding: "0.875rem",
                cursor: "pointer",
                transition: "all 0.2s ease",
                boxShadow: "var(--shadow-sm)",
              }}
              onClick={() => onItemClick?.(item)}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "var(--shadow-md)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
              }}
            >
              {/* Item Header */}
              <div style={{ marginBottom: "0.5rem" }}>
                <div
                  style={{
                    fontSize: "0.875rem",
                    fontWeight: "600",
                    color: "var(--text-primary)",
                    lineHeight: "1.3",
                    marginBottom: "0.25rem",
                  }}
                >
                  {item.title.length > 40
                    ? item.title.substring(0, 40) + "..."
                    : item.title}
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                    fontWeight: "500",
                  }}
                >
                  {item.course_code}
                </div>
              </div>

              {/* Item Footer */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.7rem",
                  color: "var(--text-tertiary)",
                }}
              >
                <span
                  style={{
                    background:
                      item.source === "tests"
                        ? "var(--accent-warning)"
                        : "var(--accent-primary)",
                    color: "white",
                    padding: "0.125rem 0.375rem",
                    borderRadius: "0.25rem",
                    fontWeight: "500",
                    textTransform: "capitalize",
                  }}
                >
                  {item.source === "tests" ? "Test" : "Assignment"}
                </span>
                {item.due_at && (
                  <span style={{ fontWeight: "500" }}>
                    {new Date(item.due_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div
      className="kanban-board"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
        gap: "1rem",
        height: "fit-content",
      }}
    >
      <Column
        title="Overdue"
        items={overdue}
        color="var(--accent-danger)"
        icon="🚨"
        bgColor="rgba(239, 68, 68, 0.1)"
      />
      <Column
        title="Due Today"
        items={dueToday}
        color="var(--accent-warning)"
        icon="⏰"
        bgColor="rgba(245, 158, 11, 0.1)"
      />
      <Column
        title="Due Tomorrow"
        items={dueTomorrow}
        color="var(--accent-primary)"
        icon="📅"
        bgColor="rgba(59, 130, 246, 0.1)"
      />
      <Column
        title="Upcoming"
        items={upcoming}
        color="var(--accent-success)"
        icon="📋"
        bgColor="rgba(16, 185, 129, 0.1)"
      />
      <Column
        title="No Due Date"
        items={noDueDate}
        color="var(--text-tertiary)"
        icon="📝"
        bgColor="rgba(148, 163, 184, 0.1)"
      />
    </div>
  );
}
