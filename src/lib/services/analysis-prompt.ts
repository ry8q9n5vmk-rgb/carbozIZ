import type { AnalysisDataContext } from "./analysis-context";

/**
 * Anthropic Claude'a gönderilecek AI Analiz prompt'u — TEK kaynak.
 *
 * Prompt CarbonIZ için domain-specific kurallar içerir (Kapsam 3 gömülü
 * emisyonun "anomali" olarak yorumlanmaması, dashboard ile sayı tutarlılığı,
 * vb.). Bu sebeple route handler içinden çıkarılıp ayrı dosyaya alındı:
 *
 *   • Prompt'u versiyonlamak / A-B test etmek kolay
 *   • Route hızlı okunur (auth + servis + Anthropic call)
 *   • Prompt iyileştirmesi sırasında yan dosyaya bakman yeterli
 *
 * Sözleşme: çıktı, `client.messages.create({ messages: [{ role:"user", content }]})`'in
 * `content` alanına olduğu gibi geçer.
 */
export function buildAnalysisPrompt(ctx: AnalysisDataContext): string {
  const totalStr = ctx.totalEmissions.toFixed(2);
  const costStr = ctx.estimatedCbamCost.toFixed(2);

  return `Sen bir karbon emisyon ve CBAM (Sınırda Karbon Düzenleme Mekanizması) uzmanısın. Aşağıdaki firma verilerini analiz et ve Türkçe olarak kapsamlı bir değerlendirme yap.

${ctx.dataContext}

ÖNEMLİ KURALLAR (uymadığın takdirde analiz reddedilir):
1. "TOPLAM EMİSYON" olarak verilen değeri (${totalStr} ton CO₂e) aynen kullan; bu değer Kapsam 1 + Kapsam 2 + Kapsam 3 Gömülü toplamıdır ve dashboard'daki rakamla birebir aynıdır. Kendi hesabını yapma.
2. Kapsam 3 gömülü emisyonu (hammadde kaynaklı) CBAM için zorunlu ve geçerli bir kalemdir. ASLA "tutarsız", "aykırı veri", "outlier", "veri hatası", "hatalı giriş" ya da benzeri bir şekilde nitelendirme. Tam tersine — gömülü emisyonun ağırlığı yüksekse bu, hammadde yoğun üretim yapan bir tesisin CBAM'de karşılaşacağı temel maliyet kalemidir.
3. Aylık trendde herhangi bir ayda görülen keskin artış (örn. Şubat) büyük ihtimalle o ay hammadde alımı nedeniyle Kapsam 3 gömülü emisyonunda yaşanan artıştır. "Aylık Trend" satırındaki K1/K2/K3 ayrımına bakıp kaynağını doğru biçimde açıkla; "anomali" ya da "veri hatası" olarak sunma.
4. Tüm yorumlarını Kapsam 1, Kapsam 2 ve Kapsam 3 için ayrı ayrı yap; sadece Kapsam 1+2'ye bakıp Kapsam 3'ü görmezden gelme.

Lütfen aşağıdaki başlıklar altında analiz yap. Her başlığı ## ile başlat:

## Genel Durum Değerlendirmesi
Firmanın emisyon profilini 2-3 cümleyle özetle. Toplam ${totalStr} ton CO₂e'nin üç kapsama dağılımını açıkla (K1 %${ctx.scope1Pct}, K2 %${ctx.scope2Pct}, K3 %${ctx.scope3Pct}). Sektör ortalamasıyla kıyasla (Türk çelik sektörü için ortalama yıllık Kapsam 1+2 ≈ 50.000-200.000 ton CO₂e; hammadde gömülü emisyon ayrı değerlendirilir).

## Kritik Bulgular
En dikkat çekici 3-4 bulguyu madde işaretleriyle listele. Hangi tesis / hangi yakıt ya da hammadde en çok emisyona sebep oluyor? En yüksek ay (${ctx.peakMonthLabel}) neden öne çıkıyor — Kapsam 3 gömülü mü, Kapsam 1 yakıt mı? Hammadde yoğunluğunun CBAM maliyetine etkisine dikkat çek.

## Risk Analizi
CBAM maliyeti açısından risk seviyesini değerlendir (Düşük/Orta/Yüksek). Kapsam 3 gömülü emisyonun CBAM'de doğrudan vergiye tabi olduğunu vurgulayıp ${costStr} EUR maliyet projeksiyonunu yorumla.

## Azaltım Tavsiyeleri
Emisyonu azaltmak için 4-5 somut, uygulanabilir öneri ver. Kapsam 1 (yakıt verimliliği), Kapsam 2 (yeşil elektrik / YEK-G), ve Kapsam 3 (düşük karbonlu hammadde tedarikçisi, hurda oranını artırma vb.) için ayrı ayrı öneri sun. Her birinin tahmini azaltım potansiyelini yüzde olarak belirt.

## Öncelikli Aksiyon Planı
Hemen yapılması gereken ilk 3 adımı sırala.

Cevabını sade, anlaşılır Türkçeyle yaz. Teknik jargondan kaçın, gerekirse parantez içinde açıkla.`;
}
