// ===================================================
// اتصال به Twelve Data API برای دریافت کندل‌های فارکس
// Twelve Data Forex API - Free tier: 800 calls/day
// ===================================================

import type { Candle } from "./patterns";

const TWELVEDATA_BASE = "https://api.twelvedata.com";

// تبدیل تایم‌فریم ما به فرمت Twelve Data
function toInterval(timeframe: string): string {
  switch (timeframe) {
    case "5m":
      return "5min";
    case "15m":
      return "15min";
    case "1h":
      return "1h";
    case "4h":
      return "4h";
    default:
      return "5min";
  }
}

// دریافت کندل‌های یک نماد فارکس
export async function fetchForexCandles(
  symbol: string,
  timeframe: string,
  limit: number = 5,
): Promise<Candle[]> {
  const apiKey = process.env.TWELVEDATA_API_KEY;

  if (!apiKey) {
    throw new Error("TWELVEDATA_API_KEY is not configured");
  }

  const interval = toInterval(timeframe);
  const url = `${TWELVEDATA_BASE}/time_series?symbol=${symbol}&interval=${interval}&outputsize=${limit}&apikey=${apiKey}`;

  const res = await fetch(url, {
    next: { revalidate: 0 },
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Twelve Data API error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as {
    status?: string;
    message?: string;
    values?: Array<{
      datetime: string;
      open: string;
      high: string;
      low: string;
      close: string;
      volume?: string;
    }>;
  };

  if (data.status === "error") {
    throw new Error(data.message || "Unknown API error");
  }

  if (!data.values || data.values.length === 0) {
    return [];
  }

  // Twelve Data returns newest first, we need oldest first
  return data.values.reverse().map((v) => ({
    openTime: new Date(v.datetime),
    open: parseFloat(v.open),
    high: parseFloat(v.high),
    low: parseFloat(v.low),
    close: parseFloat(v.close),
    volume: parseFloat(v.volume || "0"),
  }));
}

// دریافت قیمت لحظه‌ای
export async function fetchForexPrice(symbol: string): Promise<number> {
  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) throw new Error("API key not configured");

  const url = `${TWELVEDATA_BASE}/price?symbol=${symbol}&apikey=${apiKey}`;
  const res = await fetch(url, { next: { revalidate: 0 } });

  if (!res.ok) throw new Error(`Price fetch error: ${res.status}`);

  const data = (await res.json()) as { price?: string };
  return parseFloat(data.price || "0");
}

// لیست نمادهای محبوب فارکس
export const FOREX_SYMBOLS = [
  { symbol: "XAU/USD", displayName: "طلا/دلار (Gold)" },
  { symbol: "EUR/USD", displayName: "یورو/دلار" },
  { symbol: "GBP/USD", displayName: "پوند/دلار" },
  { symbol: "USD/JPY", displayName: "دلار/ین" },
  { symbol: "USD/CHF", displayName: "دلار/فرانک سوئیس" },
  { symbol: "AUD/USD", displayName: "دلار استرالیا/دلار" },
  { symbol: "USD/CAD", displayName: "دلار/دلار کانادا" },
  { symbol: "NZD/USD", displayName: "دلار نیوزلند/دلار" },
  { symbol: "XAG/USD", displayName: "نقره/دلار (Silver)" },
  { symbol: "EUR/GBP", displayName: "یورو/پوند" },
  { symbol: "EUR/JPY", displayName: "یورو/ین" },
  { symbol: "GBP/JPY", displayName: "پوند/ین" },
];
