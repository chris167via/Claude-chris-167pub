import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export type MsTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  account?: { name?: string; email?: string };
};

export type AppSession = {
  ms?: MsTokens;
  oauthState?: string;
};

const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET ?? "dev-only-secret-replace-me-with-32+-chars",
  cookieName: "zi_prospect_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  },
};

export async function getSession() {
  return getIronSession<AppSession>(await cookies(), sessionOptions);
}
