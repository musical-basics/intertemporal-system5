"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Play } from "lucide-react";
import { CurrentContext } from "@/lib/utils/data";

interface TaskLoggerProps {
  ctx: CurrentContext;
  onLogSuccess?: () => void;
}

export function TaskLogger({ ctx, onLogSuccess }: TaskLoggerProps) {
  const { block } = ctx;
  const [taskName, setTaskName] = useState("");
  const [duration, setDuration] = useState("");
  const [timestamp, setTimestamp] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName || !duration) return;

    setLoading(true);
    setStatus("idle");
    setMessage("");

    try {
      const res = await fetch("/api/agent/log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          task_name: taskName,
          duration_minutes: parseInt(duration, 10),
          timestamp: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString(),
          source: "web",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to log task");
      }

      setStatus("success");
      setMessage(data.message || "Task logged successfully!");
      setTaskName("");
      setDuration("");
      setTimestamp("");

      if (onLogSuccess) {
        onLogSuccess();
      }

      // Hide message after 5 seconds
      setTimeout(() => {
        setStatus("idle");
        setMessage("");
      }, 6000);
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setMessage(err.message || "Failed to log task. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card">
      <h2 className="card-title">
        <CheckCircle2 size={24} color="var(--primary)" />
        Log Activity
      </h2>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="form-group">
          <label className="form-label">What did {block.title} accomplish?</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. Cleared backlogged emails, cleaned the kitchen"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Duration (Minutes)</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g. 15, 60"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              disabled={loading}
              min="1"
              required
            />
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Time (Optional, default Now)</label>
            <input
              type="datetime-local"
              className="form-input"
              value={timestamp}
              onChange={(e) => setTimestamp(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading || !taskName || !duration}
          style={{ marginTop: "0.5rem" }}
        >
          {loading ? (
            <>
              <Loader2 className="spinner" size={18} />
              Logging Activity...
            </>
          ) : (
            <>
              <Play size={16} fill="#fff" />
              Record Task
            </>
          )}
        </button>

        {status === "success" && (
          <div 
            style={{ 
              background: "rgba(16, 185, 129, 0.1)", 
              border: "1px solid rgba(16, 185, 129, 0.2)", 
              borderRadius: "10px", 
              padding: "1rem", 
              color: "var(--success)", 
              fontSize: "0.9rem",
              lineHeight: "1.4"
            }}
          >
            <strong>Narrative logged:</strong>
            <p style={{ marginTop: "0.25rem", fontStyle: "italic", color: "#fff" }}>"{message}"</p>
          </div>
        )}

        {status === "error" && (
          <div 
            style={{ 
              background: "rgba(239, 68, 68, 0.1)", 
              border: "1px solid rgba(239, 68, 68, 0.2)", 
              borderRadius: "10px", 
              padding: "1rem", 
              color: "var(--danger)", 
              fontSize: "0.9rem" 
            }}
          >
            {message}
          </div>
        )}
      </form>
    </div>
  );
}
