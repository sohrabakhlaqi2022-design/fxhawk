// ===================================================
// API تنظیمات ربات
// ===================================================

import { db } from "@/db";
import { botSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await db.select().from(botSettings);
    const map: Record<string, string> = {};
    for (const s of settings) {
      map[s.settingKey] = s.settingValue;
    }

    return Response.json({
      settings: map,
      telegramConfigured:
        !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { key?: string; value?: string };
    if (!body.key || body.value === undefined) {
      return Response.json({ error: "key and value required" }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(botSettings)
      .where(eq(botSettings.settingKey, body.key));

    if (existing.length > 0) {
      await db
        .update(botSettings)
        .set({ settingValue: body.value, updatedAt: new Date() })
        .where(eq(botSettings.settingKey, body.key));
    } else {
      await db.insert(botSettings).values({
        settingKey: body.key,
        settingValue: body.value,
      });
    }

    return Response.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}
