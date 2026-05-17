import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { exchangeCodeForTokens } from "@/lib/graph";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const session = await getSession();
  const expectedState = session.oauthState;
  session.oauthState = undefined;

  if (error) {
    await session.save();
    return NextResponse.redirect(new URL(`/?ms_error=${encodeURIComponent(error)}`, url));
  }
  if (!code || !state || state !== expectedState) {
    await session.save();
    return NextResponse.redirect(new URL("/?ms_error=invalid_state", url));
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    session.ms = tokens;
    await session.save();
    return NextResponse.redirect(new URL("/?ms_connected=1", url));
  } catch (err) {
    await session.save();
    return NextResponse.redirect(
      new URL(`/?ms_error=${encodeURIComponent((err as Error).message)}`, url),
    );
  }
}
