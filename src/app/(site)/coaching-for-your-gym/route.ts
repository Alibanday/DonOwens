import { servePage } from "@/lib/html-pages";

/* Served from src/html/coaching-for-your-gym.html, the original design */
export const dynamic = "force-dynamic";

export function GET() {
  return servePage("coaching-for-your-gym.html");
}
