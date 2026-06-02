import { Calendar, CheckCircle2, Clock } from "lucide-react";
import { BlockWithRel, DBTaskLog } from "@/lib/utils/data";
import { Period } from "@/lib/utils/time";

interface WeeklyGridProps {
  blocks: BlockWithRel[];
  logs: { log: DBTaskLog }[];
  currentBlockKey?: string;
  onCellClick?: (blockKey: string) => void;
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayShortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyGrid({ blocks, logs, currentBlockKey, onCellClick }: WeeklyGridProps) {
  // Helper to find a block by day number (0-6) and period ('morning' | 'evening')
  const findBlock = (dayIndex: number, period: Period): BlockWithRel | undefined => {
    return blocks.find((b) => b.day_of_week === dayIndex && b.period === period);
  };

  // Helper to count logs for a specific block key
  const countLogs = (blockKey: string): number => {
    return logs.filter((l) => l.log.block_key === blockKey).length;
  };

  const renderBlockCell = (dayIndex: number, period: Period) => {
    const block = findBlock(dayIndex, period);
    if (!block) {
      return (
        <td key={`${period}-${dayIndex}`}>
          <div style={{ color: "var(--text-dark)", fontSize: "0.8rem", padding: "0.5rem" }}>
            Unseeded
          </div>
        </td>
      );
    }

    const logCount = countLogs(block.key);
    const responsibilities = block.responsibilities || [];
    const isCurrent = block.key === currentBlockKey;

    const accentColor = block.accent || (period === "morning" ? "var(--morning)" : "var(--evening)");
    const bgOpacity = isCurrent ? "0.2" : "0.05";
    const borderStyle = isCurrent 
      ? `2px solid ${accentColor}` 
      : `1px solid rgba(255, 255, 255, 0.08)`;

    return (
      <td key={block.key} style={{ padding: "0.5rem" }}>
        <div
          className="block-cell-inner"
          onClick={() => onCellClick && onCellClick(block.key)}
          style={{
            background: `rgba(${period === "morning" ? "255, 158, 0" : "78, 168, 222"}, ${bgOpacity})`,
            border: borderStyle,
            boxShadow: isCurrent ? `0 0 15px rgba(${period === "morning" ? "255, 158, 0" : "78, 168, 222"}, 0.2)` : "none",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="block-cell-title" style={{ color: isCurrent ? "#fff" : "var(--text-muted)", fontWeight: isCurrent ? 700 : 400 }}>
                {period === "morning" ? "Morning" : "Evening"}
              </span>
              {isCurrent && (
                <span 
                  style={{ 
                    width: "6px", 
                    height: "6px", 
                    borderRadius: "50%", 
                    backgroundColor: accentColor,
                    boxShadow: `0 0 8px ${accentColor}`
                  }} 
                />
              )}
            </div>
            <div className="block-cell-name">{block.nickname || block.label.split(" ")[0]}</div>
          </div>

          <div className="block-cell-badge-container">
            {responsibilities.length > 0 && (
              <span className="block-cell-badge resp" title={responsibilities.map(r => r.title).join(", ")}>
                {responsibilities.length} {responsibilities.length === 1 ? "Duty" : "Duties"}
              </span>
            )}
            {logCount > 0 && (
              <span className="block-cell-badge log-count">
                {logCount} {logCount === 1 ? "Log" : "Logs"}
              </span>
            )}
          </div>
        </div>
      </td>
    );
  };

  return (
    <div className="glass-card full-width">
      <h2 className="card-title">
        <Calendar size={24} color="var(--secondary)" />
        The 14 Lionels Schedule Grid
      </h2>

      <div className="calendar-wrapper">
        <table className="calendar-table">
          <thead>
            <tr>
              <th style={{ width: "140px", textAlign: "left" }}>Shift Period</th>
              {days.map((day) => (
                <th key={day}>{day}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Morning Shift */}
            <tr>
              <td className="calendar-row-header" style={{ color: "var(--morning)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Clock size={16} />
                  <span>Morning</span>
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 400 }}>
                  6:00am – 2:00pm
                </div>
              </td>
              {days.map((_, i) => renderBlockCell(i, "morning"))}
            </tr>

            {/* Afternoon Nap */}
            <tr>
              <td className="calendar-row-header" style={{ color: "var(--text-dark)" }}>
                <span>Nap Break</span>
                <div style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 400 }}>
                  2:00pm – 4:00pm
                </div>
              </td>
              <td colSpan={7} style={{ background: "rgba(0,0,0,0.15)", color: "var(--text-dark)", fontStyle: "italic", fontSize: "0.9rem", padding: "0.75rem" }}>
                💤 Recharge Nap Period (Offline — Mapped to Morning Lionel)
              </td>
            </tr>

            {/* Evening Shift */}
            <tr>
              <td className="calendar-row-header" style={{ color: "var(--evening)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Clock size={16} />
                  <span>Evening</span>
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 400 }}>
                  4:00pm – 12:00am
                </div>
              </td>
              {days.map((_, i) => renderBlockCell(i, "evening"))}
            </tr>

            {/* Sleep Period */}
            <tr>
              <td className="calendar-row-header" style={{ color: "var(--text-dark)" }}>
                <span>Night Sleep</span>
                <div style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 400 }}>
                  12:00am – 6:00am
                </div>
              </td>
              <td colSpan={7} style={{ background: "rgba(0,0,0,0.2)", color: "var(--text-dark)", fontStyle: "italic", fontSize: "0.9rem", padding: "0.75rem" }}>
                🌙 Deep Sleep Period (Offline — Mapped to Previous Evening Lionel)
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
