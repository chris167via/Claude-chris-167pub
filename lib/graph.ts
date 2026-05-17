import type { MsTokens } from "./session";

const SCOPES = ["Mail.Send", "User.Read", "offline_access"];

export function buildAuthUrl(state: string): string {
  const tenant = process.env.MS_TENANT_ID ?? "common";
  const params = new URLSearchParams({
    client_id: required("MS_CLIENT_ID"),
    response_type: "code",
    redirect_uri: required("MS_REDIRECT_URI"),
    response_mode: "query",
    scope: SCOPES.join(" "),
    state,
  });
  return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params}`;
}

export async function exchangeCodeForTokens(code: string): Promise<MsTokens> {
  const tenant = process.env.MS_TENANT_ID ?? "common";
  const body = new URLSearchParams({
    client_id: required("MS_CLIENT_ID"),
    client_secret: required("MS_CLIENT_SECRET"),
    redirect_uri: required("MS_REDIRECT_URI"),
    grant_type: "authorization_code",
    code,
    scope: SCOPES.join(" "),
  });
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error(`MS token exchange failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  const tokens: MsTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  // Best-effort lookup of the signed-in user's identity for display.
  try {
    const me = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    if (me.ok) {
      const j = (await me.json()) as { displayName?: string; mail?: string; userPrincipalName?: string };
      tokens.account = { name: j.displayName, email: j.mail ?? j.userPrincipalName };
    }
  } catch {
    // non-fatal; account info is just for display
  }
  return tokens;
}

export async function refreshTokens(tokens: MsTokens): Promise<MsTokens> {
  const tenant = process.env.MS_TENANT_ID ?? "common";
  const body = new URLSearchParams({
    client_id: required("MS_CLIENT_ID"),
    client_secret: required("MS_CLIENT_SECRET"),
    grant_type: "refresh_token",
    refresh_token: tokens.refreshToken,
    scope: SCOPES.join(" "),
  });
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error(`MS refresh failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number };
  return {
    ...tokens,
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? tokens.refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

export async function sendMail(
  tokens: MsTokens,
  opts: { to: string; subject: string; body: string },
): Promise<void> {
  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokens.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        subject: opts.subject,
        body: { contentType: "Text", content: opts.body },
        toRecipients: [{ emailAddress: { address: opts.to } }],
      },
      saveToSentItems: true,
    }),
  });
  if (!res.ok) {
    throw new Error(`sendMail failed: ${res.status} ${await res.text()}`);
  }
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name}`);
  return v;
}
