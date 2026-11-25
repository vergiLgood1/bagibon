import type { ExtractionWarning } from "./extraction";

export const WARNING_LABELS: Record<ExtractionWarning, string> = {
  item_sum_mismatch:
    "Jumlah item tidak sama dengan subtotal di struk. Periksa item yang mungkin terlewat.",
  grand_total_mismatch:
    "Total hasil hitung berbeda dengan total yang tercetak di struk. Periksa nominal pajak, layanan, atau diskon.",
};

export function retryMessage(seconds: number): string {
  if (seconds < 60) return `Coba lagi dalam ${seconds} detik.`;
  const minutes = Math.ceil(seconds / 60);
  return `Coba lagi dalam ${minutes} menit.`;
}
