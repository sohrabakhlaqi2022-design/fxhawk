# 🦅 FX Hawk - ربات تحلیل کندل‌استیک فارکس

ربات هوشمند تشخیص الگوهای کندل‌استیک برای بازار فارکس با هشدار تلگرام.

![FX Hawk](public/icons/icon-192.png)

## ✨ امکانات

- 🕯️ تشخیص ۷ الگوی کندل‌استیک (Doji, Hammer, Shooting Star, Engulfing, ...)
- 📈 پشتیبانی از نمادهای فارکس (طلا، نقره، EUR/USD, ...)
- 📱 هشدار فوری تلگرام
- ⏰ اسکن خودکار هر ۱ دقیقه (با Vercel Cron)
- 📊 داشبورد مدرن فارسی
- 📲 PWA - قابل نصب روی اندروید

## 🚀 راه‌اندازی

### پیش‌نیازها
- Node.js 18+
- PostgreSQL (Neon recommended)
- Telegram Bot Token
- Twelve Data API Key (Free)

### نصب

```bash
# Clone
git clone https://github.com/sohrabakhlaqi2022-design/fxhawk.git
cd fxhawk

# Install
npm install

# Setup env
cp .env.example .env
# Edit .env with your values

# Push database schema
npx drizzle-kit push

# Run dev
npm run dev
```

### دیپلوی در Vercel

1. پروژه را به Vercel import کنید
2. متغیرهای محیطی را اضافه کنید:
   - `DATABASE_URL`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `TWELVEDATA_API_KEY`
3. Deploy!

## 📖 دریافت API Keys

### Telegram Bot
1. در تلگرام `@BotFather` را جستجو کنید
2. `/newbot` ارسال کنید
3. Token را کپی کنید

### Chat ID
1. `@userinfobot` را در تلگرام جستجو کنید
2. Start بزنید
3. Chat ID را کپی کنید

### Twelve Data
1. به [twelvedata.com](https://twelvedata.com) بروید
2. ثبت‌نام رایگان کنید
3. API Key را کپی کنید

## 🕯️ الگوهای قابل تشخیص

| الگو | سیگنال |
|------|--------|
| ⚖️ Doji | خنثی |
| 🔨 Hammer | صعودی |
| 🌠 Shooting Star | نزولی |
| 🟢 Bullish Engulfing | صعودی |
| 🔴 Bearish Engulfing | نزولی |
| 📍 Long Upper Wick | نزولی |
| 📌 Long Lower Wick | صعودی |

## 📄 License

MIT
