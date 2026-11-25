import type { ExtractionWarning } from "./extraction";
import type { UploadProblem } from "./compress-image";
import { MAX_NAME_LENGTH, MAX_PARTICIPANTS, type NameProblem } from "./participants";

export const WARNING_LABELS: Record<ExtractionWarning, string> = {
  item_sum_mismatch:
    "Jumlah item tidak sama dengan subtotal di struk. Periksa item yang mungkin terlewat.",
  grand_total_mismatch:
    "Total hasil hitung berbeda dengan total yang tercetak di struk. Periksa nominal pajak, layanan, atau diskon.",
};

const ERROR_MESSAGES: Record<string, string> = {
  invalid_image: "Format gambar tidak didukung atau file rusak. Pakai JPG, PNG, atau WEBP.",
  image_too_large: "Gambar terlalu besar. Coba foto ulang atau pilih file lain.",
  not_a_receipt: "Struk tidak terbaca. Coba foto lain atau isi manual.",
  rate_limited: "Terlalu banyak unggahan. Coba lagi nanti.",
  ai_unavailable: "Layanan baca struk sedang gangguan. Coba lagi atau isi manual.",
  ai_timeout: "Pembacaan struk terlalu lama. Coba lagi atau isi manual.",
  network: "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
  unreadable_response: "Hasil bacaan tidak dikenali. Coba foto lain atau isi manual.",
  unknown: "Terjadi kesalahan. Coba lagi atau isi manual.",
};

/** Indonesian copy keyed by API error code, so server messages stay technical. */
export function errorMessage(code: string, fallback: string): string {
  return ERROR_MESSAGES[code] ?? fallback;
}

export function retryMessage(seconds: number): string {
  if (seconds < 60) return `Coba lagi dalam ${seconds} detik.`;
  const minutes = Math.ceil(seconds / 60);
  return `Coba lagi dalam ${minutes} menit.`;
}

export const NAME_PROBLEM_MESSAGES: Record<NameProblem, string> = {
  empty: "Nama tidak boleh kosong.",
  too_long: `Nama maksimal ${MAX_NAME_LENGTH} karakter.`,
  duplicate: "Nama ini sudah dipakai.",
  limit: `Maksimal ${MAX_PARTICIPANTS} peserta.`,
};

export const UPLOAD_PROBLEM_MESSAGES: Record<UploadProblem, string> = {
  unsupported_type: "Format gambar tidak didukung. Pakai JPG, PNG, atau WEBP.",
  too_large: "Gambar lebih dari 10 MB. Coba foto ulang atau pilih file lain.",
};
