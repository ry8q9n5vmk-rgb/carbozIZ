/**
 * Yetkilendirme katmanı.
 *
 * Sistemde üç rol vardır:
 *   - ADMIN   : Şirket yöneticisi. Tüm veriler üzerinde yazma + onay yetkisi.
 *   - USER    : Veri giriş kullanıcısı. Kayıt oluşturabilir, onaya gönderebilir.
 *   - AUDITOR : Denetçi. Tüm verileri görüntüleyebilir; hiçbir yazma yetkisi yoktur.
 *
 * Emisyon kayıtları dört statüden birine sahip olur:
 *   DRAFT      → Taslak (kullanıcı düzenleyebilir)
 *   PENDING    → Onay Bekliyor (kullanıcı gönderdi, admin inceliyor)
 *   VERIFIED   → Doğrulandı (admin onayladı; kilitlidir)
 *   REJECTED   → Reddedildi (admin reddetti; kullanıcı düzeltip yeniden gönderir)
 *
 * NOT (Faz 2 sonrası): Statü görsel etiketleri ve rol etiketleri buradan
 * `src/lib/labels/`'a taşındı. Bu modül sadece **mantıksal** kontrolleri tutar
 * (rol kontrolleri + state machine).
 */

export const ROLES = ["ADMIN", "USER", "AUDITOR"] as const;
export type Role = (typeof ROLES)[number];

export const EMISSION_STATUSES = [
  "DRAFT",
  "PENDING",
  "VERIFIED",
  "REJECTED",
] as const;
export type EmissionStatus = (typeof EMISSION_STATUSES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Yönetici",
  USER: "Kullanıcı",
  AUDITOR: "Denetçi",
};

/* -------------------------- rol yardımcıları -------------------------- */

export function isAdmin(role?: string | null): boolean {
  return role === "ADMIN";
}

export function isAuditor(role?: string | null): boolean {
  return role === "AUDITOR";
}

/** Yazma (create/update/delete) yetkisi. Denetçi hariç herkes. */
export function canWrite(role?: string | null): boolean {
  return role === "ADMIN" || role === "USER";
}

/** Onay/ret yetkisi. Sadece yönetici. */
export function canApprove(role?: string | null): boolean {
  return role === "ADMIN";
}

/** Kullanıcı yönetimi (denetçi ekleme/silme) yetkisi. Sadece yönetici. */
export function canManageUsers(role?: string | null): boolean {
  return role === "ADMIN";
}

/* ---------------- Emisyon kaydı durum geçişleri (state machine) ---------------- */

/**
 * Rol bazlı geçerli statü geçişlerini döndürür.
 * Döngüsel import'u önlemek için burada tutulur.
 */
export function allowedTransitions(
  current: EmissionStatus,
  role?: string | null
): EmissionStatus[] {
  if (!canWrite(role)) return [];
  const admin = isAdmin(role);
  switch (current) {
    case "DRAFT":
      // Kullanıcı/yönetici onaya gönderir.
      return ["PENDING"];
    case "PENDING":
      // Yönetici onaylar veya reddeder; kullanıcı geri çekebilir.
      return admin ? ["VERIFIED", "REJECTED", "DRAFT"] : ["DRAFT"];
    case "REJECTED":
      // Düzeltip yeniden taslağa al.
      return ["DRAFT"];
    case "VERIFIED":
      // Onaylanmış kayıt kilitlidir; sadece yönetici kilidi açabilir.
      return admin ? ["DRAFT"] : [];
  }
}

export function canTransition(
  from: EmissionStatus,
  to: EmissionStatus,
  role?: string | null
): boolean {
  return allowedTransitions(from, role).includes(to);
}
