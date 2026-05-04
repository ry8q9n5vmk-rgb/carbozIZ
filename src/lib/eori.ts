/**
 * EORI (Economic Operators Registration and Identification) numarası doğrulama.
 *
 * AB CBAM portalı EORI formatı:
 *   - İlk 2 karakter: ISO 3166-1 alpha-2 ülke kodu (büyük harf).
 *   - Ardından 1–15 alfasayısal karakter (büyük harf ve rakam).
 *   - Toplam uzunluk 3–17 karakter.
 *
 * Geçersiz sayılan örnek kalıplar:
 *   - "0000000000" gibi yalnızca sıfır içerenler
 *   - Ülke kodu olmayan saf rakam dizileri
 *   - Boş, null veya whitespace
 *
 * Not: Bu doğrulayıcı "format" kontrolüdür; resmi EORI doğrulaması için
 * Avrupa Komisyonu'nun EOS servisine (https://ec.europa.eu/taxation_customs/dds2/eos/)
 * çevrimiçi çağrı gerektirir. Bu adım CBAM submit aşamasında yapılabilir.
 */

const EORI_REGEX = /^[A-Z]{2}[A-Z0-9]{1,15}$/;

// Ülke kodu sonrası kısmın en az bir harf ya da sıfırdan farklı rakam içermesi şart
const TAIL_HAS_NONZERO = /[A-Z1-9]/;

export interface EoriValidationResult {
  valid: boolean;
  normalized?: string;
  error?: string;
}

export function validateEori(raw: string | null | undefined): EoriValidationResult {
  if (raw == null) {
    return { valid: false, error: "EORI numarası zorunludur" };
  }
  const value = String(raw).trim().toUpperCase().replace(/\s+/g, "");
  if (!value) {
    return { valid: false, error: "EORI numarası boş olamaz" };
  }
  if (!EORI_REGEX.test(value)) {
    return {
      valid: false,
      error:
        "Geçersiz EORI formatı: 2 harfli ülke kodu + 1-15 alfasayısal karakter olmalı (ör: DE123456789012)",
    };
  }
  const tail = value.slice(2);
  if (/^0+$/.test(tail) || !TAIL_HAS_NONZERO.test(tail)) {
    return {
      valid: false,
      error: "EORI numarası sadece sıfırlardan oluşamaz — gerçek bir değer girin",
    };
  }
  return { valid: true, normalized: value };
}

/**
 * Form tarafında lightweight validasyon; inline hata mesajları için.
 */
export function isValidEoriFormat(raw: string | null | undefined): boolean {
  return validateEori(raw).valid;
}
