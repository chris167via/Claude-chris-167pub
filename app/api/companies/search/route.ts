import { NextResponse } from "next/server";
import { searchCompanies } from "@/lib/zoominfo";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ companies: [] });

  try {
    const companies = await searchCompanies(q);
    return NextResponse.json({ companies });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
