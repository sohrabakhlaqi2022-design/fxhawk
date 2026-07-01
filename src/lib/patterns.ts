// ===================================================
// موتور تشخیص الگوهای کندل‌استیک
// Candlestick Pattern Detection Engine
// ===================================================

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  openTime: Date;
}

export interface PatternResult {
  name: string;
  nameFa: string;
  signal: "bullish" | "bearish" | "neutral";
  confidence: number; // 0-100
  emoji: string;
}

// محاسبه اندازه بدنه کندل
function bodySize(c: Candle): number {
  return Math.abs(c.close - c.open);
}

// محاسبه کل محدوده کندل
function totalRange(c: Candle): number {
  return c.high - c.low;
}

// محاسبه سایه بالایی
function upperWick(c: Candle): number {
  return c.high - Math.max(c.open, c.close);
}

// محاسبه سایه پایینی
function lowerWick(c: Candle): number {
  return Math.min(c.open, c.close) - c.low;
}

// آیا کندل صعودی است؟
function isBullish(c: Candle): boolean {
  return c.close > c.open;
}

// آیا کندل نزولی است؟
function isBearish(c: Candle): boolean {
  return c.close < c.open;
}

// ===================================================
// تابع اصلی تشخیص الگوها
// ===================================================
export function detectPatterns(
  candles: Candle[],
): PatternResult[] {
  if (candles.length < 2) return [];

  const current = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const results: PatternResult[] = [];
  const range = totalRange(current);

  // اگر کندل بسیار کوچک باشد، نادیده بگیر
  if (range === 0) return [];

  const body = bodySize(current);
  const upper = upperWick(current);
  const lower = lowerWick(current);
  const bodyRatio = body / range;

  // -----------------------------------------------
  // 1. دوجی (Doji)
  // بدنه بسیار کوچک نسبت به کل محدوده
  // -----------------------------------------------
  if (bodyRatio < 0.1) {
    results.push({
      name: "Doji",
      nameFa: "دوجی",
      signal: "neutral",
      confidence: Math.round((1 - bodyRatio) * 100),
      emoji: "⚖️",
    });
  }

  // -----------------------------------------------
  // 2. چکش (Hammer)
  // سایه پایینی بلند، بدنه کوچک در بالا، سایه بالایی کوتاه
  // -----------------------------------------------
  if (
    lower >= body * 2 &&
    upper <= body * 0.5 &&
    bodyRatio >= 0.1 &&
    bodyRatio <= 0.4
  ) {
    results.push({
      name: "Hammer",
      nameFa: "چکش",
      signal: "bullish",
      confidence: Math.min(100, Math.round((lower / range) * 100)),
      emoji: "🔨",
    });
  }

  // -----------------------------------------------
  // 3. ستاره دنباله‌دار (Shooting Star)
  // سایه بالایی بلند، بدنه کوچک در پایین، سایه پایینی کوتاه
  // -----------------------------------------------
  if (
    upper >= body * 2 &&
    lower <= body * 0.5 &&
    bodyRatio >= 0.1 &&
    bodyRatio <= 0.4
  ) {
    results.push({
      name: "Shooting Star",
      nameFa: "ستاره دنباله‌دار",
      signal: "bearish",
      confidence: Math.min(100, Math.round((upper / range) * 100)),
      emoji: "🌠",
    });
  }

  // -----------------------------------------------
  // 4. پوشای صعودی (Bullish Engulfing)
  // کندل قبلی نزولی + کندل فعلی صعودی که کاملاً قبلی را پوشش می‌دهد
  // -----------------------------------------------
  if (
    isBearish(previous) &&
    isBullish(current) &&
    current.open <= previous.close &&
    current.close >= previous.open &&
    bodySize(current) > bodySize(previous)
  ) {
    const engulfRatio = bodySize(current) / bodySize(previous);
    results.push({
      name: "Bullish Engulfing",
      nameFa: "پوشای صعودی",
      signal: "bullish",
      confidence: Math.min(100, Math.round(engulfRatio * 50)),
      emoji: "🟢",
    });
  }

  // -----------------------------------------------
  // 5. پوشای نزولی (Bearish Engulfing)
  // کندل قبلی صعودی + کندل فعلی نزولی که کاملاً قبلی را پوشش می‌دهد
  // -----------------------------------------------
  if (
    isBullish(previous) &&
    isBearish(current) &&
    current.open >= previous.close &&
    current.close <= previous.open &&
    bodySize(current) > bodySize(previous)
  ) {
    const engulfRatio = bodySize(current) / bodySize(previous);
    results.push({
      name: "Bearish Engulfing",
      nameFa: "پوشای نزولی",
      signal: "bearish",
      confidence: Math.min(100, Math.round(engulfRatio * 50)),
      emoji: "🔴",
    });
  }

  // -----------------------------------------------
  // 6. سایه بالایی بلند (Long Upper Wick)
  // سایه بالایی بیشتر از ۶۰٪ کل محدوده
  // -----------------------------------------------
  if (upper / range >= 0.6 && bodyRatio >= 0.05) {
    results.push({
      name: "Long Upper Wick",
      nameFa: "سایه بالایی بلند",
      signal: "bearish",
      confidence: Math.round((upper / range) * 100),
      emoji: "📍",
    });
  }

  // -----------------------------------------------
  // 7. سایه پایینی بلند (Long Lower Wick)
  // سایه پایینی بیشتر از ۶۰٪ کل محدوده
  // -----------------------------------------------
  if (lower / range >= 0.6 && bodyRatio >= 0.05) {
    results.push({
      name: "Long Lower Wick",
      nameFa: "سایه پایینی بلند",
      signal: "bullish",
      confidence: Math.round((lower / range) * 100),
      emoji: "📌",
    });
  }

  return results;
}
