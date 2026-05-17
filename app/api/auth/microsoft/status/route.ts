import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session.ms) return NextResponse.json({ connected: false });
  return NextResponse.json({
    connected: true,
    account: session.ms.account ?? null,
  });
}

export async function DELETE() {
  const session = await getSession();
  session.ms = undefined;
  await session.save();
  return NextResponse.json({ ok: true });
}
