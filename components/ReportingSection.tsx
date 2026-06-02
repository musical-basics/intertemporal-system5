import { BarChart3, Clock, AlertTriangle, Battery, ShieldAlert } from "lucide-react";
import { ReportSummary, BlockReport } from "@/lib/utils/data";
import { humanDuration } from "@/lib/utils/time";

interface ReportingSectionProps {
  report: ReportSummary;
}

export function ReportingSection({ report }: { report: ReportSummary }) {
  const { totals, blocks, busiest, freest } = report;

  // Convert minutes to a readable format
  const formatTrackedHours = (minutes: number) => {
    const hours = (minutes / 60).toFixed(1);
    return `${hours} hrs`;
  };

  // Helper to determine status color and text for capacity load ratios
  const getCapacityMeta = (ratio: number) => {
    if (ratio >= 1.0) {
      return { 
        color: "var(--danger)", 
        text: "Over Capacity", 
        barColor: "linear-gradient(90deg, var(--danger) 0%, #ff6b6b 100%)",
        icon: ShieldAlert 
      };
    } else if (ratio >= 0.7) {
      return { 
        color: "var(--warning)", 
        text: "Swamped", 
        barColor: "linear-gradient(90deg, var(--warning) 0%, #fbbf24 100%)",
        icon: AlertTriangle 
      };
    } else if (ratio > 0) {
      return { 
        color: "var(--success)", 
        text: "Productive", 
        barColor: "linear-gradient(90deg, var(--success) 0%, #34d399 100%)",
        icon: Battery 
      };
    } else {
      return { 
        color: "var(--text-dark)", 
        text: "Inactive / Idle", 
        barColor: "rgba(255, 255, 255, 0.08)",
        icon: Clock 
      };
    }
  };

  // Sort blocks to show the most "swamped" or productive ones first
  const sortedBlocks = [...blocks].sort((a, b) => b.loadRatio - a.loadRatio);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      {/* Overview Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Total Logs</div>
          <div className="stat-value">{totals.activityCount}</div>
          <div className="stat-subtext">activities logged</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Tracked Time</div>
          <div className="stat-value">{formatTrackedHours(totals.trackedMinutes)}</div>
          <div className="stat-subtext">total logged duration</div>
        </div>

        <div className="stat-card" style={{ borderLeft: "3px solid var(--danger)" }}>
          <div className="stat-label" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.25rem" }}>
            <ShieldAlert size={14} color="var(--danger)" />
            Busiest Block
          </div>
          <div className="stat-value" style={{ fontSize: "1.4rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {busiest && busiest.loadRatio > 0 ? busiest.title.split(" ")[0] + " " + busiest.title.split(" ")[1] : "None yet"}
          </div>
          <div className="stat-subtext" style={{ color: "var(--danger)" }}>
            {busiest && busiest.loadRatio > 0 
              ? `${(busiest.loadRatio * 100).toFixed(0)}% Load Ratio (${busiest.nickname || "Active"})` 
              : "No logs recorded"}
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: "3px solid var(--success)" }}>
          <div className="stat-label" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.25rem" }}>
            <Battery size={14} color="var(--success)" />
            Freest Block
          </div>
          <div className="stat-value" style={{ fontSize: "1.4rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {freest ? freest.title.split(" ")[0] + " " + freest.title.split(" ")[1] : "None yet"}
          </div>
          <div className="stat-subtext" style={{ color: "var(--success)" }}>
            {freest ? `${(freest.loadRatio * 100).toFixed(0)}% Load Ratio (${freest.nickname || "Freest"})` : "No blocks seeded"}
          </div>
        </div>
      </div>

      {/* Main Reports Panel */}
      <div className="glass-card full-width">
        <h2 className="card-title">
          <BarChart3 size={24} color="var(--primary)" />
          Intertemporal Capacity & Swamped Index
        </h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "2rem" }}>
          Load Ratio measures total committed minutes (recurring duties) + logged minutes against the 8-hour shift window (480 minutes).
        </p>

        <div className="chart-container">
          {sortedBlocks.map((b) => {
            const ratioPercentage = Math.min(100, Math.round(b.loadRatio * 100));
            const meta = getCapacityMeta(b.loadRatio);
            const totalMinutes = b.committedMinutes + b.trackedMinutes;

            return (
              <div key={b.key} className="chart-bar-row">
                {/* Lionel Block Label */}
                <div className="chart-label-col">
                  <span style={{ color: "#fff" }}>{b.label}</span>
                  {b.nickname && (
                    <span 
                      style={{ 
                        display: "block", 
                        fontSize: "0.75rem", 
                        color: b.period === "morning" ? "var(--morning)" : "var(--evening)", 
                        fontWeight: 400 
                      }}
                    >
                      {b.nickname}
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="chart-progress-wrapper">
                  <div
                    className="chart-progress-fill"
                    style={{
                      width: `${ratioPercentage || 2}%`, // Give min width to see tiny percentages
                      background: meta.barColor,
                    }}
                  >
                    {ratioPercentage > 15 && (
                      <span className="chart-progress-text">{ratioPercentage}%</span>
                    )}
                  </div>
                </div>

                {/* Status and Time metrics */}
                <div className="chart-value-col">
                  <div style={{ color: meta.color, fontSize: "0.85rem", fontWeight: 700 }}>
                    {meta.text}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {totalMinutes} / 480 min
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
