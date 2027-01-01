import { requireAdmin } from "../../../../site/lib/admin/auth";
import { ContentScreen } from "../_components/content-screen";

export default async function PagesPage() {
  await requireAdmin();
  return <ContentScreen />;
}
