import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/** Tailwind class merge — shadcn/ui konvansiyonu. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Sayıyı 2 ondalığa yuvarla — DB'ye yazma ve API response öncesi kullan.
 * `Math.round(x*100)/100` pattern'ini projede 30+ yerde tekrar yazmamak için.
 */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Emisyon faktörleri gibi 4 ondalık hassasiyet isteyen yerler için. */
export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
