"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Bell,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Eye,
  Zap,
  Send,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Settings,
  AlertTriangle,
  Key,
  ExternalLink,
  Download,
  Smartphone,
  Play,
  Pause,
} from "lucide-react";

// ===================================================
// Types
// ===================================================
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PatternRecord {
  id: number;
  symbol: string;
  timeframe: string;
  patternName: string;
  patternNameFa: string;
  signal: string;
  open: number;
  high: number;
  low: number;
  close: number;
  confidence: number;
  telegramSent: boolean;
  detectedAt: string;
}

interface ScanLog {
  id: number;
  scanTime: string;
  symbolsScanned: number;
  patternsFound: number;
  alertsSent: number;
  status: string;
  errorMessage: string | null;
}

interface WatchedSymbol {
  id: number;
  symbol: string;
  displayName: string;
  isActive: boolean;
}

interface Stats {
  activeSymbols: number;
  totalPatterns: number;
  lastScan: ScanLog | null;
  todayScans: number;
  alertsSent: number;
  patternDistribution: Array<{
    patternName: string;
    patternNameFa: string;
    count: number;
  }>;
  signalDistribution: Array<{ signal: string; count: number }>;
  recentPatterns: PatternRecord[];
  telegramConfigured: boolean;
  forexApiConfigured: boolean;
}

// ===================================================
// Helper components
// ===================================================
function PatternEmoji({ name }: { name: string }) {
  const map: Record<string, string> = {
    Doji: "⚖️",
    Hammer: "🔨",
    "Shooting Star": "🌠",
    "Bullish Engulfing": "🟢",
    "Bearish Engulfing": "🔴",
    "Long Upper Wick": "📍",
    "Long Lower Wick": "📌",
  };
  return <span className="text-xl">{map[name] || "🕯️"}</span>;
}

function SignalBadge({ signal }: { signal: string }) {
  if (signal === "bullish") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">
        <TrendingUp size={12} /> صعودی
      </span>
    );
  }
  if (signal === "bearish") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-400">
        <TrendingDown size={12} /> نزولی
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/20 px-3 py-1 text-xs font-semibold text-slate-400">
      ⚪ خنثی
    </span>
  );
}

// ===================================================
// Main Dashboard
// ===================================================
export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [symbols, setSymbols] = useState<WatchedSymbol[]>([]);
  const [scanning, setScanning] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [newSymbol, setNewSymbol] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [activeTab, setActiveTab] = useState<"dashboard" | "symbols" | "history" | "settings">("dashboard");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [scanResult, setScanResult] = useState<{
    patternsFound: number;
    alertsSent: number;
    patterns: Array<{ symbol: string; timeframe: string; patternName: string; patternNameFa: string; emoji: string }>;
  } | null>(null);
  const [autoScan, setAutoScan] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);

  // Toast helper
  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 4000);
    },
    [],
  );

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      if (res.ok) {
        const data = (await res.json()) as Stats;
        setStats(data);
      }
    } catch {
      // silent
    }
  }, []);

  // Fetch symbols
  const fetchSymbols = useCallback(async () => {
    try {
      const res = await fetch("/api/symbols");
      if (res.ok) {
        const data = (await res.json()) as { symbols: WatchedSymbol[] };
        setSymbols(data.symbols);
      }
    } catch {
      // silent
    }
  }, []);

  // Initial load + polling
  useEffect(() => {
    fetchStats();
    fetchSymbols();
    const interval = setInterval(() => {
      fetchStats();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchStats, fetchSymbols]);

  // PWA Install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Auto-scan every 1 minute
  useEffect(() => {
    if (!autoScan) return;
    
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/cron");
        const data = await res.json() as { patternsFound?: number; alertsSent?: number };
        if (data.patternsFound && data.patternsFound > 0) {
          showToast(`اسکن خودکار: ${data.patternsFound} الگو یافت شد!`, "success");
          fetchStats();
        }
      } catch {
        // silent
      }
    }, 60000); // هر ۱ دقیقه
    
    return () => clearInterval(interval);
  }, [autoScan, showToast, fetchStats]);

  // Install PWA
  const installPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      showToast("اپلیکیشن نصب شد!", "success");
    }
    setDeferredPrompt(null);
    setCanInstall(false);
  };

  // Run scan
  const runScan = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      const data = (await res.json()) as {
        success?: boolean;
        patternsFound?: number;
        alertsSent?: number;
        patterns?: Array<{ symbol: string; timeframe: string; patternName: string; patternNameFa: string; emoji: string }>;
        error?: string;
        message?: string;
      };

      if (data.success) {
        showToast(
          `اسکن کامل شد! ${data.patternsFound} الگو شناسایی شد.`,
          "success",
        );
        setScanResult({
          patternsFound: data.patternsFound || 0,
          alertsSent: data.alertsSent || 0,
          patterns: data.patterns || [],
        });
        fetchStats();
      } else {
        showToast(data.error || data.message || "خطا در اسکن", "error");
      }
    } catch {
      showToast("خطا در اتصال به سرور", "error");
    }
    setScanning(false);
  };

  // Seed default symbols
  const seedSymbols = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = (await res.json()) as { success?: boolean; message?: string; error?: string };
      if (data.success) {
        showToast(data.message || "نمادها اضافه شدند!", "success");
        fetchSymbols();
        fetchStats();
      } else {
        showToast(data.error || "خطا", "error");
      }
    } catch {
      showToast("خطا در اتصال", "error");
    }
    setSeeding(false);
  };

  // Add symbol
  const addSymbol = async () => {
    if (!newSymbol.trim()) return;
    try {
      const res = await fetch("/api/symbols", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: newSymbol.trim().toUpperCase(),
          displayName: newDisplayName.trim() || newSymbol.trim().toUpperCase(),
        }),
      });
      const data = (await res.json()) as { symbol?: WatchedSymbol; error?: string };
      if (data.symbol) {
        showToast(`${data.symbol.symbol} اضافه شد!`, "success");
        setNewSymbol("");
        setNewDisplayName("");
        fetchSymbols();
        fetchStats();
      } else {
        showToast(data.error || "خطا", "error");
      }
    } catch {
      showToast("خطا", "error");
    }
  };

  // Delete symbol
  const deleteSymbol = async (id: number, name: string) => {
    try {
      const res = await fetch(`/api/symbols?id=${id}`, { method: "DELETE" });
      const data = (await res.json()) as { success?: boolean };
      if (data.success) {
        showToast(`${name} حذف شد`, "info");
        fetchSymbols();
        fetchStats();
      }
    } catch {
      showToast("خطا", "error");
    }
  };

  // Test telegram
  const testTelegram = async () => {
    setTestingTelegram(true);
    try {
      const res = await fetch("/api/telegram-test", { method: "POST" });
      const data = (await res.json()) as { success?: boolean; message?: string; error?: string };
      if (data.success) {
        showToast(data.message || "پیام ارسال شد!", "success");
      } else {
        showToast(data.error || "خطا", "error");
      }
    } catch {
      showToast("خطا در ارسال", "error");
    }
    setTestingTelegram(false);
  };

  return (
    <div className="min-h-screen">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 left-1/2 z-50 -translate-x-1/2 animate-fade-in-up rounded-xl px-6 py-3 shadow-2xl ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : toast.type === "error"
                ? "bg-red-600 text-white"
                : "bg-blue-600 text-white"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-700/50 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 text-xl">
              📈
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                FX Hawk - ربات فارکس
              </h1>
              <p className="text-xs text-slate-400">
                تشخیص الگوهای کندل‌استیک فارکس
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Install PWA Button */}
            {canInstall && (
              <button
                onClick={installPWA}
                className="flex items-center gap-2 rounded-lg bg-purple-600/20 px-3 py-2 text-xs text-purple-300 hover:bg-purple-600/30 transition-colors"
              >
                <Download size={14} />
                نصب اپلیکیشن
              </button>
            )}

            {/* Auto Scan Toggle */}
            <button
              onClick={() => {
                setAutoScan(!autoScan);
                if (!autoScan) {
                  showToast("اسکن خودکار هر ۱ دقیقه فعال شد", "success");
                } else {
                  showToast("اسکن خودکار غیرفعال شد", "info");
                }
              }}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                autoScan
                  ? "bg-emerald-500/20 text-emerald-400 animate-pulse"
                  : "bg-slate-600/20 text-slate-400 hover:bg-slate-600/30"
              }`}
            >
              {autoScan ? <Pause size={14} /> : <Play size={14} />}
              {autoScan ? "خودکار فعال" : "اسکن خودکار"}
            </button>

            {/* API Status */}
            <div
              className={`hidden sm:flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                stats?.forexApiConfigured
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-red-500/20 text-red-400"
              }`}
            >
              <Key size={14} />
              {stats?.forexApiConfigured ? "API" : "API ❌"}
            </div>

            {/* Telegram Status */}
            <div
              className={`hidden sm:flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                stats?.telegramConfigured
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-amber-500/20 text-amber-400"
              }`}
            >
              <Send size={14} />
              {stats?.telegramConfigured ? "تلگرام" : "تلگرام ❌"}
            </div>

            {/* Scan Button */}
            <button
              onClick={runScan}
              disabled={scanning || !stats?.forexApiConfigured}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition-all hover:shadow-amber-500/40 disabled:opacity-50"
            >
              <RefreshCw size={16} className={scanning ? "animate-spin" : ""} />
              {scanning ? "..." : "اسکن"}
            </button>
          </div>
        </div>
      </header>

      {/* API Warning Banner */}
      {stats && !stats.forexApiConfigured && (
        <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-3">
          <div className="mx-auto max-w-7xl flex items-center gap-3">
            <AlertTriangle size={20} className="text-red-400" />
            <div className="flex-1">
              <p className="text-sm text-red-300">
                <strong>API Key تنظیم نشده!</strong> برای دریافت داده‌های فارکس، به تب تنظیمات بروید و API Key رایگان را دریافت کنید.
              </p>
            </div>
            <button
              onClick={() => setActiveTab("settings")}
              className="rounded-lg bg-red-500/20 px-4 py-1.5 text-xs text-red-300 hover:bg-red-500/30 transition-colors"
            >
              تنظیمات →
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="border-b border-slate-700/30 bg-surface/50">
        <div className="mx-auto flex max-w-7xl gap-1 px-4 pt-2">
          {[
            { key: "dashboard" as const, label: "داشبورد", icon: BarChart3 },
            { key: "symbols" as const, label: "نمادها", icon: Eye },
            { key: "history" as const, label: "تاریخچه", icon: Clock },
            { key: "settings" as const, label: "تنظیمات", icon: Settings },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? "border-b-2 border-amber-400 bg-surface-light text-amber-400"
                  : "text-slate-400 hover:bg-surface-light hover:text-slate-200"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl p-4">
        {/* ============== DASHBOARD TAB ============== */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="نمادهای فعال"
                value={stats?.activeSymbols ?? 0}
                icon={<Eye size={20} />}
                color="blue"
              />
              <StatCard
                title="الگوهای شناسایی‌شده"
                value={stats?.totalPatterns ?? 0}
                icon={<Zap size={20} />}
                color="purple"
              />
              <StatCard
                title="اسکن‌های امروز"
                value={stats?.todayScans ?? 0}
                icon={<Activity size={20} />}
                color="green"
              />
              <StatCard
                title="هشدارهای ارسال‌شده"
                value={stats?.alertsSent ?? 0}
                icon={<Bell size={20} />}
                color="amber"
              />
            </div>

            {/* Last Scan Result (inline) */}
            {scanResult && (
              <div className="glass-card rounded-2xl p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <CheckCircle size={18} />
                  نتیجه آخرین اسکن
                </h3>
                {scanResult.patternsFound === 0 ? (
                  <p className="text-sm text-slate-400">
                    هیچ الگویی در این اسکن شناسایی نشد. (این طبیعی است - الگوها فقط در لحظات خاص تشکیل می‌شوند)
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-300">
                      <span className="font-bold text-white">{scanResult.patternsFound}</span> الگو شناسایی شد
                      {scanResult.alertsSent > 0 && (
                        <span className="mr-2 text-emerald-400">
                          ({scanResult.alertsSent} هشدار به تلگرام ارسال شد)
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {scanResult.patterns.map((p, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-lg bg-surface-lighter/50 px-3 py-1.5 text-xs"
                        >
                          {p.emoji} {p.symbol} • {p.patternNameFa} • {p.timeframe}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Two Column Layout */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Recent Patterns */}
              <div className="glass-card rounded-2xl p-5">
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                  <Zap size={18} className="text-amber-400" />
                  آخرین الگوهای شناسایی‌شده
                </h3>
                {(!stats?.recentPatterns || stats.recentPatterns.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                    <Search size={40} className="mb-3 opacity-50" />
                    <p className="text-sm">هنوز الگویی شناسایی نشده</p>
                    <p className="text-xs">دکمه &ldquo;اسکن بازار&rdquo; را بزنید</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {stats.recentPatterns.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl bg-surface/60 px-4 py-3 transition-colors hover:bg-surface-hover"
                      >
                        <div className="flex items-center gap-3">
                          <PatternEmoji name={p.patternName} />
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {p.patternNameFa}
                            </p>
                            <p className="text-xs text-slate-400">
                              {p.symbol} • {p.timeframe}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <SignalBadge signal={p.signal} />
                          <span className="text-xs text-slate-500">
                            {new Date(p.detectedAt).toLocaleTimeString("fa-IR")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pattern Distribution */}
              <div className="glass-card rounded-2xl p-5">
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                  <BarChart3 size={18} className="text-primary-400" />
                  توزیع الگوها
                </h3>
                {(!stats?.patternDistribution || stats.patternDistribution.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                    <BarChart3 size={40} className="mb-3 opacity-50" />
                    <p className="text-sm">داده‌ای موجود نیست</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stats.patternDistribution.map((d) => {
                      const maxCount = Math.max(
                        ...stats.patternDistribution.map((x) => x.count),
                      );
                      const pct = (d.count / maxCount) * 100;
                      return (
                        <div key={d.patternName}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-300">
                              <PatternEmoji name={d.patternName} />{" "}
                              {d.patternNameFa}
                            </span>
                            <span className="text-slate-400">{d.count}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-surface">
                            <div
                              className="h-full rounded-full bg-gradient-to-l from-amber-400 to-yellow-500 transition-all duration-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Signal Distribution */}
                {stats?.signalDistribution && stats.signalDistribution.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-700/50">
                    <h4 className="mb-3 text-sm font-semibold text-slate-300">
                      توزیع سیگنال‌ها
                    </h4>
                    <div className="flex gap-4">
                      {stats.signalDistribution.map((s) => (
                        <div
                          key={s.signal}
                          className={`flex-1 rounded-xl p-3 text-center ${
                            s.signal === "bullish"
                              ? "bg-emerald-500/10"
                              : s.signal === "bearish"
                                ? "bg-red-500/10"
                                : "bg-slate-500/10"
                          }`}
                        >
                          <p
                            className={`text-2xl font-bold ${
                              s.signal === "bullish"
                                ? "text-emerald-400"
                                : s.signal === "bearish"
                                  ? "text-red-400"
                                  : "text-slate-400"
                            }`}
                          >
                            {s.count}
                          </p>
                          <p className="text-xs text-slate-400">
                            {s.signal === "bullish"
                              ? "صعودی"
                              : s.signal === "bearish"
                                ? "نزولی"
                                : "خنثی"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Last Scan Info */}
            {stats?.lastScan && (
              <div className="glass-card rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Clock size={16} />
                    آخرین اسکن:{" "}
                    <span className="text-white">
                      {new Date(stats.lastScan.scanTime).toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div className="flex gap-4 text-xs text-slate-400">
                    <span>
                      نمادها: <b className="text-white">{stats.lastScan.symbolsScanned}</b>
                    </span>
                    <span>
                      الگوها: <b className="text-white">{stats.lastScan.patternsFound}</b>
                    </span>
                    <span>
                      هشدارها: <b className="text-white">{stats.lastScan.alertsSent}</b>
                    </span>
                    <span
                      className={
                        stats.lastScan.status === "success"
                          ? "text-emerald-400"
                          : "text-red-400"
                      }
                    >
                      {stats.lastScan.status === "success" ? (
                        <CheckCircle size={14} className="inline" />
                      ) : (
                        <XCircle size={14} className="inline" />
                      )}{" "}
                      {stats.lastScan.status}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============== SYMBOLS TAB ============== */}
        {activeTab === "symbols" && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Add Symbol Form */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                <Plus size={18} className="text-amber-400" />
                افزودن نماد جدید
              </h3>
              <div className="flex flex-wrap gap-3">
                <input
                  type="text"
                  placeholder="نماد (مثلاً EUR/USD)"
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  className="rounded-xl border border-slate-600 bg-surface px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="نام نمایشی (مثلاً یورو/دلار)"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  className="rounded-xl border border-slate-600 bg-surface px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  onClick={addSymbol}
                  className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-500 transition-colors"
                >
                  <Plus size={16} className="inline ml-1" />
                  افزودن
                </button>
                <button
                  onClick={seedSymbols}
                  disabled={seeding}
                  className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm text-slate-300 hover:bg-surface-light transition-colors disabled:opacity-50"
                >
                  {seeding ? "در حال افزودن..." : "⚡ افزودن نمادهای پیش‌فرض فارکس"}
                </button>
              </div>
            </div>

            {/* Symbol List */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                <Eye size={18} className="text-emerald-400" />
                نمادهای تحت نظارت ({symbols.length})
              </h3>
              {symbols.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-slate-500">
                  <AlertTriangle size={40} className="mb-3 opacity-50" />
                  <p className="text-sm">هیچ نمادی اضافه نشده</p>
                  <p className="text-xs">
                    ابتدا نمادهای پیش‌فرض فارکس را اضافه کنید
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {symbols.map((sym) => (
                    <div
                      key={sym.id}
                      className="flex items-center justify-between rounded-xl bg-surface/60 px-4 py-3 transition-colors hover:bg-surface-hover"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-sm font-bold text-amber-400">
                          {sym.symbol.includes("XAU") ? "🥇" : 
                           sym.symbol.includes("XAG") ? "🥈" :
                           sym.symbol.slice(0, 3)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {sym.displayName}
                          </p>
                          <p className="text-xs text-slate-500">{sym.symbol}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteSymbol(sym.id, sym.symbol)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============== HISTORY TAB ============== */}
        {activeTab === "history" && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                <Clock size={18} className="text-amber-400" />
                تاریخچه الگوهای شناسایی‌شده
              </h3>

              {(!stats?.recentPatterns || stats.recentPatterns.length === 0) ? (
                <div className="flex flex-col items-center py-10 text-slate-500">
                  <Clock size={40} className="mb-3 opacity-50" />
                  <p className="text-sm">تاریخچه‌ای موجود نیست</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-700/50 text-slate-400">
                        <th className="pb-3 pr-4 text-right font-medium">الگو</th>
                        <th className="pb-3 text-right font-medium">نماد</th>
                        <th className="pb-3 text-right font-medium">تایم‌فریم</th>
                        <th className="pb-3 text-right font-medium">سیگنال</th>
                        <th className="pb-3 text-right font-medium">اطمینان</th>
                        <th className="pb-3 text-right font-medium">قیمت Close</th>
                        <th className="pb-3 text-right font-medium">تلگرام</th>
                        <th className="pb-3 text-right font-medium">زمان</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentPatterns.map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-slate-700/20 hover:bg-surface-hover transition-colors"
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <PatternEmoji name={p.patternName} />
                              <span className="text-white font-medium">
                                {p.patternNameFa}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 text-white">{p.symbol}</td>
                          <td className="py-3">
                            <span className="rounded-md bg-surface px-2 py-0.5 text-xs text-slate-300">
                              {p.timeframe}
                            </span>
                          </td>
                          <td className="py-3">
                            <SignalBadge signal={p.signal} />
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface">
                                <div
                                  className="h-full rounded-full bg-gradient-to-l from-amber-400 to-yellow-500"
                                  style={{ width: `${p.confidence}%` }}
                                />
                              </div>
                              <span className="text-xs text-slate-400">{p.confidence}%</span>
                            </div>
                          </td>
                          <td className="py-3 text-white font-mono text-xs">{p.close.toFixed(5)}</td>
                          <td className="py-3">
                            {p.telegramSent ? (
                              <CheckCircle size={16} className="text-emerald-400" />
                            ) : (
                              <XCircle size={16} className="text-slate-600" />
                            )}
                          </td>
                          <td className="py-3 text-xs text-slate-400">
                            {new Date(p.detectedAt).toLocaleString("fa-IR")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============== SETTINGS TAB ============== */}
        {activeTab === "settings" && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Forex API Settings */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                <Key size={18} className="text-amber-400" />
                تنظیمات API فارکس (Twelve Data)
              </h3>
              <div className="space-y-4">
                <div
                  className={`rounded-xl p-4 ${
                    stats?.forexApiConfigured
                      ? "bg-emerald-500/10 border border-emerald-500/30"
                      : "bg-red-500/10 border border-red-500/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {stats?.forexApiConfigured ? (
                      <CheckCircle size={24} className="text-emerald-400" />
                    ) : (
                      <XCircle size={24} className="text-red-400" />
                    )}
                    <div>
                      <p className={`font-semibold ${stats?.forexApiConfigured ? "text-emerald-300" : "text-red-300"}`}>
                        {stats?.forexApiConfigured
                          ? "✅ API متصل است"
                          : "❌ API تنظیم نشده"}
                      </p>
                      <p className="text-sm text-slate-400 mt-1">
                        {stats?.forexApiConfigured
                          ? "می‌توانید بازار فارکس را اسکن کنید."
                          : "برای دریافت داده‌های فارکس، API Key رایگان را دریافت کنید."}
                      </p>
                    </div>
                  </div>
                </div>

                {!stats?.forexApiConfigured && (
                  <div className="rounded-xl bg-surface/60 p-4">
                    <p className="font-semibold text-amber-400 mb-3">🔑 دریافت API Key رایگان (۲ دقیقه)</p>
                    <ol className="list-decimal list-inside space-y-2 text-slate-400 mr-2 text-sm">
                      <li>
                        به سایت{" "}
                        <a
                          href="https://twelvedata.com/register"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-400 underline inline-flex items-center gap-1"
                        >
                          twelvedata.com <ExternalLink size={12} />
                        </a>{" "}
                        بروید
                      </li>
                      <li>با ایمیل رایگان ثبت‌نام کنید (نیاز به VPN نیست)</li>
                      <li>API Key خود را از داشبورد کپی کنید</li>
                      <li>در فایل <code className="text-amber-300">.env</code> اضافه کنید:</li>
                    </ol>
                    <pre className="mt-3 rounded-lg bg-surface p-3 text-xs text-emerald-400 overflow-x-auto" dir="ltr">
                      {`TWELVEDATA_API_KEY=your_api_key_here`}
                    </pre>
                    <p className="mt-3 text-xs text-slate-500">
                      💡 پلن رایگان: ۸۰۰ درخواست در روز (کافی برای اسکن هر ۵ دقیقه)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Telegram Settings */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                <Send size={18} className="text-blue-400" />
                تنظیمات تلگرام
              </h3>
              <div className="space-y-4">
                <div
                  className={`rounded-xl p-4 ${
                    stats?.telegramConfigured
                      ? "bg-emerald-500/10 border border-emerald-500/30"
                      : "bg-amber-500/10 border border-amber-500/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {stats?.telegramConfigured ? (
                      <CheckCircle size={24} className="text-emerald-400" />
                    ) : (
                      <AlertTriangle size={24} className="text-amber-400" />
                    )}
                    <div>
                      <p className={`font-semibold ${stats?.telegramConfigured ? "text-emerald-300" : "text-amber-300"}`}>
                        {stats?.telegramConfigured
                          ? "✅ تلگرام متصل است"
                          : "⚠️ تلگرام در انتظار تأیید"}
                      </p>
                      <p className="text-sm text-slate-400 mt-1">
                        {stats?.telegramConfigured
                          ? "ربات آماده ارسال هشدار است. یک پیام تست ارسال کنید!"
                          : "Token و Chat ID شما در فایل .env ذخیره شده است."}
                      </p>
                    </div>
                  </div>
                </div>

                {stats?.telegramConfigured && (
                  <button
                    onClick={testTelegram}
                    disabled={testingTelegram}
                    className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors disabled:opacity-50"
                  >
                    <Send size={14} className="inline ml-1" />
                    {testingTelegram ? "در حال ارسال..." : "ارسال پیام تست"}
                  </button>
                )}
              </div>
            </div>

            {/* Patterns Reference */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="mb-4 text-base font-semibold text-white flex items-center gap-2">
                🕯️ الگوهای قابل تشخیص
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { emoji: "⚖️", name: "دوجی (Doji)", desc: "بدنه بسیار کوچک - نشانه تردید بازار", signal: "خنثی" },
                  { emoji: "🔨", name: "چکش (Hammer)", desc: "سایه پایینی بلند - سیگنال بازگشت صعودی", signal: "صعودی" },
                  { emoji: "🌠", name: "ستاره دنباله‌دار (Shooting Star)", desc: "سایه بالایی بلند - سیگنال بازگشت نزولی", signal: "نزولی" },
                  { emoji: "🟢", name: "پوشای صعودی (Bullish Engulfing)", desc: "کندل صعودی که قبلی را پوشش می‌دهد", signal: "صعودی" },
                  { emoji: "🔴", name: "پوشای نزولی (Bearish Engulfing)", desc: "کندل نزولی که قبلی را پوشش می‌دهد", signal: "نزولی" },
                  { emoji: "📍", name: "سایه بالایی بلند (Long Upper Wick)", desc: "فشار فروش قوی در بالا", signal: "نزولی" },
                  { emoji: "📌", name: "سایه پایینی بلند (Long Lower Wick)", desc: "فشار خرید قوی در پایین", signal: "صعودی" },
                ].map((p) => (
                  <div key={p.name} className="rounded-xl bg-surface/60 p-4 hover:bg-surface-hover transition-colors">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{p.emoji}</span>
                      <div>
                        <p className="font-semibold text-white text-sm">{p.name}</p>
                        <p className="text-xs text-slate-400 mt-1">{p.desc}</p>
                        <span className={`inline-block mt-2 text-xs px-2 py-0.5 rounded-full ${
                          p.signal === "صعودی" ? "bg-emerald-500/20 text-emerald-400" :
                          p.signal === "نزولی" ? "bg-red-500/20 text-red-400" :
                          "bg-slate-500/20 text-slate-400"
                        }`}>
                          {p.signal}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-700/30 py-4">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-slate-600">
          📈 FX Hawk - ربات تحلیل کندل‌استیک فارکس | ساخته‌شده با Next.js + PostgreSQL
        </div>
      </footer>
    </div>
  );
}

// ===================================================
// Stat Card Component
// ===================================================
function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "purple" | "green" | "amber";
}) {
  const colors = {
    blue: "from-blue-500/20 to-blue-600/5 text-blue-400 border-blue-500/20",
    purple: "from-purple-500/20 to-purple-600/5 text-purple-400 border-purple-500/20",
    green: "from-emerald-500/20 to-emerald-600/5 text-emerald-400 border-emerald-500/20",
    amber: "from-amber-500/20 to-amber-600/5 text-amber-400 border-amber-500/20",
  };

  return (
    <div
      className={`glass-card rounded-2xl border bg-gradient-to-br p-5 ${colors[color]}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">{title}</p>
          <p className="mt-1 text-3xl font-bold text-white">{value}</p>
        </div>
        <div className={`rounded-xl bg-surface/50 p-3 ${colors[color].split(" ").pop()}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
