// ===================================================
// تست اتصال تلگرام
// POST /api/telegram-test
// ===================================================

import { sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST() {
  const configured =
    !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

  if (!configured) {
    return Response.json(
      {
        success: false,
        error:
          "تلگرام تنظیم نشده است. لطفاً TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID را در فایل .env تنظیم کنید.",
      },
      { status: 400 },
    );
  }

  const testMessage = `
🧪 <b>تست اتصال ربات تحلیل کندل‌استیک</b>

✅ اتصال برقرار است!
📅 ${new Date().toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}

🤖 ربات آماده ارسال هشدار الگوهای کندل‌استیک است.
  `.trim();

  const sent = await sendTelegramMessage(testMessage);

  if (sent) {
    return Response.json({
      success: true,
      message: "پیام تست با موفقیت ارسال شد! تلگرام خود را چک کنید.",
    });
  } else {
    return Response.json(
      {
        success: false,
        error: "ارسال پیام ناموفق بود. Token یا Chat ID را بررسی کنید.",
      },
      { status: 500 },
    );
  }
}
