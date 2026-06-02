"use client";

import { useEffect, useState, useCallback } from "react";
import { 
  Calendar, 
  BarChart3, 
  RefreshCw, 
  Clock, 
  Database,
  ArrowRight,
  Sparkles
} from "lucide-react";
import { CurrentStatus } from "@/components/CurrentStatus";
import { TaskLogger } from "@/components/TaskLogger";
import { WeeklyGrid } from "@/components/WeeklyGrid";
import { ReportingSection } from "@/components/ReportingSection";
import { CurrentContext, BlockWithRel, DBTaskLog, ReportSummary } from "@/lib/utils/data";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "reporting">("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Data states
  const [context, setContext] = useState<CurrentContext | null>(null);
  const [blocks, setBlocks] = useState<BlockWithRel[]>([]);
  const [logs, setLogs] = useState<{ log: DBTaskLog; block?: any }[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) {
        throw new Error("Failed to retrieve dashboard details");
      }
      const data = await res.json();
      setContext(data.context);
      setBlocks(data.blocks);
      setLogs(data.logs);
      setReport(data.report);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError("Unable to connect to Supabase. Ensure your environment keys are set up.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Handler to refresh dashboard data after logging a task
  const handleLogSuccess = () => {
    fetchDashboardData();
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "100vh", gap: "1rem" }}>
        <RefreshCw className="spinner" size={36} color="var(--primary)" />
        <p style={{ color: "var(--text-muted)", fontSize: "1.1rem" }}>Synthesizing Lionel dimensions...</p>
      </div>
    );
  }

  return (
    <main className="dashboard-container">
      {/* Header */}
      <header className="header-section">
        <div className="title-group">
          <h1>
            <Sparkles size={28} color="var(--primary)" style={{ animation: "pulse 2s infinite" }} />
            Intertemporal Scheduling
          </h1>
          <p>Task logging and capacity analytics for the 14 Lionels</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button 
            onClick={fetchDashboardData}
            className="tab-button"
            style={{ padding: "0.75rem", borderRadius: "10px" }}
            title="Reload System Data"
          >
            <RefreshCw size={16} />
          </button>
          
          <nav className="nav-tabs">
            <button 
              className={`tab-button ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <Calendar size={18} />
              Dashboard
            </button>
            <button 
              className={`tab-button ${activeTab === "reporting" ? "active" : ""}`}
              onClick={() => setActiveTab("reporting")}
            >
              <BarChart3 size={18} />
              Analytics
            </button>
          </nav>
        </div>
      </header>

      {/* Error state */}
      {error && (
        <div 
          style={{ 
            background: "rgba(239, 68, 68, 0.08)", 
            border: "1px solid rgba(239, 68, 68, 0.2)", 
            borderRadius: "14px", 
            padding: "1.25rem", 
            color: "var(--danger)",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem"
          }}
        >
          <Database size={20} />
          <div>
            <strong>Configuration Warning:</strong> {error}
          </div>
        </div>
      )}

      {/* Tab Contents */}
      {activeTab === "dashboard" && context && (
        <div className="dashboard-grid">
          {/* Status Column */}
          <CurrentStatus ctx={context} />

          {/* Action Column */}
          <TaskLogger ctx={context} onLogSuccess={handleLogSuccess} />

          {/* Calendar Row */}
          <WeeklyGrid 
            blocks={blocks} 
            logs={logs} 
            currentBlockKey={context.block.key}
            onCellClick={(key) => {
              console.log("Selected block cell:", key);
            }}
          />

          {/* Recent Logs List */}
          <div className="glass-card full-width">
            <h2 className="card-title">
              <Clock size={24} color="var(--primary)" />
              Recent Task History
            </h2>
            {logs.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontStyle: "italic", textAlign: "center", padding: "2rem 0" }}>
                No tasks logged this week yet. Use the logger or ping your AI agent to get started!
              </p>
            ) : (
              <div className="log-history-list">
                {logs.map((item) => (
                  <div key={item.log.id} className="log-history-item">
                    <div className="log-item-header">
                      <span style={{ fontWeight: 600, color: "var(--primary)" }}>
                        {item.block?.title || item.log.block_key}
                      </span>
                      <span>{item.log.logged_at ? new Date(item.log.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}</span>
                    </div>
                    <div className="log-item-desc">
                      {item.log.task_name}
                      <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginLeft: "0.5rem" }}>
                        ({item.log.duration_minutes} min)
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.25rem" }}>
                      <span className="log-item-source">via {item.log.source}</span>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-dark)" }}>
                        {item.log.shift_status === "active" ? "" : `logged during ${item.log.shift_status}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "reporting" && report && (
        <ReportingSection report={report} />
      )}
    </main>
  );
}
