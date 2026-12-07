import { useEffect, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
// @ts-ignore
import { api } from "../../../convex/_generated/api";
import { MessageCircle, Send } from "lucide-react";

type Conversation = {
  _id: string;
  contactName: string;
  contactPhone: string;
  lastMessage: string;
  lastMessageAt: number;
  windowExpiresAt: number;
  unreadCount: number;
};

export function WhatsAppInbox() {
  const conversations = (useQuery(api.whatsapp.listConversations) ?? []) as Conversation[];
  const sendReply = useAction(api.whatsapp.sendReply);
  const markRead = useMutation(api.whatsapp.markRead);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const bottomRef = useRef<HTMLDivElement>(null);
  const selected = conversations.find((conversation) => conversation._id === selectedId) ?? null;
  const messages = useQuery(
    api.whatsapp.listMessages,
    selected ? { conversationId: selected._id } : "skip"
  ) ?? [];
  const windowOpen = !!selected && selected.windowExpiresAt > now;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectConversation = async (conversation: Conversation) => {
    setSelectedId(conversation._id);
    setDraft("");
    setError("");
    if (conversation.unreadCount > 0) {
      try {
        await markRead({ conversationId: conversation._id });
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Could not mark messages as read.");
      }
    }
  };

  const handleSend = async () => {
    if (!selected || !draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await sendReply({ conversationId: selected._id, message: draft.trim() });
      setDraft("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Message was not sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="wa-inbox">
      <style>{`
        .wa-inbox{display:flex;height:calc(100vh - 110px);min-height:420px;overflow:hidden;border:1px solid var(--border);border-radius:12px;background:var(--surface,#161b22);color:var(--text,#e6edf3);font-family:inherit}
        .wa-list{width:320px;flex-shrink:0;border-right:1px solid var(--border);display:flex;flex-direction:column}
        .wa-list-hd{padding:18px 16px;border-bottom:1px solid var(--border);font-size:16px;font-weight:700}
        .wa-list-items{overflow:auto;flex:1}
        .wa-contact{width:100%;display:flex;gap:11px;align-items:center;padding:13px 15px;border:0;border-bottom:1px solid var(--border);background:transparent;color:inherit;text-align:left;cursor:pointer;font:inherit}
        .wa-contact:hover,.wa-contact--active{background:var(--hov,#21262d)}
        .wa-avatar{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:50%;background:#167d49;color:#fff;font-weight:700}
        .wa-contact-info{min-width:0;flex:1}
        .wa-contact-name{font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .wa-contact-preview{font-size:11px;color:var(--muted,#8b949e);margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .wa-unread{min-width:19px;padding:2px 6px;border-radius:20px;background:#25d366;color:#fff;font-size:10px;font-weight:700;text-align:center}
        .wa-empty{padding:24px 18px;text-align:center;color:var(--muted,#8b949e);font-size:13px;line-height:1.55}
        .wa-chat{flex:1;min-width:0;display:flex;flex-direction:column}
        .wa-chat-hd{padding:13px 18px;border-bottom:1px solid var(--border);font-size:14px;font-weight:700}
        .wa-chat-hd small{display:block;color:var(--muted,#8b949e);font-size:11px;font-weight:400;margin-top:3px}
        .wa-messages{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:9px}
        .wa-bubble-row{display:flex;flex-direction:column}
        .wa-bubble-row--outbound{align-items:flex-end}
        .wa-bubble-row--inbound{align-items:flex-start}
        .wa-bubble{max-width:min(75%,560px);padding:9px 12px;border-radius:13px;background:var(--bg,#0d1117);border:1px solid var(--border);font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
        .wa-bubble--outbound{background:rgba(37,211,102,.14);border-color:rgba(37,211,102,.25)}
        .wa-meta{margin-top:3px;color:var(--muted,#8b949e);font-size:10px}
        .wa-window{padding:9px 14px;border-top:1px solid var(--border);font-size:11px;color:var(--muted,#8b949e)}
        .wa-compose{display:flex;gap:8px;padding:11px 13px;border-top:1px solid var(--border)}
        .wa-compose textarea{flex:1;min-width:0;resize:vertical;min-height:40px;max-height:120px;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:var(--bg,#0d1117);color:inherit;font:inherit;font-size:13px}
        .wa-send{display:flex;align-items:center;justify-content:center;gap:6px;padding:0 14px;border:0;border-radius:8px;background:#25d366;color:#fff;font-weight:700;cursor:pointer}
        .wa-send:disabled{opacity:.45;cursor:not-allowed}
        .wa-error{padding:8px 14px;color:#ff7b72;font-size:12px}
        @media(max-width:700px){.wa-inbox{height:calc(100dvh - 150px);min-height:500px;flex-direction:column}.wa-list{width:100%;height:38%;min-height:170px;border-right:0;border-bottom:1px solid var(--border)}.wa-chat{min-height:0}.wa-bubble{max-width:88%}}
      `}</style>
      <aside className="wa-list">
        <div className="wa-list-hd">WhatsApp messages</div>
        <div className="wa-list-items">
          {conversations.length === 0 ? (
            <div className="wa-empty">
              <MessageCircle size={25} style={{ display: "block", margin: "0 auto 10px", opacity: 0.6 }} />
              New WhatsApp replies will appear here. Send an appointment notification to start a conversation.
            </div>
          ) : conversations.map((conversation) => (
            <button
              type="button"
              key={conversation._id}
              className={`wa-contact${selectedId === conversation._id ? " wa-contact--active" : ""}`}
              onClick={() => void selectConversation(conversation)}
            >
              <span className="wa-avatar">{conversation.contactName?.[0]?.toUpperCase() ?? "?"}</span>
              <span className="wa-contact-info">
                <span className="wa-contact-name">{conversation.contactName || conversation.contactPhone}</span>
                <span className="wa-contact-preview">{conversation.lastMessage || conversation.contactPhone}</span>
              </span>
              {conversation.unreadCount > 0 && <span className="wa-unread">{conversation.unreadCount}</span>}
            </button>
          ))}
        </div>
      </aside>
      <div className="wa-chat">
        {!selected ? (
          <div className="wa-empty" style={{ margin: "auto" }}>
            <MessageCircle size={36} style={{ display: "block", margin: "0 auto 10px", opacity: 0.35 }} />
            Select a WhatsApp conversation
          </div>
        ) : (
          <>
            <header className="wa-chat-hd">
              {selected.contactName || selected.contactPhone}
              <small>{selected.contactPhone}</small>
            </header>
            <div className="wa-messages">
              {messages.map((message: any) => (
                <div key={message._id} className={`wa-bubble-row wa-bubble-row--${message.direction}`}>
                  <div className={`wa-bubble wa-bubble--${message.direction}`}>{message.message}</div>
                  <div className="wa-meta">
                    {message.senderName ? `${message.senderName} · ` : ""}
                    {new Date(message.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                    {message.direction === "outbound" && message.status ? ` · ${message.status}` : ""}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="wa-window">
              {windowOpen
                ? "You can send a normal WhatsApp reply while the 24-hour reply window is open."
                : "The 24-hour reply window is closed. Restart this conversation with an approved template notification."}
            </div>
            {error && <div className="wa-error" role="alert">{error}</div>}
            <div className="wa-compose">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={windowOpen ? `Message ${selected.contactName}...` : "Reply window closed"}
                disabled={!windowOpen || sending}
              />
              <button type="button" className="wa-send" disabled={!windowOpen || !draft.trim() || sending} onClick={() => void handleSend()}>
                <Send size={14} /> {sending ? "Sending" : "Send"}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
