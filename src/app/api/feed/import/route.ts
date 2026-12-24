import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/dal";
import { importFeed } from "@/server/feed";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }
  try {
    const result = await importFeed();
    return NextResponse.json(
      {
        ok: true,
        generated_at: result.generated_at,
        accounts: result.accounts,
        campaigns: result.campaigns,
        campaign_day: result.campaign_day,
        ids_without_data: result.ids_without_data,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "import failed";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
