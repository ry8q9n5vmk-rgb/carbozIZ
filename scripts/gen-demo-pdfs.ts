/**
 * Demo fatura/belge PDF'leri üretir — emisyon kayıtlarına ek olarak
 * yüklenebilmesi için. Çıktı: demo/ klasörü.
 *
 * Kullanım:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/gen-demo-pdfs.ts
 */
import { jsPDF } from "jspdf";
import fs from "fs";
import path from "path";

const OUT_DIR = path.join(process.cwd(), "demo");

// jsPDF helvetica fontu Türkçe karakter desteklemez → ASCII'ye indir.
function ascii(s: string): string {
  return s
    .replace(/ğ/g, "g").replace(/Ğ/g, "G")
    .replace(/ü/g, "u").replace(/Ü/g, "U")
    .replace(/ş/g, "s").replace(/Ş/g, "S")
    .replace(/ı/g, "i").replace(/İ/g, "I")
    .replace(/ö/g, "o").replace(/Ö/g, "O")
    .replace(/ç/g, "c").replace(/Ç/g, "C");
}

interface InvoiceRow {
  desc: string;
  qty: string;
  unit: string;
  price: string;
  total: string;
}

function makeInvoice(opts: {
  fileName: string;
  supplier: string;
  invoiceNo: string;
  date: string;
  customer: string;
  rows: InvoiceRow[];
  grandTotal: string;
  note: string;
}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Üst bant
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 0, 210, 6, "F");

  // Tedarikçi
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(ascii(opts.supplier), 20, 24);

  // FATURA başlığı
  doc.setFontSize(22);
  doc.setTextColor(100, 116, 139);
  doc.text("FATURA", 190, 24, { align: "right" });

  // Meta
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(`Fatura No: ${opts.invoiceNo}`, 190, 32, { align: "right" });
  doc.text(`Tarih: ${opts.date}`, 190, 38, { align: "right" });

  doc.text("Musteri:", 20, 38);
  doc.setFont("helvetica", "bold");
  doc.text(ascii(opts.customer), 20, 44);

  // Tablo başlığı
  let y = 60;
  doc.setFillColor(241, 245, 249);
  doc.rect(20, y - 6, 170, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("ACIKLAMA", 24, y);
  doc.text("MIKTAR", 110, y, { align: "right" });
  doc.text("BIRIM", 130, y);
  doc.text("B.FIYAT", 160, y, { align: "right" });
  doc.text("TUTAR", 186, y, { align: "right" });
  y += 8;

  // Satırlar
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  for (const r of opts.rows) {
    doc.text(ascii(r.desc), 24, y);
    doc.text(r.qty, 110, y, { align: "right" });
    doc.text(ascii(r.unit), 130, y);
    doc.text(r.price, 160, y, { align: "right" });
    doc.text(r.total, 186, y, { align: "right" });
    y += 7;
    doc.setDrawColor(226, 232, 240);
    doc.line(20, y - 3, 190, y - 3);
  }

  // Genel toplam
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(16, 185, 129);
  doc.text(`GENEL TOPLAM: ${opts.grandTotal}`, 186, y, { align: "right" });

  // Not
  y += 16;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const noteLines = doc.splitTextToSize(ascii(opts.note), 170);
  doc.text(noteLines, 20, y);

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "Bu belge CarbonIZ demo veri setinin bir parcasidir - gercek bir fatura degildir.",
    105,
    285,
    { align: "center" }
  );

  const buffer = Buffer.from(doc.output("arraybuffer"));
  const fullPath = path.join(OUT_DIR, opts.fileName);
  fs.writeFileSync(fullPath, buffer);
  console.log(`✓ ${opts.fileName}`);
}

function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  makeInvoice({
    fileName: "fatura-dogalgaz-ocak-2025.pdf",
    supplier: "EGE Dogalgaz Dagitim A.S.",
    invoiceNo: "FT-2025-0101",
    date: "31.01.2025",
    customer: "CarbonIZ A.S. - Izmir Celik Tesisi",
    rows: [
      { desc: "Dogalgaz tuketimi (sanayi)", qty: "45.000", unit: "m3", price: "8,40 TL", total: "378.000 TL" },
      { desc: "Sistem kullanim bedeli", qty: "1", unit: "adet", price: "12.500 TL", total: "12.500 TL" },
    ],
    grandTotal: "390.500 TL",
    note: "Ocak 2025 donemi dogalgaz tuketim faturasi. Emisyon hesabinda Scope 1 dogrudan yakit yakimi olarak dikkate alinir (faktor: 2,02 kgCO2/m3).",
  });

  makeInvoice({
    fileName: "fatura-elektrik-ocak-2025.pdf",
    supplier: "Gediz Elektrik Perakende Satis A.S.",
    invoiceNo: "ELK-2025-001",
    date: "31.01.2025",
    customer: "CarbonIZ A.S. - Izmir Celik Tesisi",
    rows: [
      { desc: "Aktif enerji tuketimi (orta gerilim)", qty: "318.000", unit: "kWh", price: "2,95 TL", total: "938.100 TL" },
      { desc: "Dagitim bedeli", qty: "318.000", unit: "kWh", price: "0,45 TL", total: "143.100 TL" },
    ],
    grandTotal: "1.081.200 TL",
    note: "Ocak 2025 donemi elektrik tuketim faturasi. Emisyon hesabinda Scope 2 dolayli enerji olarak dikkate alinir (faktor: 0,44 kgCO2/kWh).",
  });

  makeInvoice({
    fileName: "irsaliye-demir-cevheri-ocak-2025.pdf",
    supplier: "Anadolu Maden ve Hammadde Ltd. Sti.",
    invoiceNo: "HM-IO-2501",
    date: "15.01.2025",
    customer: "CarbonIZ A.S. - Izmir Celik Tesisi",
    rows: [
      { desc: "Demir cevheri (Fe %62 tenor)", qty: "1.850", unit: "ton", price: "2.400 TL", total: "4.440.000 TL" },
      { desc: "Nakliye ve yukleme", qty: "1", unit: "sefer", price: "85.000 TL", total: "85.000 TL" },
    ],
    grandTotal: "4.525.000 TL",
    note: "Ocak 2025 demir cevheri tedarik irsaliyesi. CBAM kapsaminda Scope 3 gomulu emisyon olarak raporlanir; tedarikci emisyon faktoru 0,20 tCO2e/ton.",
  });

  console.log("\n✅ 3 demo PDF üretildi → demo/ klasörü");
}

main();
