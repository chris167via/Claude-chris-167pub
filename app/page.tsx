"use client";

import { useEffect, useState } from "react";
import type { CompanyHit, ContactHit } from "@/lib/zoominfo";
import type { OutreachKind } from "@/lib/claude";

type MsStatus = {
  connected: boolean;
  dryRun?: boolean;
  account?: { name?: string; email?: string } | null;
};

const KIND_LABEL: Record<OutreachKind, string> = {
  email: "Personalized email",
  linkedin_connection: "LinkedIn connection note",
  linkedin_message: "LinkedIn DM",
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [companies, setCompanies] = useState<CompanyHit[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<CompanyHit | null>(null);
  const [contacts, setContacts] = useState<ContactHit[]>([]);
  const [selectedContact, setSelectedContact] = useState<ContactHit | null>(null);
  const [kind, setKind] = useState<OutreachKind>("email");
  const [draft, setDraft] = useState<{ subject?: string; body: string } | null>(null);
  const [senderName, setSenderName] = useState("");
  const [senderContext, setSenderContext] = useState("");
  const [titlesOverride, setTitlesOverride] = useState("");

  const [loading, setLoading] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: "success" | "error"; msg: string } | null>(null);
  const [ms, setMs] = useState<MsStatus>({ connected: false });

  useEffect(() => {
    void refreshMsStatus();
    const params = new URLSearchParams(window.location.search);
    if (params.get("ms_connected")) {
      setBanner({ kind: "success", msg: "Outlook connected." });
      window.history.replaceState({}, "", "/");
    } else if (params.get("ms_error")) {
      setBanner({ kind: "error", msg: `Outlook sign-in failed: ${params.get("ms_error")}` });
      window.history.replaceState({}, "", "/");
    }
  }, []);

  async function refreshMsStatus() {
    const res = await fetch("/api/auth/microsoft/status");
    if (res.ok) setMs(await res.json());
  }

  async function runSearch() {
    if (!query.trim()) return;
    setLoading("companies");
    setCompanies([]);
    setSelectedCompany(null);
    setContacts([]);
    setSelectedContact(null);
    setDraft(null);
    try {
      const res = await fetch(`/api/companies/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setCompanies(data.companies ?? []);
      if (!data.companies?.length) setBanner({ kind: "error", msg: "No companies matched." });
    } catch (err) {
      setBanner({ kind: "error", msg: (err as Error).message });
    } finally {
      setLoading(null);
    }
  }

  async function pickCompany(c: CompanyHit) {
    setSelectedCompany(c);
    setSelectedContact(null);
    setDraft(null);
    setLoading("contacts");
    setContacts([]);
    try {
      const titles = titlesOverride
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: c.id, titles: titles.length ? titles : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Contact lookup failed");
      setContacts(data.contacts ?? []);
      if (!data.contacts?.length) {
        setBanner({ kind: "error", msg: "No matching decision-makers at this company." });
      }
    } catch (err) {
      setBanner({ kind: "error", msg: (err as Error).message });
    } finally {
      setLoading(null);
    }
  }

  async function pickContact(contact: ContactHit) {
    setSelectedContact(contact);
    setDraft(null);
  }

  async function generate() {
    if (!selectedCompany || !selectedContact || !senderName.trim()) return;
    setLoading("draft");
    setBanner(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          company: selectedCompany,
          contact: selectedContact,
          senderName,
          senderContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setDraft(data.draft);
    } catch (err) {
      setBanner({ kind: "error", msg: (err as Error).message });
    } finally {
      setLoading(null);
    }
  }

  async function sendEmail() {
    if (!draft || !selectedContact?.email || !draft.subject) return;
    setLoading("send");
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: selectedContact.email,
          subject: draft.subject,
          body: draft.body,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Send failed");
      setBanner({ kind: "success", msg: `Email sent to ${selectedContact.email}.` });
    } catch (err) {
      setBanner({ kind: "error", msg: (err as Error).message });
    } finally {
      setLoading(null);
    }
  }

  async function copyAndOpenLinkedIn() {
    if (!draft) return;
    await navigator.clipboard.writeText(draft.body);
    setBanner({
      kind: "success",
      msg: "Copied to clipboard. Paste into LinkedIn — opening profile…",
    });
    if (selectedContact?.linkedinUrl) {
      window.open(selectedContact.linkedinUrl, "_blank", "noopener");
    }
  }

  async function disconnectMs() {
    await fetch("/api/auth/microsoft/status", { method: "DELETE" });
    await refreshMsStatus();
  }

  const canSendEmail = kind === "email" && ms.connected && !!selectedContact?.email;
  const isLinkedIn = kind !== "email";

  return (
    <main>
      <div className="flex-between" style={{ marginBottom: 24 }}>
        <div>
          <h1>Prospecting Tool</h1>
          <p className="subtitle">
            Search a company → pick a finance leader → draft and send personalized outreach.
          </p>
        </div>
        <div>
          {ms.connected ? (
            <div className="row">
              <span className="muted">
                Outlook: <strong>{ms.account?.email ?? "connected"}</strong>
              </span>
              {!ms.dryRun && (
                <button className="secondary" onClick={disconnectMs}>
                  Disconnect
                </button>
              )}
            </div>
          ) : (
            <a href="/api/auth/microsoft">
              <button className="secondary">Connect Outlook</button>
            </a>
          )}
        </div>
      </div>

      {ms.dryRun && (
        <div className="banner" style={{ background: "#fef3c7", color: "#78350f", border: "1px solid #fde68a" }}>
          <strong>Dry-run mode</strong> · ZoomInfo, Outlook send, and (if no <span className="kbd">ANTHROPIC_API_KEY</span>) Claude
          are all mocked. Emails are printed to your dev-server console instead of being sent.
        </div>
      )}

      {banner && (
        <div className={`banner ${banner.kind}`} onClick={() => setBanner(null)}>
          {banner.msg}
        </div>
      )}

      {/* Step 1: Company search */}
      <section className="card">
        <h2>1. Find a company</h2>
        <div className="row">
          <input
            type="text"
            placeholder="Company name (e.g. Stripe)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runSearch()}
          />
          <button onClick={runSearch} disabled={loading === "companies"}>
            {loading === "companies" ? "Searching…" : "Search"}
          </button>
        </div>
        {companies.length > 0 && (
          <div className="list">
            {companies.map((c) => (
              <div
                key={c.id}
                className="list-item"
                style={{
                  borderColor: selectedCompany?.id === c.id ? "#2563eb" : undefined,
                  cursor: "pointer",
                }}
                onClick={() => pickCompany(c)}
              >
                <div>
                  <div>
                    <strong>{c.name}</strong>{" "}
                    {c.website && <span className="muted">· {c.website}</span>}
                  </div>
                  <div className="meta">
                    {[c.industry, c.employeeCount && `${c.employeeCount.toLocaleString()} emp.`, c.revenue, [c.city, c.state, c.country].filter(Boolean).join(", ")]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <button className="secondary">{selectedCompany?.id === c.id ? "Selected" : "Pick"}</button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 2: Pick a contact */}
      {selectedCompany && (
        <section className="card">
          <h2>2. Pick a decision-maker at {selectedCompany.name}</h2>
          <div className="field">
            <label className="label">
              Titles to match{" "}
              <span className="muted">
                (comma-separated, blank = CFO / Controller / VP Finance / Director of Finance)
              </span>
            </label>
            <div className="row">
              <input
                type="text"
                placeholder="CFO, Chief Accounting Officer, Treasurer"
                value={titlesOverride}
                onChange={(e) => setTitlesOverride(e.target.value)}
              />
              <button className="secondary" onClick={() => pickCompany(selectedCompany)}>
                Re-search
              </button>
            </div>
          </div>

          {loading === "contacts" && <p className="muted">Looking up contacts…</p>}
          {contacts.length > 0 && (
            <div className="list">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="list-item"
                  style={{
                    borderColor: selectedContact?.id === c.id ? "#2563eb" : undefined,
                    cursor: "pointer",
                  }}
                  onClick={() => pickContact(c)}
                >
                  <div>
                    <div>
                      <strong>
                        {c.firstName} {c.lastName}
                      </strong>{" "}
                      <span className="muted">· {c.jobTitle}</span>
                    </div>
                    <div className="meta">
                      {[c.email, c.linkedinUrl && "LinkedIn", c.managementLevel]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <button className="secondary">
                    {selectedContact?.id === c.id ? "Selected" : "Pick"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Step 3: Draft outreach */}
      {selectedContact && (
        <section className="card">
          <h2>
            3. Draft outreach to {selectedContact.firstName} {selectedContact.lastName}
          </h2>

          <div className="tabs">
            {(["email", "linkedin_connection", "linkedin_message"] as OutreachKind[]).map((k) => (
              <button
                key={k}
                className={`tab ${kind === k ? "active" : ""}`}
                onClick={() => {
                  setKind(k);
                  setDraft(null);
                }}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <div className="field">
            <label className="label">Your name</label>
            <input
              type="text"
              placeholder="Sam Chen"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="label">
              Your context <span className="muted">(what you do / why you're reaching out)</span>
            </label>
            <textarea
              placeholder="I run BD at Acme — we automate close-to-report workflows for finance teams at 500-5000 employee SaaS companies."
              value={senderContext}
              onChange={(e) => setSenderContext(e.target.value)}
              style={{ minHeight: 80 }}
            />
          </div>

          <button onClick={generate} disabled={loading === "draft" || !senderName.trim()}>
            {loading === "draft" ? "Drafting…" : draft ? "Regenerate" : "Draft outreach"}
          </button>

          {draft && (
            <div style={{ marginTop: 20 }}>
              {draft.subject !== undefined && (
                <div className="field">
                  <label className="label">Subject</label>
                  <input
                    type="text"
                    value={draft.subject}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                  />
                </div>
              )}
              <div className="field">
                <label className="label">
                  Body{" "}
                  {isLinkedIn && (
                    <span className="muted">({draft.body.length} chars{kind === "linkedin_connection" && " / 280 max"})</span>
                  )}
                </label>
                <textarea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
              </div>

              <div className="row" style={{ gap: 12 }}>
                {kind === "email" ? (
                  <>
                    <button onClick={sendEmail} disabled={!canSendEmail || loading === "send"}>
                      {loading === "send" ? "Sending…" : `Send via Outlook${selectedContact.email ? ` → ${selectedContact.email}` : ""}`}
                    </button>
                    {!ms.connected && (
                      <span className="muted">Connect Outlook above to enable sending.</span>
                    )}
                    {ms.connected && !selectedContact.email && (
                      <span className="muted">No email on file for this contact.</span>
                    )}
                  </>
                ) : (
                  <>
                    <button onClick={copyAndOpenLinkedIn}>
                      Copy & open LinkedIn profile
                    </button>
                    {!selectedContact.linkedinUrl && (
                      <span className="muted">
                        No LinkedIn URL on file — text copied, search the contact manually.
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
