import { redirect } from "next/navigation";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { getCurrentUser, isAdmin } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdmin(user)) redirect("/");

  return (
    <div className="a-admin-root" dir="rtl">
      <AdminTopBar user={user} />
      <div className="a-admin-content">{children}</div>
    </div>
  );
}
