import {
  Shield,
  Lock,
  KeyRound,
  Building2,
  FileLock2,
  EyeOff,
  Database,
  Server,
  UserCheck,
  ScrollText,
} from "lucide-react";

/**
 * Veri Güvenliği ve Gizlilik Sözleşmesi metin paneli.
 *
 * Hem landing page (RSC) hem de Ayarlar sayfasından (client component) kullanılır.
 * Sunucu/istemci ayrımı olmaması için hook içermez ve "use client" yönergesi taşımaz.
 */

type Variant = "landing" | "settings";

interface SecurityInfoProps {
  variant?: Variant;
}

const ENCRYPTION_ITEMS = [
  {
    icon: Lock,
    title: "AES-256 ile Sunucu Tarafı Şifreleme",
    desc: "Tüm emisyon kayıtları, fatura belgeleri ve CBAM raporları, endüstri standardı AES-256 algoritması ile disk üzerinde şifrelenmiş olarak saklanır.",
  },
  {
    icon: KeyRound,
    title: "TLS 1.3 ile Uçtan Uca İletim",
    desc: "Tarayıcınız ile platform arasındaki her HTTP isteği TLS 1.3 üzerinden şifrelenir; form verileri, yüklenen PDF'ler ve API çağrıları hiçbir zaman açık metin olarak ağa çıkmaz.",
  },
  {
    icon: Database,
    title: "Yedekler de Şifreli",
    desc: "Günlük otomatik yedekler, bağımsız KMS anahtarlarıyla şifrelenerek farklı bir coğrafi bölgede saklanır. Anahtar rotasyonu 90 günde bir otomatik olarak uygulanır.",
  },
  {
    icon: Server,
    title: "AB Veri İkametgâhı",
    desc: "Veritabanı ve dosya sunucuları Avrupa Birliği sınırları içinde barındırılır. KVKK ve GDPR gerekliliklerine uygun olarak veriler Türkiye/AB dışına çıkarılmaz.",
  },
];

const PRIVACY_ITEMS = [
  {
    icon: Building2,
    title: "Şirket Bazlı Veri İzolasyonu",
    desc: "Her firma kendi veri alanına sahiptir. Sistemdeki hiçbir sorgu, kullanıcı veya rapor başka bir firmanın emisyon verisine erişemez; veritabanı düzeyinde şirket kimliği (companyId) zorunlu filtre olarak uygulanır.",
  },
  {
    icon: EyeOff,
    title: "Üçüncü Taraflarla Paylaşılmaz",
    desc: "Verileriniz reklam, pazarlama veya model eğitimi amacıyla hiçbir üçüncü tarafla paylaşılmaz, satılmaz veya kiralanmaz. Yalnızca yasal mercilerin resmi talebi hâlinde, mevzuatın gerektirdiği kapsamda ifşa edilebilir.",
  },
  {
    icon: UserCheck,
    title: "Rol Bazlı Erişim Kontrolü",
    desc: "Yönetici, Kullanıcı ve Denetçi rolleri ayrı yetkilere sahiptir. Denetçi hesapları yalnız okuma amaçlıdır; onay, düzenleme ve silme işlemleri yalnız yetkili yönetici hesaplarıyla gerçekleştirilebilir.",
  },
  {
    icon: ScrollText,
    title: "KVKK & GDPR Uyumlu İşleme",
    desc: "Kişisel veriler yalnızca CBAM uyum sürecinin yürütülmesi amacıyla, Kanun'un 5. ve 6. maddelerindeki hukuki sebeplere dayanılarak işlenir. Veri sahipleri, KVKK md. 11 kapsamındaki tüm haklarını destek@carboniz.com üzerinden kullanabilir.",
  },
];

export default function SecurityInfo({ variant = "landing" }: SecurityInfoProps) {
  const isLanding = variant === "landing";

  return (
    <div className={isLanding ? "space-y-16" : "space-y-10"}>
      {/* Başlık */}
      {isLanding && (
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1 text-xs font-medium text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            Veri Güvenliği ve Gizlilik
          </div>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            Emisyon verileriniz size aittir — sadece sizin görebileceğiniz şekilde saklanır.
          </h2>
          <p className="mt-4 text-base text-slate-400 leading-relaxed">
            CarbonIZ; CBAM uyum verilerinin hassasiyetinin farkında olarak
            platformunu uçtan uca şifreleme, şirket bazlı veri izolasyonu ve
            sıkı erişim denetimleri üzerine inşa etmiştir. Aşağıdaki teknik
            ve yasal önlemler tüm planlarımızda varsayılan olarak uygulanır.
          </p>
        </div>
      )}

      {/* İki kart yan yana */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Veri Güvenliği */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${
            isLanding
              ? "border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.06] via-white/[0.02] to-transparent"
              : "border-emerald-500/20 bg-[#0F172A]"
          }`}
        >
          <div className="absolute -top-20 -right-20 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/30">
                <Shield className="h-5 w-5 text-emerald-300" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Veri Güvenliği</h3>
                <p className="text-xs text-slate-400">
                  Uçtan uca şifreleme ve altyapı denetimleri
                </p>
              </div>
            </div>

            <ul className="mt-6 space-y-4">
              {ENCRYPTION_ITEMS.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06]">
                    <item.icon className="h-4 w-4 text-emerald-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-white/[0.05]">
              {["AES-256", "TLS 1.3", "ISO 27001 Uyumlu", "SOC 2 Type II Hedefli", "KVKK / GDPR"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Gizlilik Sözleşmesi */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${
            isLanding
              ? "border-sky-500/20 bg-gradient-to-b from-sky-500/[0.06] via-white/[0.02] to-transparent"
              : "border-sky-500/20 bg-[#0F172A]"
          }`}
        >
          <div className="absolute -top-20 -right-20 h-48 w-48 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 ring-1 ring-sky-500/30">
                <FileLock2 className="h-5 w-5 text-sky-300" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Gizlilik Sözleşmesi
                </h3>
                <p className="text-xs text-slate-400">
                  Verileriniz yalnızca sizin firmanız tarafından görülebilir
                </p>
              </div>
            </div>

            <ul className="mt-6 space-y-4">
              {PRIVACY_ITEMS.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06]">
                    <item.icon className="h-4 w-4 text-sky-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-xl bg-[#0B1424] border border-white/[0.04] p-4">
              <p className="text-xs font-semibold text-slate-300">
                Veri Sahibi Haklarınız (KVKK md. 11)
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
                İşlenen kişisel verileriniz hakkında bilgi talep etme,
                düzeltilmesini, silinmesini veya yok edilmesini isteme ve
                verilerin aktarıldığı üçüncü kişiler hakkında bilgi alma
                haklarına sahipsiniz. Başvurularınızı{" "}
                <a
                  href="mailto:kvkk@carboniz.com"
                  className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
                >
                  kvkk@carboniz.com
                </a>{" "}
                adresine iletebilirsiniz; başvurunuz en geç 30 gün içinde
                yanıtlanır.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Özet şerit — yalnızca landing'de */}
      {isLanding && (
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-3 text-center">
            <div>
              <p className="text-3xl font-bold text-emerald-400">AES-256</p>
              <p className="mt-1 text-xs text-slate-400">Sunucu tarafı veri şifrelemesi</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-sky-400">0</p>
              <p className="mt-1 text-xs text-slate-400">
                Firmalar arası veri paylaşımı
              </p>
            </div>
            <div>
              <p className="text-3xl font-bold text-amber-400">AB</p>
              <p className="mt-1 text-xs text-slate-400">Veri barındırma bölgesi</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
