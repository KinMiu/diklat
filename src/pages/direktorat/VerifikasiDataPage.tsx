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
  LuBuilding2,
  LuChevronLeft,
  LuChevronRight,
  LuEye,
  LuEyeOff,
  LuFileText,
} from "react-icons/lu"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { StatusBadge } from "@/components/common/StatusBadge"
import { VerificationCard } from "@/components/common/VerificationCard"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { toaster } from "@/components/ui/toaster"
import { Tooltip } from "@/components/ui/tooltip"
import { PARTICIPANT_BERKAS_LIST } from "@/constants/berkas"
import { MASTER_KEWENANGAN } from "@/constants/kewenangan"
import { BULAN_INDONESIA } from "@/constants/status"
import { getCurrentUser } from "@/services/authService"
import { listDiklatAll, verifyDiklatClass } from "@/services/diklatService"
import type {
  DiklatClass,
  StoredFileMeta,
  VerificationDecision,
} from "@/types/domain"
import {
  formatDateId,
  formatDateRangeId,
  formatDateTimeId,
  getMonthYearFromDate,
} from "@/utils/format"

interface VerifikasiDataPageProps {
  defaultProgram?: string
}

interface LemdikPeriodSummary {
  lemdikId: string
  lemdikName: string
  classes: DiklatClass[]
  menunggu: number
  terverifikasi: number
  dikembalikan: number
}

export default function VerifikasiDataPage({
  defaultProgram = "Basic AVSEC",
}: VerifikasiDataPageProps) {
  const inspector = getCurrentUser()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialPeriod] = useState(() => {
    const d = new Date()
    return { month: d.getMonth() + 1, year: d.getFullYear() }
  })

  const [allDiklat, setAllDiklat] = useState<DiklatClass[]>(() => listDiklatAll())

  const month = Number(searchParams.get("month")) || initialPeriod.month
  const year = Number(searchParams.get("year")) || initialPeriod.year
  const programFilter = searchParams.get("program") || defaultProgram
  const selectedLemdikId = searchParams.get("lemdik")
  const selectedDiklatId = searchParams.get("diklat")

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
    updateParams({ month: String(m), lemdik: null, diklat: null })
  const setYear = (y: number) =>
    updateParams({ year: String(y), lemdik: null, diklat: null })
  const setProgramFilter = (prog: string) =>
    updateParams({ program: prog, lemdik: null, diklat: null })
  const setSelectedLemdikId = (id: string | null) =>
    updateParams({ lemdik: id, diklat: null })
  const setSelectedDiklatId = (id: string | null) =>
    updateParams({ diklat: id })

  // Preview modal
  const [previewFile, setPreviewFile] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  const reload = () => {
    setAllDiklat(listDiklatAll())
  }

  const yearOptions = useMemo(() => {
    const cy = initialPeriod.year
    return [cy - 1, cy, cy + 1].map((y) => ({
      value: String(y),
      label: String(y),
    }))
  }, [initialPeriod.year])

  // Filter berdasarkan bulan & tahun (tanggalMulai) + program
  const periodFilteredAllPrograms = useMemo(() => {
    return allDiklat.filter((item) => {
      const my = getMonthYearFromDate(item.tanggalMulai)
      return my?.month === month && my?.year === year
    })
  }, [allDiklat, month, year])

  const periodFiltered = useMemo(() => {
    if (programFilter === "all") return periodFilteredAllPrograms
    return periodFilteredAllPrograms.filter(
      (item) => item.programDiklat === programFilter,
    )
  }, [periodFilteredAllPrograms, programFilter])

  // Tingkat 1: Aggregasi per Lembaga Diklat
  const lemdikSummaries = useMemo<LemdikPeriodSummary[]>(() => {
    const map = new Map<string, LemdikPeriodSummary>()
    for (const item of periodFiltered) {
      let bucket = map.get(item.lemdikId)
      if (!bucket) {
        bucket = {
          lemdikId: item.lemdikId,
          lemdikName: item.lemdikName,
          classes: [],
          menunggu: 0,
          terverifikasi: 0,
          dikembalikan: 0,
        }
        map.set(item.lemdikId, bucket)
      }
      bucket.classes.push(item)
      if (item.status === "menunggu_verifikasi") bucket.menunggu++
      else if (item.status === "terverifikasi" || item.status === "selesai")
        bucket.terverifikasi++
      else if (item.status === "dikembalikan") bucket.dikembalikan++
    }
    return Array.from(map.values()).sort((a, b) =>
      a.lemdikName.localeCompare(b.lemdikName),
    )
  }, [periodFiltered])

  const selectedLemdikSummary = useMemo(
    () => lemdikSummaries.find((l) => l.lemdikId === selectedLemdikId) ?? null,
    [lemdikSummaries, selectedLemdikId],
  )

  const selectedDiklat = useMemo(
    () => allDiklat.find((d) => d.id === selectedDiklatId) ?? null,
    [allDiklat, selectedDiklatId],
  )

  const monthLabel =
    BULAN_INDONESIA.find((b) => b.value === month)?.label ?? String(month)

  const handleSaveVerification = (
    decision: VerificationDecision,
    catatan: string,
  ) => {
    if (!inspector || !selectedDiklat) return
    try {
      verifyDiklatClass(inspector, selectedDiklat.id, decision, catatan)
      reload()
      toaster.success({
        title:
          decision === "terverifikasi"
            ? "Pengajuan Diklat Terverifikasi!"
            : "Pengajuan Diklat Dikembalikan",
        description:
          decision === "terverifikasi"
            ? "Kelas langsung tersedia di menu Pelaporan Ujian Komprehensif milik Admin Lemdik terkait."
            : "Catatan verifikasi telah dikirim ke dashboard Admin Lemdik untuk diperbaiki.",
      })
    } catch (err) {
      toaster.error({
        title: "Verifikasi gagal",
        description: err instanceof Error ? err.message : "Terjadi kesalahan.",
      })
    }
  }

  // =========================================================================
  // TINGKAT 3 — HALAMAN DETAIL PENGAJUAN & PANEL VERIFIKASI BERKAS (REFERENSI)
  // =========================================================================
  if (selectedDiklat) {
    return (
      <Stack gap="5">
        {/* Baris Header Atas: Tab Judul <PROGRAM> @ <NAMA LEMDIK> + Tombol KEMBALI */}
        <Box
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          rounded="xl"
          shadow="xs"
          overflow="hidden"
        >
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
                {selectedDiklat.programDiklat} @ {selectedDiklat.lemdikName}
              </Heading>
              <StatusBadge variant="diklat" status={selectedDiklat.status} size="md" />
            </HStack>

            <Button
              size="sm"
              variant="outline"
              colorPalette="gray"
              bg="white"
              fontWeight="bold"
              onClick={() => setSelectedDiklatId(null)}
            >
              <Icon>
                <LuChevronLeft />
              </Icon>
              KEMBALI
            </Button>
          </Flex>

          {/* Area Konten Atas: Grid 2 Kolom (Kiri ~65%, Kanan ~35%) */}
          <Grid
            templateColumns={{ base: "1fr", lg: "13fr 7fr" }}
            gap="6"
            p={{ base: "4", md: "6" }}
            alignItems="start"
          >
            {/* Kolom Kiri — Informasi Pengajuan & Surat */}
            <Stack gap="4" minW="0">
              <Box borderWidth="1px" borderColor="gray.200" rounded="xl" overflow="hidden">
                <Table.Root size="sm" variant="line">
                  <Table.Body>
                    <Table.Row>
                      <Table.Cell w={{ base: "140px", md: "210px" }} bg="gray.50" fontWeight="bold" color="gray.700">
                        BATCH
                      </Table.Cell>
                      <Table.Cell fontWeight="semibold" color="gray.900">
                        {selectedDiklat.namaAngkatan}
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Jenis Lisensi / Program Diklat
                      </Table.Cell>
                      <Table.Cell>
                        <Badge colorPalette="blue" variant="subtle" borderRadius="full" px="2.5">
                          {selectedDiklat.programDiklat}
                        </Badge>
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Alamat Penyelenggaraan
                      </Table.Cell>
                      <Table.Cell color="gray.800">
                        {selectedDiklat.alamatPenyelenggaraan}
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Rencana Peserta Diklat
                      </Table.Cell>
                      <Table.Cell fontWeight="semibold" color="gray.900">
                        {selectedDiklat.jumlahPesertaRencana} Orang (Terdaftar:{" "}
                        {selectedDiklat.peserta.length} Orang)
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Pelaksanaan Diklat
                      </Table.Cell>
                      <Table.Cell fontWeight="medium" color="gray.900">
                        {formatDateRangeId(
                          selectedDiklat.tanggalMulai,
                          selectedDiklat.tanggalBerakhir,
                        )}
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Berkas Pendukung
                      </Table.Cell>
                      <Table.Cell>
                        <Button
                          size="xs"
                          variant="outline"
                          colorPalette="blue"
                          onClick={() =>
                            setPreviewFile({
                              file: selectedDiklat.suratPemberitahuan.file,
                              title: `Surat Pemberitahuan — ${selectedDiklat.suratPemberitahuan.nomorSurat}`,
                            })
                          }
                        >
                          <Icon>
                            <LuFileText />
                          </Icon>
                          {selectedDiklat.suratPemberitahuan.file.name}
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700" verticalAlign="top">
                        Surat Pemberitahuan
                      </Table.Cell>
                      <Table.Cell p="3">
                        <Box overflowX="auto" borderWidth="1px" borderColor="gray.200" rounded="lg">
                          <Table.Root size="sm">
                            <Table.Header bg="blue.50">
                              <Table.Row>
                                <Table.ColumnHeader fontSize="xs">Nomor</Table.ColumnHeader>
                                <Table.ColumnHeader fontSize="xs">Tanggal</Table.ColumnHeader>
                                <Table.ColumnHeader fontSize="xs">Perihal</Table.ColumnHeader>
                              </Table.Row>
                            </Table.Header>
                            <Table.Body>
                              <Table.Row>
                                <Table.Cell fontSize="xs" fontWeight="semibold">
                                  {selectedDiklat.suratPemberitahuan.nomorSurat}
                                </Table.Cell>
                                <Table.Cell fontSize="xs" whiteSpace="nowrap">
                                  {formatDateId(
                                    selectedDiklat.suratPemberitahuan.tanggalSurat,
                                  )}
                                </Table.Cell>
                                <Table.Cell fontSize="xs">
                                  {selectedDiklat.suratPemberitahuan.perihal}
                                </Table.Cell>
                              </Table.Row>
                            </Table.Body>
                          </Table.Root>
                        </Box>
                      </Table.Cell>
                    </Table.Row>
                    <Table.Row>
                      <Table.Cell bg="gray.50" fontWeight="bold" color="gray.700">
                        Verifikator Lembaga Diklat
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="gray.700">
                        <b>{selectedDiklat.submittedByName}</b> · Diajukan pada{" "}
                        {formatDateTimeId(selectedDiklat.submittedAt)}
                      </Table.Cell>
                    </Table.Row>
                  </Table.Body>
                </Table.Root>
              </Box>
            </Stack>

            {/* Kolom Kanan — Card Verifikasi Berkas (Border & Header Banner Biru) */}
            <VerificationCard
              key={`${selectedDiklat.id}-${selectedDiklat.verifikasi?.verifiedAt ?? "new"}`}
              inspectorName={inspector?.name ?? "Inspektor Direktorat"}
              currentVerification={selectedDiklat.verifikasi}
              locked={
                selectedDiklat.status === "terverifikasi" ||
                selectedDiklat.status === "selesai"
              }
              lockedReason={
                selectedDiklat.status === "selesai"
                  ? "Penyelenggaraan diklat ini telah selesai dan hasil ujian komprehensifnya sudah terverifikasi final."
                  : "Pengajuan penyelenggaraan diklat telah terverifikasi final dan telah diteruskan ke Pelaporan Ujian Komprehensif Lemdik."
              }
              onSave={handleSaveVerification}
            />
          </Grid>
        </Box>

        {/* Area Konten Bawah — Tabel Daftar Peserta & Preview 8 Berkas Terpisah */}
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
              Daftar Peserta & Pemeriksaan Berkas Persyaratan ({selectedDiklat.peserta.length})
            </Heading>
            <Text fontSize="xs" color="gray.500">
              Klik <b>N.I.K</b> untuk biodata & riwayat lengkap · Klik ikon mata biru untuk pratinjau berkas
            </Text>
          </HStack>

          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="blue.50/70">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader whiteSpace="nowrap">Nomor Permohonan</Table.ColumnHeader>
                  <Table.ColumnHeader whiteSpace="nowrap">N.I.K</Table.ColumnHeader>
                  <Table.ColumnHeader minW="160px">Atas Nama</Table.ColumnHeader>
                  <Table.ColumnHeader minW="170px">Tempat dan Tanggal Lahir</Table.ColumnHeader>
                  <Table.ColumnHeader minW="140px">Pendidikan Terakhir</Table.ColumnHeader>
                  {PARTICIPANT_BERKAS_LIST.map((b) => (
                    <Table.ColumnHeader
                      key={b.code}
                      textAlign="center"
                      fontSize="xs"
                      fontWeight="bold"
                      px="2"
                    >
                      {b.code}
                    </Table.ColumnHeader>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {selectedDiklat.peserta.map((p, idx) => (
                  <Table.Row key={p.id} _hover={{ bg: "gray.50" }}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell fontFamily="mono" fontSize="xs" whiteSpace="nowrap">
                      {p.nomorPermohonan}
                    </Table.Cell>
                    <Table.Cell whiteSpace="nowrap">
                      <Button
                        variant="plain"
                        size="xs"
                        color="blue.600"
                        fontWeight="bold"
                        fontFamily="mono"
                        textDecoration="underline"
                        p="0"
                        h="auto"
                        onClick={() =>
                          navigate(`/direktorat/personil/${p.nik}`, {
                            state: {
                              backTo: `${location.pathname}${location.search}`,
                              backLabel: "Kembali ke Verifikasi Data",
                              breadcrumbLabel: `Verifikasi Data · ${selectedDiklat.namaAngkatan}`,
                              participantSnapshot: p,
                            },
                          })
                        }
                      >
                        {p.nik}
                      </Button>
                    </Table.Cell>
                    <Table.Cell fontWeight="semibold" color="gray.900">
                      {p.namaLengkap}
                    </Table.Cell>
                    <Table.Cell fontSize="xs" whiteSpace="nowrap">
                      {p.tempatLahir}, {formatDateId(p.tanggalLahir)}
                    </Table.Cell>
                    <Table.Cell fontSize="xs">{p.pendidikanTerakhir}</Table.Cell>
                    {PARTICIPANT_BERKAS_LIST.map((req) => {
                      const doc = p.berkas[req.code]
                      return (
                        <Table.Cell key={req.code} textAlign="center" px="2">
                          {doc ? (
                            <Tooltip content={`Preview ${req.code}: ${doc.name}`}>
                              <Button
                                size="2xs"
                                variant="ghost"
                                color="blue.600"
                                _hover={{ bg: "blue.100" }}
                                onClick={() =>
                                  setPreviewFile({
                                    file: doc,
                                    title: `${req.code} — ${p.namaLengkap} (${p.nik})`,
                                  })
                                }
                                aria-label={`Lihat berkas ${req.code} milik ${p.namaLengkap}`}
                              >
                                <Icon fontSize="md">
                                  <LuEye />
                                </Icon>
                              </Button>
                            </Tooltip>
                          ) : (
                            <Tooltip content="Berkas tidak tersedia">
                              <Box
                                color="red.500"
                                display="inline-flex"
                                alignItems="center"
                                justifyContent="center"
                                p="1"
                                aria-label={`Berkas ${req.code} tidak tersedia`}
                              >
                                <Icon fontSize="md">
                                  <LuEyeOff />
                                </Icon>
                              </Box>
                            </Tooltip>
                          )}
                        </Table.Cell>
                      )
                    })}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
        </Box>

        <FilePreviewModal
          file={previewFile?.file ?? null}
          title={previewFile?.title}
          onClose={() => setPreviewFile(null)}
        />
      </Stack>
    )
  }

  // =========================================================================
  // TINGKAT 2 — TABEL PENGAJUAN DIKLAT OLEH LEMBAGA TERPILIH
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
                Verifikasi Data ({monthLabel} {year})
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
              Daftar pengajuan kelas diklat pada periode <b>{monthLabel} {year}</b> (
              {programFilter === "all" ? "Semua Program" : programFilter}).
            </Text>
          </Stack>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedLemdikId(null)}
          >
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
                  <Table.ColumnHeader>Rencana Peserta</Table.ColumnHeader>
                  <Table.ColumnHeader>Status Verifikasi</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {selectedLemdikSummary.classes.map((cls, idx) => (
                  <Table.Row key={cls.id}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell fontWeight="bold" color="gray.900">
                      {cls.namaAngkatan}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                        {cls.programDiklat}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell fontSize="xs">
                      {formatDateRangeId(cls.tanggalMulai, cls.tanggalBerakhir)}
                    </Table.Cell>
                    <Table.Cell fontSize="xs">
                      <b>{cls.peserta.length}</b> / {cls.jumlahPesertaRencana} orang
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge variant="diklat" status={cls.status} />
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        size="xs"
                        colorPalette="blue"
                        onClick={() => setSelectedDiklatId(cls.id)}
                      >
                        Detail & Verifikasi
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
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
          Verifikasi Data —{" "}
          {programFilter === "all" ? "Semua Program" : `Pengajuan ${programFilter}`}
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Pilih periode bulan & tahun untuk memeriksa pengajuan kelas diklat dari setiap
          Lembaga Diklat.
        </Text>
      </Stack>

      {/* Filter Bar Bulan, Tahun, dan Program Diklat */}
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
                  { value: "all", label: `Semua Program (${periodFilteredAllPrograms.length})` },
                  ...MASTER_KEWENANGAN.map((k) => ({ value: k, label: k })),
                ]}
              />
            </NativeSelectRoot>
          </Box>

          {programFilter !== "all" &&
            periodFilteredAllPrograms.length > periodFiltered.length && (
              <Button
                size="sm"
                variant="outline"
                colorPalette="orange"
                onClick={() => setProgramFilter("all")}
              >
                Tampilkan Semua Program ({periodFilteredAllPrograms.length})
              </Button>
            )}
        </Flex>
      </Box>

      {/* Tabel Tingkat 1 */}
      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        {lemdikSummaries.length === 0 ? (
          <Box py="12" textAlign="center" color="gray.500">
            <Stack align="center" gap="2">
              <Icon fontSize="3xl" color="gray.300">
                <LuBuilding2 />
              </Icon>
              <Text fontSize="sm">
                Belum ada pengajuan diklat pada periode <b>{monthLabel} {year}</b> untuk filter{" "}
                <b>{programFilter === "all" ? "Semua Program" : programFilter}</b>.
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
                  <Table.ColumnHeader textAlign="center">Jumlah Pengajuan Kelas</Table.ColumnHeader>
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
                        {row.classes.length} Kelas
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
