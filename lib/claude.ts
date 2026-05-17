import Anthropic from "@anthropic-ai/sdk";
import type { ContactHit, CompanyEnrichment, CompanyHit } from "./zoominfo";

const MODEL = "claude-sonnet-4-6";

let cachedClient: Anthropic | null = null;
function getClient(): Anthropic {
  if (!cachedClient) cachedClient = new Anthropic();
  return cachedClient;
}

export type OutreachKind = "email" | "linkedin_connection" | "linkedin_message";

export type DraftResult = {
  subject?: string;
  body: string;
};

const SYSTEM_PROMPT = `You are an expert B2B SDR writing outreach to finance leaders (CFOs, controllers, VPs of finance).

Hard rules:
- Write like a thoughtful peer, not a marketer. No buzzwords ("synergy", "leverage", "revolutionize", "best-in-class", "game-changing").
- Open with a specific, real reference to the company or person from the provided context. Never fabricate facts — if context is thin, keep the opener generic but honest.
- One clear ask. No multiple CTAs.
- No emojis. No exclamation points beyond one optional sign-off.
- Avoid "I hope this email finds you well", "Just wanted to reach out", "circling back".

Format depends on the type requested:
- email: subject line + 80-130 word body. Sign with {{sender_name}}.
- linkedin_connection: under 280 characters. No subject line. Casual, one sentence of relevance + one sentence ask.
- linkedin_message: 60-100 word DM. No subject line. Assume connection already accepted.

Return ONLY a JSON object: {"subject": "...", "body": "..."}  (omit "subject" for LinkedIn types).`;

export async function generateOutreach(opts: {
  kind: OutreachKind;
  company: CompanyHit;
  contact: ContactHit;
  enrichment: CompanyEnrichment;
  senderName: string;
  senderContext?: string;
}): Promise<DraftResult> {
  const { kind, company, contact, enrichment, senderName, senderContext } = opts;

  if (!process.env.ANTHROPIC_API_KEY) {
    return mockDraft({ kind, company, contact, enrichment, senderName });
  }

  const userPrompt = [
    `Outreach type: ${kind}`,
    `Sender name: ${senderName}`,
    senderContext ? `Sender / product context: ${senderContext}` : null,
    "",
    "Recipient:",
    `- ${contact.firstName ?? ""} ${contact.lastName ?? ""}, ${contact.jobTitle ?? "unknown title"}`,
    contact.managementLevel ? `- Level: ${contact.managementLevel}` : null,
    "",
    "Company:",
    `- ${company.name}${company.website ? ` (${company.website})` : ""}`,
    enrichment.industry ? `- Industry: ${enrichment.industry}` : null,
    enrichment.revenue ? `- Revenue: ${enrichment.revenue}` : null,
    enrichment.employeeCount ? `- Employees: ${enrichment.employeeCount}` : null,
    enrichment.description ? `- About: ${enrichment.description}` : null,
    "",
    enrichment.recentNews?.length
      ? `Recent news:\n${enrichment.recentNews.map((n) => `- ${n.title}${n.date ? ` (${n.date})` : ""}`).join("\n")}`
      : null,
    enrichment.scoops?.length
      ? `Sales scoops (internal signals):\n${enrichment.scoops.map((s) => `- ${s.topic ?? ""}: ${s.description ?? ""}`).join("\n")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const msg = await getClient().messages.create({
    model: MODEL,
    max_tokens: 800,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  return parseDraft(text, kind);
}

function mockDraft(opts: {
  kind: OutreachKind;
  company: CompanyHit;
  contact: ContactHit;
  enrichment: CompanyEnrichment;
  senderName: string;
}): DraftResult {
  const { kind, company, contact, enrichment, senderName } = opts;
  const firstName = contact.firstName ?? "there";
  const hook =
    enrichment.recentNews?.[0]?.title ??
    enrichment.scoops?.[0]?.description ??
    `the work ${company.name} is doing`;

  if (kind === "linkedin_connection") {
    const note = `Hi ${firstName} — saw the ${hook}. I work with finance leaders at companies your size on close automation; would love to connect.`;
    return { body: note.slice(0, 280) };
  }

  if (kind === "linkedin_message") {
    return {
      body: `Hi ${firstName} — thanks for connecting. The reason I reached out: ${hook}. I help finance teams cut 3-5 days off their monthly close. Worth a quick 15-min next week to see if there's any overlap?\n\n${senderName}`,
    };
  }

  return {
    subject: `${company.name} — quick question`,
    body: `Hi ${firstName},\n\nSaw the news on ${hook} — congrats. As ${contact.jobTitle ?? "a finance leader"} at ${company.name}, I imagine close timelines and reporting cadence are top of mind right now.\n\nI work with CFOs at companies your size on shrinking the close from 8-10 days to 3-4. Would a 15-min look next week be useful, or should I send a one-pager first?\n\nThanks,\n${senderName}\n\n--- [mock draft generated in dry-run mode — set ANTHROPIC_API_KEY to use Claude] ---`,
  };
}

function parseDraft(text: string, kind: OutreachKind): DraftResult {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as { subject?: string; body?: string };
      if (parsed.body) {
        return {
          subject: kind === "email" ? parsed.subject : undefined,
          body: parsed.body.trim(),
        };
      }
    } catch {
      // fall through to plain-text handling
    }
  }
  return { body: text.trim() };
}
