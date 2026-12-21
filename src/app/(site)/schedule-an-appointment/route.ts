import { servePage } from "@/lib/html-pages";

/* Served from src/html/schedule-an-appointment.html, the original design */
export const dynamic = "force-dynamic";

export function GET() {
  return servePage("schedule-an-appointment.html");
}
