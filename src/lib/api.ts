import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, issues?: Record<string, string[]>) {
  return NextResponse.json(
    { ok: false, error: message, ...(issues ? { issues } : {}) },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof Error && err.name === "AdminError") {
    return fail(err.message, (err as Error & { status?: number }).status ?? 400);
  }
  if (err instanceof ZodError) {
    return fail("Please check the form fields and try again.", 422, err.flatten().fieldErrors as Record<string, string[]>);
  }
  const code = (err as { code?: string })?.code;
  if (code === "P2002") {
    return fail("A record with that unique value already exists.", 409);
  }
  if (code === "P2025") {
    return fail("Record not found.", 404);
  }
  console.error("[API Error]", err);
  return fail("Something went wrong on the server. Please try again.", 500);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
