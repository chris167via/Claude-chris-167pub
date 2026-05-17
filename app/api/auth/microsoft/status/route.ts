import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { isDryRun } from "@/lib/dry-run";

export async function GET() {
  if (isDryRun()) {
    return NextResponse.json({
      connected: true,
      dryRun: true,
      account: { name: "Dry Run User", email: "you@example.com (dry-run)" },
    });
  }
  const session = await getSession();
  if (!session.ms) return NextResponse.json({ connected: false, dryRun: false });
  return NextResponse.json({
    connected: true,
    dryRun: false,
    account: session.ms.account ?? null,
  });
}

export async function DELETE() {
  if (isDryRun()) return NextResponse.json({ ok: true, dryRun: true });
  const session = await getSession();
  session.ms = undefined;
  await session.save();
  return NextResponse.json({ ok: true });
}
