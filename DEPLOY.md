# CarbonIZ — Deployment Rehberi

Bu doküman geliştirme ortamından üretime geçişi adım adım gösterir.

---

## Mimari Karar Özeti

| Bileşen | Geliştirme | Üretim |
|---|---|---|
| Veritabanı | SQLite (`prisma/dev.db`) | PostgreSQL (Neon / Supabase / Railway / RDS) |
| Dosya yükleme | `uploads/` (lokal FS) | Persistent volume (Railway/Fly) **veya** S3/R2 |
| Hosting | `npm run dev` | Vercel **(ek dosya çözümü gerekli)** veya Railway/Fly (volume desteği var) |
| Email | Resend | Resend (aynı) |
| AI Analiz | Anthropic API | Anthropic API (aynı) |
| Log | Console (dev) | JSON stdout → Vercel/Railway/Datadog/Sentry |
| Rate limit | In-memory Map | In-memory (tek instance) **veya** Redis (multi-instance) |

---

## 1) PostgreSQL'e Geçiş

### 1.1 Veritabanını seç

Önerilen sıraya göre opsiyonlar:

| Sağlayıcı | Free tier | Tavsiye |
|---|---|---|
| **Neon** | 0.5 GB, branching | Vercel ile en uyumlu |
| **Supabase** | 500 MB, 2 proje | Yan ürünler de ister isen |
| **Railway PG** | $5 ile birlikte | App ile aynı yerdeyse network içi |
| **AWS RDS** | — | Kurumsal, scale isteniyorsa |

Bağlantı string'ini al, formatı:
```
postgresql://USER:PASS@HOST:5432/DBNAME?sslmode=require
```

### 1.2 `schema.prisma` provider'ını değiştir

`prisma/schema.prisma` içinde:

```prisma
datasource db {
  provider = "postgresql"   // <-- "sqlite" iken bunu yap
  url      = env("DATABASE_URL")
}
```

### 1.3 SQLite migration'larını temizle, fresh PG migration üret

```bash
# SQLite-spesifik migration'ları kaldır (lokal SQLite branch'inde tutmak istersen
# önce git'e commit et, sonra siliyoruz)
rm -rf prisma/migrations

# .env'de DATABASE_URL'yi production PG bağlantısına ayarla (lokal test için
# de çalışır, ama prod DB'ye dokunma — önce ayrı bir staging DB kur)
echo 'DATABASE_URL="postgresql://..."' >> .env

# Fresh migration üret + uygula
npm run db:migrate -- --name init
```

Bu komut `prisma/migrations/<timestamp>_init/` altında ilk PG migration'ını
oluşturur ve hedef DB'ye uygular.

### 1.4 (Opsiyonel) Mevcut SQLite verisini PG'ye taşı

Önemli veri yoksa atla. Varsa: `pgloader` veya manuel script.

```bash
# Hızlı yol — SQLite'tan CSV ihraç + PG'ye COPY
sqlite3 prisma/dev.db <<EOF
.headers on
.mode csv
.output companies.csv
SELECT * FROM Company;
.output users.csv
SELECT * FROM User;
.quit
EOF

# Sonra PG'de:
# psql $DATABASE_URL -c "\copy \"Company\" FROM 'companies.csv' WITH CSV HEADER"
```

Notlar:
- Prisma cuid ID'leri portable — hash'lerin yeniden hesaplanması gerekmez
- `Attachment.filePath` lokalde `uploads/` altında relative; PG'ye taşıyınca da
  aynı kalır ama hosting sağlayıcısında o klasörün persistent olduğundan emin olun

---

## 2) Hosting Seçimi

### Yol A — Railway (en kolay, SQLite veya PG, aynı yerde dosya volume'u var)

1. **GitHub repo'yu bağla** → New Project → Deploy from Repo
2. **PostgreSQL ekle** → Add Service → Database → PostgreSQL
3. **Variables sekmesi:**
   ```
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NEXTAUTH_SECRET=<openssl rand -base64 32 ile üretin>
   NEXTAUTH_URL=https://<railway-domain>
   ANTHROPIC_API_KEY=<senin key>
   RESEND_API_KEY=<senin key>
   SUPPORT_EMAIL=destek@firman.com
   UPLOADS_DIR=/data/uploads
   LOG_LEVEL=info
   ```
4. **Volume ekle** → Mount path: `/data`
5. **Build & Start commands** (Settings → Deploy):
   ```
   Build: npm run build
   Start: npm run db:deploy && npm start
   ```
6. **Custom domain** bağla (Settings → Networking)

### Yol B — Vercel + harici servisler

1. **Repo'yu Vercel'e bağla**
2. **Veritabanı:** Neon (önerilen) → bağlantı string'ini al
3. **Dosya yükleme:** Vercel'in serverless filesystem'i geçici → S3/R2'ye
   geçilmeli. `src/app/api/attachments/route.ts` içinde `writeFile`/`readFile`
   yerine S3 SDK kullanılmalı (bu repo'da henüz yok — Yol A şu an için daha hızlı)
4. **Vercel env vars:** yukarıdaki listeyle aynı, sadece `UPLOADS_DIR` yerine
   S3 bucket bilgileri
5. **Build:** Vercel otomatik `npm run build` çalıştırır.
   Migration için: Settings → Environment Variables'a `BUILD_COMMAND` olarak
   `prisma migrate deploy && next build`

### Yol C — Fly.io

Railway'e benzer; volume + tek-instance yapı. `fly.toml` örneği:
```toml
[mounts]
  source = "carboniz_data"
  destination = "/data"
```

---

## 3) Üretim Öncesi Smoke Test

Deploy ettikten sonra elle kontrol:

| Adım | Beklenen |
|---|---|
| `https://<domain>/` açılır | Landing render olur |
| `/register` formu doldur | "Talebiniz alındı" + Resend email yapılır |
| Aynı IP'den 4. kez `/register` denenir | 429 + "Çok fazla istek..." |
| `/login` → mevcut hesap | Dashboard'a yönlendirilir |
| Yeni tesis ekle | Listede görünür |
| Yeni emisyon kaydı + dosya yükle | Detayda dosya görünür, indirilebilir |
| CBAM rapor oluştur → PDF indir | PDF doğru üretilir |
| PostgreSQL psql → tablolar dolu | Veri kayıtlı |
| Vercel/Railway log'ları | JSON formatında log satırları |

---

## 4) İzleme & Log

Faz 9'da merkezi `logger` eklendi:

- **Dev'de:** `console.log` benzeri, renkli/okunabilir
- **Prod'da:** Tek satır JSON → log toplayıcı tarafından parse edilir
- **Log seviyesi:** `LOG_LEVEL` env'i ile ayarlanabilir (default prod=info, dev=debug)

### Sentry / Datadog / Logtail entegrasyonu (opsiyonel)

`src/lib/logger.ts` içindeki `emit()` fonksiyonuna 1-2 satır ile eklenir:

```ts
// Örnek: Sentry
import * as Sentry from "@sentry/nextjs";

function emit(level, msg, meta) {
  // ... existing code ...
  if (IS_PROD && level === "error") {
    Sentry.captureMessage(msg, { level, extra: meta });
  }
}
```

Bu repo'da hook noktaları hazır; entegrasyon sadece SDK bağlamak.

---

## 5) Rate Limit — Üretim Notu

Mevcut rate limiter **in-memory**. Tek instance üretim için yeterli (Railway,
Fly tek-VM, küçük Vercel projesi).

**Multi-instance / yüksek trafik gerekirse:**
- Upstash Redis (free tier yeterli)
- `src/lib/rate-limit.ts` içindeki `Map<string, Bucket>` → Redis hash
- Helper interface aynı kalır, sadece backend değişir

Korunan endpoint'ler:
| Endpoint | Limit | Kapsam |
|---|---|---|
| `POST /api/contact` | 5/dk | IP başına |
| `POST /api/register` | 3/dk | IP başına |
| `POST /api/v1/erp/sync/emissions` | 30/dk | IP (anonim) |
| `POST /api/v1/erp/sync/emissions` | 60/dk | API key başına |

---

## 6) Hızlı Kontrol Listesi

Deploy öncesi:

- [ ] `prisma/schema.prisma` → `provider = "postgresql"`
- [ ] Production DB hazır, bağlantı test edildi
- [ ] `.env` (production): tüm zorunlu env'ler set
- [ ] `NEXTAUTH_SECRET` = `openssl rand -base64 32` ile üretildi
- [ ] `NEXTAUTH_URL` = production domain
- [ ] Resend domain doğrulandı (yoksa `onboarding@resend.dev` kullanılır)
- [ ] Anthropic'te kredi var (AI Analiz için)
- [ ] Hosting'de persistent volume / S3 bucket bağlandı
- [ ] Build pipeline'da `npm run db:deploy` adımı var
- [ ] `LOG_LEVEL=info` (debug log'ları üretime sızmasın)
- [ ] `npm run lint` clean
- [ ] `npx tsc --noEmit` clean
