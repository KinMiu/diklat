import { readStorage, STORAGE_KEYS } from "@/storage/localStore"
import type {
  DiklatClass,
  ExamReport,
  GroupedPersonel,
  ParticipantProfileData,
  PersonelTrainingRecordItem,
  VerifiedCertificateRecord,
} from "@/types/domain"
import { formatDateRangeId } from "@/utils/format"

export function listVerifiedCertificatesAll(): VerifiedCertificateRecord[] {
  const list = readStorage<VerifiedCertificateRecord[]>(
    STORAGE_KEYS.VERIFIED_CERTIFICATES,
    [],
  )
  return [...list].sort(
    (a, b) => new Date(b.verifiedAt).getTime() - new Date(a.verifiedAt).getTime(),
  )
}

export function listVerifiedCertificatesByLemdik(
  lemdikId: string,
): VerifiedCertificateRecord[] {
  return listVerifiedCertificatesAll().filter((c) => c.lemdikId === lemdikId)
}

export function groupCertificatesByNik(
  records: VerifiedCertificateRecord[],
): GroupedPersonel[] {
  const map = new Map<string, GroupedPersonel>()

  for (const rec of records) {
    const existing = map.get(rec.nik)
    if (!existing) {
      map.set(rec.nik, {
        nik: rec.nik,
        namaLengkap: rec.namaLengkap,
        tempatLahir: rec.tempatLahir,
        tanggalLahir: rec.tanggalLahir,
        alamat: rec.alamat,
        noHp: rec.noHp,
        email: rec.email,
        pendidikanTerakhir: rec.pendidikanTerakhir,
        riwayatPendidikan: rec.riwayatPendidikan,
        riwayatKeluarga: rec.riwayatKeluarga,
        riwayatDiklat: rec.riwayatDiklat,
        riwayatPekerjaan: rec.riwayatPekerjaan ?? [],
        riwayatOrganisasi: rec.riwayatOrganisasi ?? [],
        berkas: rec.berkas,
        lemdikNames: [rec.lemdikName],
        sertifikatList: [rec],
      })
    } else {
      existing.sertifikatList.push(rec)
      if (!existing.lemdikNames.includes(rec.lemdikName)) {
        existing.lemdikNames.push(rec.lemdikName)
      }
      if (
        (!existing.riwayatPekerjaan || existing.riwayatPekerjaan.length === 0) &&
        rec.riwayatPekerjaan &&
        rec.riwayatPekerjaan.length > 0
      ) {
        existing.riwayatPekerjaan = rec.riwayatPekerjaan
      }
      if (
        (!existing.riwayatOrganisasi || existing.riwayatOrganisasi.length === 0) &&
        rec.riwayatOrganisasi &&
        rec.riwayatOrganisasi.length > 0
      ) {
        existing.riwayatOrganisasi = rec.riwayatOrganisasi
      }
    }
  }

  return Array.from(map.values())
}

export function listGroupedPersonelAll(): GroupedPersonel[] {
  return groupCertificatesByNik(listVerifiedCertificatesAll())
}

export function listGroupedPersonelByLemdik(lemdikId: string): GroupedPersonel[] {
  return groupCertificatesByNik(listVerifiedCertificatesByLemdik(lemdikId))
}

/**
 * Mengecek keabsahan sertifikat berdasarkan Nomor Sertifikat.
 * Hanya mengembalikan data yang sudah Terverifikasi oleh Inspektor Direktorat.
 */
export function verifyCertificateByNumber(
  rawNumber: string,
): VerifiedCertificateRecord | null {
  const normalized = rawNumber.trim().toUpperCase()
  if (!normalized) return null
  const all = listVerifiedCertificatesAll()
  return (
    all.find((item) => item.nomorSertifikat.trim().toUpperCase() === normalized) ?? null
  )
}

export interface PersonelDetailResult {
  profile: ParticipantProfileData
  certificates: VerifiedCertificateRecord[]
  lemdikNames: string[]
  trainingRecords: PersonelTrainingRecordItem[]
}

/**
 * Mengambil detail lengkap personel/peserta berdasarkan NIK (Primary Key).
 * Bila scopedLemdikId diberikan (Admin Lemdik), data diisolasi ketat hanya untuk lembaga tersebut.
 */
export function getPersonelDetailByNik(
  nik: string,
  scopedLemdikId?: string,
): PersonelDetailResult | null {
  const cleanNik = nik.trim()
  if (!cleanNik) return null

  const allCerts = scopedLemdikId
    ? listVerifiedCertificatesByLemdik(scopedLemdikId)
    : listVerifiedCertificatesAll()
  const matchedCerts = allCerts.filter((c) => c.nik === cleanNik)

  const allDiklat = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  const scopedDiklat = scopedLemdikId
    ? allDiklat.filter((d) => d.lemdikId === scopedLemdikId)
    : allDiklat

  const allExamReports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])

  // Cari data peserta terbaru dari kelas diklat (jika ada) untuk kelengkapan nomorPermohonan, pekerjaan, organisasi & berkas terbaru
  let latestParticipant: ParticipantProfileData | null = null
  const lemdikSet = new Set<string>()

  for (const cert of matchedCerts) {
    lemdikSet.add(cert.lemdikName)
  }

  // Filter kelas diklat yang diikuti oleh NIK ini
  const attendedClasses: DiklatClass[] = []
  for (const cls of scopedDiklat) {
    const found = cls.peserta.find((p) => p.nik === cleanNik)
    if (found) {
      attendedClasses.push(cls)
      lemdikSet.add(cls.lemdikName)
      if (!latestParticipant) {
        latestParticipant = found
      }
    }
  }

  // Bangun Training Records
  const trainingRecords: PersonelTrainingRecordItem[] = []
  const processedDiklatIds = new Set<string>()

  // Urutkan kelas dari yang paling baru
  attendedClasses.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )

  for (const cls of attendedClasses) {
    processedDiklatIds.add(cls.id)
    const matchingCert = matchedCerts.find((c) => c.diklatId === cls.id)
    const matchingReport = allExamReports.find((e) => e.diklatId === cls.id)
    const examResult = matchingReport?.hasilPeserta.find((h) => h.nik === cleanNik)

    let statusLabel = "Pengajuan"
    let statusColor: "green" | "red" | "blue" | "orange" | "gray" = "orange"
    let nomorSertifikat: string | undefined = undefined

    if (matchingCert) {
      statusLabel = "Lulus & Tersertifikasi"
      statusColor = "green"
      nomorSertifikat = matchingCert.nomorSertifikat
    } else if (examResult?.statusKelulusan === "tidak_lulus") {
      statusLabel = "Tidak Lulus"
      statusColor = "red"
    } else if (cls.status === "terverifikasi") {
      statusLabel = "Sedang / Siap Ujian"
      statusColor = "blue"
    } else if (cls.status === "menunggu_verifikasi") {
      statusLabel = "Pengajuan"
      statusColor = "orange"
    } else if (cls.status === "dikembalikan") {
      statusLabel = "Dikembalikan"
      statusColor = "red"
    } else if (cls.status === "selesai") {
      statusLabel = "Selesai"
      statusColor = "blue"
    }

    trainingRecords.push({
      id: `train-${cls.id}`,
      sumber: "sistem",
      namaDiklat: cls.programDiklat,
      namaAngkatan: cls.namaAngkatan,
      penyelenggara: cls.lemdikName,
      periode: formatDateRangeId(cls.tanggalMulai, cls.tanggalBerakhir),
      statusLabel,
      statusColor,
      nomorSertifikat,
    })
  }

  // Fallback defensif: sertifikat di matchedCerts yang diklatId-nya tidak ada di attendedClasses
  for (const cert of matchedCerts) {
    if (!processedDiklatIds.has(cert.diklatId)) {
      processedDiklatIds.add(cert.diklatId)
      trainingRecords.push({
        id: `train-cert-${cert.id}`,
        sumber: "sistem",
        namaDiklat: cert.programDiklat,
        namaAngkatan: cert.namaAngkatan,
        penyelenggara: cert.lemdikName,
        periode: formatDateRangeId(cert.tanggalMulai, cert.tanggalBerakhir),
        statusLabel: "Lulus & Tersertifikasi",
        statusColor: "green",
        nomorSertifikat: cert.nomorSertifikat,
      })
    }
  }

  // Tambahkan riwayat diklat manual sebelumnya dari profile
  const baseProfile = matchedCerts[0] ?? latestParticipant
  if (baseProfile?.riwayatDiklat) {
    for (const rd of baseProfile.riwayatDiklat) {
      trainingRecords.push({
        id: rd.id,
        sumber: "manual",
        namaDiklat: rd.namaDiklat,
        namaAngkatan: "-",
        penyelenggara: rd.penyelenggara,
        periode: rd.tahun || "-",
        statusLabel: "Riwayat Sebelumnya",
        statusColor: "gray",
      })
    }
  }

  const riwayatPekerjaan =
    matchedCerts.find((c) => c.riwayatPekerjaan && c.riwayatPekerjaan.length > 0)
      ?.riwayatPekerjaan ??
    latestParticipant?.riwayatPekerjaan ??
    []

  const riwayatOrganisasi =
    matchedCerts.find((c) => c.riwayatOrganisasi && c.riwayatOrganisasi.length > 0)
      ?.riwayatOrganisasi ??
    latestParticipant?.riwayatOrganisasi ??
    []

  if (matchedCerts.length > 0) {
    const first = matchedCerts[0]
    return {
      profile: {
        nik: first.nik,
        namaLengkap: first.namaLengkap,
        nomorPermohonan: latestParticipant?.nomorPermohonan,
        tempatLahir: first.tempatLahir,
        tanggalLahir: first.tanggalLahir,
        alamat: first.alamat,
        noHp: first.noHp,
        email: first.email,
        pendidikanTerakhir: first.pendidikanTerakhir,
        riwayatPendidikan: first.riwayatPendidikan,
        riwayatKeluarga: first.riwayatKeluarga,
        riwayatDiklat: first.riwayatDiklat,
        riwayatPekerjaan,
        riwayatOrganisasi,
        berkas: first.berkas,
      },
      certificates: matchedCerts,
      lemdikNames: Array.from(lemdikSet),
      trainingRecords,
    }
  }

  if (latestParticipant) {
    return {
      profile: {
        ...latestParticipant,
        riwayatPekerjaan,
        riwayatOrganisasi,
      },
      certificates: [],
      lemdikNames: Array.from(lemdikSet),
      trainingRecords,
    }
  }

  return null
}
