"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  CalendarCheck,
  GraduationCap,
  Receipt,
  Users,
  ExternalLink,
  FileText,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Quote,
  Settings,
  ShoppingBag,
} from "lucide-react";

const LOGO_URL = "https://www.donowensfitness.com/wp-content/uploads/2021/02/don-owens-logo-1.png";

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean }>;
}> = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Clients & Sales",
    items: [
      { href: "/admin/clients", label: "Clients & Logs", icon: Users },
      { href: "/admin/orders", label: "Orders", icon: Receipt },
      { href: "/admin/courses", label: "Courses", icon: GraduationCap },
    ],
  },
  {
    label: "Shop",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
      { href: "/admin/quotes", label: "Quote Requests", icon: ShoppingBag },
    ],
  },
  {
    label: "Website Leads",
    items: [
      { href: "/admin/inquiries", label: "Inquiries", icon: Inbox },
      { href: "/admin/appointments", label: "Appointments", icon: CalendarCheck },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/blog", label: "Blog Posts", icon: FileText },
      { href: "/admin/comments", label: "Comments", icon: MessageSquare },
      { href: "/admin/testimonials", label: "Testimonials", icon: Quote },
      { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
    ],
  },
  {
    label: "System",
    items: [{ href: "/admin/settings", label: "Settings & Security", icon: Settings }],
  },
];

export function AdminSidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <div className="admin-brand-logo">
          <img src={LOGO_URL} alt="Don Owens Fitness" />
        </div>
        <div>
          <strong style={{ color: "#fff", fontSize: 13.5, display: "block" }}>{userName}</strong>
          <span>Admin Console</span>
        </div>
      </div>

      <nav className="admin-nav" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="admin-nav-group">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link key={item.href} href={item.href} className={active ? "active" : undefined}>
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div style={{ marginTop: "auto", display: "grid", gap: 8, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
        <Link
          href="/"
          target="_blank"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "9px 12px",
            borderRadius: 10,
            fontSize: 13.5,
            color: "rgba(255,255,255,0.75)",
          }}
        >
          <ExternalLink size={16} /> View live website
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "9px 12px",
            borderRadius: 10,
            fontSize: 13.5,
            color: "#FCA5A5",
            textAlign: "left",
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  );
}
