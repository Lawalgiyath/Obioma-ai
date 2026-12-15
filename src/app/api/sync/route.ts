import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { ensureAppSchema, getPool } from "@/lib/db";
import type { Client, Order } from "@/lib/types";

export const runtime = "nodejs";

async function requireUser() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await ensureAppSchema();
    const pool = getPool();

    const [wsRes, clRes, ordRes] = await Promise.all([
      pool.query("SELECT * FROM obioma_workshops WHERE user_id = $1", [user.id]),
      pool.query("SELECT * FROM obioma_clients WHERE user_id = $1 ORDER BY last_updated DESC", [user.id]),
      pool.query("SELECT * FROM obioma_orders WHERE user_id = $1 ORDER BY updated_at DESC", [user.id]),
    ]);

    const ws = wsRes.rows[0] ?? null;
    const clients: Client[] = clRes.rows.map((r) => ({
      client_id: r.client_id,
      full_name: r.full_name,
      phone_number: r.phone_number,
      profile_type: r.profile_type === "male" ? "male" : "female",
      notes: r.notes,
      last_updated: new Date(r.last_updated).toISOString(),
      measurements: r.measurements,
    }));

    const orders: Order[] = ordRes.rows.map((r) => ({
      order_id: r.order_id,
      client_id: r.client_id,
      client_name: r.client_name,
      client_phone: r.client_phone,
      title: r.title,
      garment_type: r.garment_type,
      status: r.status,
      fabric_note: r.fabric_note,
      fabric_yards: Number(r.fabric_yards) || 0,
      total_ngn: Number(r.total_ngn) || 0,
      deposit_ngn: Number(r.deposit_ngn) || 0,
      material_cost_ngn: Number(r.material_cost_ngn) || 0,
      fitting_date: r.fitting_date,
      due_date: r.due_date,
      notes: r.notes,
      updated_at: new Date(r.updated_at).toISOString(),
    }));

    return NextResponse.json({
      workshop: ws
        ? {
            workshopName: ws.workshop_name,
            city: ws.city,
            phone: ws.phone,
            unit: ws.unit === "cm" ? "cm" : "in",
            seam: Number(ws.seam) || 0.5,
            fabricWidth: Number(ws.fabric_width) || 45,
            credits: Number(ws.credits) ?? 5,
            creditsMonth: ws.credits_month || new Date().toISOString().slice(0, 7),
          }
        : null,
      clients,
      orders,
    });
  } catch (err) {
    console.error("GET /api/sync failed:", err);
    return NextResponse.json({ error: "Sync read failed" }, { status: 500 });
  }
}

interface SyncPayload {
  workshop?: {
    workshopName?: string;
    city?: string;
    phone?: string;
    unit?: "in" | "cm";
    seam?: number;
    fabricWidth?: number;
    credits?: number;
    creditsMonth?: string;
  };
  clients?: Client[];
  orders?: Order[];
  deletedClientIds?: string[];
  deletedOrderIds?: string[];
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json()) as SyncPayload;
    await ensureAppSchema();
    const pool = getPool();

    if (body.workshop) {
      const w = body.workshop;
      await pool.query(
        `INSERT INTO obioma_workshops (user_id, workshop_name, city, phone, unit, seam, fabric_width, credits, credits_month, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           workshop_name = COALESCE(NULLIF(EXCLUDED.workshop_name, ''), obioma_workshops.workshop_name),
           city = COALESCE(NULLIF(EXCLUDED.city, ''), obioma_workshops.city),
           phone = COALESCE(NULLIF(EXCLUDED.phone, ''), obioma_workshops.phone),
           unit = EXCLUDED.unit,
           seam = EXCLUDED.seam,
           fabric_width = EXCLUDED.fabric_width,
           credits = EXCLUDED.credits,
           credits_month = EXCLUDED.credits_month,
           updated_at = NOW()`,
        [
          user.id,
          w.workshopName ?? "",
          w.city ?? "",
          w.phone ?? "",
          w.unit === "cm" ? "cm" : "in",
          Number(w.seam) || 0.5,
          Number(w.fabricWidth) || 45,
          Number.isFinite(w.credits) ? w.credits : 5,
          w.creditsMonth ?? new Date().toISOString().slice(0, 7),
        ],
      );
    }

    if (Array.isArray(body.deletedClientIds) && body.deletedClientIds.length > 0) {
      await pool.query("DELETE FROM obioma_clients WHERE user_id = $1 AND client_id = ANY($2::text[])", [
        user.id,
        body.deletedClientIds,
      ]);
    }

    if (Array.isArray(body.deletedOrderIds) && body.deletedOrderIds.length > 0) {
      await pool.query("DELETE FROM obioma_orders WHERE user_id = $1 AND order_id = ANY($2::text[])", [
        user.id,
        body.deletedOrderIds,
      ]);
    }

    if (Array.isArray(body.clients)) {
      for (const c of body.clients.slice(0, 500)) {
        if (!c?.client_id || !c?.full_name || !c?.measurements) continue;
        await pool.query(
          `INSERT INTO obioma_clients (user_id, client_id, full_name, phone_number, profile_type, notes, measurements, last_updated)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::timestamptz)
           ON CONFLICT (user_id, client_id) DO UPDATE SET
             full_name = EXCLUDED.full_name,
             phone_number = EXCLUDED.phone_number,
             profile_type = EXCLUDED.profile_type,
             notes = EXCLUDED.notes,
             measurements = EXCLUDED.measurements,
             last_updated = EXCLUDED.last_updated
           WHERE EXCLUDED.last_updated >= obioma_clients.last_updated`,
          [
            user.id,
            c.client_id,
            c.full_name,
            c.phone_number ?? "",
            c.profile_type === "male" ? "male" : "female",
            c.notes ?? "",
            JSON.stringify(c.measurements),
            c.last_updated || new Date().toISOString(),
          ],
        );
      }
    }

    if (Array.isArray(body.orders)) {
      for (const o of body.orders.slice(0, 500)) {
        if (!o?.order_id || !o?.title) continue;
        await pool.query(
          `INSERT INTO obioma_orders (
             user_id, order_id, client_id, client_name, client_phone, title, garment_type, status,
             fabric_note, fabric_yards, total_ngn, deposit_ngn, material_cost_ngn, fitting_date, due_date, notes, updated_at
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::timestamptz)
           ON CONFLICT (user_id, order_id) DO UPDATE SET
             client_id = EXCLUDED.client_id,
             client_name = EXCLUDED.client_name,
             client_phone = EXCLUDED.client_phone,
             title = EXCLUDED.title,
             garment_type = EXCLUDED.garment_type,
             status = EXCLUDED.status,
             fabric_note = EXCLUDED.fabric_note,
             fabric_yards = EXCLUDED.fabric_yards,
             total_ngn = EXCLUDED.total_ngn,
             deposit_ngn = EXCLUDED.deposit_ngn,
             material_cost_ngn = EXCLUDED.material_cost_ngn,
             fitting_date = EXCLUDED.fitting_date,
             due_date = EXCLUDED.due_date,
             notes = EXCLUDED.notes,
             updated_at = EXCLUDED.updated_at
           WHERE EXCLUDED.updated_at >= obioma_orders.updated_at`,
          [
            user.id,
            o.order_id,
            o.client_id ?? "",
            o.client_name ?? "",
            o.client_phone ?? "",
            o.title,
            o.garment_type ?? "gown",
            o.status ?? "measured",
            o.fabric_note ?? "",
            Number(o.fabric_yards) || 0,
            Math.round(Number(o.total_ngn) || 0),
            Math.round(Number(o.deposit_ngn) || 0),
            Math.round(Number(o.material_cost_ngn) || 0),
            o.fitting_date ?? "",
            o.due_date ?? "",
            o.notes ?? "",
            o.updated_at || new Date().toISOString(),
          ],
        );
      }
    }

    return await GET();
  } catch (err) {
    console.error("POST /api/sync failed:", err);
    return NextResponse.json({ error: "Sync write failed" }, { status: 500 });
  }
}
