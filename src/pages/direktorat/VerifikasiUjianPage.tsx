import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { useMemo, useState } from "react"
import {
  LuChevronLeft,
  LuChevronRight,
  LuClipboardCheck,
  LuEye,
  LuEyeOff,
  LuListChecks,
  LuTriangleAlert,
  LuVideo,
} from "react-icons/lu"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { MultiPhotoUpload } from "@/components/common/MultiPhotoUpload"
import { ScoreDetailModal } from "@/components/common/ScoreDetailModal"
import { StatusBadge } from "@/components/common/StatusBadge"
import { VerificationCard } from "@/components/common/VerificationCard"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { toaster } from "@/components/ui/toaster"
import { Tooltip } from "@/components/ui/tooltip"
import { MASTER_KEWENANGAN } from "@/constants/kewenangan"
import {
  getExamScoreBreakdown,
  PASSING_SCORE_THRESHOLD,
} from "@/constants/penilaian"
import { BULAN_INDONESIA } from "@/constants/status"
import { getCurrentUser } from "@/services/authService"
import { listDiklatAll } from "@/services/diklatService"
import { listExamReportsAll, verifyExamReport } from "@/services/ujianService"
import type {
  DiklatClass,
  ExamReport,
  ParticipantExamResult,
  StoredFileMeta,
  VerificationDecision,
} from "@/types/domain"
import {
  addYearsToIsoDate,
  CERTIFICATE_VALIDITY_YEARS,
  formatDateId,
  formatDateRangeId,
  formatDateTimeId,
  getMonthYearFromDate,
} from "@/utils/format"

interface ReportedClassEntry {
  report: ExamReport
  diklat: DiklatClass
}

interface ExamLemdikSummary {
  lemdikId: string
  lemdikName: string
  entries: ReportedClassEntry[]
  menunggu: number
  terverifikasi: number
  dikembalikan: number
}

export default function VerifikasiUjianPage() {
  const inspector = getCurrentUser()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialPeriod] = useState(() => {
    const d = new Date()
    return { month: d.getMonth() + 1, year: d.getFullYear() }
  })

  const [allDiklat, setAllDiklat] = useState<DiklatClass[]>(() => listDiklatAll())
  const [allReports, setAllReports] = useState<ExamReport[]>(() => listExamReportsAll())

  const month = Number(searchParams.get("month")) || initialPeriod.month
  const year = Number(searchParams.get("year")) || initialPeriod.year
  const programFilter = searchParams.get("program") || "all"
  const selectedLemdikId = searchParams.get("lemdik")
  const selectedReportId = searchParams.get("report")

  const updateParams = (patch: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          if (v === null || v === "") next.delete(k)
          else next.set(k, v)
        }
        return next
      },
      { replace: true },
    )
  }

  const setMonth = (m: number) =>
    updateParams({ month: String(m), lemdik: null, report: null })
  const setYear = (y: number) =>
    updateParams({ year: String(y), lemdik: null, report: null })
  const setProgramFilter = (prog: string) =>
    updateParams({ program: prog, lemdik: null, report: null })
  const setSelectedLemdikId = (id: string | null) =>
    updateParams({ lemdik: id, report: null })
  const setSelectedReportId = (id: string | null) =>
    updateParams({ report: id })

  // Modals
  const [scoreModalItem, setScoreModalItem] =
    useState<ParticipantExamResult | null>(null)
  const [previewFile, setPreviewFile] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  const reload = () => {
    setAllDiklat(listDiklatAll())
    setAllReports(listExamReportsAll())
  }

  const yearOptions = useMemo(() => {
    const cy = initialPeriod.year
    return [cy - 1, cy, cy + 1].map((y) => ({ value: String(y), label: String(y) }))
  }, [initialPeriod.year])

  const diklatMap = useMemo(() => {
    const map = new Map<string, DiklatClass>()
    for (const d of allDiklat) map.set(d.id, d)
    return map
  }, [allDiklat])

  // Hanya pelaporan yang sudah dikirim (bukan draft)
  const reportedEntries = useMemo<ReportedClassEntry[]>(() => {
    const list: ReportedClassEntry[] = []
    for (const r of allReports) {
      if (r.status === "draft") continue
      const d = diklatMap.get(r.diklatId)
      if (!d) continue
      const my = getMonthYearFromDate(d.tanggalMulai)
      if (!my || my.month !== month || my.year !== year) continue
      if (programFilter !== "all" && d.programDiklat !== programFilter) continue
      list.push({ report: r, diklat: d })
    }
    return list
  }, [allReports, diklatMap, month, year, programFilter])

  const lemdikSummaries = useMemo<ExamLemdikSummary[]>(() => {
    const map = new Map<string, ExamLemdikSummary>()
    for (const entry of reportedEntries) {
      let bucket = map.get(entry.report.lemdikId)
      if (!bucket) {
        bucket = {
          lemdikId: entry.report.lemdikId,
          lemdikName: entry.report.lemdikName,
          entries: [],
          menunggu: 0,
          terverifikasi: 0,
          dikembalikan: 0,
        }
        map.set(entry.report.lemdikId, bucket)
      }
      bucket.entries.push(entry)
      if (entry.report.status === "menunggu_verifikasi") bucket.menunggu++
      else if (entry.report.status === "terverifikasi") bucket.terverifikasi++
      else if (entry.report.status === "dikembalikan") bucket.dikembalikan++
    }
    return Array.from(map.values()).sort((a, b) =>
      a.lemdikName.localeCompare(b.lemdikName),
    )
  }, [reportedEntries])

  const selectedLemdikSummary = useMemo(
    () => lemdikSummaries.find((l) => l.lemdikId === selectedLemdikId) ?? null,
    [lemdikSummaries, selectedLemdikId],
  )

  const selectedEntry = useMemo<ReportedClassEntry | null>(() => {
    if (!selectedReportId) return null
    const report = allReports.find((r) => r.id === selectedReportId)
    if (!report) return null
    const diklat = diklatMap.get(report.diklatId)
    if (!diklat) return null
    return { report, diklat }
  }, [selectedReportId, allReports, diklatMap])

  const monthLabel =
    BULAN_INDONESIA.find((b) => b.value === month)?.label ?? String(month)

  const handleSaveVerification = (
    decision: VerificationDecision,
    catatan: string,
  ) => {
    if (!inspector || !selectedEntry) return
    try {
      verifyExamReport(inspector, selectedEntry.report.id, decision, catatan)
      reload()
      toaster.success({
        title:
          decision === "terverifikasi"
            ? "Pelaporan Ujian Komprehensif Terverifikasi!"
            : "Pelaporan Ujian Dikembalikan",
        description:
          decision === "terverifikasi"
            ? "Peserta Lulus otomatis masuk ke Data Personel Lemdik, Daftar Personil Direktorat, dan valid pada Cek Sertifikat!"
            : "Catatan verifikasi telah dikirim ke Admin Lemdik untuk perbaikan.",
      })
    } catch (err) {
      toaster.error({
        title: "Verifikasi gagal",
        description: err instanceof Error ? err.message : "Terjadi kesalahan.",
      })
    }
  }

  // =========================================================================
  // TINGKAT 3 — PEMERIKSAAN HASIL UJIAN KOMPREHENSIF
  // =========================================================================
  if (selectedEntry) {
    const { report, diklat } = selectedEntry

    return (
      <Stack gap="5">
        <Box
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          rounded="xl"
          shadow="xs"
          overflow="hidden"
        >
          {/* Header <PROGRAM> @ <NAMA LEMDIK> + KEMBALI */}
          <Flex
            justify="space-between"
            align="center"
            px={{ base: "4", md: "6" }}
            py="3.5"
            borderBottomWidth="3px"
            borderBottomColor="blue.600"
            bg="gray.50"
            flexWrap="wrap"
            gap="3"
          >
            <HStack gap="3" flexWrap="wrap">
              <Heading
                fontSize={{ base: "md", md: "lg" }}
                fontWeight="black"
                color="blue.800"
                letterSpacing="wide"
                textTransform="uppercase"
              >
                {diklat.programDiklat} @ {diklat.lemdikName}
              </Heading>
              <StatusBadge variant="exam" status={report.status} size="md" />
            </HStack>
            <Button
              size="sm"
              variant="outline"
              colorPalette="gray"
              bg="white"
              fontWeight="bold"
              onClick={() => setSelectedReportId(null)}
            >
              <Icon>
                <LuChevronLeft />
              </Icon>
              KEMBALI
            </Button>
          </Flex>

          {/* Top Grid: 65% Info + Instruktur + Galeri Dokumentasi | 35% Card Verifikasi Berkas */}
          <Grid
            templateColumns={{ base: "1fr", lg: "13fr 7fr" }}
            gap="6"
            p={{ base: "4", md: "6" }}
            alignItems="start"
          >
            <Stack gap="5" minW="0">
              {/* Info Kelas & Instruktur */}
              <Box borderWidth="1px" borderColor="gray.200" rounded="xl" overflow="hidden">
                <Table.Root size="sm" variant="line">
                  <Table.Body>
                    <Table.Row>
                      <Table.Cell w={{ base: "140px", md: "200px" }} bg="gray.50" fontWeight="bold" color="gray.700">
                        BATCH
                      </Table.Cell>
                      <Table.Cell fontWeight="semibold" color="gray.900">
                        {diklat.namaAngkatan}
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Program Diklat
                      </Table.Cell>
                      <Table.Cell>
                        <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                          {diklat.programDiklat}
                        </Badge>
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Pelaksanaan Diklat
                      </Table.Cell>
                      <Table.Cell>
                        {formatDateRangeId(diklat.tanggalMulai, diklat.tanggalBerakhir)}
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Jumlah Peserta
                      </Table.Cell>
                      <Table.Cell>
                        <b>{report.hasilPeserta.length}</b> Peserta (Lulus:{" "}
                        <Text as="span" color="green.700" fontWeight="bold">
                          {
                            report.hasilPeserta.filter((h) => h.statusKelulusan === "lulus")
                              .length
                          }
                        </Text>
                        , Tidak Lulus:{" "}
                        <Text as="span" color="red.600" fontWeight="bold">
                          {
                            report.hasilPeserta.filter(
                              (h) => h.statusKelulusan === "tidak_lulus",
                            ).length
                          }
                        </Text>
                        )
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700" verticalAlign="top">
                        Daftar Instruktur
                      </Table.Cell>
                      <Table.Cell>
                        <Stack gap="1">
                          {report.instruktur.map((ins, i) => (
                            <Text key={ins.id} fontSize="xs" color="gray.800">
                              <b>
                                {i + 1}. {ins.nama}
                              </b>
                              {ins.bidang ? ` — ${ins.bidang}` : ""}
                            </Text>
                          ))}
                        </Stack>
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Dilaporkan Oleh
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="gray.700">
                        <b>{report.submittedByName}</b> ·{" "}
                        {formatDateTimeId(report.submittedAt ?? report.updatedAt)}
                      </Table.Cell>
                    </Table.Row>
                    {report.status === "terverifikasi" && report.verifikasi && (
                      <Table.Row>
                        <Table.Cell bg="green.50" fontWeight="bold" color="green.900">
                          Masa Berlaku Sertifikat
                        </Table.Cell>
                        <Table.Cell fontSize="xs" color="green.900">
                          <b>2 Tahun Penuh</b> (Berlaku s.d.{" "}
                          <b>
                            {formatDateId(
                              addYearsToIsoDate(
                                report.verifikasi.verifiedAt,
                                CERTIFICATE_VALIDITY_YEARS,
                              ),
                            )}
                          </b>
                          )
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>

              {/* Galeri Foto Dokumentasi Diklat */}
              <Stack gap="2">
                <Text fontSize="xs" fontWeight="bold" color="gray.600" textTransform="uppercase">
                  Galeri Foto Dokumentasi Diklat ({report.fotoDokumentasi.length}) — Klik untuk Perbesar
                </Text>
                <MultiPhotoUpload
                  files={report.fotoDokumentasi}
                  readOnly
                  emptyText="Tidak ada foto dokumentasi terlampir."
                />
              </Stack>
            </Stack>

            {/* Right Column — Verification Card */}
              {/* Banner Info Otomatis 2 Tahun */}
              <Box p="3" bg="blue.50" borderWidth="1px" borderColor="blue.200" rounded="xl">
                <Text fontSize="xs" color="blue.800" lineHeight="tall">
                  ℹ️ <b>Masa Berlaku Otomatis:</b> Pengesahan (Terverifikasi) akan otomatis menerbitkan masa berlaku sertifikat kompetensi seluruh peserta lulus selama <b>2 tahun</b> terhitung sejak tanggal diverifikasi oleh Inspektor.
                </Text>
              </Box>

              <VerificationCard
                key={`${report.id}-${report.verifikasi?.verifiedAt ?? "new"}`}
                inspectorName={inspector?.name ?? "Inspektor Direktorat"}
                currentVerification={report.verifikasi}
                locked={report.status === "terverifikasi"}
                lockedReason="Laporan ujian telah terverifikasi final dan seluruh peserta lulus telah masuk ke Daftar Personil & Verifikasi Sertifikat."
                onSave={handleSaveVerification}
              />
          </Grid>
        </Box>

        {/* Tabel Pemeriksaan Peserta Ujian */}
        <Box
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          rounded="xl"
          shadow="xs"
          overflow="hidden"
        >
          <HStack
            justify="space-between"
            px={{ base: "4", md: "6" }}
            py="3.5"
            bg="gray.50"
            borderBottomWidth="1px"
            borderColor="gray.200"
            flexWrap="wrap"
            gap="2"
          >
            <Heading fontSize="sm" fontWeight="bold" color="gray.800" textTransform="uppercase">
              Pemeriksaan Nilai, Kelulusan, Eviden & Sertifikat Peserta ({report.hasilPeserta.length})
            </Heading>
          </HStack>

          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="blue.50/70">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader>NIK</Table.ColumnHeader>
                  <Table.ColumnHeader>Atas Nama</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Ujian Tulis</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Ujian Praktik</Table.ColumnHeader>
                  <Table.ColumnHeader>Nilai Akhir</Table.ColumnHeader>
                  <Table.ColumnHeader>Status Kelulusan</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Eviden Tulis (PDF)</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Video Praktik</Table.ColumnHeader>
                  <Table.ColumnHeader>No. Sertifikat & File Sertifikat (PDF)</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {report.hasilPeserta.map((res, idx) => {
                  const fullParticipant = diklat.peserta.find(
                    (p) => p.id === res.participantId || p.nik === res.nik,
                  )
                  const breakdown = getExamScoreBreakdown(res.scores)
                  const scoreMismatch =
                    (res.statusKelulusan === "lulus" &&
                      res.nilaiAkhir < PASSING_SCORE_THRESHOLD) ||
                    (res.statusKelulusan === "tidak_lulus" &&
                      res.nilaiAkhir >= PASSING_SCORE_THRESHOLD)

                  return (
                    <Table.Row key={res.participantId} _hover={{ bg: "gray.50" }}>
                      <Table.Cell>{idx + 1}</Table.Cell>
                      <Table.Cell whiteSpace="nowrap">
                        {fullParticipant ? (
                          <Button
                            variant="plain"
                            size="xs"
                            color="blue.600"
                            fontFamily="mono"
                            fontWeight="bold"
                            textDecoration="underline"
                            p="0"
                            h="auto"
                            onClick={() =>
                              navigate(`/direktorat/personil/${fullParticipant.nik}`, {
                                state: {
                                  backTo: `${location.pathname}${location.search}`,
                                  backLabel: "Kembali ke Verifikasi Ujian",
                                  breadcrumbLabel: `Ujian Komprehensif · ${diklat.namaAngkatan}`,
                                  participantSnapshot: fullParticipant,
                                },
                              })
                            }
                          >
                            {res.nik}
                          </Button>
                        ) : (
                          <Text fontFamily="mono" fontSize="xs">
                            {res.nik}
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell fontWeight="semibold" color="gray.900">
                        {res.namaLengkap}
                      </Table.Cell>
                      <Table.Cell textAlign="center" fontWeight="semibold" color="gray.700">
                        {breakdown.ujianTulis}
                      </Table.Cell>
                      <Table.Cell textAlign="center" fontWeight="semibold" color="gray.700">
                        {breakdown.ujianPraktik}
                      </Table.Cell>
                      <Table.Cell>
                        <HStack gap="2">
                          <Badge
                            colorPalette={
                              res.nilaiAkhir >= PASSING_SCORE_THRESHOLD ? "green" : "red"
                            }
                            variant="subtle"
                            px="2.5"
                            py="0.5"
                            fontWeight="bold"
                          >
                            {res.nilaiAkhir.toFixed(2)}
                          </Badge>
                          <Button
                            size="2xs"
                            variant="outline"
                            colorPalette="blue"
                            onClick={() => setScoreModalItem(res)}
                          >
                            <Icon>
                              <LuListChecks />
                            </Icon>
                            Rincian
                          </Button>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell>
                        <HStack gap="1.5">
                          <StatusBadge variant="kelulusan" status={res.statusKelulusan} />
                          {scoreMismatch && (
                            <Tooltip content="Periksa keselarasan antara Nilai Akhir dan Status Kelulusan">
                              <Box color="orange.500" display="inline-flex">
                                <Icon fontSize="sm">
                                  <LuTriangleAlert />
                                </Icon>
                              </Box>
                            </Tooltip>
                          )}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        {res.evidenFile ? (
                          <Tooltip content={`Preview Eviden Tulis: ${res.evidenFile.name}`}>
                            <Button
                              size="2xs"
                              variant="ghost"
                              color="blue.600"
                              onClick={() =>
                                setPreviewFile({
                                  file: res.evidenFile!,
                                  title: `Eviden Ujian Tulis — ${res.namaLengkap}`,
                                })
                              }
                              aria-label={`Lihat eviden ujian tulis ${res.namaLengkap}`}
                            >
                              <Icon fontSize="md">
                                <LuEye />
                              </Icon>
                            </Button>
                          </Tooltip>
                        ) : (
                          <Tooltip content="Eviden Tulis belum tersedia">
                            <Box color="red.500" display="inline-flex">
                              <Icon fontSize="md">
                                <LuEyeOff />
                              </Icon>
                            </Box>
                          </Tooltip>
                        )}
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        {res.videoPraktikFile ? (
                          <Tooltip content={`Putar Video Praktik: ${res.videoPraktikFile.name}`}>
                            <Button
                              size="2xs"
                              variant="ghost"
                              color="purple.600"
                              onClick={() =>
                                setPreviewFile({
                                  file: res.videoPraktikFile!,
                                  title: `Video Ujian Praktik — ${res.namaLengkap}`,
                                })
                              }
                              aria-label={`Putar video ujian praktik ${res.namaLengkap}`}
                            >
                              <Icon fontSize="md">
                                <LuVideo />
                              </Icon>
                            </Button>
                          </Tooltip>
                        ) : (
                          <Tooltip content="Video Ujian Praktik belum tersedia">
                            <Box color="red.500" display="inline-flex">
                              <Icon fontSize="md">
                                <LuEyeOff />
                              </Icon>
                            </Box>
                          </Tooltip>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        {res.statusKelulusan === "tidak_lulus" ? (
                          <Text fontSize="xs" color="gray.400">
                            — (Peserta Tidak Lulus)
                          </Text>
                        ) : (
                          <HStack gap="2">
                            <Text fontSize="xs" fontFamily="mono" fontWeight="bold" color="gray.800">
                              {res.nomorSertifikat || "Belum ada nomor"}
                            </Text>
                            {res.sertifikatFile ? (
                              <Tooltip content={`Preview Sertifikat: ${res.sertifikatFile.name}`}>
                                <Button
                                  size="2xs"
                                  variant="ghost"
                                  color="blue.600"
                                  onClick={() =>
                                    setPreviewFile({
                                      file: res.sertifikatFile!,
                                      title: `Sertifikat ${res.nomorSertifikat} — ${res.namaLengkap}`,
                                    })
                                  }
                                  aria-label={`Lihat sertifikat ${res.namaLengkap}`}
                                >
                                  <Icon fontSize="md">
                                    <LuEye />
                                  </Icon>
                                </Button>
                              </Tooltip>
                            ) : (
                              <Tooltip content="File Sertifikat belum tersedia">
                                <Box color="red.500" display="inline-flex">
                                  <Icon fontSize="md">
                                    <LuEyeOff />
                                  </Icon>
                                </Box>
                              </Tooltip>
                            )}
                          </HStack>
                        )}
                      </Table.Cell>
                    </Table.Row>
                  )
                })}
              </Table.Body>
            </Table.Root>
          </Box>
        </Box>

        {scoreModalItem && (
          <ScoreDetailModal
            open={!!scoreModalItem}
            participantName={scoreModalItem.namaLengkap}
            nik={scoreModalItem.nik}
            scores={scoreModalItem.scores}
            statusKelulusan={scoreModalItem.statusKelulusan}
            onClose={() => setScoreModalItem(null)}
          />
        )}

        <FilePreviewModal
          file={previewFile?.file ?? null}
          title={previewFile?.title}
          onClose={() => setPreviewFile(null)}
        />
      </Stack>
    )
  }

  // =========================================================================
  // TINGKAT 2 — TABEL KELAS YANG DILAPORKAN UJIANNYA OLEH LEMBAGA TERPILIH
  // =========================================================================
  if (selectedLemdikSummary) {
    return (
      <Stack gap="6">
        <HStack justify="space-between" flexWrap="wrap" gap="3">
          <Stack gap="1">
            <HStack gap="1.5" fontSize="xs" color="gray.500">
              <Button
                variant="plain"
                size="xs"
                color="blue.600"
                p="0"
                h="auto"
                onClick={() => setSelectedLemdikId(null)}
              >
                Ujian Komprehensif ({monthLabel} {year})
              </Button>
              <Icon>
                <LuChevronRight />
              </Icon>
              <Text fontWeight="semibold" color="gray.700">
                {selectedLemdikSummary.lemdikName}
              </Text>
            </HStack>
            <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
              {selectedLemdikSummary.lemdikName}
            </Heading>
            <Text fontSize="sm" color="gray.500">
              Daftar pelaporan ujian komprehensif periode <b>{monthLabel} {year}</b>.
            </Text>
          </Stack>
          <Button variant="outline" size="sm" onClick={() => setSelectedLemdikId(null)}>
            <Icon>
              <LuChevronLeft />
            </Icon>
            Kembali ke Daftar Lembaga
          </Button>
        </HStack>

        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader>Batch / Angkatan</Table.ColumnHeader>
                  <Table.ColumnHeader>Program Diklat</Table.ColumnHeader>
                  <Table.ColumnHeader>Jadwal Pelaksanaan</Table.ColumnHeader>
                  <Table.ColumnHeader>Hasil Kelulusan</Table.ColumnHeader>
                  <Table.ColumnHeader>Status Verifikasi</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {selectedLemdikSummary.entries.map(({ report, diklat }, idx) => {
                  const lulusCount = report.hasilPeserta.filter(
                    (h) => h.statusKelulusan === "lulus",
                  ).length
                  return (
                    <Table.Row key={report.id}>
                      <Table.Cell>{idx + 1}</Table.Cell>
                      <Table.Cell fontWeight="bold" color="gray.900">
                        {diklat.namaAngkatan}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                          {diklat.programDiklat}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell fontSize="xs">
                        {formatDateRangeId(diklat.tanggalMulai, diklat.tanggalBerakhir)}
                      </Table.Cell>
                      <Table.Cell fontSize="xs">
                        <b>{lulusCount}</b> Lulus / {report.hasilPeserta.length} Peserta
                      </Table.Cell>
                      <Table.Cell>
                        <StatusBadge variant="exam" status={report.status} />
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Button
                          size="xs"
                          colorPalette="blue"
                          onClick={() => setSelectedReportId(report.id)}
                        >
                          Periksa & Verifikasi
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  )
                })}
              </Table.Body>
            </Table.Root>
          </Box>
        </Box>
      </Stack>
    )
  }

  // =========================================================================
  // TINGKAT 1 — DAFTAR LEMBAGA PER BULAN / TAHUN
  // =========================================================================
  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
          Verifikasi Ujian Komprehensif
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Periksa hasil ujian tulis & praktik, foto dokumentasi, eviden, video praktik, dan berkas sertifikat
          kompetensi yang dilaporkan Lembaga Diklat.
        </Text>
      </Stack>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
        <Flex gap="3" flexWrap="wrap" align="end">
          <Box w={{ base: "full", sm: "180px" }}>
            <Text fontSize="xs" fontWeight="bold" color="gray.600" mb="1">
              Bulan
            </Text>
            <NativeSelectRoot size="sm">
              <NativeSelectField
                value={String(month)}
                onChange={(e) => setMonth(Number(e.target.value))}
                items={BULAN_INDONESIA.map((b) => ({
                  value: String(b.value),
                  label: b.label,
                }))}
              />
            </NativeSelectRoot>
          </Box>

          <Box w={{ base: "full", sm: "130px" }}>
            <Text fontSize="xs" fontWeight="bold" color="gray.600" mb="1">
              Tahun
            </Text>
            <NativeSelectRoot size="sm">
              <NativeSelectField
                value={String(year)}
                onChange={(e) => setYear(Number(e.target.value))}
                items={yearOptions}
              />
            </NativeSelectRoot>
          </Box>

          <Box w={{ base: "full", sm: "240px" }}>
            <Text fontSize="xs" fontWeight="bold" color="gray.600" mb="1">
              Program Diklat
            </Text>
            <NativeSelectRoot size="sm">
              <NativeSelectField
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                items={[
                  { value: "all", label: "Semua Program Diklat" },
                  ...MASTER_KEWENANGAN.map((k) => ({ value: k, label: k })),
                ]}
              />
            </NativeSelectRoot>
          </Box>
        </Flex>
      </Box>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        {lemdikSummaries.length === 0 ? (
          <Box py="12" textAlign="center" color="gray.500">
            <Stack align="center" gap="2">
              <Icon fontSize="3xl" color="gray.300">
                <LuClipboardCheck />
              </Icon>
              <Text fontSize="sm">
                Belum ada pelaporan ujian komprehensif pada periode <b>{monthLabel} {year}</b>.
              </Text>
            </Stack>
          </Box>
        ) : (
          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader>Nama Lembaga Diklat</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Jumlah Kelas Dilaporkan</Table.ColumnHeader>
                  <Table.ColumnHeader>Ringkasan Status</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {lemdikSummaries.map((row, idx) => (
                  <Table.Row key={row.lemdikId}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell fontWeight="bold" color="gray.900">
                      {row.lemdikName}
                    </Table.Cell>
                    <Table.Cell textAlign="center">
                      <Badge colorPalette="blue" variant="subtle" borderRadius="full" px="3">
                        {row.entries.length} Kelas
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <HStack gap="2" flexWrap="wrap">
                        {row.menunggu > 0 && (
                          <Badge colorPalette="orange" variant="subtle" borderRadius="full">
                            Menunggu: {row.menunggu}
                          </Badge>
                        )}
                        {row.terverifikasi > 0 && (
                          <Badge colorPalette="green" variant="subtle" borderRadius="full">
                            Terverifikasi: {row.terverifikasi}
                          </Badge>
                        )}
                        {row.dikembalikan > 0 && (
                          <Badge colorPalette="red" variant="subtle" borderRadius="full">
                            Dikembalikan: {row.dikembalikan}
                          </Badge>
                        )}
                      </HStack>
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        size="xs"
                        colorPalette="blue"
                        onClick={() => setSelectedLemdikId(row.lemdikId)}
                      >
                        Detail
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
        )}
      </Box>
    </Stack>
  )
}
