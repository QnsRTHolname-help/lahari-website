import { requireAdmin } from "../../../../site/lib/admin/auth";
import { ContactScreen } from "../_components/contact-screen";

export default async function ContactPage() {
  await requireAdmin();
  return <ContactScreen />;
}
