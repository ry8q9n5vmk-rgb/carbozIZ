import { requireAuth } from "@/lib/api-guard";
import { ok } from "@/lib/api-response";
import { getNotifications } from "@/lib/services/notifications";

export async function GET() {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const all = await getNotifications(g.companyId);

  // Faz 8: artık standart `ok()` envelope'u kullanıyoruz; client tarafında
  // SWR fetcher (`apiGet`) `data` alanını çözer.
  return ok({
    notifications: all.slice(0, 8),
    count: all.length,
  });
}
