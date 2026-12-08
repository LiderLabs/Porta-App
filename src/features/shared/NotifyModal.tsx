import { useState } from "react";
import { useAction } from "convex/react";
// @ts-ignore
import { api } from "../../../convex/_generated/api";

export type NotifyTemplate =
  | "approved"
  | "rejected"
  | "rescheduled"
  | "visitor_arrived"
  | "visitor_late"
  | "visitor_noshow"
  | "custom";

export interface NotifyData {
  visitorName: string;
  visitorPhone?: string;
  visitorEmail?: string;
  hostName?: string;
  hostEmail?: string;
  hostPhone?: string;
  hostClerkId?: string;
  scheduledDate?: number;
  purpose?: string;
  room?: string;
  orgName?: string;
  customMessage?: string;
}

interface NotifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: NotifyTemplate;
  data: NotifyData;
  target: "visitor" | "host";
  title?: string;
  onInApp?: (message: string) => void;
}

function buildMessage(template: NotifyTemplate, data: NotifyData) {
  const time = data.scheduledDate
    ? new Date(data.scheduledDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";
  const date = data.scheduledDate
    ? new Date(data.scheduledDate).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })
    : "";
  const orgName = data.orgName ?? "our office";

  switch (template) {
    case "approved":
      return `Hello ${data.visitorName},\n\nYour visit to ${orgName} has been approved.\n\nDate: ${date}\nTime: ${time}${data.hostName ? `\nHost: ${data.hostName}` : ""}${data.room ? `\nRoom: ${data.room}` : ""}\n\nPlease arrive at least 10 minutes early and report to reception.\n\nThank you.`;
    case "rejected":
      return `Hello ${data.visitorName},\n\nWe regret to inform you that your visit request to ${orgName} on ${date} at ${time} could not be approved at this time.\n\nPlease contact us to reschedule or for more information.\n\nThank you for your understanding.`;
    case "rescheduled":
      return `Hello ${data.visitorName},\n\nYour visit to ${orgName} has been rescheduled.\n\nNew date: ${date}\nNew time: ${time}${data.hostName ? `\nHost: ${data.hostName}` : ""}\n\nPlease confirm if this works for you.\n\nThank you.`;
    case "visitor_arrived":
      return `Hi ${data.hostName ?? "there"},\n\n${data.visitorName} has arrived at reception for your ${time} ${data.purpose ? `${data.purpose} ` : ""}meeting.${data.room ? `\n\nRoom: ${data.room}` : ""}\n\nPlease come to reception or send directions.`;
    case "visitor_late":
      return `Hi ${data.hostName ?? "there"},\n\n${data.visitorName} is running late for your ${time} meeting.\n\nPlease advise whether to proceed, reschedule, or cancel.`;
    case "visitor_noshow":
      return `Hi ${data.hostName ?? "there"},\n\n${data.visitorName} did not arrive for your ${time} meeting today.\n\nThe visit has been marked as a no-show. Let us know if you would like to reschedule.`;
    case "custom":
      return data.customMessage ?? "";
    default:
      return "";
  }
}

export function NotifyModal({ isOpen, onClose, template, data, target, title, onInApp }: NotifyModalProps) {
  const [message, setMessage] = useState(() => buildMessage(template, data));
  const [sent, setSent] = useState<Array<"email" | "inapp">>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const sendEmailApi = useAction(api.email.sendNotification);

  if (!isOpen) return null;

  const email = target === "visitor" ? data.visitorEmail : data.hostEmail;
  const recipientName = target === "visitor" ? data.visitorName : data.hostName;
  const subject = `Porta — ${template === "approved" ? "Visit Approved" : template === "rejected" ? "Visit Update" : "Visit Notification"}`;
  const hasInApp = !!onInApp;

  const sendEmail = async () => {
    if (!email || sending) return;
    setSending(true);
    setError("");
    try {
      await sendEmailApi({ to: email, subject, message: message.replace(/\*/g, "") });
      setSent((current) => Array.from(new Set([...current, "email"])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Email was not sent.");
    } finally {
      setSending(false);
    }
  };

  const sendInApp = () => {
    if (!onInApp) return;
    onInApp(message.replace(/\*/g, "").replace(/\n/g, " ").trim());
    setSent((current) => Array.from(new Set([...current, "inapp"])));
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(4px)", display: "flex", alignItems: "center",
        justifyContent: "center", padding: 16,
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%", maxWidth: 480, maxHeight: "90vh", overflow: "auto",
          background: "var(--surface, #21262d)", border: "1px solid var(--border, #30363d)",
          borderRadius: 16, boxShadow: "0 24px 64px rgba(0,0,0,0.4)",
        }}
      >
        <header style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "18px 20px 14px", borderBottom: "1px solid var(--border, #30363d)",
        }}>
          <strong style={{ fontSize: 15, color: "var(--text, #e6edf3)" }}>{title ?? "Send notification"}</strong>
          <button type="button" onClick={onClose} aria-label="Close" style={{
            background: "none", border: 0, cursor: "pointer", color: "var(--muted, #8b949e)",
            fontSize: 18, padding: "2px 6px",
          }}>✕</button>
        </header>

        <div style={{ padding: "14px 20px 0" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
            border: "1px solid var(--border, #30363d)", borderRadius: 10,
            background: "var(--bg, #0d1117)",
          }}>
            <div style={{
              width: 36, height: 36, flex: "0 0 36px", borderRadius: "50%",
              display: "grid", placeItems: "center", background: "rgba(63,185,80,0.12)",
              color: "#3fb950", fontWeight: 700,
            }}>{recipientName?.[0]?.toUpperCase() ?? "?"}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text, #e6edf3)" }}>{recipientName}</div>
              <div style={{
                display: "flex", flexWrap: "wrap", gap: 6, marginTop: 2,
                fontSize: 11, color: "var(--muted, #8b949e)",
              }}>
                {(target === "visitor" ? data.visitorPhone : data.hostPhone) && (
                  <span>Phone: {target === "visitor" ? data.visitorPhone : data.hostPhone}</span>
                )}
                {email && <span>Email: {email}</span>}
                {hasInApp && <span>In-app</span>}
                {!email && !hasInApp && <span style={{ color: "var(--red, #f85149)" }}>No email or in-app contact available</span>}
              </div>
            </div>
          </div>
        </div>

        <div style={{ padding: "14px 20px" }}>
          <label htmlFor="notify-email-message" style={{
            display: "block", marginBottom: 8, color: "var(--muted, #8b949e)",
            fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em",
          }}>Email message</label>
          <textarea
            id="notify-email-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={7}
            style={{
              width: "100%", boxSizing: "border-box", padding: "12px 14px",
              border: "1px solid var(--border, #30363d)", borderRadius: 10,
              background: "var(--bg, #0d1117)", color: "var(--text, #e6edf3)",
              fontFamily: "inherit", fontSize: 13, lineHeight: 1.6, resize: "vertical",
            }}
          />
          <div style={{ marginTop: 6, color: "var(--muted, #8b949e)", fontSize: 11 }}>
            Emails are sent through Porta’s configured Resend account.
          </div>
        </div>

        {error && <div role="alert" style={{ margin: "0 20px 12px", color: "#f85149", fontSize: 12 }}>{error}</div>}
        {sent.length > 0 && <div role="status" style={{
          margin: "0 20px 12px", padding: "10px 14px", borderRadius: 8,
          background: "rgba(63,185,80,0.1)", color: "#3fb950", fontSize: 13, fontWeight: 600,
        }}>Sent via {sent.map((channel) => channel === "inapp" ? "in-app" : channel).join(" and ")}.</div>}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "0 20px 20px" }}>
          {email && <button type="button" onClick={() => void sendEmail()} disabled={sending} style={{
            flex: 1, minWidth: 120, padding: "11px 0", border: 0, borderRadius: 10,
            background: "var(--blue, #58a6ff)", color: "#fff", fontWeight: 700,
            fontSize: 13, cursor: sending ? "wait" : "pointer",
          }}>{sending ? "Sending..." : "Email"}</button>}
          {hasInApp && <button type="button" onClick={sendInApp} style={{
            flex: 1, minWidth: 120, padding: "11px 0", borderRadius: 10,
            border: "1px solid rgba(88,166,255,0.3)", background: "rgba(88,166,255,0.15)",
            color: "var(--blue, #58a6ff)", fontWeight: 700, fontSize: 13, cursor: "pointer",
          }}>In-app</button>}
        </div>
      </div>
    </div>
  );
}
