import { Sun, Moon, Calendar, Clock } from "lucide-react";
import { CurrentContext } from "@/lib/utils/data";
import { formatMinute } from "@/lib/utils/time";

export function CurrentStatus({ ctx }: { ctx: CurrentContext }) {
  const { status, asleep, block, activeResponsibilities, nextResponsibility } = ctx;

  const isMorning = block.period === "morning";
  const Icon = asleep ? Clock : isMorning ? Sun : Moon;
  
  // Custom display variables
  let badgeText = "Online";
  let badgeClass = "online";
  
  if (status === "nap") {
    badgeText = "Napping";
    badgeClass = "nap";
  } else if (status === "sleep") {
    badgeText = "Sleeping";
    badgeClass = "sleep";
  }

  // Accent color mapping or default
  const accentColor = block.accent || (isMorning ? "#ff9e00" : "#4ea8de");

  return (
    <div 
      className={`glass-card ${isMorning && !asleep ? "morning-shift" : !asleep ? "evening-shift" : ""}`}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 className="card-title" style={{ margin: 0 }}>
          <Icon style={{ color: asleep ? "#626070" : accentColor }} size={24} />
          Current Status
        </h2>
        <span className={`status-pill ${asleep ? "offline" : "online"}`}>
          <span 
            style={{ 
              width: "8px", 
              height: "8px", 
              borderRadius: "50%", 
              backgroundColor: asleep ? "var(--danger)" : "var(--success)" 
            }} 
          />
          {badgeText}
        </span>
      </div>

      <div className="context-hero">
        <div className="context-nickname">{block.nickname || "The Version"}</div>
        <h3 style={{ color: asleep ? "var(--text-muted)" : "#fff" }}>
          {asleep ? "Lionel is Restive" : block.title}
        </h3>
        <p className="context-time" style={{ marginTop: "0.5rem" }}>
          {isMorning ? "Morning Shift: 6:00am – 2:00pm" : "Evening Shift: 4:00pm – 12:00am"}
        </p>
        {status === "nap" && (
          <p style={{ color: "var(--warning)", fontSize: "0.85rem", marginTop: "0.5rem", fontWeight: 500 }}>
            Currently in Afternoon Nap (2:00pm – 4:00pm). Mapped to Morning Lionel.
          </p>
        )}
        {status === "sleep" && (
          <p style={{ color: "var(--evening)", fontSize: "0.85rem", marginTop: "0.5rem", fontWeight: 500 }}>
            Currently in Nightly Sleep (12:00am – 6:00am). Mapped to yesterday's Evening Lionel.
          </p>
        )}
      </div>

      <div style={{ marginTop: "1.5rem" }}>
        <h4 style={{ color: "#fff", fontSize: "1rem", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Calendar size={16} color="var(--text-muted)" />
          {asleep ? "Shift Obligations" : "Active Shift Responsibilities"}
        </h4>
        
        {block.responsibilities.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", fontStyle: "italic" }}>
            No standard responsibilities set for this block.
          </p>
        ) : (
          <div className="responsibility-list">
            {block.responsibilities.map((resp) => {
              const isActive = activeResponsibilities.some((r) => r.id === resp.id);
              return (
                <div 
                  key={resp.id} 
                  className="responsibility-item"
                  style={isActive ? { borderLeft: `3px solid ${accentColor}`, background: "rgba(255,255,255,0.04)" } : {}}
                >
                  <div>
                    <span className="resp-title">{resp.title}</span>
                    {resp.notes && (
                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>
                        {resp.notes}
                      </p>
                    )}
                  </div>
                  {resp.startMinute !== null && (
                    <span className="resp-time">
                      {formatMinute(resp.startMinute)}
                      {resp.endMinute !== null && `–${formatMinute(resp.endMinute)}`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!asleep && nextResponsibility && (
          <div 
            style={{ 
              marginTop: "1.25rem", 
              padding: "0.75rem 1rem", 
              background: "rgba(138, 92, 245, 0.08)", 
              borderRadius: "8px", 
              border: "1px dashed rgba(138, 92, 245, 0.2)",
              fontSize: "0.85rem"
            }}
          >
            <span style={{ color: "var(--primary)", fontWeight: 600 }}>Up Next: </span>
            <span style={{ color: "#fff" }}>{nextResponsibility.title}</span>
            {nextResponsibility.startMinute !== null && (
              <span style={{ color: "var(--text-muted)" }}> at {formatMinute(nextResponsibility.startMinute)}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
