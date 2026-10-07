const penuh = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const ringkas = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  notation: "compact",
  maximumFractionDigits: 1,
});

// Rp12.500 → penuh; Rp1,5 jt ke atas → ringkas agar muat di kartu sempit.
// Pasang nilai penuh di atribut title saat memakai ini.
export function formatRp(nilai: number): string {
  return Math.abs(nilai) >= 1_000_000 ? ringkas.format(nilai) : penuh.format(nilai);
}

export function formatRpPenuh(nilai: number): string {
  return penuh.format(nilai);
}
