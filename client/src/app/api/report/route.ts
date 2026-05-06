import { getReport } from "../../../../server/interval-service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? "dev";
  return Response.json(getReport(userId));
}

