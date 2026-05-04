import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { StrategicInsight } from "@/lib/insights";
import {
  COLORS,
  LAYOUT,
  MONTH_LABELS,
  QUARTER_LABELS,
  SECTOR_LABELS,
  CATEGORY_LABELS_PDF,
  setStyle,
  fmtNum,
  fmtEur,
  fmtBytes,
  toAscii,
  ensureSpace,
  getTableEndY,
} from "./utils";

/**
 * CBAM PDF raporunun bölüm renderer'ları.
 *
 * Her fonksiyon aynı sözleşmeye uyar:
 *   • parametre olarak `doc`, `y` (cursor) ve ilgili context dilimini alır
 *   • imleci güncelleyip yeni `y` değerini döndürür
 *   • `ensureSpace(doc, y)` ile kendi başında sayfa taşmasını kontrol eder
 *
 * Bu şekilde orchestrator (index.ts) sadece:
 *   `y = renderX(doc, y, ...); y = renderY(doc, y, ...)` şeklinde zincirler.
 */

type Rgb = readonly [number, number, number];

// ---------------------------------------------------------------------------
// HEADER: üst yeşil çizgi + CarbonIZ logo metni + rapor no kutusu
// ---------------------------------------------------------------------------
export function renderHeader(
  doc: jsPDF,
  y: number,
  ctx: {
    pageWidth: number;
    reportId: string;
    createdAt: Date;
    status: string;
  }
): number {
  const { pageWidth, reportId, createdAt, status } = ctx;
  const mx = LAYOUT.marginX;

  // Üst yeşil bant
  doc.setFillColor(...COLORS.emerald);
  doc.rect(0, 0, pageWidth, 8, "F");

  // Sol: logo metni
  setStyle(doc, { size: 22, font: "bold", color: COLORS.slate900 });
  doc.text("CarbonIZ", mx, y);
  setStyle(doc, { size: 9, font: "normal", color: COLORS.slate500 });
  doc.text("CBAM Uyum Platformu", mx, y + 5);

  // Sağ: rapor no / tarih / durum
  const statusLabel =
    status === "SUBMITTED" || status === "FINAL"
      ? "Gonderildi (SUBMITTED)"
      : "Taslak (DRAFT)";
  setStyle(doc, { size: 8, color: COLORS.slate500 });
  doc.text("Rapor No: " + reportId.slice(-8).toUpperCase(), pageWidth - mx, y - 2, { align: "right" });
  doc.text("Olusturulma: " + new Date(createdAt).toLocaleDateString("tr-TR"), pageWidth - mx, y + 3, { align: "right" });
  doc.text("Durum: " + statusLabel, pageWidth - mx, y + 8, { align: "right" });

  return y + 18;
}

// ---------------------------------------------------------------------------
// TITLE: büyük başlık + dönem etiketi + yeşil ayraç
// ---------------------------------------------------------------------------
export function renderTitle(
  doc: jsPDF,
  y: number,
  ctx: {
    pageWidth: number;
    isAnnual: boolean;
    year: number;
    quarter: number | null;
  }
): number {
  const { pageWidth, isAnnual, year, quarter } = ctx;
  const mx = LAYOUT.marginX;

  setStyle(doc, { size: 16, font: "bold", color: COLORS.slate900 });
  doc.text(
    isAnnual ? "CBAM YILLIK BEYANNAME" : "CBAM UC AYLIK RAPOR",
    pageWidth / 2,
    y,
    { align: "center" }
  );
  y += 6;

  setStyle(doc, { size: 11, font: "normal", color: COLORS.slate500 });
  const periodLabel = isAnnual
    ? `${year} Yili (Kesin Donem - Annual Declaration)`
    : `${year} ${QUARTER_LABELS[(quarter ?? 1) - 1]}`;
  doc.text(toAscii(periodLabel), pageWidth / 2, y, { align: "center" });
  y += 10;

  // Yeşil ayraç
  doc.setDrawColor(...COLORS.emerald);
  doc.setLineWidth(0.5);
  doc.line(mx, y, pageWidth - mx, y);
  return y + 8;
}

// ---------------------------------------------------------------------------
// FIRMA BILGILERI
// ---------------------------------------------------------------------------
export function renderCompanyInfo(
  doc: jsPDF,
  y: number,
  ctx: {
    name: string;
    sector: string;
    country: string;
    taxId: string | null;
    city: string | null;
  }
): number {
  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("FIRMA BILGILERI", LAYOUT.marginX, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.5, textColor: [...COLORS.slate700] },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 45, textColor: [...COLORS.slate500] },
      1: { cellWidth: 130 },
    },
    body: [
      ["Firma Unvani:", toAscii(ctx.name)],
      ["Sektor:", toAscii(SECTOR_LABELS[ctx.sector] ?? ctx.sector)],
      ["Ulke:", ctx.country],
      ["Vergi No:", ctx.taxId ?? "-"],
      ["Sehir:", toAscii(ctx.city ?? "-")],
    ],
  });
  return getTableEndY(doc) + 8;
}

// ---------------------------------------------------------------------------
// OZET: iki yan yana renkli kart (toplam emisyon + CBAM maliyet)
// ---------------------------------------------------------------------------
export function renderSummaryCards(
  doc: jsPDF,
  y: number,
  ctx: {
    pageWidth: number;
    totalEmissions: number;
    cbamCost: number;
    euEtsPrice: number;
    recordCount: number;
  }
): number {
  const { pageWidth, totalEmissions, cbamCost, euEtsPrice, recordCount } = ctx;
  const mx = LAYOUT.marginX;

  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("OZET", mx, y);
  y += 6;

  const cardW = (pageWidth - mx * 2 - 6) / 2;
  const cardH = 22;

  drawCard(doc, mx, y, cardW, cardH, {
    bg: COLORS.emeraldBg,
    border: COLORS.emerald,
    label: "Toplam Gomulu Emisyon",
    value: fmtNum(totalEmissions) + " tCO2e",
    valueColor: COLORS.emerald,
    footer: `${recordCount} emisyon kaydi dahil edildi`,
  });

  drawCard(doc, mx + cardW + 6, y, cardW, cardH, {
    bg: COLORS.blueBg,
    border: COLORS.blue,
    label: "Tahmini CBAM Maliyeti",
    value: fmtEur(cbamCost),
    valueColor: COLORS.blue,
    footer: `AB ETS Fiyati: ${euEtsPrice} EUR/tCO2e`,
  });

  return y + cardH + 10;
}

function drawCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    bg: Rgb;
    border: Rgb;
    label: string;
    value: string;
    valueColor: Rgb;
    footer: string;
  }
) {
  doc.setFillColor(...opts.bg);
  doc.setDrawColor(...opts.border);
  doc.roundedRect(x, y, w, h, 2, 2, "FD");
  setStyle(doc, { size: 8, font: "normal", color: COLORS.slate500 });
  doc.text(toAscii(opts.label), x + 4, y + 6);
  setStyle(doc, { size: 14, font: "bold", color: opts.valueColor });
  doc.text(opts.value, x + 4, y + 14);
  setStyle(doc, { size: 7, font: "normal", color: COLORS.slate500 });
  doc.text(toAscii(opts.footer), x + 4, y + 19);
}

// ---------------------------------------------------------------------------
// TESIS BAZINDA EMISYON DAGILIMI
// ---------------------------------------------------------------------------
export type FacilityRow = {
  name: string;
  city: string;
  scope1: number;
  scope2: number;
  embedded: number;
};

export function renderFacilityBreakdown(
  doc: jsPDF,
  y: number,
  rows: FacilityRow[]
): number {
  const mx = LAYOUT.marginX;
  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("TESIS BAZINDA EMISYON DAGILIMI", mx, y);
  y += 4;

  if (rows.length === 0) {
    y += 6;
    setStyle(doc, { size: 9, font: "italic", color: COLORS.slate500 });
    doc.text("Bu donemde kayitli emisyon verisi bulunmamaktadir.", mx, y);
    return y + 6;
  }

  autoTable(doc, {
    startY: y + 2,
    head: [["Tesis", "Sehir", "Scope 1", "Scope 2", "Scope 3", "Toplam"]],
    body: rows.map((f) => [
      toAscii(f.name),
      toAscii(f.city),
      fmtNum(f.scope1),
      fmtNum(f.scope2),
      fmtNum(f.embedded),
      fmtNum(f.scope1 + f.scope2 + f.embedded),
    ]),
    theme: "striped",
    headStyles: { fillColor: [...COLORS.emerald], textColor: 255, fontSize: 9, fontStyle: "bold" },
    bodyStyles: { fontSize: 9, textColor: [...COLORS.slate700] },
    alternateRowStyles: { fillColor: [...COLORS.slate100] },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: mx, right: mx },
  });
  return getTableEndY(doc) + 8;
}

// ---------------------------------------------------------------------------
// AYLIK DAGILIM
// ---------------------------------------------------------------------------
export type MonthlyRow = {
  month: number;
  year: number;
  scope1: number;
  scope2: number;
  embedded: number;
  cost: number;
};

export function renderMonthlyBreakdown(
  doc: jsPDF,
  y: number,
  rows: MonthlyRow[]
): number {
  y = ensureSpace(doc, y);
  const mx = LAYOUT.marginX;

  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("AYLIK DAGILIM", mx, y);
  y += 4;

  autoTable(doc, {
    startY: y + 2,
    head: [["Ay", "Scope 1", "Scope 2", "Scope 3", "Toplam", "Maliyet"]],
    body: rows.map((r) => {
      const total = r.scope1 + r.scope2 + r.embedded;
      return [
        MONTH_LABELS[r.month - 1] + " " + r.year,
        fmtNum(r.scope1),
        fmtNum(r.scope2),
        fmtNum(r.embedded),
        fmtNum(total),
        fmtEur(r.cost),
      ];
    }),
    theme: "striped",
    headStyles: { fillColor: [...COLORS.blue], textColor: 255, fontSize: 9, fontStyle: "bold" },
    bodyStyles: { fontSize: 9, textColor: [...COLORS.slate700] },
    alternateRowStyles: { fillColor: [...COLORS.slate100] },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", fontStyle: "bold" },
      5: { halign: "right" },
    },
    margin: { left: mx, right: mx },
  });
  return getTableEndY(doc) + 10;
}

// ---------------------------------------------------------------------------
// EKLER (BELGELER)
// ---------------------------------------------------------------------------
export type AttachmentRow = {
  fileName: string;
  fileType: string;
  fileSize: number;
  facilityName: string;
  period: string;
  category: string;
};

export function renderAttachments(
  doc: jsPDF,
  y: number,
  rows: AttachmentRow[]
): number {
  y = ensureSpace(doc, y, 220);
  const mx = LAYOUT.marginX;

  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("EKLER (BELGELER)", mx, y);
  y += 4;

  if (rows.length === 0) {
    setStyle(doc, { size: 9, font: "italic", color: COLORS.slate500 });
    doc.text(
      toAscii("Bu doneme ait yuklenmis fatura/belge bulunmamaktadir."),
      mx,
      y + 6
    );
    return y + 12;
  }

  autoTable(doc, {
    startY: y + 2,
    head: [["#", "Belge Adi", "Tip", "Boyut", "Tesis", "Donem", "Kategori"]],
    body: rows.map((a, i) => [
      String(i + 1),
      toAscii(a.fileName),
      a.fileType.startsWith("image/") ? "Gorsel" : "PDF",
      fmtBytes(a.fileSize),
      toAscii(a.facilityName),
      toAscii(a.period),
      toAscii(CATEGORY_LABELS_PDF[a.category] ?? a.category),
    ]),
    theme: "striped",
    headStyles: { fillColor: [...COLORS.indigo], textColor: 255, fontSize: 9, fontStyle: "bold" },
    bodyStyles: { fontSize: 8, textColor: [...COLORS.slate700] },
    alternateRowStyles: { fillColor: [...COLORS.slate100] },
    columnStyles: {
      0: { halign: "center", cellWidth: 8 },
      2: { halign: "center", cellWidth: 14 },
      3: { halign: "right", cellWidth: 18 },
    },
    margin: { left: mx, right: mx },
  });
  y = getTableEndY(doc) + 6;

  setStyle(doc, { size: 8, font: "italic", color: COLORS.slate500 });
  doc.text(
    toAscii(
      `Toplam ${rows.length} adet belge bu rapora iliskilendirilmistir. Belgeler CarbonIZ panelinden goruntulenebilir.`
    ),
    mx,
    y
  );
  return y + 8;
}

// ---------------------------------------------------------------------------
// DOGRULAMA KUTUSU (yalnızca Annual / Kesin Dönem)
// Yeşil = onaylandı, Kırmızımsı = bekliyor.
// ---------------------------------------------------------------------------
export function renderVerifier(
  doc: jsPDF,
  y: number,
  ctx: {
    pageWidth: number;
    verifierId: string | null;
    verifierStatement: string | null;
  }
): number {
  y = ensureSpace(doc, y);
  const mx = LAYOUT.marginX;
  const vid = (ctx.verifierId ?? "").trim();
  const vstmt = (ctx.verifierStatement ?? "").trim();
  const verified = Boolean(vid && vstmt);

  const bg: Rgb = verified ? COLORS.emeraldBg : COLORS.warningBg;
  const border: Rgb = verified ? COLORS.emerald : COLORS.warningBorder;
  doc.setFillColor(...bg);
  doc.setDrawColor(...border);
  doc.roundedRect(mx, y, ctx.pageWidth - mx * 2, 26, 2, 2, "FD");

  setStyle(doc, { size: 9, font: "bold", color: COLORS.slate900 });
  doc.text(
    toAscii(
      verified
        ? "DOGRULAMA (Akredite Verifier tarafindan onaylandi)"
        : "DOGRULAMA — BEKLIYOR (2026+ Kesin Donem icin zorunludur)"
    ),
    mx + 4,
    y + 6
  );

  setStyle(doc, { size: 8, font: "normal", color: [71, 85, 105] as const });
  if (verified) {
    doc.text("Denetci ID: " + toAscii(vid), mx + 4, y + 13);
    const stmtLines = doc.splitTextToSize(
      "Beyan: " + toAscii(vstmt),
      ctx.pageWidth - mx * 2 - 8
    );
    doc.text(stmtLines.slice(0, 2), mx + 4, y + 19);
  } else {
    doc.text(
      toAscii(
        "Bu rapor henuz akredite bir dogrulayici tarafindan onaylanmadi. " +
          "SUBMITTED statusune gecmeden once Denetci ID ve Beyan girilmelidir."
      ),
      mx + 4,
      y + 14
    );
  }
  return y + 30;
}

// ---------------------------------------------------------------------------
// STRATEJIK ICGORULER — deterministik AI özet tablosu.
// Her satırın # kolonu, ins.tag'e göre renklenir (didParseCell callback).
// ---------------------------------------------------------------------------
export function renderInsights(
  doc: jsPDF,
  y: number,
  insights: StrategicInsight[]
): number {
  y = ensureSpace(doc, y, 220);
  const mx = LAYOUT.marginX;

  setStyle(doc, { size: 11, font: "bold", color: COLORS.slate900 });
  doc.text("STRATEJIK ICGORULER", mx, y);
  y += 4;

  const tagColorMap: Record<string, Rgb> = {
    POSITIVE: COLORS.emerald,
    INFO: COLORS.blue,
    WARNING: [245, 158, 11],
    RISK: COLORS.warningBorder,
  };

  autoTable(doc, {
    startY: y + 2,
    head: [["#", "Baslik", "Detay"]],
    body: insights.map((ins, i) => [
      String(i + 1),
      toAscii(ins.title),
      toAscii(ins.detail),
    ]),
    theme: "striped",
    headStyles: { fillColor: [...COLORS.purple], textColor: 255, fontSize: 9, fontStyle: "bold" },
    bodyStyles: { fontSize: 8, textColor: [...COLORS.slate700], cellPadding: 2.2 },
    alternateRowStyles: { fillColor: [...COLORS.purpleBg] },
    columnStyles: {
      0: { halign: "center", cellWidth: 8, fontStyle: "bold" },
      1: { cellWidth: 55, fontStyle: "bold", textColor: [...COLORS.slate900] },
      2: { cellWidth: "auto" },
    },
    margin: { left: mx, right: mx },
    didParseCell: (data) => {
      if (data.section !== "body" || data.column.index !== 0) return;
      const ins = insights[data.row.index];
      if (!ins) return;
      const color = tagColorMap[ins.tag];
      if (!color) return;
      data.cell.styles.fillColor = [...color];
      data.cell.styles.textColor = 255;
    },
  });
  y = getTableEndY(doc) + 6;

  setStyle(doc, { size: 7, font: "italic", color: COLORS.slate500 });
  doc.text(
    toAscii(
      "Icgoruler, CarbonIZ AI Analiz modulu ile ayni hesaplama utility'sinden (computeFootprintTotals) uretilmistir; panel ve PDF arasinda sayisal fark olusmaz."
    ),
    mx,
    y
  );
  return y + 8;
}

// ---------------------------------------------------------------------------
// METODOLOJI kutusu (gri arka plan üzerine paragraf)
// ---------------------------------------------------------------------------
export function renderMethodology(
  doc: jsPDF,
  y: number,
  ctx: { pageWidth: number }
): number {
  y = ensureSpace(doc, y, 240);
  const mx = LAYOUT.marginX;

  doc.setFillColor(...COLORS.slate100);
  doc.roundedRect(mx, y, ctx.pageWidth - mx * 2, 28, 2, 2, "F");
  setStyle(doc, { size: 9, font: "bold", color: COLORS.slate900 });
  doc.text("METODOLOJI", mx + 4, y + 6);

  setStyle(doc, { size: 8, font: "normal", color: [71, 85, 105] as const });
  const methodText =
    "Bu rapor, AB Sinirda Karbon Duzenleme Mekanizmasi (CBAM) kapsaminda hazirlanmistir. " +
    "Emisyon hesaplamalari; Scope 1 (dogrudan yakit tuketimi), Scope 2 (satin alinan elektrik/buhar) " +
    "ve Scope 3 (satin alinan hammaddelerin gomulu/upstream emisyonu) olmak uzere uc kapsamda, " +
    "IPCC 2006 kilavuzu ve TR-ozgu emisyon faktorleri ile tedarikci beyanlarina dayali faktorler " +
    "kullanilarak yapilmistir. CBAM maliyeti, toplam gomulu emisyon x AB ETS referans fiyati " +
    "formulu ile tahmin edilir.";
  const splitText = doc.splitTextToSize(methodText, ctx.pageWidth - mx * 2 - 8);
  doc.text(splitText, mx + 4, y + 11);
  return y + 32;
}

// ---------------------------------------------------------------------------
// SAYFA ALT BILGISI — tüm sayfalara tek turda basılır.
// İnce gri üst çizgi + sol: gizlilik ibaresi / sağ: "Sayfa N / M"
// ---------------------------------------------------------------------------
export function renderPageFooters(doc: jsPDF): void {
  const mx = LAYOUT.marginX;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const footerY = doc.internal.pageSize.getHeight() - 10;
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.2);
    doc.line(mx, footerY - 3, pageWidth - mx, footerY - 3);
    setStyle(doc, { size: 7, font: "normal", color: COLORS.slate400 });
    doc.text("CarbonIZ CBAM Raporu - Gizli ve Sahibine Ozeldir", mx, footerY);
    doc.text(`Sayfa ${i} / ${pageCount}`, pageWidth - mx, footerY, { align: "right" });
  }
}
