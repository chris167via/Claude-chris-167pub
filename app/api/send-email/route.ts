import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { refreshTokens, sendMail } from "@/lib/graph";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session.ms) {
    return NextResponse.json({ error: "Not signed in to Outlook" }, { status: 401 });
  }

  const body = (await req.json()) as { to: string; subject: string; body: string };
  if (!body.to || !body.subject || !body.body) {
    return NextResponse.json({ error: "to, subject, body required" }, { status: 400 });
  }

  try {
    let tokens = session.ms;
    if (tokens.expiresAt < Date.now() + 60_000) {
      tokens = await refreshTokens(tokens);
      session.ms = tokens;
      await session.save();
    }
    await sendMail(tokens, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
