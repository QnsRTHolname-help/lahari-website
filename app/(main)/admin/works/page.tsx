import { requireAdmin } from "../../../../site/lib/admin/auth";
import { RecordScreen } from "../_components/record-screen";

export default async function WorksPage() {
  await requireAdmin();
  return <RecordScreen resource="works" />;
}
