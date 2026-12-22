/* Small helpers shared by the admin pages */

export function money(cents: number | null | undefined, empty = "—") {
  if (cents == null) return empty;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function centsToInput(cents: number | null | undefined) {
  return cents == null ? "" : (cents / 100).toFixed(2).replace(/\.00$/, "");
}

export function dateInput(value: string | null | undefined) {
  return value ? value.slice(0, 10) : "";
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

/* Sends JSON to an admin API and returns { ok, data, error } */
export async function api<T = unknown>(url: string, method = "GET", body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) {
    const issues = json.issues ? Object.values(json.issues as Record<string, string[]>).flat()[0] : null;
    return { ok: false as const, data: null, error: (issues as string) || json.error || "Something went wrong." };
  }
  return { ok: true as const, data: json.data as T, error: null };
}

export function label(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export const PROGRAMS = ["One on one coaching", "Coaching for your gym", "Nutrition coaching", "Course"];
