import type { jsPDF } from "jspdf";
import { formatBytes } from "@/lib/format/bytes";
import { CATEGORY_LABELS_ASCII } from "@/lib/labels/categories";
import { MONTH_LABELS_ASCII } from "@/lib/labels/months";
import { SECTOR_LABELS_ASCII } from "@/lib/labels/sectors";
import { QUARTER_LABELS_ASCII } from "@/lib/labels/quarters";

/**
 * CBAM PDF raporu için ortak yardımcılar.
 *
 * Tema:  Tüm renkler / font boyutları burada merkezi. Değiştirmek istediğinde
 *        TEK yerden, tüm raporda uygulanır.
 * Format: fmtNum / fmtEur / fmtBytes → tr-TR formatı (1.234,56).
 * ASCII:  jsPDF default fontları Türkçe karakterleri desteklemez; `toAscii`
 *         "ğüşıİöç" → "gusioc" dönüşümü yapar.
 *
 * NOT (Faz 2 sonrası): MONTH/SECTOR/QUARTER/CATEGORY etiketleri artık
 * `src/lib/labels/` altında tek noktada. Bu dosya bu sözlükleri PDF'in
 * ihtiyaç duyduğu **ASCII** varyantlarıyla yeniden export eder — sections.ts
 * ve dış tüketiciler (PDF route) eski isimlerle erişmeye devam eder.
 */

// --- Renk paleti (RGB tuple'ları jsPDF'in setFillColor/setTextColor API'si ile uyumlu) ---
export const COLORS = {
  emerald: [16, 185, 129] as const,    // Scope 1 / brand
  emeraldBg: [236, 253, 245] as const, // açık yeşil card arka planı
  blue: [59, 130, 246] as const,       // Scope 2 / maliyet
  blueBg: [239, 246, 255] as const,
  purple: [139, 92, 246] as const,     // Stratejik içgörü
  purpleBg: [250, 245, 255] as const,
  indigo: [99, 102, 241] as const,     // Ekler
  slate900: [15, 23, 42] as const,     // başlık metni
  slate700: [51, 65, 85] as const,     // tablo hücre metni
  slate500: [100, 116, 139] as const,  // yardımcı/sekonder metin
  slate400: [148, 163, 184] as const,  // footer
  slate200: [226, 232, 240] as const,  // ince ayraç
  slate100: [248, 250, 252] as const,  // striped row bg
  warningBg: [254, 242, 242] as const,
  warningBorder: [239, 68, 68] as const,
} as const;

type Rgb = readonly [number, number, number];

// --- Metin stili uygulayan tek helper — 3 ayrı set() çağrısını birleştirir ---
export function setStyle(
  doc: jsPDF,
  opts: { size?: number; font?: "bold" | "normal" | "italic"; color?: Rgb }
) {
  if (opts.size != null) doc.setFontSize(opts.size);
  if (opts.font) doc.setFont("helvetica", opts.font);
  if (opts.color) doc.setTextColor(opts.color[0], opts.color[1], opts.color[2]);
}

// --- Format ---
export function fmtNum(n: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function fmtEur(n: number): string {
  return "EUR " + fmtNum(n);
}

/** Backward-compat alias — yeni kod `formatBytes`'ı tercih etsin. */
export const fmtBytes = formatBytes;

/** Türkçe karakterleri ASCII'ye indir — jsPDF helvetica fontu için zorunlu. */
export function toAscii(text: string): string {
  return text
    .replace(/ğ/g, "g").replace(/Ğ/g, "G")
    .replace(/ü/g, "u").replace(/Ü/g, "U")
    .replace(/ş/g, "s").replace(/Ş/g, "S")
    .replace(/ı/g, "i").replace(/İ/g, "I")
    .replace(/ö/g, "o").replace(/Ö/g, "O")
    .replace(/ç/g, "c").replace(/Ç/g, "C");
}

// --- Etiket sözlükleri — TEK kaynak `lib/labels/`, bu modül sadece PDF'in
//     gördüğü ASCII varyantları yeniden export eder. Mevcut isimler korunur
//     ki sections.ts + cbam pdf route bozulmasın.
export const SECTOR_LABELS = SECTOR_LABELS_ASCII;
export const MONTH_LABELS = MONTH_LABELS_ASCII;
export const QUARTER_LABELS = QUARTER_LABELS_ASCII;
export const CATEGORY_LABELS_PDF = CATEGORY_LABELS_ASCII;

// --- Layout sabitleri ---
export const LAYOUT = {
  marginX: 15,
  /** Alt kenara bu kadar mm kalırsa yeni sayfa aç. */
  pageBreakThreshold: 230,
} as const;

/**
 * Cursor sayfa sınırına yaklaştıysa yeni sayfa aç; aksi halde olduğu gibi
 * bırak. Her section'ın başında çağrılır → manuel `if (y > 230)` dağınıklığı
 * tek satıra iner.
 */
export function ensureSpace(doc: jsPDF, y: number, threshold: number = LAYOUT.pageBreakThreshold): number {
  if (y > threshold) {
    doc.addPage();
    return 20;
  }
  return y;
}

/** Tablo plugin'i lastAutoTable ekler ama tip olarak açıklanmamış. */
export function getTableEndY(doc: jsPDF): number {
  // @ts-expect-error lastAutoTable jspdf-autotable plugin tarafından eklenir
  return doc.lastAutoTable.finalY as number;
}
