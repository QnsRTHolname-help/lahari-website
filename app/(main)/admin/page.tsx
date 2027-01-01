import { requireAdmin } from "../../../site/lib/admin/auth";
import { Dashboard } from "./_components/dashboard";

export default async function DashboardPage() {
  await requireAdmin();
  return <Dashboard />;
}
