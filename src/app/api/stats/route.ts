// ===================================================
// API آمار داشبورد
// GET /api/stats
// ===================================================

import { db } from "@/db";
import {
  watchedSymbols,
  detectedPatterns,
  scanLogs,
} from "@/db/schema";
import { desc, eq, sql, count } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // تعداد نمادهای فعال
    const activeSymbolsResult = await db
      .select({ count: count() })
      .from(watchedSymbols)
      .where(eq(watchedSymbols.isActive, true));

    // تعداد کل الگوهای شناسایی‌شده
    const totalPatternsResult = await db
      .select({ count: count() })
      .from(detectedPatterns);

    // آخرین اسکن
    const lastScanResult = await db
      .select()
      .from(scanLogs)
      .orderBy(desc(scanLogs.scanTime))
      .limit(1);

    // تعداد اسکن‌های امروز
    const todayScansResult = await db
      .select({ count: count() })
      .from(scanLogs)
      .where(sql`DATE(${scanLogs.scanTime}) = CURRENT_DATE`);

    // تعداد هشدارهای ارسال‌شده
    const alertsSentResult = await db
      .select({ count: count() })
      .from(detectedPatterns)
      .where(eq(detectedPatterns.telegramSent, true));

    // توزیع الگوها بر اساس نوع
    const patternDistribution = await db
      .select({
        patternName: detectedPatterns.patternName,
        patternNameFa: detectedPatterns.patternNameFa,
        count: count(),
      })
      .from(detectedPatterns)
      .groupBy(detectedPatterns.patternName, detectedPatterns.patternNameFa);

    // توزیع سیگنال‌ها
    const signalDistribution = await db
      .select({
        signal: detectedPatterns.signal,
        count: count(),
      })
      .from(detectedPatterns)
      .groupBy(detectedPatterns.signal);

    // ۱۰ الگوی اخیر
    const recentPatterns = await db
      .select()
      .from(detectedPatterns)
      .orderBy(desc(detectedPatterns.detectedAt))
      .limit(10);

    // وضعیت تلگرام
    const telegramConfigured =
      !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

    // وضعیت API فارکس
    const forexApiConfigured = !!process.env.TWELVEDATA_API_KEY;

    return Response.json({
      activeSymbols: activeSymbolsResult[0]?.count ?? 0,
      totalPatterns: totalPatternsResult[0]?.count ?? 0,
      lastScan: lastScanResult[0] ?? null,
      todayScans: todayScansResult[0]?.count ?? 0,
      alertsSent: alertsSentResult[0]?.count ?? 0,
      patternDistribution,
      signalDistribution,
      recentPatterns,
      telegramConfigured,
      forexApiConfigured,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}
