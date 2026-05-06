import { insertInterval } from "../../../../server/interval-service";
import type { IntervalPayload } from "../../../lib/types";

export async function POST(req: Request) {
  try {
    const payload = (await req.json()) as IntervalPayload;
    insertInterval(payload);
    return Response.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

