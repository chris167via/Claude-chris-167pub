import { NextResponse } from "next/server";
import { searchContacts } from "@/lib/zoominfo";

export async function POST(req: Request) {
  const body = (await req.json()) as { companyId: number; titles?: string[] };
  if (!body.companyId) {
    return NextResponse.json({ error: "companyId required" }, { status: 400 });
  }
  try {
    const contacts = await searchContacts({ companyId: body.companyId, titles: body.titles });
    return NextResponse.json({ contacts });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
