/**
 * Dashboard canlı tazeleme yardımcısı.
 *
 * Herhangi bir mutation (emisyon kaydı, tesis, CBAM raporu, kullanıcı,
 * ayar, vs.) sonrasında tüm dashboard altındaki Server Component ağacının
 * cache'ini invalidate eder. Böylece bir sayfada yapılan değişiklik,
 * diğer tüm sayfalardaki türetilmiş değerleri (toplam emisyon, CBAM
 * maliyeti, scope dağılımı, pik ay, vs.) bir sonraki renderda anında
 * günceller.
 *
 * "layout" tipi: sadece sayfaya değil, /dashboard layout'u altındaki tüm
 * alt sayfalara uygulanır. Yani tesis listesi değiştiğinde Dashboard
 * sayfasındaki KPI kartları da tazelenir.
 *
 * Kullanım (mutation route sonunda):
 *   import { revalidateDashboard } from "@/lib/revalidate";
 *   revalidateDashboard();
 *   return NextResponse.json(...);
 */
import { revalidatePath } from "next/cache";

export function revalidateDashboard() {
  // Tüm dashboard sayfa ağacı + root layout
  revalidatePath("/dashboard", "layout");
  // Landing'de de kullanıcı oturum bilgisi vs. gösterildiği için root'u da tazele
  revalidatePath("/", "layout");
}
