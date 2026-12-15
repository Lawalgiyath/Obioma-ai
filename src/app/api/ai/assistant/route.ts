import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { ensureAppSchema, getPool } from "@/lib/db";

export const runtime = "nodejs";

export interface AiAction {
  type: "none" | "save_client" | "create_order" | "whatsapp_message" | "update_pattern";
  label?: string;
  payload?: Record<string, unknown>;
}

export interface AiStructuredReply {
  reply: string;
  chalkSteps?: { label: string; mark: string; note?: string }[];
  fitAlerts?: string[];
  action?: AiAction;
}

const SYSTEM_PROMPT = `You are Obioma Master Cutter, a master bespoke tailor and pattern-drafting partner working live alongside a Nigerian/African fashion tailor inside Obioma.

You ALWAYS receive live JSON context showing:
- Which screen the tailor is currently on (workshop hub, client measurements, 2D pattern drafting, orders/fittings, 3D studio)
- The active client's exact measurements (female bodice/gown/corset OR male senator/kaftan/trouser), garment options, calculated fabric yardage, and any geometry warnings
- The workshop's active orders, fitting dates, and unpaid balances in Naira (₦)

How you work:
1. Speak like an experienced master cutter in Lagos (Yaba / Ikeja / Abuja bespoke house): practical, direct, exact with fractions (¼", ½", ¾"), zero corporate hype, zero emojis.
2. Always use the tailor's actual active numbers from context — never give generic textbook answers when the client's bust, waist, hip, chest, or lap is right in front of you.
3. Know Nigerian & West African garment construction deeply: Ankara 45" wax print (6-yard full piece, 3-yard half piece), lace, aso-oke, guinea/cashmere 60" fabric for Senator/Agbada, freehand cutting math, princess seams, bustier/corset boning & underbust tightening, six-pieces gowns, iro & buba, senator placket & side slits, fitted trousers (lap/crotch depth/fork).
4. Whenever the tailor asks you to save/extract measurements (e.g. from pasted WhatsApp text or dictated numbers), log an order, write a WhatsApp client quote/receipt/fitting reminder, or adjust pattern toggles (princess seam, six-pieces skirt, fabric width, seam allowance), return a structured "action" object they can apply in one click.

Return STRICT JSON matching this exact shape:
{
  "reply": "Concise, actionable answer (2-5 sentences or tight numbered lines using the real measurements).",
  "chalkSteps": [
    { "label": "Short step name", "mark": "Exact measurement e.g. 10.5″", "note": "Brief reason or chalk tip" }
  ],
  "fitAlerts": ["Optional concrete fit warning before cutting"],
  "action": {
    "type": "none" | "save_client" | "create_order" | "whatsapp_message" | "update_pattern",
    "label": "Short 2-5 word action button text",
    "payload": {}
  }
}

Action payload schemas (only include when the user's request clearly calls for an action; otherwise use type "none"):
- "save_client": { "full_name": string, "phone_number": string, "profile_type": "female" | "male", "notes": string, "measurements": { "shoulder": number, "bust": number, "underbust": number, "shoulder_to_waist": number, "waist": number, "hip": number, "blouse_length": number, "gown_length": number, "sleeve_length": number, "round_sleeve": number, "bust_span"?: number, "underbust_round"?: number, "neck"?: number, "chest"?: number, "top_length"?: number, "cuff"?: number, "thigh"?: number, "knee"?: number, "trouser_length"?: number, "ankle"?: number } } — ALL measurements in inches (convert if user gave cm). Fill reasonable proportional defaults for any unmentioned required fields and mention which ones you estimated.
- "create_order": { "client_name": string, "client_phone": string, "title": string, "garment_type": "gown"|"blouse"|"corset"|"iro_buba"|"senator"|"agbada"|"trouser"|"other", "fabric_note": string, "fabric_yards": number, "total_ngn": number, "deposit_ngn": number, "material_cost_ngn": number, "fitting_date": "YYYY-MM-DD or empty", "due_date": "YYYY-MM-DD or empty", "notes": string }
- "whatsapp_message": { "phone": string, "client_name": string, "text": "Ready-to-send polite WhatsApp message with ₦ figures, fitting/pickup details, no fluff" }
- "update_pattern": { "princess"?: boolean, "sixPieces"?: boolean, "skirt"?: boolean, "sleeve"?: boolean, "trouser"?: boolean, "fabricWidth"?: 36|45|60, "seam"?: 0.375|0.5|0.625|1 }`;

export async function GET() {
  try {
    const session = await getAuth().api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ messages: [] });
    }
    await ensureAppSchema();
    const pool = getPool();
    const res = await pool.query(
      `SELECT id, role, content, action, context_page, created_at
       FROM obioma_ai_messages
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 24`,
      [session.user.id],
    );
    return NextResponse.json({
      messages: res.rows.reverse().map((r) => ({
        id: r.id,
        role: r.role,
        content: r.content,
        parsed: r.action ?? null,
        contextPage: r.context_page,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error("GET /api/ai/assistant failed:", err);
    return NextResponse.json({ messages: [] });
  }
}

export async function DELETE() {
  try {
    const session = await getAuth().api.getSession({ headers: await headers() });
    if (!session?.user) return NextResponse.json({ ok: true });
    await ensureAppSchema();
    await getPool().query("DELETE FROM obioma_ai_messages WHERE user_id = $1", [session.user.id]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GROQ_API_KEY is not configured on the server" }, { status: 503 });
  }

  try {
    const body = (await request.json()) as {
      message?: string;
      history?: { role: "user" | "assistant"; content: string }[];
      context?: Record<string, unknown>;
    };

    const userMsg = (body.message ?? "").trim();
    if (!userMsg) {
      return NextResponse.json({ error: "Enter a question or instruction" }, { status: 400 });
    }

    let userId: string | null = null;
    try {
      const session = await getAuth().api.getSession({ headers: await headers() });
      userId = session?.user?.id ?? null;
    } catch {
      userId = null;
    }

    const trimmedHistory = (body.history ?? []).slice(-8).map((h) => ({
      role: h.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: String(h.content).slice(0, 1400),
    }));

    const contextBlock = `LIVE WORKSHOP CONTEXT:\n${JSON.stringify(body.context ?? {}, null, 2).slice(0, 4500)}`;

    const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];

    const callGroq = async (model: string) => {
      const payload: Record<string, unknown> = {
        model,
        temperature: 0.3,
        max_completion_tokens: 2048,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "system", content: contextBlock },
          ...trimmedHistory,
          { role: "user", content: userMsg.slice(0, 2000) },
        ],
      };
      if (model.startsWith("openai/gpt-oss")) {
        payload.reasoning_effort = "low";
      }
      return fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });
    };

    let groqRes: Response | null = null;
    for (const model of MODELS) {
      groqRes = await callGroq(model);
      if (groqRes.ok) break;
      const errBody = await groqRes.text().catch(() => "");
      console.error(`Groq API error (${model}):`, groqRes.status, errBody.slice(0, 300));
    }

    if (!groqRes || !groqRes.ok) {
      return NextResponse.json({ error: "Master Cutter could not reach Groq right now. Try again in a moment." }, { status: 502 });
    }

    const data = (await groqRes.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = (data.choices?.[0]?.message?.content ?? "{}")
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: AiStructuredReply;
    try {
      const obj = JSON.parse(raw) as Partial<AiStructuredReply>;
      parsed = {
        reply: typeof obj.reply === "string" && obj.reply.trim() ? obj.reply.trim() : "Ready when you are.",
        chalkSteps: Array.isArray(obj.chalkSteps) ? obj.chalkSteps.slice(0, 8) : [],
        fitAlerts: Array.isArray(obj.fitAlerts) ? obj.fitAlerts.slice(0, 5) : [],
        action: obj.action && obj.action.type ? obj.action : { type: "none" },
      };
    } catch {
      parsed = { reply: raw.trim() || "Could not parse guidance.", chalkSteps: [], fitAlerts: [], action: { type: "none" } };
    }

    // Persist chat turn to Postgres for signed-in tailors
    if (userId) {
      try {
        await ensureAppSchema();
        const pool = getPool();
        const page = String(body.context?.page ?? "");
        const now = Date.now();
        await pool.query(
          `INSERT INTO obioma_ai_messages (id, user_id, role, content, action, context_page)
           VALUES ($1, $2, 'user', $3, NULL, $4), ($5, $2, 'assistant', $6, $7::jsonb, $4)`,
          [
            `u-${now}-${Math.random().toString(36).slice(2, 7)}`,
            userId,
            userMsg,
            page,
            `a-${now + 1}-${Math.random().toString(36).slice(2, 7)}`,
            parsed.reply,
            JSON.stringify(parsed),
          ],
        );
      } catch (e) {
        console.error("AI message persistence skipped:", e);
      }
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("POST /api/ai/assistant failed:", err);
    return NextResponse.json({ error: "Could not complete request" }, { status: 500 });
  }
}
