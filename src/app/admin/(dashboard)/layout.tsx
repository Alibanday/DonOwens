import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) {
    // The cookie is still signed but the account is gone or switched off: sign out instead of looping
    redirect("/admin/login?signedOut=1");
  }

  return (
    <div className="admin-shell">
      <AdminSidebar userName={admin.name} />
      <div className="admin-main">
        <header className="admin-topbar">
          <strong style={{ fontSize: 14.5, color: "var(--ink)" }}>
            Don Owens Fitness — Backend Administration
          </strong>
          <span style={{ fontSize: 13, color: "var(--steel)" }}>{admin.email}</span>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
