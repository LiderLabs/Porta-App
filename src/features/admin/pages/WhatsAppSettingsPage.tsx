import { useEffect, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
// @ts-ignore
import { api } from "../../../../convex/_generated/api";

type Connection = {
  connected: boolean;
  phoneNumberId?: string;
  templateName?: string;
  languageCode?: string;
  defaultCountryCode?: string;
};

export function WhatsAppSettingsPage() {
  const connection = useQuery(api.whatsapp.getConnection) as Connection | undefined;
  const saveConnection = useAction(api.whatsapp.saveConnection);
  const disconnect = useMutation(api.whatsapp.disconnect);
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [templateName, setTemplateName] = useState("porta_appointment_alert");
  const [languageCode, setLanguageCode] = useState("en_US");
  const [defaultCountryCode, setDefaultCountryCode] = useState("233");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!connection?.connected) return;
    setPhoneNumberId(connection.phoneNumberId ?? "");
    setTemplateName(connection.templateName ?? "porta_appointment_alert");
    setLanguageCode(connection.languageCode ?? "en_US");
    setDefaultCountryCode(connection.defaultCountryCode ?? "233");
  }, [connection]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await saveConnection({ phoneNumberId, accessToken, templateName, languageCode, defaultCountryCode });
      setAccessToken("");
      setNotice("WhatsApp connection saved. The access token is encrypted and cannot be viewed here.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the WhatsApp connection.");
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm("Disconnect this organization's WhatsApp number? Existing conversations will remain available.")) return;
    setError("");
    setNotice("");
    try {
      await disconnect({});
      setPhoneNumberId("");
      setAccessToken("");
      setNotice("WhatsApp has been disconnected. Conversation history was kept.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not disconnect WhatsApp.");
    }
  };

  const convexUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined) ?? "";
  const callbackUrl = convexUrl
    ? convexUrl.replace(/\.convex\.cloud$/, ".convex.site").replace(/\/$/, "") + "/whatsapp-webhook"
    : "Use your deployment's .convex.site URL ending in /whatsapp-webhook";
  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid var(--border)",
    background: "var(--bg,#0d1117)",
    color: "var(--text,#e6edf3)",
    font: "inherit",
    fontSize: 13,
  };
  const labelStyle: React.CSSProperties = { display: "grid", gap: 6, color: "var(--text,#e6edf3)", fontSize: 13, fontWeight: 600 };

  return (
    <main style={{ maxWidth: 820, padding: "28px 24px 48px", color: "var(--text,#e6edf3)", fontFamily: "inherit" }}>
      <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>WhatsApp connection</h1>
      <p style={{ color: "var(--muted,#8b949e)", fontSize: 13, lineHeight: 1.6, margin: "0 0 22px" }}>
        Connect this organization’s WhatsApp Business number. When a booker opts in on the public booking form, Porta sends the approved appointment template after approval. Their replies appear in the Messages inbox.
      </p>

      <section style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 18, background: "var(--surface,#161b22)", marginBottom: 18 }}>
        <div style={{ fontWeight: 700, marginBottom: 7 }}>
          Status: {connection?.connected ? "Credentials saved (not verified with Meta)" : "Not configured"}
        </div>
        {connection?.connected && (
          <div style={{ color: "var(--muted,#8b949e)", fontSize: 12 }}>
            Phone number ID: {connection.phoneNumberId}
          </div>
        )}
      </section>

      <form onSubmit={submit} style={{ display: "grid", gap: 14, border: "1px solid var(--border)", borderRadius: 12, padding: 18, background: "var(--surface,#161b22)" }}>
        <label style={labelStyle}>
          Meta phone number ID
          <input required inputMode="numeric" autoComplete="off" style={fieldStyle} value={phoneNumberId} onChange={(event) => setPhoneNumberId(event.target.value)} />
        </label>
        <label style={labelStyle}>
          WhatsApp access token
          <input required type="password" autoComplete="new-password" style={fieldStyle} value={accessToken} onChange={(event) => setAccessToken(event.target.value)} placeholder={connection?.connected ? "Enter a new token to replace the saved one" : "Paste the token from Meta"} />
          <span style={{ color: "var(--muted,#8b949e)", fontSize: 11, fontWeight: 400 }}>Saved encrypted. It is never returned to the browser after saving.</span>
        </label>
        <label style={labelStyle}>
          Approved appointment template name
          <input required autoComplete="off" style={fieldStyle} value={templateName} onChange={(event) => setTemplateName(event.target.value)} />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
          <label style={labelStyle}>
            Template language
            <input required style={fieldStyle} value={languageCode} onChange={(event) => setLanguageCode(event.target.value)} placeholder="en_US" />
          </label>
          <label style={labelStyle}>
            Default phone country code
            <input required inputMode="numeric" style={fieldStyle} value={defaultCountryCode} onChange={(event) => setDefaultCountryCode(event.target.value.replace(/\D/g, ""))} placeholder="233" />
          </label>
        </div>
        <div style={{ color: "var(--muted,#8b949e)", fontSize: 12, lineHeight: 1.65 }}>
          Create an approved transactional template with six body placeholders, in this order:
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 12, borderRadius: 8, background: "var(--bg,#0d1117)", color: "var(--text,#e6edf3)", fontSize: 12, margin: "8px 0 0" }}>
            Hi {"{{1}}"}, {"{{2}}"} Visitor: {"{{3}}"} Organization: {"{{4}}"} Date/time: {"{{5}}"} Purpose: {"{{6}}"}.
          </pre>
          Porta fills the recipient, event, visitor, organization, date/time, and purpose fields for opted-in public bookings after approval. The approved WhatsApp wording is fixed.
        </div>
        {error && <div role="alert" style={{ color: "#ff7b72", fontSize: 13 }}>{error}</div>}
        {notice && <div role="status" style={{ color: "#3fb950", fontSize: 13 }}>{notice}</div>}
        <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
          <button type="submit" disabled={saving} style={{ padding: "10px 16px", border: 0, borderRadius: 8, background: "#25d366", color: "#fff", fontWeight: 700, cursor: saving ? "wait" : "pointer" }}>
            {saving ? "Saving..." : "Save WhatsApp connection"}
          </button>
          {connection?.connected && (
            <button type="button" onClick={() => void handleDisconnect()} style={{ padding: "10px 16px", border: "1px solid var(--border)", borderRadius: 8, background: "transparent", color: "var(--text,#e6edf3)", fontWeight: 600, cursor: "pointer" }}>
              Disconnect
            </button>
          )}
        </div>
      </form>

      <section style={{ marginTop: 18, border: "1px solid var(--border)", borderRadius: 12, padding: 18, background: "var(--surface,#161b22)" }}>
        <h2 style={{ fontSize: 15, margin: "0 0 8px" }}>Meta webhook setup</h2>
        <p style={{ color: "var(--muted,#8b949e)", fontSize: 12, lineHeight: 1.6, margin: "0 0 8px" }}>
          In Meta Developer settings, use this callback URL and subscribe to the <code>messages</code> webhook field. All connected organizations must use the same Meta app so replies can be verified and routed securely.
        </p>
        <code style={{ display: "block", overflowWrap: "anywhere", color: "var(--text,#e6edf3)", fontSize: 12 }}>{callbackUrl}</code>
        <p style={{ color: "var(--muted,#8b949e)", fontSize: 12, lineHeight: 1.6, margin: "12px 0 0" }}>
          Set <code>WHATSAPP_APP_SECRET</code>, <code>WHATSAPP_VERIFY_TOKEN</code>, and a locally generated <code>WHATSAPP_ENCRYPTION_KEY</code> in Convex environment variables. Never put these secrets in source control or chat.
        </p>
      </section>
    </main>
  );
}
