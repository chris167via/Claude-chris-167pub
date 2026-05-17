import { NextResponse } from "next/server";
import { enrichCompanyContext, type CompanyHit, type ContactHit } from "@/lib/zoominfo";
import { generateOutreach, type OutreachKind } from "@/lib/claude";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    kind: OutreachKind;
    company: CompanyHit;
    contact: ContactHit;
    senderName: string;
    senderContext?: string;
  };

  if (!body.kind || !body.company || !body.contact || !body.senderName) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }

  try {
    const enrichment = await enrichCompanyContext(body.company.id);
    const draft = await generateOutreach({
      kind: body.kind,
      company: body.company,
      contact: body.contact,
      enrichment,
      senderName: body.senderName,
      senderContext: body.senderContext,
    });
    return NextResponse.json({ draft, enrichment });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
