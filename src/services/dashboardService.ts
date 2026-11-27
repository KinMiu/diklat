import type { PieSliceItem } from "@/components/common/PieChartCard"
import { listDiklatAll, listDiklatByLemdik } from "@/services/diklatService"
import {
  getLemdikById,
  listLemdik,
  listLemdikRegistrations,
} from "@/services/lemdikService"
import {
  listGroupedPersonelAll,
  listGroupedPersonelByLemdik,
  listVerifiedCertificatesAll,
  listVerifiedCertificatesByLemdik,
} from "@/services/personelService"
import { listExamReportsAll, listExamReportsByLemdik } from "@/services/ujianService"
import type { DiklatClass, ExamReport, LemdikRegistration } from "@/types/domain"
import { getCertificateValidity, resolveCertificateDates } from "@/utils/format"

const GENERAL_PALETTE = [
  "#68a8ea",
  "#3d3f47",
  "#7ce37c",
  "#f59e0b",
  "#2563eb",
  "#8b5cf6",
  "#14b8a6",
  "#94a3b8",
]

/**
 * Membatasi slice kategori dinamis maksimal 6 item.
 * Jika > 6, ambil 5 teratas berdasarkan value terbesar, sisanya digabung ke "Lainnya".
 */
export function limitPieSlices(
  items: Array<{ key: string; label: string; shortLabel?: string; value: number; to?: string }>,
  palette: string[] = GENERAL_PALETTE,
  otherTo?: string,
): PieSliceItem[] {
  if (items.length <= 6) {
    return items.map((it, idx) => ({
      ...it,
      color: palette[idx % palette.length],
    }))
  }

  const sorted = [...items].sort((a, b) => b.value - a.value)
  const top5 = sorted.slice(0, 5)
  const remainder = sorted.slice(5)
  const otherValue = remainder.reduce((sum, it) => sum + it.value, 0)

  const result: PieSliceItem[] = top5.map((it, idx) => ({
    ...it,
    color: palette[idx % palette.length],
  }))

  result.push({
    key: "other",
    label: "Lainnya",
    shortLabel: "Lainnya",
    value: otherValue,
    color: palette[5 % palette.length] ?? "#94a3b8",
    to: otherTo,
  })

  return result
}

export interface PendingTaskItem {
  id: string
  type: "diklat" | "ujian" | "akun"
  title: string
  subtitle: string
  timestamp: string
  to: string
  badgeLabel: string
  badgeColor: "blue" | "orange" | "purple"
}

export interface DirektoratDashboardStats {
  pendingDiklatCount: number
  pendingExamCount: number
  pendingAccountCount: number
  activeLemdikCount: number
  totalPersonelUnik: number
  totalSertifikatTerverifikasi: number
  expiringCertificatesCount: number
  expiredCertificatesCount: number

  chartProgram: PieSliceItem[]
  chartStatusDiklat: PieSliceItem[]
  chartStatusUjian: PieSliceItem[]
  chartPersonelPerLemdik: PieSliceItem[]

  pendingTasks: PendingTaskItem[]
}

export function getDirektoratDashboardStats(): DirektoratDashboardStats {
  const lemdikList = listLemdik()
  const activeLemdikList = lemdikList.filter((l) => l.status === "aktif")
  const diklatList = listDiklatAll()
  const examReports = listExamReportsAll()
  const registrations = listLemdikRegistrations()
  const certList = listVerifiedCertificatesAll()
  const personelList = listGroupedPersonelAll()

  // KPI
  const pendingDiklatCount = diklatList.filter((d) => d.status === "menunggu_verifikasi").length
  const pendingExamCount = examReports.filter((e) => e.status === "menunggu_verifikasi").length
  const pendingAccountCount = registrations.filter((r) => r.status === "menunggu_verifikasi").length
  const activeLemdikCount = activeLemdikList.length
  const totalPersonelUnik = personelList.length
  const totalSertifikatTerverifikasi = certList.length

  let expiringCertificatesCount = 0
  let expiredCertificatesCount = 0
  for (const c of certList) {
    const dates = resolveCertificateDates(c)
    const val = getCertificateValidity(dates.berlakuHingga)
    if (val.status === "akan_berakhir") expiringCertificatesCount++
    else if (val.status === "kedaluwarsa") expiredCertificatesCount++
  }

  // Chart 1: Berdasarkan Program / Lisensi
  const programMap = new Map<string, number>()
  for (const cert of certList) {
    programMap.set(cert.programDiklat, (programMap.get(cert.programDiklat) || 0) + 1)
  }

  let chartProgram: PieSliceItem[] = []
  if (programMap.size === 0) {
    chartProgram = [
      {
        key: "Basic AVSEC",
        label: "Basic AVSEC",
        shortLabel: "Basic",
        value: 0,
        color: "#2563eb",
        to: `/direktorat/personil?program=${encodeURIComponent("Basic AVSEC")}`,
      },
      {
        key: "Junior AVSEC",
        label: "Screener / Junior AVSEC",
        shortLabel: "Junior",
        value: 0,
        color: "#68a8ea",
        to: `/direktorat/personil?program=${encodeURIComponent("Junior AVSEC")}`,
      },
      {
        key: "Senior AVSEC",
        label: "Supervisor / Senior AVSEC",
        shortLabel: "Senior",
        value: 0,
        color: "#7ce37c",
        to: `/direktorat/personil?program=${encodeURIComponent("Senior AVSEC")}`,
      },
    ]
  } else {
    const rawProgramItems = Array.from(programMap.entries()).map(([program, count]) => ({
      key: program,
      label: program,
      shortLabel: program.replace(" AVSEC", ""),
      value: count,
      to: `/direktorat/personil?program=${encodeURIComponent(program)}`,
    }))
    chartProgram = limitPieSlices(rawProgramItems, GENERAL_PALETTE, "/direktorat/personil")
  }

  // Chart 2: Status Pengajuan Diklat
  const diklatStatusCounts = {
    menunggu_verifikasi: 0,
    terverifikasi: 0,
    dikembalikan: 0,
    selesai: 0,
  }
  for (const d of diklatList) {
    if (d.status in diklatStatusCounts) {
      diklatStatusCounts[d.status as keyof typeof diklatStatusCounts]++
    }
  }

  const chartStatusDiklat: PieSliceItem[] = [
    {
      key: "menunggu_verifikasi",
      label: "Pengajuan",
      shortLabel: "Pengajuan",
      value: diklatStatusCounts.menunggu_verifikasi,
      color: "#f59e0b",
      to: "/direktorat/verifikasi/basic-avsec",
    },
    {
      key: "terverifikasi",
      label: "Terverifikasi",
      shortLabel: "Terverifikasi",
      value: diklatStatusCounts.terverifikasi,
      color: "#22c55e",
      to: "/direktorat/verifikasi/basic-avsec",
    },
    {
      key: "dikembalikan",
      label: "Dikembalikan",
      shortLabel: "Dikembalikan",
      value: diklatStatusCounts.dikembalikan,
      color: "#ef4444",
      to: "/direktorat/verifikasi/basic-avsec",
    },
    {
      key: "selesai",
      label: "Selesai",
      shortLabel: "Selesai",
      value: diklatStatusCounts.selesai,
      color: "#3b82f6",
      to: "/direktorat/verifikasi/basic-avsec",
    },
  ]

  // Chart 3: Status Ujian Komprehensif
  const examStatusCounts = {
    menunggu_verifikasi: 0,
    terverifikasi: 0,
    dikembalikan: 0,
    draft: 0,
  }
  for (const e of examReports) {
    if (e.status in examStatusCounts) {
      examStatusCounts[e.status as keyof typeof examStatusCounts]++
    }
  }

  const chartStatusUjian: PieSliceItem[] = [
    {
      key: "menunggu_verifikasi",
      label: "Menunggu Verifikasi",
      shortLabel: "Menunggu",
      value: examStatusCounts.menunggu_verifikasi,
      color: "#f59e0b",
      to: "/direktorat/ujian-komprehensif",
    },
    {
      key: "terverifikasi",
      label: "Terverifikasi",
      shortLabel: "Terverifikasi",
      value: examStatusCounts.terverifikasi,
      color: "#22c55e",
      to: "/direktorat/ujian-komprehensif",
    },
    {
      key: "dikembalikan",
      label: "Dikembalikan",
      shortLabel: "Dikembalikan",
      value: examStatusCounts.dikembalikan,
      color: "#ef4444",
      to: "/direktorat/ujian-komprehensif",
    },
    {
      key: "draft",
      label: "Draft",
      shortLabel: "Draft",
      value: examStatusCounts.draft,
      color: "#64748b",
      to: "/direktorat/ujian-komprehensif",
    },
  ]

  // Chart 4: Personel per Lembaga Diklat
  const lemdikCertMap = new Map<string, { name: string; count: number }>()
  for (const cert of certList) {
    const existing = lemdikCertMap.get(cert.lemdikId)
    if (existing) {
      existing.count++
    } else {
      lemdikCertMap.set(cert.lemdikId, { name: cert.lemdikName, count: 1 })
    }
  }

  let chartPersonelPerLemdik: PieSliceItem[] = []
  if (lemdikCertMap.size === 0) {
    const defaultLemdiks = activeLemdikList.slice(0, 5)
    chartPersonelPerLemdik = defaultLemdiks.map((l, idx) => ({
      key: l.id,
      label: l.nama,
      shortLabel: l.nama.length > 14 ? `${l.nama.slice(0, 12)}...` : l.nama,
      value: 0,
      color: GENERAL_PALETTE[idx % GENERAL_PALETTE.length],
      to: `/direktorat/personil?lemdik=${encodeURIComponent(l.id)}`,
    }))
  } else {
    const rawItems = Array.from(lemdikCertMap.entries()).map(([id, info]) => ({
      key: id,
      label: info.name,
      shortLabel: info.name.length > 14 ? `${info.name.slice(0, 12)}...` : info.name,
      value: info.count,
      to: `/direktorat/personil?lemdik=${encodeURIComponent(id)}`,
    }))
    chartPersonelPerLemdik = limitPieSlices(rawItems, GENERAL_PALETTE, "/direktorat/personil")
  }

  // Antrean Perlu Tindakan Inspektor (Maks. 6, terurut terbaru)
  const tasks: PendingTaskItem[] = []

  // Dari Diklat
  diklatList
    .filter((d) => d.status === "menunggu_verifikasi")
    .forEach((d: DiklatClass) => {
      tasks.push({
        id: `task-diklat-${d.id}`,
        type: "diklat",
        title: d.namaAngkatan,
        subtitle: `${d.lemdikName} · ${d.programDiklat} (${d.peserta.length} Peserta)`,
        timestamp: d.updatedAt,
        to: `/direktorat/verifikasi/basic-avsec`,
        badgeLabel: "Pengajuan Diklat",
        badgeColor: "blue",
      })
    })

  // Dari Ujian
  examReports
    .filter((e) => e.status === "menunggu_verifikasi")
    .forEach((e: ExamReport) => {
      const parentDiklat = diklatList.find((d) => d.id === e.diklatId)
      const angkatanTitle = parentDiklat ? parentDiklat.namaAngkatan : "Kelas Diklat"
      tasks.push({
        id: `task-ujian-${e.id}`,
        type: "ujian",
        title: `Laporan Ujian — ${angkatanTitle}`,
        subtitle: `${e.lemdikName} · ${e.hasilPeserta.length} Peserta Dinilai`,
        timestamp: e.updatedAt,
        to: `/direktorat/ujian-komprehensif`,
        badgeLabel: "Ujian Komprehensif",
        badgeColor: "orange",
      })
    })

  // Dari Registrasi Akun Lemdik
  registrations
    .filter((r) => r.status === "menunggu_verifikasi")
    .forEach((r: LemdikRegistration) => {
      tasks.push({
        id: `task-akun-${r.id}`,
        type: "akun",
        title: `Permohonan Akun — ${r.namaLemdik}`,
        subtitle: `NIB: ${r.nib} · ${r.email}`,
        timestamp: r.submittedAt,
        to: `/direktorat/permohonan-akun`,
        badgeLabel: "Permohonan Akun",
        badgeColor: "purple",
      })
    })

  tasks.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  const pendingTasks = tasks.slice(0, 6)

  return {
    pendingDiklatCount,
    pendingExamCount,
    pendingAccountCount,
    activeLemdikCount,
    totalPersonelUnik,
    totalSertifikatTerverifikasi,
    expiringCertificatesCount,
    expiredCertificatesCount,
    chartProgram,
    chartStatusDiklat,
    chartStatusUjian,
    chartPersonelPerLemdik,
    pendingTasks,
  }
}

export interface LemdikRecentClass {
  id: string
  namaAngkatan: string
  programDiklat: string
  tanggalMulai: string
  tanggalBerakhir: string
  diklatStatus: DiklatClass["status"]
  examStatus?: ExamReport["status"] | "belum_dilaporkan"
  jumlahPeserta: number
}

export interface LemdikDashboardStats {
  totalDiklat: number
  perluRevisiCount: number
  siapLaporUjianCount: number
  totalPersonelUnik: number
  totalSertifikatTerverifikasi: number
  expiringCertificatesCount: number
  expiredCertificatesCount: number
  kewenanganAktif: string[]

  chartProgram: PieSliceItem[]
  chartStatusDiklat: PieSliceItem[]
  chartStatusUjian: PieSliceItem[]
  chartKelulusan: PieSliceItem[]

  recentClasses: LemdikRecentClass[]
}

export function getLemdikDashboardStats(lemdikId: string): LemdikDashboardStats {
  const lemdik = getLemdikById(lemdikId)
  const kewenanganAktif = lemdik?.kewenangan ?? []

  const diklatList = listDiklatByLemdik(lemdikId)
  const examReports = listExamReportsByLemdik(lemdikId)
  const certList = listVerifiedCertificatesByLemdik(lemdikId)
  const personelList = listGroupedPersonelByLemdik(lemdikId)

  // KPI
  const totalDiklat = diklatList.length
  const perluRevisiCount =
    diklatList.filter((d) => d.status === "dikembalikan").length +
    examReports.filter((e) => e.status === "dikembalikan").length

  const examByDiklatId = new Map<string, ExamReport>()
  for (const e of examReports) {
    examByDiklatId.set(e.diklatId, e)
  }

  let siapLaporUjianCount = 0
  for (const d of diklatList) {
    if (d.status === "terverifikasi") {
      const ex = examByDiklatId.get(d.id)
      if (!ex || ex.status === "draft") {
        siapLaporUjianCount++
      }
    }
  }

  const totalPersonelUnik = personelList.length
  const totalSertifikatTerverifikasi = certList.length

  let expiringCertificatesCount = 0
  let expiredCertificatesCount = 0
  for (const c of certList) {
    const dates = resolveCertificateDates(c)
    const val = getCertificateValidity(dates.berlakuHingga)
    if (val.status === "akan_berakhir") expiringCertificatesCount++
    else if (val.status === "kedaluwarsa") expiredCertificatesCount++
  }

  // Chart 1: Personel Berdasarkan Program / Lisensi
  const programMap = new Map<string, number>()
  for (const cert of certList) {
    programMap.set(cert.programDiklat, (programMap.get(cert.programDiklat) || 0) + 1)
  }

  let chartProgram: PieSliceItem[] = []
  if (programMap.size === 0) {
    const defaultPrograms = kewenanganAktif.slice(0, 4)
    chartProgram = defaultPrograms.map((prog, idx) => ({
      key: prog,
      label: prog,
      shortLabel: prog.replace(" AVSEC", ""),
      value: 0,
      color: GENERAL_PALETTE[idx % GENERAL_PALETTE.length],
      to: `/lemdik/personel?program=${encodeURIComponent(prog)}`,
    }))
  } else {
    const rawProgramItems = Array.from(programMap.entries()).map(([program, count]) => ({
      key: program,
      label: program,
      shortLabel: program.replace(" AVSEC", ""),
      value: count,
      to: `/lemdik/personel?program=${encodeURIComponent(program)}`,
    }))
    chartProgram = limitPieSlices(rawProgramItems, GENERAL_PALETTE, "/lemdik/personel")
  }

  // Chart 2: Status Penyelenggaraan Diklat
  const diklatStatusCounts = {
    menunggu_verifikasi: 0,
    terverifikasi: 0,
    dikembalikan: 0,
    selesai: 0,
  }
  for (const d of diklatList) {
    if (d.status in diklatStatusCounts) {
      diklatStatusCounts[d.status as keyof typeof diklatStatusCounts]++
    }
  }

  const chartStatusDiklat: PieSliceItem[] = [
    {
      key: "menunggu_verifikasi",
      label: "Pengajuan",
      shortLabel: "Pengajuan",
      value: diklatStatusCounts.menunggu_verifikasi,
      color: "#f59e0b",
      to: "/lemdik/penyelenggaraan",
    },
    {
      key: "terverifikasi",
      label: "Terverifikasi",
      shortLabel: "Terverifikasi",
      value: diklatStatusCounts.terverifikasi,
      color: "#22c55e",
      to: "/lemdik/penyelenggaraan",
    },
    {
      key: "dikembalikan",
      label: "Dikembalikan",
      shortLabel: "Dikembalikan",
      value: diklatStatusCounts.dikembalikan,
      color: "#ef4444",
      to: "/lemdik/penyelenggaraan",
    },
    {
      key: "selesai",
      label: "Selesai",
      shortLabel: "Selesai",
      value: diklatStatusCounts.selesai,
      color: "#3b82f6",
      to: "/lemdik/penyelenggaraan",
    },
  ]

  // Chart 3: Status Pelaporan Ujian
  // Kelompokkan kelas yang terverifikasi atau selesai:
  const examReportingCounts = {
    belum_dilaporkan: 0,
    draft: 0,
    menunggu_verifikasi: 0,
    dikembalikan: 0,
    terverifikasi: 0,
  }

  for (const d of diklatList) {
    if (d.status === "terverifikasi" || d.status === "selesai") {
      const ex = examByDiklatId.get(d.id)
      if (!ex) {
        examReportingCounts.belum_dilaporkan++
      } else if (ex.status in examReportingCounts) {
        examReportingCounts[ex.status as keyof typeof examReportingCounts]++
      }
    }
  }

  const chartStatusUjian: PieSliceItem[] = [
    {
      key: "belum_dilaporkan",
      label: "Belum Dilaporkan",
      shortLabel: "Belum Lapor",
      value: examReportingCounts.belum_dilaporkan,
      color: "#64748b",
      to: "/lemdik/ujian-komprehensif",
    },
    {
      key: "draft",
      label: "Draft",
      shortLabel: "Draft",
      value: examReportingCounts.draft,
      color: "#8b5cf6",
      to: "/lemdik/ujian-komprehensif",
    },
    {
      key: "menunggu_verifikasi",
      label: "Menunggu Verifikasi",
      shortLabel: "Menunggu",
      value: examReportingCounts.menunggu_verifikasi,
      color: "#f59e0b",
      to: "/lemdik/ujian-komprehensif",
    },
    {
      key: "dikembalikan",
      label: "Dikembalikan",
      shortLabel: "Dikembalikan",
      value: examReportingCounts.dikembalikan,
      color: "#ef4444",
      to: "/lemdik/ujian-komprehensif",
    },
    {
      key: "terverifikasi",
      label: "Terverifikasi",
      shortLabel: "Terverifikasi",
      value: examReportingCounts.terverifikasi,
      color: "#22c55e",
      to: "/lemdik/ujian-komprehensif",
    },
  ]

  // Chart 4: Hasil Kelulusan Peserta
  let lulusCount = 0
  let tidakLulusCount = 0

  for (const ex of examReports) {
    for (const h of ex.hasilPeserta) {
      if (h.statusKelulusan === "lulus") {
        lulusCount++
      } else if (h.statusKelulusan === "tidak_lulus") {
        tidakLulusCount++
      }
    }
  }

  const chartKelulusan: PieSliceItem[] = [
    {
      key: "lulus",
      label: "Lulus",
      shortLabel: "Lulus",
      value: lulusCount,
      color: "#22c55e",
      to: "/lemdik/personel",
    },
    {
      key: "tidak_lulus",
      label: "Tidak Lulus",
      shortLabel: "Tidak Lulus",
      value: tidakLulusCount,
      color: "#ef4444",
      to: "/lemdik/ujian-komprehensif",
    },
  ]

  // Daftar Tindak Lanjut & Aktivitas Terbaru (maks. 5)
  const recentClasses: LemdikRecentClass[] = diklatList.slice(0, 5).map((d) => {
    const ex = examByDiklatId.get(d.id)
    return {
      id: d.id,
      namaAngkatan: d.namaAngkatan,
      programDiklat: d.programDiklat,
      tanggalMulai: d.tanggalMulai,
      tanggalBerakhir: d.tanggalBerakhir,
      diklatStatus: d.status,
      examStatus: ex ? ex.status : "belum_dilaporkan",
      jumlahPeserta: d.peserta.length,
    }
  })

  return {
    totalDiklat,
    perluRevisiCount,
    siapLaporUjianCount,
    totalPersonelUnik,
    totalSertifikatTerverifikasi,
    expiringCertificatesCount,
    expiredCertificatesCount,
    kewenanganAktif,
    chartProgram,
    chartStatusDiklat,
    chartStatusUjian,
    chartKelulusan,
    recentClasses,
  }
}
