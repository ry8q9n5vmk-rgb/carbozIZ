import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { canWrite, canApprove, canManageUsers } from "@/lib/permissions";
import { unauthorized, forbidden } from "@/lib/api-response";
import type { NextResponse } from "next/server";

/**
 * Route guard — her API route'un başında tekrar edilen 10-15 satırlık
 * session + companyId + rol kontrolü boilerplate'ini ortadan kaldırır.
 *
 * Kullanım:
 *
 *   export async function POST(req: NextRequest) {
 *     const g = await requireAuth({ write: true });
 *     if (!g.ok) return g.response;           // 401 veya 403 hazır döner
 *     const { companyId, session } = g;       // TypeScript garantili non-null
 *     ...
 *   }
 *
 * Dönüş tipi discriminated union: `ok: true` dalında companyId/session tiplidir;
 * `ok: false` dalında ise gönderilecek NextResponse hazırdır.
 */

type GuardOptions = {
  /** Yazma yetkisi gerekli mi? (AUDITOR rolü bloklanır) */
  write?: boolean;
  /** Onay yetkisi gerekli mi? (sadece ADMIN geçer) */
  approve?: boolean;
  /** Kullanıcı yönetimi gerekli mi? (sadece ADMIN geçer) */
  manageUsers?: boolean;
};

type GuardResult =
  | {
      ok: true;
      session: Session;
      companyId: string;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export async function requireAuth(
  options: GuardOptions = {}
): Promise<GuardResult> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.companyId) {
    return { ok: false, response: unauthorized() };
  }

  const role = session.user.role;

  if (options.write && !canWrite(role)) {
    return {
      ok: false,
      response: forbidden("Denetçi hesabı yazma işlemi yapamaz"),
    };
  }
  if (options.approve && !canApprove(role)) {
    return { ok: false, response: forbidden("Bu işlem yönetici yetkisi ister") };
  }
  if (options.manageUsers && !canManageUsers(role)) {
    return {
      ok: false,
      response: forbidden("Kullanıcı yönetimi yönetici yetkisi ister"),
    };
  }

  return { ok: true, session, companyId: session.user.companyId };
}
