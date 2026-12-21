import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CalendarCheck,
  DollarSign,
  GraduationCap,
  Inbox,
  MessageSquare,
  Package,
  Receipt,
  UserPlus,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { formatShortDate } from "@/lib/slug";
import { money, label } from "@/components/admin/admin-ui";

export const dynamic = "force-dynamic";

function Section({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h2>
        <Link href={href} style={{ fontSize: 13.5, color: "var(--red)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
          View all <ArrowRight size={14} />
        </Link>
      </div>
      {children}
    </section>
  );
}

export default async function AdminOverviewPage() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    newInquiries,
    pendingAppointments,
    newQuotes,
    pendingComments,
    activeClients,
    totalClients,
    openOrders,
    monthSales,
    products,
    openCourses,
    recentOrders,
    recentLogs,
    recentInquiries,
  ] = await Promise.all([
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.appointment.count({ where: { status: "PENDING" } }),
    prisma.quoteRequest.count({ where: { status: "NEW" } }),
    prisma.blogComment.count({ where: { status: "PENDING" } }),
    prisma.client.count({ where: { status: "ACTIVE" } }),
    prisma.client.count(),
    prisma.order.count({ where: { status: { in: ["PENDING", "PAID"] } } }),
    prisma.order.aggregate({ _sum: { totalCents: true }, _count: true, where: { status: { in: ["PAID", "FULFILLED"] }, createdAt: { gte: monthStart } } }),
    prisma.product.findMany({ select: { id: true, name: true, stockQuantity: true, lowStockThreshold: true } }),
    prisma.course.count({ where: { published: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { items: { select: { name: true, quantity: true } } } }),
    prisma.clientLog.findMany({ orderBy: { loggedAt: "desc" }, take: 6, include: { client: { select: { id: true, name: true } } } }),
    prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const lowStock = products
    .filter((p) => p.stockQuantity <= p.lowStockThreshold)
    .sort((a, b) => a.stockQuantity - b.stockQuantity);

  const kpis = [
    { label: "Active clients", value: activeClients, sub: `${totalClients} clients in total`, icon: Users, href: "/admin/clients" },
    { label: "Sales this month", value: money(monthSales._sum.totalCents ?? 0), sub: `${monthSales._count} paid orders`, icon: DollarSign, href: "/admin/orders", small: true },
    { label: "Open orders", value: openOrders, sub: "Pending or paid, not yet fulfilled", icon: Receipt, href: "/admin/orders" },
    { label: "Stock alerts", value: lowStock.length, sub: `${products.length} products tracked`, icon: Boxes, href: "/admin/inventory" },
    { label: "New inquiries", value: newInquiries, sub: `${newQuotes} new quote requests`, icon: Inbox, href: "/admin/inquiries" },
    { label: "Pending appointments", value: pendingAppointments, sub: "Awaiting confirmation", icon: CalendarCheck, href: "/admin/appointments" },
    { label: "Open courses", value: openCourses, sub: "Taking sign-ups", icon: GraduationCap, href: "/admin/courses" },
    { label: "Comments to review", value: pendingComments, sub: "On blog posts", icon: MessageSquare, href: "/admin/comments" },
  ];

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Dashboard</h1>
          <p>Clients, sales, stock and website leads at a glance.</p>
        </div>
        <div className="form-actions">
          <Link href="/admin/clients" className="btn btn-sm btn-outline"><UserPlus size={15} /> Add client</Link>
          <Link href="/admin/orders" className="btn btn-sm btn-outline"><Receipt size={15} /> New order</Link>
          <Link href="/admin/courses" className="btn btn-sm btn-outline"><GraduationCap size={15} /> Add course</Link>
          <Link href="/admin/products" className="btn btn-sm"><Package size={15} /> Add product</Link>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} href={k.href} className="kpi-card">
              <div className="kpi-label">{k.label} <Icon size={16} color="#E84F4A" /></div>
              <div className="kpi-value" style={k.small ? { fontSize: 30 } : undefined}>{k.value}</div>
              <div className="kpi-sub">{k.sub}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid-2" style={{ alignItems: "start", marginBottom: 20 }}>
        <Section title="Recent orders" href="/admin/orders">
          {recentOrders.length === 0 ? (
            <p className="empty-note">No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.number}</strong> · {o.customerName}
                        <div className="muted">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}><strong>{money(o.totalCents)}</strong></td>
                      <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section title="Latest client log entries" href="/admin/clients">
          {recentLogs.length === 0 ? (
            <p className="empty-note">No sessions logged yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <tbody>
                  {recentLogs.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <Link href={`/admin/clients/${l.client.id}`}><strong>{l.client.name}</strong></Link>
                        <div className="muted">{l.title}</div>
                      </td>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>{label(l.type)}</td>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatShortDate(l.loggedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <Section title="Stock alerts" href="/admin/inventory">
          {lowStock.length === 0 ? (
            <p className="empty-note">All products are above their warning level.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <tbody>
                  {lowStock.slice(0, 6).map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.stockQuantity} left</td>
                      <td>
                        <span className={`status-badge status-${p.stockQuantity <= 0 ? "OUT" : "LOW"}`}>
                          {p.stockQuantity <= 0 ? "OUT" : "LOW"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section title="Recent website inquiries" href="/admin/inquiries">
          {recentInquiries.length === 0 ? (
            <p className="empty-note">No inquiries yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <tbody>
                  {recentInquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td>
                        <strong>{inq.name}</strong>
                        <div className="muted">{label(inq.type)} · {inq.email}</div>
                      </td>
                      <td><span className={`status-badge status-${inq.status}`}>{inq.status}</span></td>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatShortDate(inq.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

