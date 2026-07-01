// ===================================================
// Cron API - برای اسکن خودکار توسط سرویس‌های خارجی
// GET /api/cron - اجرای اسکن خودکار
// این endpoint توسط cron-job.org یا Vercel Cron فراخوانی می‌شود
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
export const maxDuration = 60; // 60 seconds timeout

const TIMEFRAMES = ["5m", "15m"];

export async function GET(req: Request) {
  // اختیاری: بررسی secret key برای امنیت
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  
  // اگر CRON_SECRET تنظیم شده، بررسی کن
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // بررسی API Key
    if (!process.env.TWELVEDATA_API_KEY) {
      return Response.json({
        success: false,
        error: "TWELVEDATA_API_KEY not configured",
      }, { status: 400 });
    }

    // دریافت لیست نمادهای فعال
    const symbols = await db
      .select()
      .from(watchedSymbols)
      .where(eq(watchedSymbols.isActive, true));

    if (symbols.length === 0) {
      return Response.json({
        success: true,
        message: "No symbols to scan",
        patternsFound: 0,
      });
    }

    let totalPatternsFound = 0;
    let totalAlertsSent = 0;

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
            
            // بررسی تکراری نبودن (در ۵ دقیقه اخیر)
            const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
            const existing = await db
              .select()
              .from(detectedPatterns)
              .where(eq(detectedPatterns.symbol, sym.symbol))
              .orderBy(desc(detectedPatterns.detectedAt))
              .limit(1);
            
            if (
              existing.length > 0 &&
              existing[0].patternName === pattern.name &&
              existing[0].timeframe === tf &&
              new Date(existing[0].detectedAt) > fiveMinAgo
            ) {
              // الگوی تکراری - نادیده بگیر
              continue;
            }

            totalPatternsFound++;

            // ذخیره در دیتابیس
            const inserted = await db.insert(detectedPatterns).values({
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
            }).returning();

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
            if (sent && inserted[0]) {
              totalAlertsSent++;
              await db
                .update(detectedPatterns)
                .set({ telegramSent: true })
                .where(eq(detectedPatterns.id, inserted[0].id));
            }
          }

          // تأخیر کوتاه برای جلوگیری از rate limit
          await new Promise((r) => setTimeout(r, 300));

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
      timestamp: new Date().toISOString(),
      symbolsScanned: symbols.length,
      patternsFound: totalPatternsFound,
      alertsSent: totalAlertsSent,
    });

  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("[Cron] Error:", msg);

    try {
      await db.insert(scanLogs).values({
        symbolsScanned: 0,
        patternsFound: 0,
        alertsSent: 0,
        status: "error",
        errorMessage: msg,
      });
    } catch {
      // ignore
    }

    return Response.json({ success: false, error: msg }, { status: 500 });
  }
}
