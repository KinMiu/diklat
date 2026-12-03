import { MASTER_KEWENANGAN } from "@/constants/kewenangan"
import { calculateAverageScore } from "@/constants/penilaian"
import { registerSeedFileSpec } from "@/storage/fileStore"
import type {
  DemoAccount,
  DiklatClass,
  DiklatParticipant,
  ExamReport,
  InstrukturItem,
  Lemdik,
  LemdikRegistration,
  ParticipantDocuments,
  ParticipantExamResult,
  StoredFileMeta,
  VerifiedCertificateRecord,
} from "@/types/domain"
import {
  addYearsToIsoDate,
  CERTIFICATE_VALIDITY_YEARS,
  toLocalIsoDate,
} from "@/utils/format"

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    id: "usr-inspektor-1",
    name: "Inspektor Direktorat",
    email: "inspektor@dephub.go.id",
    password: "direktorat123",
    role: "direktorat",
    jabatan: "Inspektor Keamanan Penerbangan",
  },
  {
    id: "usr-lemdik-1",
    name: "Admin Lembaga Diklat",
    email: "admin@lemdik.id",
    password: "lemdik123",
    role: "lemdik",
    jabatan: "Admin Lembaga Diklat",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
  },
] as const

function seedPdf(
  id: string,
  fileName: string,
  category: string,
  title: string,
  subtitle: string,
  fields: Array<{ label: string; value: string }>,
  opts?: { documentNumber?: string; dateLabel?: string },
): StoredFileMeta {
  registerSeedFileSpec(id, fileName, {
    kind: "pdf",
    category,
    title,
    subtitle,
    documentNumber: opts?.documentNumber,
    dateLabel: opts?.dateLabel,
    fields,
  })
  return {
    id,
    name: fileName,
    mimeType: "application/pdf",
    size: 148200,
    uploadedAt: new Date().toISOString(),
  }
}

function seedVideo(
  id: string,
  fileName: string,
  title: string,
  subtitle: string,
): StoredFileMeta {
  registerSeedFileSpec(id, fileName, {
    kind: "video",
    title,
    subtitle,
  })
  return {
    id,
    name: fileName,
    mimeType: "video/webm",
    size: 524288,
    uploadedAt: new Date().toISOString(),
  }
}

function seedImage(
  id: string,
  fileName: string,
  variant: "pas_foto" | "dokumentasi",
  title: string,
  subtitle: string,
  opts?: { initials?: string; accentColor?: string },
): StoredFileMeta {
  registerSeedFileSpec(id, fileName, {
    kind: "image",
    variant,
    title,
    subtitle,
    initials: opts?.initials,
    accentColor: opts?.accentColor,
  })
  return {
    id,
    name: fileName,
    mimeType: "image/png",
    size: 45200,
    uploadedAt: new Date().toISOString(),
  }
}

function seedParticipantDocuments(nik: string, nama: string): ParticipantDocuments {
  const safeName = nama.replace(/\s+/g, "_")
  const initials = nama
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0] ?? "")
    .join("")

  return {
    PHOTO: seedImage(
      `seed-photo-${nik}`,
      `Pas_Foto_${safeName}.png`,
      "pas_foto",
      `Pas Foto — ${nama}`,
      `NIK: ${nik}`,
      { initials },
    ),
    KTP: seedPdf(
      `seed-ktp-${nik}`,
      `KTP_${safeName}.pdf`,
      "Kartu Tanda Penduduk (KTP)",
      "KARTU TANDA PENDUDUK REPUBLIK INDONESIA",
      nama,
      [
        { label: "NIK", value: nik },
        { label: "Nama Lengkap", value: nama },
        { label: "Kewarganegaraan", value: "WNI" },
      ],
      { documentNumber: nik },
    ),
    IJZH: seedPdf(
      `seed-ijzh-${nik}`,
      `Ijazah_${safeName}.pdf`,
      "Ijazah Pendidikan Terakhir",
      "IJAZAH PENDIDIKAN",
      nama,
      [
        { label: "Nama Pemilik", value: nama },
        { label: "Jenjang", value: "D3 / Diploma III" },
        { label: "Institusi", value: "Politeknik Penerbangan Indonesia" },
      ],
    ),
    SKSJR: seedPdf(
      `seed-sksjr-${nik}`,
      `Surat_Kesehatan_${safeName}.pdf`,
      "Surat Keterangan Sehat & Buta Warna",
      "SURAT KETERANGAN SEHAT DOKTER",
      nama,
      [
        { label: "Nama Pasien", value: nama },
        { label: "Kondisi Fisik", value: "Sehat Jasmani & Rohani" },
        { label: "Penglihatan", value: "Normal / Bebas Buta Warna" },
      ],
    ),
    SKCK: seedPdf(
      `seed-skck-${nik}`,
      `SKCK_${safeName}.pdf`,
      "Surat Catatan Kepolisian (SKCK)",
      "SURAT KETERANGAN CATATAN KEPOLISIAN",
      nama,
      [
        { label: "Nama Pemohon", value: nama },
        { label: "NIK", value: nik },
        { label: "Catatan Kriminal", value: "Tidak Ada (Berkelakuan Baik)" },
      ],
    ),
    SKBA: seedPdf(
      `seed-skba-${nik}`,
      `Bebas_Narkoba_${safeName}.pdf`,
      "Keterangan Bebas Narkoba (SKBA)",
      "SURAT KETERANGAN BEBAS NARKOBA",
      nama,
      [
        { label: "Nama Peserta", value: nama },
        { label: "Hasil Uji Laboratorium", value: "Negatif Seluruh Parameter (6 Panel)" },
      ],
    ),
  }
}

export interface SeedDataset {
  accounts: DemoAccount[]
  lemdikList: Lemdik[]
  lemdikRegistrations: LemdikRegistration[]
  diklatList: DiklatClass[]
  examReports: ExamReport[]
  verifiedCertificates: VerifiedCertificateRecord[]
}

export function buildSeedDataset(): SeedDataset {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  const monthStr = String(currentMonth).padStart(2, "0")

  const makeDate = (day: number) =>
    `${currentYear}-${monthStr}-${String(day).padStart(2, "0")}`
  const makeIso = (day: number, hour: number, minute = 0) =>
    new Date(currentYear, currentMonth - 1, day, hour, minute, 0).toISOString()

  // 1. LEMDIK RESMI
  const defaultLemdik: Lemdik = {
    id: "lemdik-1",
    nama: "Lembaga Diklat",
    nib: "9120000000001",
    alamat: "Jl. Maritim Bandara No. 45, Cengkareng, Jakarta Barat",
    email: "admin@lemdik.id",
    noHp: "081200000000",
    kewenangan: [...MASTER_KEWENANGAN],
    status: "aktif",
    nomorSertifikatLemdik: `SK-LEMDIK/DKP/001/${currentYear}`,
    berlakuHingga: `${currentYear + 2}-12-31`,
    tanggalTerdaftar: `${currentYear}-01-01`,
    sertifikatFile: seedPdf(
      "seed-cert-lemdik-1",
      "Sertifikat_Lembaga_Diklat.pdf",
      "Sertifikat Persetujuan Lembaga Diklat",
      "SERTIFIKAT LEMBAGA DIKLAT PENERBANGAN",
      "Lembaga Diklat",
      [
        { label: "Nama Lembaga", value: "Lembaga Diklat" },
        { label: "NIB", value: "9120000000001" },
        { label: "Nomor Sertifikat", value: `SK-LEMDIK/DKP/001/${currentYear}` },
        { label: "Kewenangan", value: MASTER_KEWENANGAN.join(", ") },
      ],
      { documentNumber: `SK-LEMDIK/DKP/001/${currentYear}`, dateLabel: `01 Jan ${currentYear}` },
    ),
  }

  // 2. KELAS DIKLAT #1 — Pengajuan Baru (MENUNGGU VERIFIKASI)
  const diklat1Peserta: DiklatParticipant[] = [
    {
      id: "part-1-1",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0101`,
      nik: "3201011205980001",
      namaLengkap: "Budi Santoso",
      tempatLahir: "Jakarta",
      tanggalLahir: "1998-05-12",
      alamat: "Jl. Melati No. 12, Jakarta Timur",
      noHp: "081288991122",
      email: "budi.santoso@email.com",
      pendidikanTerakhir: "D3 / Diploma III",
      riwayatPendidikan: [
        { id: "rp-1-1-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 48 Jakarta", tahunLulus: "2016" },
        { id: "rp-1-1-2", jenjang: "D1 / D2 / D3", namaInstitusi: "Politeknik Penerbangan Indonesia", tahunLulus: "2019" },
      ],
      riwayatKeluarga: {
        namaAyah: "Santoso Wibowo",
        ttlAyah: "Semarang, 10 Mei 1968",
        namaIbu: "Sri Wahyuni",
        ttlIbu: "Solo, 14 Agustus 1971",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [
        {
          id: "rwk-1-1-1",
          namaPerusahaan: "PT Angkasa Pura Solusi",
          jabatan: "Aviation Security Trainee",
          tahunMulai: "2020",
          tahunSelesai: "2023",
          lokasi: "Bandara Soekarno-Hatta",
        },
      ],
      riwayatOrganisasi: [
        {
          id: "rwo-1-1-1",
          namaOrganisasi: "Asosiasi Personel Keamanan Bandara",
          kedudukan: "Anggota",
          tahunMulai: "2021",
          tahunSelesai: "2024",
          tempat: "Tangerang",
          namaPimpinan: "Drs. Hendro W.",
        },
      ],
      berkas: seedParticipantDocuments("3201011205980001", "Budi Santoso"),
    },
    {
      id: "part-1-2",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0102`,
      nik: "3201011508990002",
      namaLengkap: "Siti Rahmawati",
      tempatLahir: "Bandung",
      tanggalLahir: "1999-08-15",
      alamat: "Jl. Dago Asri No. 24, Bandung",
      noHp: "081399882233",
      email: "siti.rahma@email.com",
      pendidikanTerakhir: "S1 / Sarjana",
      riwayatPendidikan: [
        { id: "rp-1-2-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 3 Bandung", tahunLulus: "2017" },
        { id: "rp-1-2-2", jenjang: "S1", namaInstitusi: "Universitas Padjadjaran", tahunLulus: "2021" },
      ],
      riwayatKeluarga: {
        namaAyah: "Rahmat Hidayatullah",
        ttlAyah: "Bandung, 12 Juli 1969",
        namaIbu: "Eni Rohaeni",
        ttlIbu: "Garut, 20 November 1972",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [
        {
          id: "rwk-1-2-1",
          namaPerusahaan: "PT Gapura Angkasa",
          jabatan: "Customer Service Officer",
          tahunMulai: "2022",
          tahunSelesai: "Sekarang",
          lokasi: "Bandara Husein Sastranegara",
        },
      ],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3201011508990002", "Siti Rahmawati"),
    },
    {
      id: "part-1-3",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0103`,
      nik: "3201012011000003",
      namaLengkap: "Rizky Pratama",
      tempatLahir: "Bogor",
      tanggalLahir: "2000-11-20",
      alamat: "Jl. Pajajaran No. 88, Bogor",
      noHp: "081511223344",
      email: "rizky.pratama@email.com",
      pendidikanTerakhir: "SMA / SMK / MA",
      riwayatPendidikan: [
        { id: "rp-1-3-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMKN 1 Penerbangan Bogor", tahunLulus: "2018" },
      ],
      riwayatKeluarga: {
        namaAyah: "Pratama Kusuma",
        ttlAyah: "Bogor, 05 Maret 1967",
        namaIbu: "Ratna Sari",
        ttlIbu: "Sukabumi, 18 September 1970",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3201012011000003", "Rizky Pratama"),
    },
  ]

  const diklat1: DiklatClass = {
    id: "diklat-demo-1",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    programDiklat: "Basic AVSEC",
    namaAngkatan: "Batch 104 — Basic AVSEC (Pengajuan Baru)",
    alamatPenyelenggaraan: "Gedung Diklat Penerbangan, Cengkareng, Jakarta Barat",
    jumlahPesertaRencana: 3,
    status: "menunggu_verifikasi",
    verifikasi: undefined,
    tanggalMulai: makeDate(20),
    tanggalBerakhir: makeDate(23),
    submittedAt: makeIso(18, 9, 0),
    updatedAt: makeIso(18, 9, 0),
    suratPemberitahuan: {
      nomorSurat: `042/LD-AVSEC/${monthStr}/${currentYear}`,
      tanggalSurat: makeDate(18),
      perihal: "Pemberitahuan Penyelenggaraan Diklat Basic AVSEC Batch 104",
      file: seedPdf(
        "seed-surat-diklat-1",
        "Surat_Pemberitahuan_Batch_104.pdf",
        "Surat Pemberitahuan Diklat",
        "SURAT PEMBERITAHUAN PENYELENGGARAAN DIKLAT",
        "Lembaga Diklat",
        [
          { label: "Nomor Surat", value: `042/LD-AVSEC/${monthStr}/${currentYear}` },
          { label: "Program Diklat", value: "Basic AVSEC" },
          { label: "Nama Angkatan", value: "Batch 104 — Basic AVSEC" },
          { label: "Jadwal", value: `${makeDate(20)} s.d ${makeDate(23)}` },
          { label: "Jumlah Peserta", value: "3 Orang" },
        ],
        { documentNumber: `042/LD-AVSEC/${monthStr}/${currentYear}`, dateLabel: makeDate(18) },
      ),
    },
    peserta: diklat1Peserta,
  }

  // 3. KELAS DIKLAT #2 — Pengajuan Disetujui (TERVERIFIKASI, SIAP UJIAN)
  const diklat2Peserta: DiklatParticipant[] = [
    {
      id: "part-2-1",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0201`,
      nik: "3273011402970001",
      namaLengkap: "Ahmad Fauzi",
      tempatLahir: "Surabaya",
      tanggalLahir: "1997-02-14",
      alamat: "Jl. Pemuda No. 15, Surabaya",
      noHp: "081234567891",
      email: "ahmad.fauzi@email.com",
      pendidikanTerakhir: "D3 / Diploma III",
      riwayatPendidikan: [
        { id: "rp-2-1-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 5 Surabaya", tahunLulus: "2015" },
        { id: "rp-2-1-2", jenjang: "D1 / D2 / D3", namaInstitusi: "Politeknik Penerbangan Surabaya", tahunLulus: "2018" },
      ],
      riwayatKeluarga: {
        namaAyah: "Fauzi Anwar",
        ttlAyah: "Gresik, 04 Januari 1966",
        namaIbu: "Siti Aminah",
        ttlIbu: "Surabaya, 17 Mei 1969",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [
        {
          id: "rwk-2-1-1",
          namaPerusahaan: "PT Jasa Angkasa Semesta",
          jabatan: "Ground Handling Officer",
          tahunMulai: "2019",
          tahunSelesai: "2023",
          lokasi: "Bandara Juanda Surabaya",
        },
      ],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3273011402970001", "Ahmad Fauzi"),
    },
    {
      id: "part-2-2",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0202`,
      nik: "3273012207980002",
      namaLengkap: "Dewi Lestari",
      tempatLahir: "Malang",
      tanggalLahir: "1998-07-22",
      alamat: "Jl. Ijen No. 40, Malang",
      noHp: "081234567892",
      email: "dewi.lestari@email.com",
      pendidikanTerakhir: "S1 / Sarjana",
      riwayatPendidikan: [
        { id: "rp-2-2-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 1 Malang", tahunLulus: "2016" },
        { id: "rp-2-2-2", jenjang: "S1", namaInstitusi: "Universitas Brawijaya", tahunLulus: "2020" },
      ],
      riwayatKeluarga: {
        namaAyah: "Lestari Subagyo",
        ttlAyah: "Malang, 19 Oktober 1967",
        namaIbu: "Maria Ulfa",
        ttlIbu: "Blitar, 23 Desember 1970",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3273012207980002", "Dewi Lestari"),
    },
    {
      id: "part-2-3",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0203`,
      nik: "3273010910990003",
      namaLengkap: "Hendro Wijaya",
      tempatLahir: "Sidoarjo",
      tanggalLahir: "1999-10-09",
      alamat: "Jl. Pahlawan No. 7, Sidoarjo",
      noHp: "081234567893",
      email: "hendro.wijaya@email.com",
      pendidikanTerakhir: "SMA / SMK / MA",
      riwayatPendidikan: [
        { id: "rp-2-3-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 2 Sidoarjo", tahunLulus: "2017" },
      ],
      riwayatKeluarga: {
        namaAyah: "Wijaya Kusuma",
        ttlAyah: "Surabaya, 12 Juni 1968",
        namaIbu: "Ratih Purwasih",
        ttlIbu: "Mojokerto, 08 Februari 1971",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3273010910990003", "Hendro Wijaya"),
    },
  ]

  const diklat2: DiklatClass = {
    id: "diklat-demo-2",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    programDiklat: "Basic AVSEC",
    namaAngkatan: "Batch 103 — Basic AVSEC (Terverifikasi / Siap Ujian)",
    alamatPenyelenggaraan: "Gedung Diklat Penerbangan, Cengkareng, Jakarta Barat",
    jumlahPesertaRencana: 3,
    status: "terverifikasi",
    verifikasi: {
      verifikatorName: "Inspektor Direktorat",
      verifiedAt: makeIso(13, 14, 30),
      decision: "terverifikasi",
      catatan:
        "Berkas pengajuan dan kelengkapan peserta telah sesuai. Silakan melaksanakan diklat sesuai jadwal.",
    },
    tanggalMulai: makeDate(14),
    tanggalBerakhir: makeDate(17),
    submittedAt: makeIso(12, 10, 0),
    updatedAt: makeIso(13, 14, 30),
    suratPemberitahuan: {
      nomorSurat: `039/LD-AVSEC/${monthStr}/${currentYear}`,
      tanggalSurat: makeDate(12),
      perihal: "Pemberitahuan Penyelenggaraan Diklat Basic AVSEC Batch 103",
      file: seedPdf(
        "seed-surat-diklat-2",
        "Surat_Pemberitahuan_Batch_103.pdf",
        "Surat Pemberitahuan Diklat",
        "SURAT PEMBERITAHUAN PENYELENGGARAAN DIKLAT",
        "Lembaga Diklat",
        [
          { label: "Nomor Surat", value: `039/LD-AVSEC/${monthStr}/${currentYear}` },
          { label: "Program Diklat", value: "Basic AVSEC" },
          { label: "Nama Angkatan", value: "Batch 103 — Basic AVSEC" },
          { label: "Jadwal", value: `${makeDate(14)} s.d ${makeDate(17)}` },
          { label: "Jumlah Peserta", value: "3 Orang" },
        ],
        { documentNumber: `039/LD-AVSEC/${monthStr}/${currentYear}`, dateLabel: makeDate(12) },
      ),
    },
    peserta: diklat2Peserta,
  }

  // 4. KELAS DIKLAT #3 — SUDAH UJIAN, LAPORAN UJIAN MENUNGGU VERIFIKASI INSPEKTOR
  const diklat3Peserta: DiklatParticipant[] = [
    {
      id: "part-3-1",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0301`,
      nik: "3174011803960001",
      namaLengkap: "Dimas Setiawan",
      tempatLahir: "Semarang",
      tanggalLahir: "1996-03-18",
      alamat: "Jl. Pandanaran No. 50, Semarang",
      noHp: "081344556677",
      email: "dimas.setiawan@email.com",
      pendidikanTerakhir: "D3 / Diploma III",
      riwayatPendidikan: [
        { id: "rp-3-1-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 1 Semarang", tahunLulus: "2014" },
        { id: "rp-3-1-2", jenjang: "D1 / D2 / D3", namaInstitusi: "Politeknik Ilmu Pelayaran & Penerbangan", tahunLulus: "2017" },
      ],
      riwayatKeluarga: {
        namaAyah: "Setiawan Danu",
        ttlAyah: "Solo, 21 Agustus 1965",
        namaIbu: "Endang Sulastri",
        ttlIbu: "Kudus, 11 Maret 1968",
      },
      riwayatDiklat: [
        { id: "rd-3-1-1", namaDiklat: "Basic AVSEC", penyelenggara: "Lembaga Diklat", tahun: `${currentYear - 2}` },
      ],
      riwayatPekerjaan: [
        {
          id: "rwk-3-1-1",
          namaPerusahaan: "PT Angkasa Pura I",
          jabatan: "Aviation Security Officer",
          tahunMulai: `${currentYear - 2}`,
          tahunSelesai: "Sekarang",
          lokasi: "Bandara Jenderal Ahmad Yani Semarang",
        },
      ],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3174011803960001", "Dimas Setiawan"),
    },
    {
      id: "part-3-2",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0302`,
      nik: "3174012506970002",
      namaLengkap: "Anisa Putri",
      tempatLahir: "Yogyakarta",
      tanggalLahir: "1997-06-25",
      alamat: "Jl. Malioboro No. 22, Yogyakarta",
      noHp: "081355667788",
      email: "anisa.putri@email.com",
      pendidikanTerakhir: "S1 / Sarjana",
      riwayatPendidikan: [
        { id: "rp-3-2-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 3 Yogyakarta", tahunLulus: "2015" },
        { id: "rp-3-2-2", jenjang: "S1", namaInstitusi: "Universitas Gadjah Mada", tahunLulus: "2019" },
      ],
      riwayatKeluarga: {
        namaAyah: "Putra Sanjaya",
        ttlAyah: "Bantul, 15 Januari 1967",
        namaIbu: "Sri Rejeki",
        ttlIbu: "Sleman, 09 Oktober 1970",
      },
      riwayatDiklat: [
        { id: "rd-3-2-1", namaDiklat: "Basic AVSEC", penyelenggara: "Lembaga Diklat", tahun: `${currentYear - 1}` },
      ],
      riwayatPekerjaan: [
        {
          id: "rwk-3-2-1",
          namaPerusahaan: "PT Angkasa Pura I",
          jabatan: "Security Inspector Assistant",
          tahunMulai: `${currentYear - 1}`,
          tahunSelesai: "Sekarang",
          lokasi: "YIA Kulon Progo",
        },
      ],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3174012506970002", "Anisa Putri"),
    },
    {
      id: "part-3-3",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0303`,
      nik: "3174011009980003",
      namaLengkap: "Fajar Nugroho",
      tempatLahir: "Surakarta",
      tanggalLahir: "1998-09-10",
      alamat: "Jl. Slamet Riyadi No. 90, Surakarta",
      noHp: "081366778899",
      email: "fajar.nugroho@email.com",
      pendidikanTerakhir: "D3 / Diploma III",
      riwayatPendidikan: [
        { id: "rp-3-3-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 1 Surakarta", tahunLulus: "2016" },
        { id: "rp-3-3-2", jenjang: "D1 / D2 / D3", namaInstitusi: "Politeknik Negeri Semarang", tahunLulus: "2019" },
      ],
      riwayatKeluarga: {
        namaAyah: "Nugroho Tri",
        ttlAyah: "Klaten, 03 Mei 1966",
        namaIbu: "Siti Hartini",
        ttlIbu: "Boyolali, 27 November 1969",
      },
      riwayatDiklat: [
        { id: "rd-3-3-1", namaDiklat: "Basic AVSEC", penyelenggara: "Lembaga Diklat", tahun: `${currentYear - 2}` },
      ],
      riwayatPekerjaan: [],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3174011009980003", "Fajar Nugroho"),
    },
  ]

  const diklat3: DiklatClass = {
    id: "diklat-demo-3",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    programDiklat: "Screener / Junior AVSEC",
    namaAngkatan: "Batch 21 — Screener / Junior AVSEC (Menunggu Verifikasi Ujian)",
    alamatPenyelenggaraan: "Gedung Diklat Penerbangan, Cengkareng, Jakarta Barat",
    jumlahPesertaRencana: 3,
    status: "terverifikasi",
    verifikasi: {
      verifikatorName: "Inspektor Direktorat",
      verifiedAt: makeIso(7, 11, 0),
      decision: "terverifikasi",
      catatan: "Pengajuan penyelenggaraan diklat telah diverifikasi.",
    },
    tanggalMulai: makeDate(8),
    tanggalBerakhir: makeDate(11),
    submittedAt: makeIso(6, 8, 30),
    updatedAt: makeIso(11, 17, 0),
    suratPemberitahuan: {
      nomorSurat: `031/LD-SCRN/${monthStr}/${currentYear}`,
      tanggalSurat: makeDate(6),
      perihal: "Pemberitahuan Penyelenggaraan Diklat Screener AVSEC Batch 21",
      file: seedPdf(
        "seed-surat-diklat-3",
        "Surat_Pemberitahuan_Batch_21.pdf",
        "Surat Pemberitahuan Diklat",
        "SURAT PEMBERITAHUAN PENYELENGGARAAN DIKLAT",
        "Lembaga Diklat",
        [
          { label: "Nomor Surat", value: `031/LD-SCRN/${monthStr}/${currentYear}` },
          { label: "Program Diklat", value: "Screener / Junior AVSEC" },
          { label: "Nama Angkatan", value: "Batch 21 — Screener / Junior AVSEC" },
          { label: "Jadwal", value: `${makeDate(8)} s.d ${makeDate(11)}` },
          { label: "Jumlah Peserta", value: "3 Orang" },
        ],
        { documentNumber: `031/LD-SCRN/${monthStr}/${currentYear}`, dateLabel: makeDate(6) },
      ),
    },
    peserta: diklat3Peserta,
  }

  const examReport3Instruktur: InstrukturItem[] = [
    { id: "inst-3-1", nama: "Capt. Bambang Soeprapto", bidang: "Aviation Security & Regulations" },
    { id: "inst-3-2", nama: "Ir. Hendra Gunawan, S.T.", bidang: "X-Ray Screening & Explosive Detection" },
  ]

  const examReport3Scores1: Record<string, number> = {
    ujian_tulis: 86,
    ujian_praktik: 90,
  }
  const examReport3Scores2: Record<string, number> = {
    ujian_tulis: 84,
    ujian_praktik: 88,
  }
  const examReport3Scores3: Record<string, number> = {
    ujian_tulis: 80,
    ujian_praktik: 86,
  }

  const examReport3Hasil: ParticipantExamResult[] = [
    {
      participantId: "part-3-1",
      nik: "3174011803960001",
      namaLengkap: "Dimas Setiawan",
      scores: examReport3Scores1,
      nilaiAkhir: calculateAverageScore(examReport3Scores1),
      statusKelulusan: "lulus",
      nomorSertifikat: `CERT-SCRN-${currentYear}-0001`,
      evidenFile: seedPdf(
        "seed-eviden-3-1",
        "Eviden_Ujian_Dimas_Setiawan.pdf",
        "Eviden Ujian Tulis",
        "LEMBAR EVIDEN PENILAIAN UJIAN TULIS",
        "Dimas Setiawan",
        [
          { label: "NIK", value: "3174011803960001" },
          { label: "Program Diklat", value: "Screener / Junior AVSEC" },
          { label: "Nilai Akhir", value: calculateAverageScore(examReport3Scores1).toFixed(2) },
          { label: "Keputusan", value: "LULUS UJIAN KOMPREHENSIF" },
        ],
      ),
      videoPraktikFile: seedVideo(
        "seed-video-3-1",
        "Video_Praktik_Dimas_Setiawan.webm",
        "Video Ujian Praktik — Dimas Setiawan",
        "Screener / Junior AVSEC · Batch 21",
      ),
      sertifikatFile: seedPdf(
        "seed-cert-3-1",
        "Sertifikat_Dimas_Setiawan.pdf",
        "Sertifikat Kompetensi Personel",
        "SERTIFIKAT KOMPETENSI PERSONEL PENERBANGAN",
        "Dimas Setiawan",
        [
          { label: "Nomor Sertifikat", value: `CERT-SCRN-${currentYear}-0001` },
          { label: "Nama Personel", value: "Dimas Setiawan" },
          { label: "NIK", value: "3174011803960001" },
          { label: "Kewenangan / Kompetensi", value: "Screener / Junior AVSEC" },
        ],
        { documentNumber: `CERT-SCRN-${currentYear}-0001`, dateLabel: makeDate(11) },
      ),
    },
    {
      participantId: "part-3-2",
      nik: "3174012506970002",
      namaLengkap: "Anisa Putri",
      scores: examReport3Scores2,
      nilaiAkhir: calculateAverageScore(examReport3Scores2),
      statusKelulusan: "lulus",
      nomorSertifikat: `CERT-SCRN-${currentYear}-0002`,
      evidenFile: seedPdf(
        "seed-eviden-3-2",
        "Eviden_Ujian_Anisa_Putri.pdf",
        "Eviden Ujian Tulis",
        "LEMBAR EVIDEN PENILAIAN UJIAN TULIS",
        "Anisa Putri",
        [
          { label: "NIK", value: "3174012506970002" },
          { label: "Program Diklat", value: "Screener / Junior AVSEC" },
          { label: "Nilai Akhir", value: calculateAverageScore(examReport3Scores2).toFixed(2) },
          { label: "Keputusan", value: "LULUS UJIAN KOMPREHENSIF" },
        ],
      ),
      videoPraktikFile: seedVideo(
        "seed-video-3-2",
        "Video_Praktik_Anisa_Putri.webm",
        "Video Ujian Praktik — Anisa Putri",
        "Screener / Junior AVSEC · Batch 21",
      ),
      sertifikatFile: seedPdf(
        "seed-cert-3-2",
        "Sertifikat_Anisa_Putri.pdf",
        "Sertifikat Kompetensi Personel",
        "SERTIFIKAT KOMPETENSI PERSONEL PENERBANGAN",
        "Anisa Putri",
        [
          { label: "Nomor Sertifikat", value: `CERT-SCRN-${currentYear}-0002` },
          { label: "Nama Personel", value: "Anisa Putri" },
          { label: "NIK", value: "3174012506970002" },
          { label: "Kewenangan / Kompetensi", value: "Screener / Junior AVSEC" },
        ],
        { documentNumber: `CERT-SCRN-${currentYear}-0002`, dateLabel: makeDate(11) },
      ),
    },
    {
      participantId: "part-3-3",
      nik: "3174011009980003",
      namaLengkap: "Fajar Nugroho",
      scores: examReport3Scores3,
      nilaiAkhir: calculateAverageScore(examReport3Scores3),
      statusKelulusan: "lulus",
      nomorSertifikat: `CERT-SCRN-${currentYear}-0003`,
      evidenFile: seedPdf(
        "seed-eviden-3-3",
        "Eviden_Ujian_Fajar_Nugroho.pdf",
        "Eviden Ujian Tulis",
        "LEMBAR EVIDEN PENILAIAN UJIAN TULIS",
        "Fajar Nugroho",
        [
          { label: "NIK", value: "3174011009980003" },
          { label: "Program Diklat", value: "Screener / Junior AVSEC" },
          { label: "Nilai Akhir", value: calculateAverageScore(examReport3Scores3).toFixed(2) },
          { label: "Keputusan", value: "LULUS UJIAN KOMPREHENSIF" },
        ],
      ),
      videoPraktikFile: seedVideo(
        "seed-video-3-3",
        "Video_Praktik_Fajar_Nugroho.webm",
        "Video Ujian Praktik — Fajar Nugroho",
        "Screener / Junior AVSEC · Batch 21",
      ),
      sertifikatFile: seedPdf(
        "seed-cert-3-3",
        "Sertifikat_Fajar_Nugroho.pdf",
        "Sertifikat Kompetensi Personel",
        "SERTIFIKAT KOMPETENSI PERSONEL PENERBANGAN",
        "Fajar Nugroho",
        [
          { label: "Nomor Sertifikat", value: `CERT-SCRN-${currentYear}-0003` },
          { label: "Nama Personel", value: "Fajar Nugroho" },
          { label: "NIK", value: "3174011009980003" },
          { label: "Kewenangan / Kompetensi", value: "Screener / Junior AVSEC" },
        ],
        { documentNumber: `CERT-SCRN-${currentYear}-0003`, dateLabel: makeDate(11) },
      ),
    },
  ]

  const examReport3: ExamReport = {
    id: "exam-demo-3",
    diklatId: "diklat-demo-3",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    submittedAt: makeIso(11, 16, 0),
    status: "menunggu_verifikasi",
    verifikasi: undefined,
    instruktur: examReport3Instruktur,
    fotoDokumentasi: [
      seedImage(
        "seed-foto-exam-3-1",
        "Dokumentasi_Ujian_Teori_Batch_21.png",
        "dokumentasi",
        "Dokumentasi Ujian Teori — Batch 21",
        "Pelaksanaan Ujian Komprehensif Screener AVSEC",
      ),
      seedImage(
        "seed-foto-exam-3-2",
        "Dokumentasi_Ujian_Praktik_Batch_21.png",
        "dokumentasi",
        "Dokumentasi Ujian Praktik Screener X-Ray — Batch 21",
        "Simulasi Deteksi Citra X-Ray Bandara",
      ),
    ],
    hasilPeserta: examReport3Hasil,
    updatedAt: makeIso(11, 16, 0),
  }

  // 5. KELAS DIKLAT #4 — SUDAH UJIAN & SUDAH DIVERIFIKASI INSPEKTOR (SELESAI)
  const diklat4Peserta: DiklatParticipant[] = [
    {
      id: "part-4-1",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0401`,
      nik: "3578011101960001",
      namaLengkap: "Rahmat Hidayat",
      tempatLahir: "Surabaya",
      tanggalLahir: "1996-01-11",
      alamat: "Jl. Manyar Kertoarjo No. 12, Surabaya",
      noHp: "081277665544",
      email: "rahmat.hidayat@email.com",
      pendidikanTerakhir: "D3 / Diploma III",
      riwayatPendidikan: [
        { id: "rp-4-1-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 2 Surabaya", tahunLulus: "2014" },
        { id: "rp-4-1-2", jenjang: "D1 / D2 / D3", namaInstitusi: "Politeknik Penerbangan Surabaya", tahunLulus: "2017" },
      ],
      riwayatKeluarga: {
        namaAyah: "Hidayat Syamsudin",
        ttlAyah: "Surabaya, 14 Februari 1965",
        namaIbu: "Siti Zulaikha",
        ttlIbu: "Madura, 22 Agustus 1968",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [
        {
          id: "rwk-4-1-1",
          namaPerusahaan: "PT Angkasa Pura I",
          jabatan: "Aviation Security Staff",
          tahunMulai: "2018",
          tahunSelesai: "Sekarang",
          lokasi: "Bandara Juanda",
        },
      ],
      riwayatOrganisasi: [
        {
          id: "rwo-4-1-1",
          namaOrganisasi: "Ikatan Alumni Poltekbang Surabaya",
          kedudukan: "Sekretaris",
          tahunMulai: "2019",
          tahunSelesai: "2023",
          tempat: "Surabaya",
          namaPimpinan: "Ir. M. Ridwan",
        },
      ],
      berkas: seedParticipantDocuments("3578011101960001", "Rahmat Hidayat"),
    },
    {
      id: "part-4-2",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0402`,
      nik: "3578012004970002",
      namaLengkap: "Nurul Aini",
      tempatLahir: "Sidoarjo",
      tanggalLahir: "1997-04-20",
      alamat: "Jl. Raya Gedangan No. 80, Sidoarjo",
      noHp: "081288776655",
      email: "nurul.aini@email.com",
      pendidikanTerakhir: "S1 / Sarjana",
      riwayatPendidikan: [
        { id: "rp-4-2-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMAN 1 Sidoarjo", tahunLulus: "2015" },
        { id: "rp-4-2-2", jenjang: "S1", namaInstitusi: "Universitas Airlangga", tahunLulus: "2019" },
      ],
      riwayatKeluarga: {
        namaAyah: "Aini Masduki",
        ttlAyah: "Sidoarjo, 18 Maret 1966",
        namaIbu: "Kusmiati",
        ttlIbu: "Pasuruan, 05 Juli 1970",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [
        {
          id: "rwk-4-2-1",
          namaPerusahaan: "PT Gapura Angkasa",
          jabatan: "Passenger Handling Staff",
          tahunMulai: "2020",
          tahunSelesai: "2023",
          lokasi: "Bandara Juanda",
        },
      ],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3578012004970002", "Nurul Aini"),
    },
    {
      id: "part-4-3",
      nomorPermohonan: `REG-${currentYear}${monthStr}-0403`,
      nik: "3578010508980003",
      namaLengkap: "Bagus Kurniawan",
      tempatLahir: "Gresik",
      tanggalLahir: "1998-08-05",
      alamat: "Jl. Veteran No. 34, Gresik",
      noHp: "081299887766",
      email: "bagus.kurniawan@email.com",
      pendidikanTerakhir: "SMA / SMK / MA",
      riwayatPendidikan: [
        { id: "rp-4-3-1", jenjang: "SMA / SMK / MA", namaInstitusi: "SMKN 1 Gresik", tahunLulus: "2016" },
      ],
      riwayatKeluarga: {
        namaAyah: "Kurniawan Hadi",
        ttlAyah: "Gresik, 09 Mei 1967",
        namaIbu: "Sumarlik",
        ttlIbu: "Lamongan, 14 September 1971",
      },
      riwayatDiklat: [],
      riwayatPekerjaan: [],
      riwayatOrganisasi: [],
      berkas: seedParticipantDocuments("3578010508980003", "Bagus Kurniawan"),
    },
  ]

  const diklat4: DiklatClass = {
    id: "diklat-demo-4",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    programDiklat: "Basic AVSEC",
    namaAngkatan: "Batch 102 — Basic AVSEC (Selesai & Tersertifikasi)",
    alamatPenyelenggaraan: "Gedung Diklat Penerbangan, Cengkareng, Jakarta Barat",
    jumlahPesertaRencana: 3,
    status: "selesai",
    verifikasi: {
      verifikatorName: "Inspektor Direktorat",
      verifiedAt: makeIso(1, 15, 0),
      decision: "terverifikasi",
      catatan: "Pengajuan penyelenggaraan diklat telah diverifikasi.",
    },
    tanggalMulai: makeDate(2),
    tanggalBerakhir: makeDate(5),
    submittedAt: makeIso(1, 9, 0),
    updatedAt: makeIso(6, 14, 0),
    suratPemberitahuan: {
      nomorSurat: `025/LD-AVSEC/${monthStr}/${currentYear}`,
      tanggalSurat: makeDate(1),
      perihal: "Pemberitahuan Penyelenggaraan Diklat Basic AVSEC Batch 102",
      file: seedPdf(
        "seed-surat-diklat-4",
        "Surat_Pemberitahuan_Batch_102.pdf",
        "Surat Pemberitahuan Diklat",
        "SURAT PEMBERITAHUAN PENYELENGGARAAN DIKLAT",
        "Lembaga Diklat",
        [
          { label: "Nomor Surat", value: `025/LD-AVSEC/${monthStr}/${currentYear}` },
          { label: "Program Diklat", value: "Basic AVSEC" },
          { label: "Nama Angkatan", value: "Batch 102 — Basic AVSEC" },
          { label: "Jadwal", value: `${makeDate(2)} s.d ${makeDate(5)}` },
          { label: "Jumlah Peserta", value: "3 Orang" },
        ],
        { documentNumber: `025/LD-AVSEC/${monthStr}/${currentYear}`, dateLabel: makeDate(1) },
      ),
    },
    peserta: diklat4Peserta,
  }

  const examReport4Scores1: Record<string, number> = {
    ujian_tulis: 86,
    ujian_praktik: 90,
  }
  const examReport4Scores2: Record<string, number> = {
    ujian_tulis: 84,
    ujian_praktik: 86,
  }
  const examReport4Scores3: Record<string, number> = {
    ujian_tulis: 58,
    ujian_praktik: 62,
  }

  const certNumber4_1 = `CERT-AVSEC-${currentYear}-0001`
  const certNumber4_2 = `CERT-AVSEC-${currentYear}-0002`
  const verifiedExamIso = makeIso(6, 14, 0)
  const tanggalTerbit4 = toLocalIsoDate(verifiedExamIso)
  const berlakuHingga4 = addYearsToIsoDate(verifiedExamIso, CERTIFICATE_VALIDITY_YEARS)

  const certFile4_1 = seedPdf(
    "seed-cert-4-1",
    "Sertifikat_Rahmat_Hidayat.pdf",
    "Sertifikat Kompetensi Personel",
    "SERTIFIKAT KOMPETENSI PERSONEL PENERBANGAN",
    "Rahmat Hidayat",
    [
      { label: "Nomor Sertifikat", value: certNumber4_1 },
      { label: "Nama Personel", value: "Rahmat Hidayat" },
      { label: "NIK", value: "3578011101960001" },
      { label: "Kewenangan / Kompetensi", value: "Basic AVSEC" },
      { label: "Lembaga Diklat", value: "Lembaga Diklat" },
      { label: "Masa Berlaku", value: `s.d ${berlakuHingga4}` },
    ],
    { documentNumber: certNumber4_1, dateLabel: tanggalTerbit4 },
  )

  const certFile4_2 = seedPdf(
    "seed-cert-4-2",
    "Sertifikat_Nurul_Aini.pdf",
    "Sertifikat Kompetensi Personel",
    "SERTIFIKAT KOMPETENSI PERSONEL PENERBANGAN",
    "Nurul Aini",
    [
      { label: "Nomor Sertifikat", value: certNumber4_2 },
      { label: "Nama Personel", value: "Nurul Aini" },
      { label: "NIK", value: "3578012004970002" },
      { label: "Kewenangan / Kompetensi", value: "Basic AVSEC" },
      { label: "Lembaga Diklat", value: "Lembaga Diklat" },
      { label: "Masa Berlaku", value: `s.d ${berlakuHingga4}` },
    ],
    { documentNumber: certNumber4_2, dateLabel: tanggalTerbit4 },
  )

  const evidenFile4_1 = seedPdf(
    "seed-eviden-4-1",
    "Eviden_Ujian_Rahmat_Hidayat.pdf",
    "Eviden Ujian Komprehensif",
    "LEMBAR EVIDEN PENILAIAN UJIAN KOMPREHENSIF",
    "Rahmat Hidayat",
    [
      { label: "NIK", value: "3578011101960001" },
      { label: "Program Diklat", value: "Basic AVSEC" },
      { label: "Nilai Akhir", value: calculateAverageScore(examReport4Scores1).toFixed(2) },
      { label: "Status Kelulusan", value: "LULUS UJIAN KOMPREHENSIF" },
    ],
  )

  const evidenFile4_2 = seedPdf(
    "seed-eviden-4-2",
    "Eviden_Ujian_Nurul_Aini.pdf",
    "Eviden Ujian Komprehensif",
    "LEMBAR EVIDEN PENILAIAN UJIAN KOMPREHENSIF",
    "Nurul Aini",
    [
      { label: "NIK", value: "3578012004970002" },
      { label: "Program Diklat", value: "Basic AVSEC" },
      { label: "Nilai Akhir", value: calculateAverageScore(examReport4Scores2).toFixed(2) },
      { label: "Status Kelulusan", value: "LULUS UJIAN KOMPREHENSIF" },
    ],
  )

  const evidenFile4_3 = seedPdf(
    "seed-eviden-4-3",
    "Eviden_Ujian_Bagus_Kurniawan.pdf",
    "Eviden Ujian Komprehensif",
    "LEMBAR EVIDEN PENILAIAN UJIAN KOMPREHENSIF",
    "Bagus Kurniawan",
    [
      { label: "NIK", value: "3578010508980003" },
      { label: "Program Diklat", value: "Basic AVSEC" },
      { label: "Nilai Akhir", value: calculateAverageScore(examReport4Scores3).toFixed(2) },
      { label: "Status Kelulusan", value: "TIDAK LULUS (Perlu Remidial)" },
    ],
  )

  const videoFile4_1 = seedVideo(
    "seed-video-4-1",
    "Video_Praktik_Rahmat_Hidayat.webm",
    "Video Ujian Praktik — Rahmat Hidayat",
    "Basic AVSEC · Batch 102",
  )

  const videoFile4_2 = seedVideo(
    "seed-video-4-2",
    "Video_Praktik_Nurul_Aini.webm",
    "Video Ujian Praktik — Nurul Aini",
    "Basic AVSEC · Batch 102",
  )

  const videoFile4_3 = seedVideo(
    "seed-video-4-3",
    "Video_Praktik_Bagus_Kurniawan.webm",
    "Video Ujian Praktik — Bagus Kurniawan",
    "Basic AVSEC · Batch 102",
  )

  const examReport4Hasil: ParticipantExamResult[] = [
    {
      participantId: "part-4-1",
      nik: "3578011101960001",
      namaLengkap: "Rahmat Hidayat",
      scores: examReport4Scores1,
      nilaiAkhir: calculateAverageScore(examReport4Scores1),
      statusKelulusan: "lulus",
      nomorSertifikat: certNumber4_1,
      evidenFile: evidenFile4_1,
      videoPraktikFile: videoFile4_1,
      sertifikatFile: certFile4_1,
    },
    {
      participantId: "part-4-2",
      nik: "3578012004970002",
      namaLengkap: "Nurul Aini",
      scores: examReport4Scores2,
      nilaiAkhir: calculateAverageScore(examReport4Scores2),
      statusKelulusan: "lulus",
      nomorSertifikat: certNumber4_2,
      evidenFile: evidenFile4_2,
      videoPraktikFile: videoFile4_2,
      sertifikatFile: certFile4_2,
    },
    {
      participantId: "part-4-3",
      nik: "3578010508980003",
      namaLengkap: "Bagus Kurniawan",
      scores: examReport4Scores3,
      nilaiAkhir: calculateAverageScore(examReport4Scores3),
      statusKelulusan: "tidak_lulus",
      nomorSertifikat: undefined,
      evidenFile: evidenFile4_3,
      videoPraktikFile: videoFile4_3,
      sertifikatFile: undefined,
    },
  ]

  const examReport4: ExamReport = {
    id: "exam-demo-4",
    diklatId: "diklat-demo-4",
    lemdikId: "lemdik-1",
    lemdikName: "Lembaga Diklat",
    submittedByName: "Admin Lembaga Diklat",
    submittedAt: makeIso(5, 16, 0),
    status: "terverifikasi",
    verifikasi: {
      verifikatorName: "Inspektor Direktorat",
      verifiedAt: verifiedExamIso,
      decision: "terverifikasi",
      catatan:
        "Seluruh nilai, eviden, dokumentasi, dan sertifikat peserta lulus telah diperiksa dan dinyatakan sah.",
    },
    instruktur: [
      { id: "inst-4-1", nama: "Drs. Eko Prasetyo, M.M.", bidang: "Keamanan Bandara & Fasilitas Penerbangan" },
      { id: "inst-4-2", nama: "Siti Nurhaliza, S.Sos.", bidang: "Pemeriksaan Penumpang dan Bagasi" },
    ],
    fotoDokumentasi: [
      seedImage(
        "seed-foto-exam-4-1",
        "Dokumentasi_Ujian_Teori_Batch_102.png",
        "dokumentasi",
        "Dokumentasi Ujian Teori Basic AVSEC Batch 102",
        "Pelaksanaan Ujian Komprehensif di Ruang Kelas",
      ),
      seedImage(
        "seed-foto-exam-4-2",
        "Dokumentasi_Ujian_Praktik_Batch_102.png",
        "dokumentasi",
        "Dokumentasi Ujian Praktik Lapangan Batch 102",
        "Pemeriksaan Fisik dan Keamanan Bandara",
      ),
    ],
    hasilPeserta: examReport4Hasil,
    updatedAt: verifiedExamIso,
  }

  // 6. VERIFIED CERTIFICATES (HANYA PESERTA LULUS DARI DIKLAT #4)
  const p1 = diklat4Peserta[0]!
  const p2 = diklat4Peserta[1]!

  const verifiedCertificates: VerifiedCertificateRecord[] = [
    {
      id: "vcert-demo-4-1",
      certificateUuid: "8c4f1a20-7b3d-4e91-a612-10b9e5f34a01",
      nomorSertifikat: certNumber4_1,
      nik: p1.nik,
      namaLengkap: p1.namaLengkap,
      tempatLahir: p1.tempatLahir,
      tanggalLahir: p1.tanggalLahir,
      alamat: p1.alamat,
      noHp: p1.noHp,
      email: p1.email,
      pendidikanTerakhir: p1.pendidikanTerakhir,
      riwayatPendidikan: p1.riwayatPendidikan,
      riwayatKeluarga: p1.riwayatKeluarga,
      riwayatDiklat: p1.riwayatDiklat,
      riwayatPekerjaan: p1.riwayatPekerjaan ?? [],
      riwayatOrganisasi: p1.riwayatOrganisasi ?? [],
      berkas: p1.berkas,
      lemdikId: diklat4.lemdikId,
      lemdikName: diklat4.lemdikName,
      diklatId: diklat4.id,
      examReportId: examReport4.id,
      namaAngkatan: diklat4.namaAngkatan,
      programDiklat: diklat4.programDiklat,
      tanggalMulai: diklat4.tanggalMulai,
      tanggalBerakhir: diklat4.tanggalBerakhir,
      scores: examReport4Scores1,
      nilaiAkhir: calculateAverageScore(examReport4Scores1),
      statusKelulusan: "lulus",
      evidenFile: evidenFile4_1,
      videoPraktikFile: videoFile4_1,
      sertifikatFile: certFile4_1,
      tanggalTerbit: tanggalTerbit4,
      berlakuHingga: berlakuHingga4,
      verifiedAt: verifiedExamIso,
      verifiedBy: "Inspektor Direktorat",
    },
    {
      id: "vcert-demo-4-2",
      certificateUuid: "3e9b7d42-1c5a-4f83-9d21-64a8c2e07b02",
      nomorSertifikat: certNumber4_2,
      nik: p2.nik,
      namaLengkap: p2.namaLengkap,
      tempatLahir: p2.tempatLahir,
      tanggalLahir: p2.tanggalLahir,
      alamat: p2.alamat,
      noHp: p2.noHp,
      email: p2.email,
      pendidikanTerakhir: p2.pendidikanTerakhir,
      riwayatPendidikan: p2.riwayatPendidikan,
      riwayatKeluarga: p2.riwayatKeluarga,
      riwayatDiklat: p2.riwayatDiklat,
      riwayatPekerjaan: p2.riwayatPekerjaan ?? [],
      riwayatOrganisasi: p2.riwayatOrganisasi ?? [],
      berkas: p2.berkas,
      lemdikId: diklat4.lemdikId,
      lemdikName: diklat4.lemdikName,
      diklatId: diklat4.id,
      examReportId: examReport4.id,
      namaAngkatan: diklat4.namaAngkatan,
      programDiklat: diklat4.programDiklat,
      tanggalMulai: diklat4.tanggalMulai,
      tanggalBerakhir: diklat4.tanggalBerakhir,
      scores: examReport4Scores2,
      nilaiAkhir: calculateAverageScore(examReport4Scores2),
      statusKelulusan: "lulus",
      evidenFile: evidenFile4_2,
      videoPraktikFile: videoFile4_2,
      sertifikatFile: certFile4_2,
      tanggalTerbit: tanggalTerbit4,
      berlakuHingga: berlakuHingga4,
      verifiedAt: verifiedExamIso,
      verifiedBy: "Inspektor Direktorat",
    },
  ]

  return {
    accounts: [...DEMO_ACCOUNTS],
    lemdikList: [defaultLemdik],
    lemdikRegistrations: [],
    diklatList: [diklat1, diklat2, diklat3, diklat4],
    examReports: [examReport3, examReport4],
    verifiedCertificates,
  }
}
