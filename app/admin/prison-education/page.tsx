import { AdminGuard } from "@/app/components/auth/AdminGuard";
import PrisonAdmin from "./prison-admin";

export default function PrisonEducationAdminPage() {
  return <AdminGuard><PrisonAdmin /></AdminGuard>;
}
