import { createSign } from "node:crypto";
import { isDryRun } from "./dry-run";
import {
  fixtureSearchCompanies,
  fixtureSearchContacts,
  fixtureEnrichCompany,
} from "./fixtures";

const BASE_URL = "https://api.zoominfo.com";

let cachedToken: { jwt: string; expiresAt: number } | null = null;

/**
 * ZoomInfo PKI authentication. Tokens last 60 minutes; we refresh at 55.
 * Docs: https://api-docs.zoominfo.com/#authentication
 */
async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.jwt;
  }

  const username = required("ZOOMINFO_USERNAME");
  const clientId = required("ZOOMINFO_CLIENT_ID");
  const privateKey = required("ZOOMINFO_PRIVATE_KEY").replace(/\\n/g, "\n");

  const header = b64url(JSON.stringify({ typ: "JWT", alg: "RS256" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(
    JSON.stringify({
      iss: clientId,
      sub: username,
      aud: "enterprise_api",
      iat: now,
      exp: now + 300,
    }),
  );
  const sig = createSign("RSA-SHA256")
    .update(`${header}.${payload}`)
    .sign(privateKey)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const res = await fetch(`${BASE_URL}/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      clientId,
      privateKey: `${header}.${payload}.${sig}`,
    }),
  });
  if (!res.ok) {
    throw new Error(`ZoomInfo auth failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { jwt: string };
  cachedToken = { jwt: data.jwt, expiresAt: Date.now() + 55 * 60_000 };
  return data.jwt;
}

async function zi<T>(path: string, body: unknown): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`ZoomInfo ${path} failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as T;
}

export type CompanyHit = {
  id: number;
  name: string;
  website?: string;
  industry?: string;
  employeeCount?: number;
  revenue?: string;
  city?: string;
  state?: string;
  country?: string;
};

export async function searchCompanies(query: string): Promise<CompanyHit[]> {
  if (isDryRun()) return fixtureSearchCompanies(query);
  const data = await zi<{ data?: CompanyHit[] }>("/search/company", {
    companyName: query,
    rpp: 10,
    page: 1,
  });
  return data.data ?? [];
}

export type ContactHit = {
  id: number;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  managementLevel?: string;
  jobFunction?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  companyName?: string;
};

/**
 * Pull decision-makers at a company. Defaults to finance leadership
 * (CFO, controller, VP finance, finance directors) but callers can override.
 */
export async function searchContacts(opts: {
  companyId: number;
  titles?: string[];
  managementLevels?: string[];
}): Promise<ContactHit[]> {
  if (isDryRun()) return fixtureSearchContacts(opts.companyId, opts.titles);
  const data = await zi<{ data?: ContactHit[] }>("/search/contact", {
    companyId: opts.companyId,
    jobTitle: (opts.titles ?? [
      "CFO",
      "Chief Financial Officer",
      "Controller",
      "VP Finance",
      "Director of Finance",
      "Head of Finance",
    ]).join(","),
    managementLevel: (opts.managementLevels ?? ["C_Level", "VP_Level", "Director"]).join(","),
    requiredFields: "email",
    rpp: 25,
    page: 1,
  });
  return data.data ?? [];
}

export type CompanyEnrichment = {
  description?: string;
  industry?: string;
  revenue?: string;
  employeeCount?: number;
  recentNews?: Array<{ title: string; date?: string; url?: string }>;
  scoops?: Array<{ topic?: string; description?: string; date?: string }>;
};

export async function enrichCompanyContext(companyId: number): Promise<CompanyEnrichment> {
  if (isDryRun()) return fixtureEnrichCompany(companyId);
  const [company, news, scoops] = await Promise.allSettled([
    zi<{ data?: Array<{ result?: any }> }>("/enrich/company", {
      matchCompanyInput: [{ companyId }],
      outputFields: ["companyDescription", "industry", "revenue", "employeeCount"],
    }),
    zi<{ data?: any[] }>("/enrich/news", { companyId, limit: 5 }),
    zi<{ data?: any[] }>("/enrich/scoops", { companyId, limit: 5 }),
  ]);

  const c = company.status === "fulfilled" ? company.value.data?.[0]?.result : undefined;
  return {
    description: c?.companyDescription,
    industry: c?.industry,
    revenue: c?.revenue,
    employeeCount: c?.employeeCount,
    recentNews:
      news.status === "fulfilled"
        ? (news.value.data ?? []).map((n: any) => ({
            title: n.title ?? n.headline,
            date: n.publishedDate ?? n.date,
            url: n.url,
          }))
        : [],
    scoops:
      scoops.status === "fulfilled"
        ? (scoops.value.data ?? []).map((s: any) => ({
            topic: s.topic ?? s.scoopType,
            description: s.description ?? s.summary,
            date: s.publishedDate ?? s.date,
          }))
        : [],
  };
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name}`);
  return v;
}

function b64url(s: string): string {
  return Buffer.from(s)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}
