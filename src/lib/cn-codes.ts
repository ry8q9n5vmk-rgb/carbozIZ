// CBAM Annex I — kapsama dahil CN/GTİP kodları (Demir-Çelik & Alüminyum)
// Kaynak: AB Komisyonu CBAM Uygulama Tüzüğü 2023/1773 Ek I
// Bu liste, raporlama yükümlülüğü olan başlıca ürün gruplarını içerir.

export type CnCodeSector = "STEEL" | "ALUMINUM";

export interface CnCode {
  code: string;
  label: string;
  sector: CnCodeSector;
  description?: string;
}

export const CN_CODES: CnCode[] = [
  // ───────────────────── DEMİR-ÇELİK (Iron & Steel) ─────────────────────
  { code: "7201", label: "7201 — Pik demir ve aynalı demir (külçe/şekilsiz)", sector: "STEEL", description: "Pig iron, spiegeleisen" },
  { code: "7202", label: "7202 — Ferro alyajlar", sector: "STEEL", description: "Ferro-alloys (FeMn, FeSi, vb.)" },
  { code: "7203", label: "7203 — Sünger demir (DRI)", sector: "STEEL", description: "Direct reduced iron" },
  { code: "7205", label: "7205 — Pik/çelik granül ve toz", sector: "STEEL" },
  { code: "7206", label: "7206 — Demir/alaşımsız çelik külçe", sector: "STEEL", description: "Ingots or other primary forms" },
  { code: "7207", label: "7207 — Yarı mamul demir/alaşımsız çelik (kütük, slab)", sector: "STEEL", description: "Semi-finished products" },
  { code: "7208", label: "7208 — Sıcak haddelenmiş yassı çelik (HRC)", sector: "STEEL", description: "Hot-rolled flat products, coil" },
  { code: "7209", label: "7209 — Soğuk haddelenmiş yassı çelik (CRC)", sector: "STEEL", description: "Cold-rolled flat products" },
  { code: "7210", label: "7210 — Kaplanmış yassı çelik (galvaniz, kalay)", sector: "STEEL", description: "Coated flat products" },
  { code: "7211", label: "7211 — Yassı çelik, ≥600 mm altı", sector: "STEEL" },
  { code: "7212", label: "7212 — Kaplanmış yassı çelik, dar (≤600 mm)", sector: "STEEL" },
  { code: "7213", label: "7213 — Filmaşin (sıcak haddelenmiş çubuk)", sector: "STEEL", description: "Wire rod, hot-rolled" },
  { code: "7214", label: "7214 — Çelik çubuklar (haddelenmiş)", sector: "STEEL" },
  { code: "7215", label: "7215 — Soğuk şekillendirilmiş çelik çubuklar", sector: "STEEL" },
  { code: "7216", label: "7216 — Profil ve kesit çelikler", sector: "STEEL", description: "Angles, shapes, sections" },
  { code: "7217", label: "7217 — Demir/alaşımsız çelik tel", sector: "STEEL" },
  { code: "7218", label: "7218 — Paslanmaz çelik külçe/yarı mamul", sector: "STEEL" },
  { code: "7219", label: "7219 — Paslanmaz yassı çelik, ≥600 mm", sector: "STEEL" },
  { code: "7220", label: "7220 — Paslanmaz yassı çelik, <600 mm", sector: "STEEL" },
  { code: "7221", label: "7221 — Paslanmaz çelik filmaşin", sector: "STEEL" },
  { code: "7222", label: "7222 — Paslanmaz çelik çubuk ve profil", sector: "STEEL" },
  { code: "7223", label: "7223 — Paslanmaz çelik tel", sector: "STEEL" },
  { code: "7224", label: "7224 — Diğer alaşımlı çelik külçe/yarı mamul", sector: "STEEL" },
  { code: "7225", label: "7225 — Diğer alaşımlı yassı çelik, ≥600 mm", sector: "STEEL" },
  { code: "7226", label: "7226 — Diğer alaşımlı yassı çelik, <600 mm", sector: "STEEL" },
  { code: "7227", label: "7227 — Diğer alaşımlı çelik filmaşin", sector: "STEEL" },
  { code: "7228", label: "7228 — Diğer alaşımlı çelik çubuk/profil", sector: "STEEL" },
  { code: "7229", label: "7229 — Diğer alaşımlı çelik tel", sector: "STEEL" },
  { code: "7301", label: "7301 — Palplanş, kaynaklı profil", sector: "STEEL" },
  { code: "7302", label: "7302 — Demiryolu malzemeleri (ray, travers)", sector: "STEEL" },
  { code: "7303", label: "7303 — Pik demir borular", sector: "STEEL" },
  { code: "7304", label: "7304 — Dikişsiz çelik borular", sector: "STEEL", description: "Seamless tubes" },
  { code: "7305", label: "7305 — Büyük çaplı kaynaklı çelik borular", sector: "STEEL" },
  { code: "7306", label: "7306 — Kaynaklı çelik borular", sector: "STEEL" },
  { code: "7307", label: "7307 — Boru bağlantı parçaları (fittings)", sector: "STEEL" },
  { code: "7308", label: "7308 — Çelik yapı/konstrüksiyon", sector: "STEEL", description: "Structures: bridges, towers" },
  { code: "7309", label: "7309 — Çelik depolar/tanklar (>300 L)", sector: "STEEL" },
  { code: "7310", label: "7310 — Çelik fıçı/kutular (≤300 L)", sector: "STEEL" },
  { code: "7311", label: "7311 — Sıkıştırılmış gaz tüpleri", sector: "STEEL" },
  { code: "7318", label: "7318 — Cıvata, vida, somun", sector: "STEEL", description: "Screws, bolts, nuts" },
  { code: "7326", label: "7326 — Diğer demir/çelik eşya", sector: "STEEL" },

  // ───────────────────── ALÜMİNYUM (Aluminium) ─────────────────────
  { code: "7601", label: "7601 — İşlenmemiş alüminyum (külçe)", sector: "ALUMINUM", description: "Unwrought aluminium" },
  { code: "7603", label: "7603 — Alüminyum toz ve pul", sector: "ALUMINUM" },
  { code: "7604", label: "7604 — Alüminyum çubuk ve profil", sector: "ALUMINUM", description: "Bars, rods, profiles" },
  { code: "7605", label: "7605 — Alüminyum tel", sector: "ALUMINUM" },
  { code: "7606", label: "7606 — Alüminyum levha, sac, şerit (>0.2 mm)", sector: "ALUMINUM", description: "Plates, sheets, strip" },
  { code: "7607", label: "7607 — Alüminyum folyo (≤0.2 mm)", sector: "ALUMINUM" },
  { code: "7608", label: "7608 — Alüminyum borular", sector: "ALUMINUM" },
  { code: "7609", label: "7609 — Alüminyum boru bağlantı parçaları", sector: "ALUMINUM" },
  { code: "7610", label: "7610 — Alüminyum yapı/konstrüksiyon", sector: "ALUMINUM", description: "Structures, doors, windows" },
  { code: "7611", label: "7611 — Alüminyum tank/depo (>300 L)", sector: "ALUMINUM" },
  { code: "7612", label: "7612 — Alüminyum fıçı/kutu (≤300 L)", sector: "ALUMINUM" },
  { code: "7613", label: "7613 — Alüminyum gaz tüpleri", sector: "ALUMINUM" },
  { code: "7614", label: "7614 — Alüminyum bükülmüş tel/kablo", sector: "ALUMINUM" },
  { code: "7616", label: "7616 — Diğer alüminyum eşya", sector: "ALUMINUM" },
];

export const CN_CODES_BY_SECTOR: Record<CnCodeSector, CnCode[]> = {
  STEEL: CN_CODES.filter((c) => c.sector === "STEEL"),
  ALUMINUM: CN_CODES.filter((c) => c.sector === "ALUMINUM"),
};

export function getCnCode(code: string | null | undefined): CnCode | undefined {
  if (!code) return undefined;
  return CN_CODES.find((c) => c.code === code);
}

export const CN_SECTOR_LABELS: Record<CnCodeSector, string> = {
  STEEL: "Demir-Çelik",
  ALUMINUM: "Alüminyum",
};
