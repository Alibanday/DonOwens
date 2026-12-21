import { requireAdmin } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return fail("Unauthorized", 401);
  return ok({ user: session });
}
