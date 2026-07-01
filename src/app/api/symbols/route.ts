// ===================================================
// API مدیریت نمادها
// GET    /api/symbols - لیست نمادها
// POST   /api/symbols - اضافه کردن نماد جدید
// DELETE /api/symbols - حذف نماد
// ===================================================

import { db } from "@/db";
import { watchedSymbols } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// لیست نمادها
export async function GET() {
  try {
    const symbols = await db.select().from(watchedSymbols);
    return Response.json({ symbols });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}

// اضافه کردن نماد جدید
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { symbol?: string; displayName?: string };
    const symbol = body.symbol?.toUpperCase();
    const displayName = body.displayName || symbol;

    if (!symbol) {
      return Response.json({ error: "Symbol is required" }, { status: 400 });
    }

    // بررسی تکراری نبودن
    const existing = await db
      .select()
      .from(watchedSymbols)
      .where(eq(watchedSymbols.symbol, symbol));

    if (existing.length > 0) {
      return Response.json(
        { error: "Symbol already exists" },
        { status: 409 },
      );
    }

    const result = await db
      .insert(watchedSymbols)
      .values({ symbol, displayName: displayName || symbol })
      .returning();

    return Response.json({ symbol: result[0] }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}

// حذف نماد
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return Response.json({ error: "ID is required" }, { status: 400 });
    }

    await db.delete(watchedSymbols).where(eq(watchedSymbols.id, parseInt(id)));
    return Response.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown";
    return Response.json({ error: msg }, { status: 500 });
  }
}
