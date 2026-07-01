// ===================================================
// Seed API - اضافه کردن نمادهای پیش‌فرض فارکس
// POST /api/seed
// ===================================================

import { db } from "@/db";
import { watchedSymbols } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// نمادهای محبوب فارکس
const FOREX_SYMBOLS = [
  { symbol: "XAU/USD", displayName: "🥇 طلا/دلار (Gold)" },
  { symbol: "EUR/USD", displayName: "🇪🇺 یورو/دلار" },
  { symbol: "GBP/USD", displayName: "🇬🇧 پوند/دلار" },
  { symbol: "USD/JPY", displayName: "🇯🇵 دلار/ین" },
  { symbol: "XAG/USD", displayName: "🥈 نقره/دلار (Silver)" },
  { symbol: "USD/CHF", displayName: "🇨🇭 دلار/فرانک" },
  { symbol: "AUD/USD", displayName: "🇦🇺 دلار استرالیا/دلار" },
  { symbol: "USD/CAD", displayName: "🇨🇦 دلار/دلار کانادا" },
  { symbol: "EUR/GBP", displayName: "🇪🇺 یورو/پوند" },
  { symbol: "EUR/JPY", displayName: "🇪🇺 یورو/ین" },
];

export async function POST() {
  try {
    let added = 0;

    for (const sym of FOREX_SYMBOLS) {
      const existing = await db
        .select()
        .from(watchedSymbols)
        .where(eq(watchedSymbols.symbol, sym.symbol));

      if (existing.length === 0) {
        await db.insert(watchedSymbols).values(sym);
        added++;
      }
    }

    return Response.json({
      success: true,
      message: `${added} نماد فارکس اضافه شد. ${FOREX_SYMBOLS.length - added} قبلاً وجود داشت.`,
      total: FOREX_SYMBOLS.length,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}
