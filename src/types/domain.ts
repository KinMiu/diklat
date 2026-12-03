import type { BerkasCode } from "@/constants/berkas"
import type { Kewenangan } from "@/constants/kewenangan"

export type UserRole = "direktorat" | "lemdik"

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  jabatan: string
  lemdikId?: string
  lemdikName?: string
}

export interface StoredAccount extends AuthUser {
  password: string
  mustChangePassword?: boolean
  createdAt?: string
  passwordUpdatedAt?: string
}

export type DemoAccount = StoredAccount

export interface LemdikRegistrationReview {
  verifikatorName: string
  reviewedAt: string
  decision: "disetujui" | "ditolak"
  catatan: string
}

export interface StoredFileMeta {
  id: string
  name: string
  mimeType: string
  size: number
  uploadedAt: string
}

export type LemdikStatus = "aktif" | "nonaktif"

export interface Lemdik {
  id: string
  nama: string
  nib: string
  alamat: string
  email: string
  noHp: string
  kewenangan: Kewenangan[]
  status: LemdikStatus
  sertifikatFile: StoredFileMeta
  nomorSertifikatLemdik: string
  berlakuHingga: string
  tanggalTerdaftar: string
}

export type LemdikRegistrationStatus =
  | "menunggu_verifikasi"
  | "disetujui"
  | "ditolak"

export interface LemdikRegistration {
  id: string
  namaLemdik: string
  alamat: string
  email: string
  noHp: string
  nib: string
  kewenangan: Kewenangan[]
  sertifikatLemdikFile: StoredFileMeta
  suratPermohonanFile: StoredFileMeta
  paktaIntegritasFile: StoredFileMeta
  status: LemdikRegistrationStatus
  submittedAt: string
  review?: LemdikRegistrationReview
  approvedLemdikId?: string
  issuedAccountEmail?: string
}

export interface RiwayatPendidikanItem {
  id: string
  jenjang: string
  namaInstitusi: string
  tahunLulus: string
}

export interface RiwayatKeluarga {
  namaAyah: string
  ttlAyah: string
  namaIbu: string
  ttlIbu: string
}

export interface RiwayatDiklatItem {
  id: string
  namaDiklat: string
  penyelenggara: string
  tahun: string
}

export interface RiwayatPekerjaanItem {
  id: string
  namaPerusahaan: string
  jabatan: string
  tahunMulai: string
  tahunSelesai: string
  lokasi: string
}

export interface RiwayatOrganisasiItem {
  id: string
  namaOrganisasi: string
  kedudukan: string
  tahunMulai: string
  tahunSelesai: string
  tempat: string
  namaPimpinan: string
}

export interface PersonelTrainingRecordItem {
  id: string
  sumber: "sistem" | "manual"
  namaDiklat: string
  namaAngkatan?: string
  penyelenggara: string
  periode: string
  statusLabel: string
  statusColor: "green" | "red" | "blue" | "orange" | "gray"
  nomorSertifikat?: string
}

export type ParticipantDocuments = Partial<Record<BerkasCode, StoredFileMeta>>

export interface DiklatParticipant {
  id: string
  nomorPermohonan: string
  nik: string
  namaLengkap: string
  tempatLahir: string
  tanggalLahir: string
  alamat: string
  noHp: string
  email: string
  pendidikanTerakhir: string
  riwayatPendidikan: RiwayatPendidikanItem[]
  riwayatKeluarga: RiwayatKeluarga
  riwayatDiklat: RiwayatDiklatItem[]
  riwayatPekerjaan?: RiwayatPekerjaanItem[]
  riwayatOrganisasi?: RiwayatOrganisasiItem[]
  berkas: ParticipantDocuments
}

export interface SuratPemberitahuan {
  nomorSurat: string
  tanggalSurat: string
  perihal: string
  file: StoredFileMeta
}

export type DiklatStatus =
  | "menunggu_verifikasi"
  | "terverifikasi"
  | "dikembalikan"
  | "selesai"

export type VerificationDecision = "terverifikasi" | "dikembalikan"

export interface VerifikasiMeta {
  verifikatorName: string
  verifiedAt: string
  decision: VerificationDecision
  catatan: string
}

export interface DiklatClass {
  id: string
  lemdikId: string
  lemdikName: string
  namaAngkatan: string
  programDiklat: Kewenangan
  alamatPenyelenggaraan: string
  jumlahPesertaRencana: number
  tanggalMulai: string
  tanggalBerakhir: string
  suratPemberitahuan: SuratPemberitahuan
  peserta: DiklatParticipant[]
  status: DiklatStatus
  submittedByName: string
  submittedAt: string
  updatedAt: string
  verifikasi?: VerifikasiMeta
}

export interface InstrukturItem {
  id: string
  nama: string
  bidang: string
}

export type ExamReportStatus =
  | "belum_dilaporkan"
  | "draft"
  | "menunggu_verifikasi"
  | "dikembalikan"
  | "terverifikasi"

export type StoredExamReportStatus = Exclude<ExamReportStatus, "belum_dilaporkan">

export type KelulusanStatus = "lulus" | "tidak_lulus"

export interface ParticipantExamResult {
  participantId: string
  nik: string
  namaLengkap: string
  scores: Record<string, number>
  nilaiAkhir: number
  statusKelulusan: KelulusanStatus
  evidenFile?: StoredFileMeta
  videoPraktikFile?: StoredFileMeta // Video Ujian Praktik (.mp4 / .webm / .mov)
  nomorSertifikat?: string
  sertifikatFile?: StoredFileMeta
}

export interface ExamReport {
  id: string
  diklatId: string
  lemdikId: string
  lemdikName: string
  instruktur: InstrukturItem[]
  fotoDokumentasi: StoredFileMeta[]
  hasilPeserta: ParticipantExamResult[]
  status: StoredExamReportStatus
  submittedByName: string
  submittedAt?: string
  updatedAt: string
  verifikasi?: VerifikasiMeta
}

export interface VerifiedCertificateRecord {
  id: string
  certificateUuid?: string
  nomorSertifikat: string
  nik: string
  namaLengkap: string
  tempatLahir: string
  tanggalLahir: string
  alamat: string
  noHp: string
  email: string
  pendidikanTerakhir: string
  riwayatPendidikan: RiwayatPendidikanItem[]
  riwayatKeluarga: RiwayatKeluarga
  riwayatDiklat: RiwayatDiklatItem[]
  riwayatPekerjaan?: RiwayatPekerjaanItem[]
  riwayatOrganisasi?: RiwayatOrganisasiItem[]
  berkas: ParticipantDocuments
  lemdikId: string
  lemdikName: string
  diklatId: string
  examReportId: string
  namaAngkatan: string
  programDiklat: Kewenangan
  tanggalMulai: string
  tanggalBerakhir: string
  scores: Record<string, number>
  nilaiAkhir: number
  statusKelulusan: "lulus"
  evidenFile?: StoredFileMeta
  videoPraktikFile?: StoredFileMeta // Video Ujian Praktik (.mp4 / .webm / .mov)
  sertifikatFile?: StoredFileMeta
  tanggalTerbit?: string // YYYY-MM-DD (tanggal diverifikasi Inspektor)
  berlakuHingga?: string // YYYY-MM-DD (+2 tahun dari tanggal verifikasi Inspektor)
  verifiedAt: string
  verifiedBy: string
}

export interface ParticipantProfileData {
  nik: string
  namaLengkap: string
  nomorPermohonan?: string
  tempatLahir: string
  tanggalLahir: string
  alamat: string
  noHp: string
  email: string
  pendidikanTerakhir: string
  riwayatPendidikan: RiwayatPendidikanItem[]
  riwayatKeluarga: RiwayatKeluarga
  riwayatDiklat: RiwayatDiklatItem[]
  riwayatPekerjaan?: RiwayatPekerjaanItem[]
  riwayatOrganisasi?: RiwayatOrganisasiItem[]
  berkas: ParticipantDocuments
}

export interface GroupedPersonel extends ParticipantProfileData {
  lemdikNames: string[]
  sertifikatList: VerifiedCertificateRecord[]
}
