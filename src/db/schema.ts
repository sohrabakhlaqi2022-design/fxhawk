import {
  pgTable,
  serial,
  varchar,
  doublePrecision,
  timestamp,
  boolean,
  text,
  integer,
} from "drizzle-orm/pg-core";

// جدول نمادهای تحت نظارت (Watched Symbols)
export const watchedSymbols = pgTable("watched_symbols", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(), // e.g. BTCUSDT
  displayName: varchar("display_name", { length: 50 }).notNull(), // e.g. BTC/USDT
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// جدول کندل‌های ذخیره‌شده
export const candles = pgTable("candles", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  timeframe: varchar("timeframe", { length: 10 }).notNull(), // 5m or 15m
  openTime: timestamp("open_time").notNull(),
  open: doublePrecision("open").notNull(),
  high: doublePrecision("high").notNull(),
  low: doublePrecision("low").notNull(),
  close: doublePrecision("close").notNull(),
  volume: doublePrecision("volume").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// جدول الگوهای شناسایی‌شده
export const detectedPatterns = pgTable("detected_patterns", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  timeframe: varchar("timeframe", { length: 10 }).notNull(),
  patternName: varchar("pattern_name", { length: 50 }).notNull(),
  patternNameFa: varchar("pattern_name_fa", { length: 100 }).notNull(),
  signal: varchar("signal", { length: 10 }).notNull(), // bullish, bearish, neutral
  open: doublePrecision("open").notNull(),
  high: doublePrecision("high").notNull(),
  low: doublePrecision("low").notNull(),
  close: doublePrecision("close").notNull(),
  confidence: integer("confidence").notNull().default(0), // 0-100
  telegramSent: boolean("telegram_sent").notNull().default(false),
  detectedAt: timestamp("detected_at").notNull().defaultNow(),
});

// جدول تنظیمات ربات
export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  settingKey: varchar("setting_key", { length: 50 }).notNull().unique(),
  settingValue: text("setting_value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// جدول لاگ اسکن‌ها
export const scanLogs = pgTable("scan_logs", {
  id: serial("id").primaryKey(),
  scanTime: timestamp("scan_time").notNull().defaultNow(),
  symbolsScanned: integer("symbols_scanned").notNull().default(0),
  patternsFound: integer("patterns_found").notNull().default(0),
  alertsSent: integer("alerts_sent").notNull().default(0),
  status: varchar("status", { length: 20 }).notNull().default("success"),
  errorMessage: text("error_message"),
});
