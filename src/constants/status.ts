export const BULAN_INDONESIA = [
  { value: 1, label: "Januari", short: "Jan" },
  { value: 2, label: "Februari", short: "Feb" },
  { value: 3, label: "Maret", short: "Mar" },
  { value: 4, label: "April", short: "Apr" },
  { value: 5, label: "Mei", short: "Mei" },
  { value: 6, label: "Juni", short: "Jun" },
  { value: 7, label: "Juli", short: "Jul" },
  { value: 8, label: "Agustus", short: "Agu" },
  { value: 9, label: "September", short: "Sep" },
  { value: 10, label: "Oktober", short: "Okt" },
  { value: 11, label: "November", short: "Nov" },
  { value: 12, label: "Desember", short: "Des" },
] as const

export type BadgeColorPalette =
  | "gray"
  | "blue"
  | "green"
  | "orange"
  | "red"
  | "purple"
  | "teal"
  | "yellow"

export interface StatusDisplayMeta {
  label: string
  colorPalette: BadgeColorPalette
}

export const DIKLAT_STATUS_META: Record<string, StatusDisplayMeta> = {
  menunggu_verifikasi: { label: "Pengajuan", colorPalette: "orange" },
  terverifikasi: { label: "Terverifikasi", colorPalette: "green" },
  dikembalikan: { label: "Dikembalikan", colorPalette: "red" },
  selesai: { label: "Selesai", colorPalette: "blue" },
}

export const EXAM_STATUS_META: Record<string, StatusDisplayMeta> = {
  belum_dilaporkan: { label: "Belum Dilaporkan", colorPalette: "gray" },
  draft: { label: "Draft", colorPalette: "purple" },
  menunggu_verifikasi: { label: "Menunggu Verifikasi", colorPalette: "orange" },
  dikembalikan: { label: "Dikembalikan", colorPalette: "red" },
  terverifikasi: { label: "Terverifikasi", colorPalette: "green" },
}

export const LEMDIK_STATUS_META: Record<string, StatusDisplayMeta> = {
  aktif: { label: "Aktif", colorPalette: "green" },
  nonaktif: { label: "Nonaktif", colorPalette: "gray" },
  menunggu_verifikasi: { label: "Menunggu Verifikasi", colorPalette: "orange" },
  disetujui: { label: "Disetujui", colorPalette: "green" },
  ditolak: { label: "Ditolak", colorPalette: "red" },
}

export const KELULUSAN_STATUS_META: Record<string, StatusDisplayMeta> = {
  lulus: { label: "Lulus", colorPalette: "green" },
  tidak_lulus: { label: "Tidak Lulus", colorPalette: "red" },
}

export const CERTIFICATE_VALIDITY_META: Record<string, StatusDisplayMeta> = {
  aktif: { label: "Aktif", colorPalette: "green" },
  akan_berakhir: { label: "Akan Berakhir", colorPalette: "orange" },
  kedaluwarsa: { label: "Kedaluwarsa", colorPalette: "red" },
}
