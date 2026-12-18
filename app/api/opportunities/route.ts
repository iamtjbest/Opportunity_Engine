import { NextResponse } from "next/server";
import { loadOpportunities } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await loadOpportunities();
  return NextResponse.json(data);
}
