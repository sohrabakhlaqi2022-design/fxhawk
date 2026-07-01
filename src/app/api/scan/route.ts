// ===================================================
// API اسکن بازار فارکس - تشخیص الگوهای کندل‌استیک
// POST /api/scan - اجرای اسکن
// GET  /api/scan - آخرین نتایج
// ===================================================

import { db } from "@/db";
import {
  watchedSymbols,
  detectedPatterns,
  scanLogs,
} from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { fetchForexCandles } from "@/lib/forex";
import { detectPatterns } from "@/lib/patterns";
import { sendTelegramMessage, buildPatternAlert } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const TIMEFRAMES = ["5m", "15m"];

// -----------------------------------------------
// POST: اجرای اسکن جدید
// -----------------------------------------------
export async function POST() {
  try {
    // بررسی API Key
    if (!process.env.TWELVEDATA_API_KEY) {
      return Response.json({
        success: false,
        error: "TWELVEDATA_API_KEY تنظیم نشده است. لطفاً API Key رایگان را از twelvedata.com دریافت کنید.",
      }, { status: 400 });
    }

    // دریافت لیست نمادهای فعال
    const symbols = await db
      .select()
      .from(watchedSymbols)
      .where(eq(watchedSymbols.isActive, true));

    if (symbols.length === 0) {
      return Response.json({
        success: false,
        message: "هیچ نمادی برای اسکن وجود ندارد. ابتدا از تب نمادها، نمادهای پیش‌فرض را اضافه کنید.",
        patternsFound: 0,
      });
    }

    let totalPatternsFound = 0;
    let totalAlertsSent = 0;
    const allDetected: Array<{
      symbol: string;
      timeframe: string;
      patternName: string;
      patternNameFa: string;
      signal: string;
      confidence: number;
      emoji: string;
    }> = [];

    for (const sym of symbols) {
      for (const tf of TIMEFRAMES) {
        try {
          // دریافت ۵ کندل آخر
          const candleData = await fetchForexCandles(sym.symbol, tf, 5);

          if (candleData.length < 2) continue;

          // تشخیص الگوها
          const patterns = detectPatterns(candleData);

          for (const pattern of patterns) {
            const lastCandle = candleData[candleData.length - 1];
            totalPatternsFound++;

            // ذخیره در دیتابیس
            await db.insert(detectedPatterns).values({
              symbol: sym.symbol,
              timeframe: tf,
              patternName: pattern.name,
              patternNameFa: pattern.nameFa,
              signal: pattern.signal,
              open: lastCandle.open,
              high: lastCandle.high,
              low: lastCandle.low,
              close: lastCandle.close,
              confidence: pattern.confidence,
              telegramSent: false,
            });

            // ارسال هشدار تلگرام
            const alertText = buildPatternAlert({
              symbol: sym.symbol,
              timeframe: tf,
              patternName: pattern.name,
              patternNameFa: pattern.nameFa,
              signal: pattern.signal,
              emoji: pattern.emoji,
              open: lastCandle.open,
              high: lastCandle.high,
              low: lastCandle.low,
              close: lastCandle.close,
              confidence: pattern.confidence,
            });

            const sent = await sendTelegramMessage(alertText);
            if (sent) {
              totalAlertsSent++;
              // به‌روزرسانی وضعیت ارسال
              await db
                .update(detectedPatterns)
                .set({ telegramSent: true })
                .where(eq(detectedPatterns.id, detectedPatterns.id));
            }

            allDetected.push({
              symbol: sym.symbol,
              timeframe: tf,
              patternName: pattern.name,
              patternNameFa: pattern.nameFa,
              signal: pattern.signal,
              confidence: pattern.confidence,
              emoji: pattern.emoji,
            });
          }

          // تأخیر کوتاه برای جلوگیری از rate limit
          await new Promise((r) => setTimeout(r, 200));

        } catch (err) {
          console.error(`Error scanning ${sym.symbol} ${tf}:`, err);
        }
      }
    }

    // ذخیره لاگ اسکن
    await db.insert(scanLogs).values({
      symbolsScanned: symbols.length,
      patternsFound: totalPatternsFound,
      alertsSent: totalAlertsSent,
      status: "success",
    });

    return Response.json({
      success: true,
      symbolsScanned: symbols.length,
      patternsFound: totalPatternsFound,
      alertsSent: totalAlertsSent,
      patterns: allDetected,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("[Scan] Error:", msg);

    try {
      await db.insert(scanLogs).values({
        symbolsScanned: 0,
        patternsFound: 0,
        alertsSent: 0,
        status: "error",
        errorMessage: msg,
      });
    } catch {
      // ignore log save failure
    }

    return Response.json({ success: false, error: msg }, { status: 500 });
  }
}

// -----------------------------------------------
// GET: دریافت آخرین نتایج اسکن
// -----------------------------------------------
export async function GET() {
  try {
    const recentPatterns = await db
      .select()
      .from(detectedPatterns)
      .orderBy(desc(detectedPatterns.detectedAt))
      .limit(50);

    const recentLogs = await db
      .select()
      .from(scanLogs)
      .orderBy(desc(scanLogs.scanTime))
      .limit(10);

    return Response.json({
      patterns: recentPatterns,
      logs: recentLogs,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: msg }, { status: 500 });
  }
}
