import {
  Badge,
  Box,
  Button,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { useCallback, useMemo, useState } from "react"
import {
  LuTriangleAlert,
  LuCamera,
  LuChevronLeft,
  LuCircleCheck,
  LuClipboardCheck,
  LuEye,
  LuEyeOff,
  LuPlus,
  LuSave,
  LuSend,
  LuTrash2,
  LuUserCheck,
  LuUsers,
  LuVideo,
} from "react-icons/lu"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { MultiPhotoUpload } from "@/components/common/MultiPhotoUpload"
import { SectionCard } from "@/components/common/SectionCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { toaster } from "@/components/ui/toaster"
import { Tooltip } from "@/components/ui/tooltip"
import {
  createDefaultScores,
  getExamScoreBreakdown,
  KRITERIA_PENILAIAN,
} from "@/constants/penilaian"
import { getCurrentUser } from "@/services/authService"
import { listDiklatByLemdik } from "@/services/diklatService"
import {
  getExamReportByDiklatId,
  listExamReportsByLemdik,
  saveExamReport,
} from "@/services/ujianService"
import type {
  DiklatClass,
  ExamReport,
  ExamReportStatus,
  InstrukturItem,
  ParticipantExamResult,
  StoredFileMeta,
} from "@/types/domain"
import { formatDateRangeId, formatDateTimeId, generateId } from "@/utils/format"
import { isValidScore } from "@/utils/validation"
import { ParticipantExamModal } from "./components/ParticipantExamModal"

function buildInitialResults(
  diklat: DiklatClass,
  existing?: ExamReport,
): ParticipantExamResult[] {
  return diklat.peserta.map((p) => {
    const matched = existing?.hasilPeserta.find(
      (h) => h.participantId === p.id || h.nik === p.nik,
    )
    if (matched) {
      return structuredClone(matched)
    }
    return {
      participantId: p.id,
      nik: p.nik,
      namaLengkap: p.namaLengkap,
      scores: createDefaultScores(0),
      nilaiAkhir: 0,
      statusKelulusan: "lulus",
    }
  })
}

function isParticipantResultComplete(res: ParticipantExamResult): boolean {
  const allScoresValid = KRITERIA_PENILAIAN.every((c) =>
    isValidScore(Number(res.scores[c.id])),
  )
  if (!allScoresValid || !res.evidenFile || !res.videoPraktikFile) return false
  if (res.statusKelulusan === "lulus") {
    return !!res.nomorSertifikat?.trim() && !!res.sertifikatFile
  }
  return true
}

export default function PelaporanUjianPage() {
  const user = getCurrentUser()
  const lemdikId = user?.lemdikId ?? ""

  const [diklatList, setDiklatList] = useState<DiklatClass[]>(() =>
    listDiklatByLemdik(lemdikId),
  )
  const [reports, setReports] = useState<ExamReport[]>(() =>
    listExamReportsByLemdik(lemdikId),
  )

  const [activeDiklat, setActiveDiklat] = useState<DiklatClass | null>(null)
  const [activeReport, setActiveReport] = useState<ExamReport | undefined>(
    undefined,
  )

  // Form state for active class
  const [instruktur, setInstruktur] = useState<InstrukturItem[]>([])
  const [fotoDokumentasi, setFotoDokumentasi] = useState<StoredFileMeta[]>([])
  const [hasilPeserta, setHasilPeserta] = useState<ParticipantExamResult[]>([])
  const [editingResult, setEditingResult] =
    useState<ParticipantExamResult | null>(null)
  const [previewFile, setPreviewFile] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  const reload = useCallback(() => {
    setDiklatList(listDiklatByLemdik(lemdikId))
    setReports(listExamReportsByLemdik(lemdikId))
  }, [lemdikId])

  // Hanya kelas Terverifikasi / Selesai milik Lemdik ini yang masuk Pelaporan Ujian
  const eligibleClasses = useMemo(
    () =>
      diklatList.filter(
        (d) => d.status === "terverifikasi" || d.status === "selesai",
      ),
    [diklatList],
  )

  const reportByDiklatId = useMemo(() => {
    const map = new Map<string, ExamReport>()
    for (const r of reports) {
      map.set(r.diklatId, r)
    }
    return map
  }, [reports])

  const openExamForm = (diklat: DiklatClass) => {
    const existing = getExamReportByDiklatId(diklat.id)
    setActiveDiklat(diklat)
    setActiveReport(existing)
    setInstruktur(
      existing && existing.instruktur.length > 0
        ? structuredClone(existing.instruktur)
        : [{ id: generateId("ins"), nama: "", bidang: "" }],
    )
    setFotoDokumentasi(existing ? structuredClone(existing.fotoDokumentasi) : [])
    setHasilPeserta(buildInitialResults(diklat, existing))
  }

  const closeExamForm = () => {
    setActiveDiklat(null)
    setActiveReport(undefined)
    reload()
  }

  const isReadOnly =
    activeReport?.status === "menunggu_verifikasi" ||
    activeReport?.status === "terverifikasi"

  const handlePersist = (submitToDirektorat: boolean) => {
    if (!user || !activeDiklat) return
    try {
      const saved = saveExamReport(
        user,
        activeDiklat.id,
        { instruktur, fotoDokumentasi, hasilPeserta },
        submitToDirektorat,
      )
      setActiveReport(saved)
      reload()
      if (submitToDirektorat) {
        toaster.success({
          title: "Pelaporan Ujian dikirim ke Direktorat!",
          description:
            "Data ujian komprehensif sekarang masuk ke antrean verifikasi Inspektor Direktorat.",
        })
        setActiveDiklat(null)
      } else {
        toaster.success({
          title: "Draft berhasil disimpan",
          description: "Anda dapat melanjutkan pengisian kapan saja.",
        })
      }
    } catch (err) {
      toaster.error({
        title: submitToDirektorat ? "Pelaporan belum lengkap" : "Gagal menyimpan draft",
        description: err instanceof Error ? err.message : "Terjadi kesalahan.",
      })
    }
  }

  // === FORM / DETAIL VIEW FOR SELECTED CLASS ===
  if (activeDiklat) {
    const currentStatus: ExamReportStatus =
      activeReport?.status ?? "belum_dilaporkan"

    return (
      <Stack gap="6">
        <HStack justify="space-between" flexWrap="wrap" gap="3">
          <Stack gap="1">
            <HStack gap="2" flexWrap="wrap">
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                Pelaporan Ujian Komprehensif
              </Heading>
              <StatusBadge variant="exam" status={currentStatus} size="md" />
            </HStack>
            <Text fontSize="sm" color="gray.500">
              {activeDiklat.programDiklat} · {activeDiklat.namaAngkatan}
            </Text>
          </Stack>
          <Button variant="outline" size="sm" onClick={closeExamForm}>
            <Icon>
              <LuChevronLeft />
            </Icon>
            Kembali ke Daftar Kelas
          </Button>
        </HStack>

        {/* Catatan Inspektor bila Dikembalikan, Perbaikan, atau Terverifikasi */}
        {activeReport?.verifikasi && (() => {
          const verif = activeReport.verifikasi
          const isReturnedActive =
            verif.decision === "dikembalikan" && activeReport.status === "dikembalikan"
          const isReturnedPending =
            verif.decision === "dikembalikan" && activeReport.status !== "dikembalikan"
          const bannerStyle = isReturnedActive
            ? {
                bg: "red.50",
                borderColor: "red.300",
                iconColor: "red.600",
                titleColor: "red.800",
                isAlert: true,
                title: `Catatan Pengembalian Inspektor (${verif.verifikatorName})`,
              }
            : isReturnedPending
              ? {
                  bg: "orange.50",
                  borderColor: "orange.300",
                  iconColor: "orange.600",
                  titleColor: "orange.800",
                  isAlert: true,
                  title: `Catatan Pengembalian Sebelumnya (${verif.verifikatorName}) — ${
                    activeReport.status === "draft"
                      ? "Dalam Perbaikan Draft"
                      : "Menunggu Verifikasi Ulang"
                  }`,
                }
              : {
                  bg: "green.50",
                  borderColor: "green.300",
                  iconColor: "green.600",
                  titleColor: "green.800",
                  isAlert: false,
                  title: `Catatan Verifikasi Inspektor (${verif.verifikatorName})`,
                }

          return (
            <Box
              bg={bannerStyle.bg}
              borderWidth="1px"
              borderColor={bannerStyle.borderColor}
              rounded="2xl"
              p="4"
            >
              <HStack align="start" gap="3">
                <Icon fontSize="xl" color={bannerStyle.iconColor} mt="0.5">
                  {bannerStyle.isAlert ? <LuTriangleAlert /> : <LuCircleCheck />}
                </Icon>
                <Stack gap="0.5">
                  <Text fontSize="sm" fontWeight="bold" color={bannerStyle.titleColor}>
                    {bannerStyle.title}
                  </Text>
                  <Text fontSize="sm" color="gray.800">
                    {verif.catatan || "Terverifikasi tanpa catatan."}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {formatDateTimeId(verif.verifiedAt)}
                  </Text>
                </Stack>
              </HStack>
            </Box>
          )
        })()}

        {/* Info Ringkas Kelas (Read-only) */}
        <SectionCard
          icon={<LuClipboardCheck />}
          title="Informasi Kelas Diklat (Otomatis dari Penyelenggaraan)"
        >
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="4">
            <InfoBox label="Nama Angkatan / Batch" value={activeDiklat.namaAngkatan} />
            <InfoBox label="Program Diklat" value={activeDiklat.programDiklat} />
            <InfoBox
              label="Jadwal Pelaksanaan"
              value={formatDateRangeId(
                activeDiklat.tanggalMulai,
                activeDiklat.tanggalBerakhir,
              )}
            />
            <InfoBox
              label="Jumlah Peserta"
              value={`${activeDiklat.peserta.length} Peserta`}
            />
          </SimpleGrid>
        </SectionCard>

        {/* Daftar Instruktur */}
        <SectionCard
          icon={<LuUserCheck />}
          title="Daftar Instruktur Pelaksanaan & Penguji"
          subtitle="Tambahkan minimal 1 instruktur yang mengajar/menguji pada kelas ini."
          action={
            !isReadOnly && (
              <Button
                size="xs"
                variant="outline"
                colorPalette="blue"
                onClick={() =>
                  setInstruktur((prev) => [
                    ...prev,
                    { id: generateId("ins"), nama: "", bidang: "" },
                  ])
                }
              >
                <Icon>
                  <LuPlus />
                </Icon>
                Tambah Instruktur
              </Button>
            )
          }
        >
          <Stack gap="3">
            {instruktur.map((ins, idx) => (
              <Grid
                key={ins.id}
                templateColumns={{ base: "1fr", md: "1fr 1fr auto" }}
                gap="3"
                alignItems="center"
              >
                <Input
                  size="sm"
                  placeholder={`Nama Instruktur ${idx + 1} (wajib)`}
                  disabled={isReadOnly}
                  value={ins.nama}
                  onChange={(e) =>
                    setInstruktur((prev) =>
                      prev.map((item) =>
                        item.id === ins.id ? { ...item, nama: e.target.value } : item,
                      ),
                    )
                  }
                />
                <Input
                  size="sm"
                  placeholder="Bidang / Materi Ajar (opsional)"
                  disabled={isReadOnly}
                  value={ins.bidang}
                  onChange={(e) =>
                    setInstruktur((prev) =>
                      prev.map((item) =>
                        item.id === ins.id ? { ...item, bidang: e.target.value } : item,
                      ),
                    )
                  }
                />
                {!isReadOnly && (
                  <Button
                    size="sm"
                    variant="ghost"
                    colorPalette="red"
                    disabled={instruktur.length <= 1}
                    onClick={() =>
                      setInstruktur((prev) => prev.filter((item) => item.id !== ins.id))
                    }
                    aria-label="Hapus instruktur"
                  >
                    <Icon>
                      <LuTrash2 />
                    </Icon>
                  </Button>
                )}
              </Grid>
            ))}
          </Stack>
        </SectionCard>

        {/* Foto Dokumentasi Diklat */}
        <SectionCard
          icon={<LuCamera />}
          title="Foto Dokumentasi Pelaksanaan & Ujian Diklat"
          subtitle="Multi-foto dokumentasi tersimpan aman di IndexedDB."
        >
          <MultiPhotoUpload
            files={fotoDokumentasi}
            onChange={setFotoDokumentasi}
            readOnly={isReadOnly}
          />
        </SectionCard>

        {/* Tabel Input Nilai & Berkas Per Peserta */}
        <SectionCard
          icon={<LuUsers />}
          title={`Penilaian & Berkas Per Peserta (${hasilPeserta.length})`}
          subtitle="Peserta ditarik otomatis dari kelas penyelenggaraan. Klik tombol di setiap baris untuk mengisi nilai ujian tulis, nilai ujian praktik, eviden tulis (PDF), video praktik, dan sertifikat."
        >
          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader>No.</Table.ColumnHeader>
                  <Table.ColumnHeader>NIK</Table.ColumnHeader>
                  <Table.ColumnHeader>Nama Peserta</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Ujian Tulis</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Ujian Praktik</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Nilai Akhir</Table.ColumnHeader>
                  <Table.ColumnHeader>Kelulusan</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Eviden Tulis</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Video Praktik</Table.ColumnHeader>
                  <Table.ColumnHeader>Sertifikat</Table.ColumnHeader>
                  <Table.ColumnHeader>Kelengkapan</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {hasilPeserta.map((res, idx) => {
                  const complete = isParticipantResultComplete(res)
                  const breakdown = getExamScoreBreakdown(res.scores)
                  return (
                    <Table.Row key={res.participantId}>
                      <Table.Cell>{idx + 1}</Table.Cell>
                      <Table.Cell fontFamily="mono" fontSize="xs">
                        {res.nik}
                      </Table.Cell>
                      <Table.Cell fontWeight="semibold">{res.namaLengkap}</Table.Cell>
                      <Table.Cell textAlign="center" fontWeight="medium" color="gray.700">
                        {breakdown.ujianTulis}
                      </Table.Cell>
                      <Table.Cell textAlign="center" fontWeight="medium" color="gray.700">
                        {breakdown.ujianPraktik}
                      </Table.Cell>
                      <Table.Cell textAlign="center" fontWeight="bold" color="blue.700">
                        {res.nilaiAkhir.toFixed(2)}
                      </Table.Cell>
                      <Table.Cell>
                        <StatusBadge variant="kelulusan" status={res.statusKelulusan} />
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        {res.evidenFile ? (
                          <Tooltip content="Lihat PDF Eviden Ujian Tulis">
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
                              <Icon>
                                <LuEye />
                              </Icon>
                            </Button>
                          </Tooltip>
                        ) : (
                          <Box color="red.400" display="inline-flex">
                            <Icon fontSize="sm">
                              <LuEyeOff />
                            </Icon>
                          </Box>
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
                              <Icon>
                                <LuVideo />
                              </Icon>
                            </Button>
                          </Tooltip>
                        ) : (
                          <Box color="red.400" display="inline-flex">
                            <Icon fontSize="sm">
                              <LuEyeOff />
                            </Icon>
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        {res.statusKelulusan === "tidak_lulus" ? (
                          <Text fontSize="xs" color="gray.400">
                            — (Tidak Lulus)
                          </Text>
                        ) : (
                          <HStack gap="1.5">
                            <Text fontSize="xs" fontFamily="mono" fontWeight="medium">
                              {res.nomorSertifikat || "Belum diisi"}
                            </Text>
                            {res.sertifikatFile && (
                              <Button
                                size="2xs"
                                variant="ghost"
                                color="blue.600"
                                onClick={() =>
                                  setPreviewFile({
                                    file: res.sertifikatFile!,
                                    title: `Sertifikat ${res.nomorSertifikat}`,
                                  })
                                }
                                aria-label={`Lihat sertifikat ${res.namaLengkap}`}
                              >
                                <Icon>
                                  <LuEye />
                                </Icon>
                              </Button>
                            )}
                          </HStack>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          colorPalette={complete ? "green" : "orange"}
                          variant="subtle"
                          borderRadius="full"
                        >
                          {complete ? "Lengkap" : "Belum Lengkap"}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Button
                          size="xs"
                          colorPalette={isReadOnly ? "blue" : complete ? "blue" : "orange"}
                          variant={isReadOnly ? "outline" : "solid"}
                          onClick={() => setEditingResult(res)}
                        >
                          {isReadOnly ? "Lihat Nilai & Berkas" : "Input Nilai & Berkas"}
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  )
                })}
              </Table.Body>
            </Table.Root>
          </Box>
        </SectionCard>

        {/* Action Buttons */}
        {!isReadOnly && (
          <HStack justify="flex-end" gap="3" flexWrap="wrap">
            <Button
              variant="outline"
              colorPalette="blue"
              size="lg"
              onClick={() => handlePersist(false)}
            >
              <Icon>
                <LuSave />
              </Icon>
              Simpan Draft
            </Button>
            <Button
              colorPalette="orange"
              size="lg"
              onClick={() => handlePersist(true)}
            >
              <Icon>
                <LuSend />
              </Icon>
              Kirim Pelaporan ke Direktorat
            </Button>
          </HStack>
        )}

        <ParticipantExamModal
          open={!!editingResult}
          result={editingResult}
          programDiklat={activeDiklat.programDiklat}
          readOnly={isReadOnly}
          onSave={(updated) => {
            setHasilPeserta((prev) =>
              prev.map((p) =>
                p.participantId === updated.participantId ? updated : p,
              ),
            )
          }}
          onClose={() => setEditingResult(null)}
        />

        <FilePreviewModal
          file={previewFile?.file ?? null}
          title={previewFile?.title}
          onClose={() => setPreviewFile(null)}
        />
      </Stack>
    )
  }

  // === LIST VIEW OF ELIGIBLE (TERVERIFIKASI) CLASSES ===
  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
          Pelaporan Ujian Komprehensif
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Menampilkan kelas penyelenggaraan yang telah <b>Terverifikasi</b> oleh Inspektor
          Direktorat dan siap dilaporkan hasil ujian komprehensifnya.
        </Text>
      </Stack>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        {eligibleClasses.length === 0 ? (
          <Box py="12" textAlign="center" color="gray.500">
            <Text fontSize="sm">
              Belum ada kelas penyelenggaraan diklat berstatus Terverifikasi untuk dilaporkan.
            </Text>
          </Box>
        ) : (
          <>
            {/* Desktop Table */}
            <Box display={{ base: "none", lg: "block" }} overflowX="auto">
              <Table.Root size="sm" variant="line">
                <Table.Header bg="gray.50">
                  <Table.Row>
                    <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                    <Table.ColumnHeader>Angkatan / Batch</Table.ColumnHeader>
                    <Table.ColumnHeader>Program Diklat</Table.ColumnHeader>
                    <Table.ColumnHeader>Jadwal Pelaksanaan</Table.ColumnHeader>
                    <Table.ColumnHeader>Peserta</Table.ColumnHeader>
                    <Table.ColumnHeader>Status Pelaporan Ujian</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {eligibleClasses.map((diklat, idx) => {
                    const report = reportByDiklatId.get(diklat.id)
                    const status: ExamReportStatus =
                      report?.status ?? "belum_dilaporkan"
                    const ctaLabel =
                      status === "belum_dilaporkan"
                        ? "Input Pelaporan"
                        : status === "draft"
                          ? "Lanjutkan Draft"
                          : status === "dikembalikan"
                            ? "Perbaiki & Kirim Ulang"
                            : "Lihat Pelaporan"

                    return (
                      <Table.Row key={diklat.id}>
                        <Table.Cell>{idx + 1}</Table.Cell>
                        <Table.Cell>
                          <Stack gap="0.5">
                            <Text fontWeight="semibold" color="gray.900">
                              {diklat.namaAngkatan}
                            </Text>
                            {status === "dikembalikan" && report?.verifikasi?.catatan && (
                              <Box
                                bg="red.50"
                                borderWidth="1px"
                                borderColor="red.200"
                                rounded="md"
                                px="2.5"
                                py="1.5"
                                mt="1"
                              >
                                <Text fontSize="xs" color="red.700">
                                  <b>Catatan Inspektor:</b> {report.verifikasi.catatan}
                                </Text>
                              </Box>
                            )}
                          </Stack>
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
                          <b>{diklat.peserta.length}</b> orang
                        </Table.Cell>
                        <Table.Cell>
                          <StatusBadge variant="exam" status={status} />
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            size="xs"
                            colorPalette={
                              status === "dikembalikan"
                                ? "orange"
                                : status === "terverifikasi" || status === "menunggu_verifikasi"
                                  ? "blue"
                                  : "blue"
                            }
                            variant={
                              status === "terverifikasi" || status === "menunggu_verifikasi"
                                ? "outline"
                                : "solid"
                            }
                            onClick={() => openExamForm(diklat)}
                          >
                            {ctaLabel}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table.Root>
            </Box>

            {/* Mobile Cards */}
            <Stack gap="3" display={{ base: "flex", lg: "none" }}>
              {eligibleClasses.map((diklat) => {
                const report = reportByDiklatId.get(diklat.id)
                const status: ExamReportStatus = report?.status ?? "belum_dilaporkan"
                return (
                  <Box key={diklat.id} borderWidth="1px" borderColor="gray.200" rounded="xl" p="4">
                    <Stack gap="2.5">
                      <HStack justify="space-between" align="start">
                        <Stack gap="0.5">
                          <Text fontWeight="bold" fontSize="sm">
                            {diklat.namaAngkatan}
                          </Text>
                          <Badge colorPalette="blue" variant="subtle" w="fit-content" borderRadius="full">
                            {diklat.programDiklat}
                          </Badge>
                        </Stack>
                        <StatusBadge variant="exam" status={status} />
                      </HStack>
                      <Text fontSize="xs" color="gray.600">
                        {formatDateRangeId(diklat.tanggalMulai, diklat.tanggalBerakhir)} ·{" "}
                        {diklat.peserta.length} peserta
                      </Text>
                      {status === "dikembalikan" && report?.verifikasi?.catatan && (
                        <Box bg="red.50" borderWidth="1px" borderColor="red.200" rounded="lg" p="2.5">
                          <Text fontSize="xs" color="red.700">
                            <b>Catatan Inspektor:</b> {report.verifikasi.catatan}
                          </Text>
                        </Box>
                      )}
                      <Button size="xs" colorPalette="blue" onClick={() => openExamForm(diklat)}>
                        {status === "belum_dilaporkan"
                          ? "Input Pelaporan"
                          : status === "dikembalikan"
                            ? "Perbaiki & Kirim Ulang"
                            : "Buka Pelaporan"}
                      </Button>
                    </Stack>
                  </Box>
                )
              })}
            </Stack>
          </>
        )}
      </Box>
    </Stack>
  )
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <Box bg="gray.50" borderWidth="1px" borderColor="gray.200" rounded="xl" p="3.5">
      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="bold" color="gray.900" mt="0.5">
        {value}
      </Text>
    </Box>
  )
}
