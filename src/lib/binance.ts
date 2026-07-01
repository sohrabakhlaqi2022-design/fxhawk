// ===================================================
// اتصال به API بایننس برای دریافت کندل‌ها
// Binance Public API - No API key required
// ===================================================

import type { Candle } from "./patterns";

const BINANCE_BASE = "https://api.binance.com/api/v3";

// تبدیل تایم‌فریم ما به فرمت بایننس
function toInterval(timeframe: string): string {
  switch (timeframe) {
    case "5m":
      return "5m";
    case "15m":
      return "15m";
    default:
      return "5m";
  }
}

// دریافت کندل‌های یک نماد
export async function fetchCandles(
  symbol: string,
  timeframe: string,
  limit: number = 5,
): Promise<Candle[]> {
  const interval = toInterval(timeframe);
  const url = `${BINANCE_BASE}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;

  const res = await fetch(url, {
    next: { revalidate: 0 },
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Binance API error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as Array<
    [number, string, string, string, string, string, number, string, number, string, string, string]
  >;

  return data.map((k) => ({
    openTime: new Date(k[0]),
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
  }));
}

// دریافت قیمت لحظه‌ای یک نماد
export async function fetchPrice(symbol: string): Promise<number> {
  const url = `${BINANCE_BASE}/ticker/price?symbol=${symbol}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Price fetch error: ${res.status}`);
  const data = (await res.json()) as { price: string };
  return parseFloat(data.price);
}

// دریافت تغییرات ۲۴ ساعته
export async function fetch24hChange(
  symbol: string,
): Promise<{ priceChange: string; priceChangePercent: string; lastPrice: string }> {
  const url = `${BINANCE_BASE}/ticker/24hr?symbol=${symbol}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`24h data error: ${res.status}`);
  const data = (await res.json()) as {
    priceChange: string;
    priceChangePercent: string;
    lastPrice: string;
  };
  return data;
}
