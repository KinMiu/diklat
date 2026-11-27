import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  Separator,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { useCallback, useMemo, useState } from "react"
import {
  LuChevronLeft,
  LuCircleCheck,
  LuClock,
  LuEye,
  LuEyeOff,
  LuFileText,
  LuGraduationCap,
  LuPencil,
  LuPlus,
  LuSearch,
  LuSend,
  LuTrash2,
  LuTriangleAlert,
  LuUsers,
} from "react-icons/lu"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { FileUploadField } from "@/components/common/FileUploadField"
import { PersonelDetailView } from "@/components/common/PersonelDetailView"
import { SectionCard } from "@/components/common/SectionCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Field } from "@/components/ui/field"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { toaster } from "@/components/ui/toaster"
import { Tooltip } from "@/components/ui/tooltip"
import { PARTICIPANT_BERKAS_LIST } from "@/constants/berkas"
import type { Kewenangan } from "@/constants/kewenangan"
import { getCurrentUser } from "@/services/authService"
import {
  createDiklat,
  deleteDiklat,
  listDiklatByLemdik,
  updateAndResubmitDiklat,
} from "@/services/diklatService"
import { getLemdikById } from "@/services/lemdikService"
import type {
  DiklatClass,
  DiklatParticipant,
  StoredFileMeta,
} from "@/types/domain"
import {
  formatDateId,
  formatDateRangeId,
  formatDateTimeId,
} from "@/utils/format"
import { isValidDateRange } from "@/utils/validation"
import { ParticipantFormModal } from "./components/ParticipantFormModal"

type PageMode = "list" | "form" | "detail"

interface ClassFormState {
  id?: string
  namaAngkatan: string
  programDiklat: string
  alamatPenyelenggaraan: string
  jumlahPesertaRencana: string
  tanggalMulai: string
  tanggalBerakhir: string
  nomorSurat: string
  tanggalSurat: string
  perihal: string
  suratFile?: StoredFileMeta
  peserta: DiklatParticipant[]
  previousNote?: string
}

export default function PenyelenggaraanDiklatPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = getCurrentUser()
  const lemdikId = user?.lemdikId ?? ""
  const lemdik = useMemo(() => getLemdikById(lemdikId), [lemdikId])
  const allowedPrograms = useMemo(() => lemdik?.kewenangan ?? [], [lemdik])

  const [classes, setClasses] = useState<DiklatClass[]>(() =>
    listDiklatByLemdik(lemdikId),
  )
  const [isFormOpen, setIsFormOpen] = useState(false)
  const detailClassId = searchParams.get("detail")
  const selectedClass = useMemo(
    () => (detailClassId ? classes.find((c) => c.id === detailClassId) ?? null : null),
    [classes, detailClassId],
  )
  const mode: PageMode = isFormOpen ? "form" : selectedClass ? "detail" : "list"

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  // Form state
  const [form, setForm] = useState<ClassFormState>({
    namaAngkatan: "",
    programDiklat: allowedPrograms[0] ?? "",
    alamatPenyelenggaraan: lemdik?.alamat ?? "",
    jumlahPesertaRencana: "10",
    tanggalMulai: "",
    tanggalBerakhir: "",
    nomorSurat: "",
    tanggalSurat: "",
    perihal: "",
    peserta: [],
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Modals & draft participant full-page preview
  const [participantModalOpen, setParticipantModalOpen] = useState(false)
  const [editingParticipant, setEditingParticipant] =
    useState<DiklatParticipant | null>(null)
  const [draftPreviewParticipant, setDraftPreviewParticipant] =
    useState<DiklatParticipant | null>(null)
  const [previewFile, setPreviewFile] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)
  const [deleteTargetClass, setDeleteTargetClass] =
    useState<DiklatClass | null>(null)
  const [deleteTargetParticipant, setDeleteTargetParticipant] =
    useState<DiklatParticipant | null>(null)

  const closeDetailOrForm = () => {
    setIsFormOpen(false)
    setDraftPreviewParticipant(null)
    if (searchParams.has("detail")) {
      const next = new URLSearchParams(searchParams)
      next.delete("detail")
      setSearchParams(next, { replace: true })
    }
  }

  const reload = useCallback(() => {
    setClasses(listDiklatByLemdik(lemdikId))
  }, [lemdikId])

  const filteredClasses = useMemo(() => {
    return classes.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        return (
          item.namaAngkatan.toLowerCase().includes(q) ||
          item.programDiklat.toLowerCase().includes(q) ||
          item.suratPemberitahuan.nomorSurat.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [classes, statusFilter, search])

  const stats = useMemo(() => {
    const pengajuan = classes.filter((c) => c.status === "menunggu_verifikasi").length
    const terverifikasi = classes.filter(
      (c) => c.status === "terverifikasi" || c.status === "selesai",
    ).length
    const dikembalikan = classes.filter((c) => c.status === "dikembalikan").length
    return { total: classes.length, pengajuan, terverifikasi, dikembalikan }
  }, [classes])

  const openCreateForm = () => {
    setForm({
      namaAngkatan: "",
      programDiklat: allowedPrograms[0] ?? "",
      alamatPenyelenggaraan: lemdik?.alamat ?? "",
      jumlahPesertaRencana: "10",
      tanggalMulai: "",
      tanggalBerakhir: "",
      nomorSurat: "",
      tanggalSurat: "",
      perihal: "",
      suratFile: undefined,
      peserta: [],
      previousNote: undefined,
    })
    setFormErrors({})
    setDraftPreviewParticipant(null)
    setIsFormOpen(true)
  }

  const openEditForm = (item: DiklatClass) => {
    setForm({
      id: item.id,
      namaAngkatan: item.namaAngkatan,
      programDiklat: item.programDiklat,
      alamatPenyelenggaraan: item.alamatPenyelenggaraan,
      jumlahPesertaRencana: String(item.jumlahPesertaRencana),
      tanggalMulai: item.tanggalMulai,
      tanggalBerakhir: item.tanggalBerakhir,
      nomorSurat: item.suratPemberitahuan.nomorSurat,
      tanggalSurat: item.suratPemberitahuan.tanggalSurat,
      perihal: item.suratPemberitahuan.perihal,
      suratFile: item.suratPemberitahuan.file,
      peserta: structuredClone(item.peserta),
      previousNote:
        item.status === "dikembalikan" ? item.verifikasi?.catatan : undefined,
    })
    setFormErrors({})
    setDraftPreviewParticipant(null)
    setIsFormOpen(true)
  }

  const openDetail = (item: DiklatClass) => {
    setIsFormOpen(false)
    const next = new URLSearchParams(searchParams)
    next.set("detail", item.id)
    setSearchParams(next, { replace: true })
  }

  const handleSaveParticipant = (participant: DiklatParticipant) => {
    setForm((prev) => {
      const exists = prev.peserta.some((p) => p.id === participant.id)
      const nextPeserta = exists
        ? prev.peserta.map((p) => (p.id === participant.id ? participant : p))
        : [...prev.peserta, participant]
      return { ...prev, peserta: nextPeserta }
    })
    setFormErrors((prev) => {
      const next = { ...prev }
      delete next.peserta
      return next
    })
  }

  const handleConfirmDeleteParticipant = () => {
    if (!deleteTargetParticipant) return
    setForm((prev) => ({
      ...prev,
      peserta: prev.peserta.filter((p) => p.id !== deleteTargetParticipant.id),
    }))
    setDeleteTargetParticipant(null)
    toaster.success({ title: "Peserta dihapus dari daftar kelas." })
  }

  const handleConfirmDeleteClass = () => {
    if (!deleteTargetClass || !user) return
    try {
      deleteDiklat(user, deleteTargetClass.id)
      reload()
      toaster.success({ title: "Pengajuan diklat dihapus." })
    } catch (err) {
      toaster.error({
        title: "Gagal menghapus",
        description: err instanceof Error ? err.message : "Terjadi kesalahan.",
      })
    } finally {
      setDeleteTargetClass(null)
    }
  }

  const validateClassForm = (): boolean => {
    const e: Record<string, string> = {}
    if (!form.namaAngkatan.trim()) e.namaAngkatan = "Nama Angkatan / Batch wajib diisi."
    if (!form.programDiklat || !allowedPrograms.includes(form.programDiklat as Kewenangan)) {
      e.programDiklat = "Pilih Program Diklat sesuai kewenangan resmi Lemdik."
    }
    if (!form.alamatPenyelenggaraan.trim()) {
      e.alamatPenyelenggaraan = "Alamat penyelenggaraan kelas wajib diisi."
    }
    const rencana = Number(form.jumlahPesertaRencana)
    if (!Number.isInteger(rencana) || rencana < 1) {
      e.jumlahPesertaRencana = "Jumlah peserta minimal 1 orang."
    }
    if (!form.tanggalMulai) e.tanggalMulai = "Tanggal mulai wajib diisi."
    if (!form.tanggalBerakhir) e.tanggalBerakhir = "Tanggal berakhir wajib diisi."
    else if (
      form.tanggalMulai &&
      !isValidDateRange(form.tanggalMulai, form.tanggalBerakhir)
    ) {
      e.tanggalBerakhir = "Tanggal berakhir harus sama dengan atau setelah tanggal mulai."
    }
    if (!form.nomorSurat.trim()) e.nomorSurat = "Nomor surat wajib diisi."
    if (!form.tanggalSurat) e.tanggalSurat = "Tanggal surat wajib diisi."
    if (!form.perihal.trim()) e.perihal = "Perihal surat wajib diisi."
    if (!form.suratFile) e.suratFile = "File Surat Pemberitahuan (.pdf) wajib diunggah."
    if (form.peserta.length === 0) {
      e.peserta = "Tambahkan minimal 1 peserta beserta berkas persyaratannya."
    }
    setFormErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmitClass = () => {
    if (!user) return
    if (!validateClassForm() || !form.suratFile) {
      toaster.error({
        title: "Form belum lengkap",
        description: "Periksa kembali Data Kelas, Surat Pemberitahuan, dan Daftar Peserta.",
      })
      return
    }

    const payload = {
      namaAngkatan: form.namaAngkatan,
      programDiklat: form.programDiklat as Kewenangan,
      alamatPenyelenggaraan: form.alamatPenyelenggaraan,
      jumlahPesertaRencana: Number(form.jumlahPesertaRencana),
      tanggalMulai: form.tanggalMulai,
      tanggalBerakhir: form.tanggalBerakhir,
      suratPemberitahuan: {
        nomorSurat: form.nomorSurat.trim(),
        tanggalSurat: form.tanggalSurat,
        perihal: form.perihal.trim(),
        file: form.suratFile,
      },
      peserta: form.peserta,
    }

    try {
      if (form.id) {
        updateAndResubmitDiklat(user, form.id, payload)
        toaster.success({
          title: "Pengajuan diperbarui & diajukan ulang",
          description: "Kelas kembali masuk ke antrean Verifikasi Data Inspektor Direktorat.",
        })
      } else {
        createDiklat(user, payload)
        toaster.success({
          title: "Pengajuan diklat berhasil dikirim!",
          description: "Status: Pengajuan (menunggu verifikasi Inspektor Direktorat).",
        })
      }
      reload()
      closeDetailOrForm()
    } catch (err) {
      toaster.error({
        title: "Gagal menyimpan pengajuan",
        description: err instanceof Error ? err.message : "Terjadi kesalahan.",
      })
    }
  }

  // === RENDER DETAIL VIEW ===
  if (mode === "detail" && selectedClass) {
    return (
      <Stack gap="6">
        <HStack justify="space-between" flexWrap="wrap" gap="3">
          <Stack gap="1">
            <HStack gap="2" flexWrap="wrap">
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {selectedClass.programDiklat} — {selectedClass.namaAngkatan}
              </Heading>
              <StatusBadge variant="diklat" status={selectedClass.status} size="md" />
            </HStack>
            <Text fontSize="sm" color="gray.500">
              Detail Pengajuan Penyelenggaraan Diklat · {selectedClass.lemdikName}
            </Text>
          </Stack>
          <HStack gap="2">
            {(selectedClass.status === "dikembalikan" ||
              selectedClass.status === "menunggu_verifikasi") && (
              <Button
                size="sm"
                colorPalette="orange"
                onClick={() => openEditForm(selectedClass)}
              >
                <Icon>
                  <LuPencil />
                </Icon>
                {selectedClass.status === "dikembalikan"
                  ? "Edit & Ajukan Ulang"
                  : "Edit Pengajuan"}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={closeDetailOrForm}>
              <Icon>
                <LuChevronLeft />
              </Icon>
              Kembali
            </Button>
          </HStack>
        </HStack>

        {selectedClass.verifikasi && (() => {
          const verif = selectedClass.verifikasi
          const isReturnedActive =
            verif.decision === "dikembalikan" && selectedClass.status === "dikembalikan"
          const isReturnedPending =
            verif.decision === "dikembalikan" && selectedClass.status !== "dikembalikan"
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
                  title: `Catatan Pengembalian Sebelumnya (${verif.verifikatorName}) — Menunggu Verifikasi Ulang`,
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
                <Stack gap="1">
                  <Text fontSize="sm" fontWeight="bold" color={bannerStyle.titleColor}>
                    {bannerStyle.title}
                  </Text>
                  <Text fontSize="sm" color="gray.800">
                    {verif.catatan || "Tidak ada catatan tambahan."}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    Diverifikasi pada {formatDateTimeId(verif.verifiedAt)}
                  </Text>
                </Stack>
              </HStack>
            </Box>
          )
        })()}

        <SectionCard icon={<LuFileText />} title="Informasi Kelas & Surat Pemberitahuan">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <DetailItem label="Nama Angkatan / Batch" value={selectedClass.namaAngkatan} />
            <DetailItem label="Program Diklat" value={selectedClass.programDiklat} />
            <DetailItem
              label="Jadwal Pelaksanaan"
              value={formatDateRangeId(
                selectedClass.tanggalMulai,
                selectedClass.tanggalBerakhir,
              )}
            />
            <DetailItem
              label="Rencana Peserta / Terdaftar"
              value={`${selectedClass.jumlahPesertaRencana} rencana · ${selectedClass.peserta.length} peserta diinput`}
            />
            <Box gridColumn={{ md: "span 2" }}>
              <DetailItem
                label="Alamat Penyelenggaraan"
                value={selectedClass.alamatPenyelenggaraan}
              />
            </Box>
          </SimpleGrid>

          <Separator my="4" />

          <Stack gap="2">
            <HStack justify="space-between" flexWrap="wrap" gap="2">
              <Text fontSize="xs" fontWeight="bold" color="gray.600" textTransform="uppercase">
                Surat Pemberitahuan Pelaksanaan Diklat
              </Text>
              <Button
                size="xs"
                colorPalette="blue"
                variant="outline"
                onClick={() =>
                  setPreviewFile({
                    file: selectedClass.suratPemberitahuan.file,
                    title: `Surat Pemberitahuan — ${selectedClass.suratPemberitahuan.nomorSurat}`,
                  })
                }
              >
                <Icon>
                  <LuEye />
                </Icon>
                Preview PDF Surat
              </Button>
            </HStack>
            <Box overflowX="auto" borderWidth="1px" borderColor="gray.200" rounded="xl">
              <Table.Root size="sm">
                <Table.Header bg="gray.50">
                  <Table.Row>
                    <Table.ColumnHeader>Nomor</Table.ColumnHeader>
                    <Table.ColumnHeader>Tanggal</Table.ColumnHeader>
                    <Table.ColumnHeader>Perihal</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  <Table.Row>
                    <Table.Cell fontWeight="semibold">
                      {selectedClass.suratPemberitahuan.nomorSurat}
                    </Table.Cell>
                    <Table.Cell>
                      {formatDateId(selectedClass.suratPemberitahuan.tanggalSurat)}
                    </Table.Cell>
                    <Table.Cell>{selectedClass.suratPemberitahuan.perihal}</Table.Cell>
                  </Table.Row>
                </Table.Body>
              </Table.Root>
            </Box>
          </Stack>
        </SectionCard>

        <SectionCard
          icon={<LuUsers />}
          title={`Daftar Peserta (${selectedClass.peserta.length})`}
          subtitle="Klik NIK untuk melihat biodata lengkap dan riwayat peserta."
        >
          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader>No.</Table.ColumnHeader>
                  <Table.ColumnHeader>No. Permohonan</Table.ColumnHeader>
                  <Table.ColumnHeader>NIK</Table.ColumnHeader>
                  <Table.ColumnHeader>Atas Nama</Table.ColumnHeader>
                  <Table.ColumnHeader>TTL</Table.ColumnHeader>
                  <Table.ColumnHeader>Pendidikan</Table.ColumnHeader>
                  {PARTICIPANT_BERKAS_LIST.map((b) => (
                    <Table.ColumnHeader key={b.code} textAlign="center">
                      {b.code}
                    </Table.ColumnHeader>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {selectedClass.peserta.map((p, idx) => (
                  <Table.Row key={p.id}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell fontSize="xs" fontFamily="mono">
                      {p.nomorPermohonan}
                    </Table.Cell>
                    <Table.Cell>
                      <Button
                        variant="plain"
                        size="xs"
                        color="blue.600"
                        fontWeight="semibold"
                        p="0"
                        h="auto"
                        textDecoration="underline"
                        onClick={() =>
                          navigate(`/lemdik/personel/${p.nik}`, {
                            state: {
                              backTo: `${location.pathname}${location.search}`,
                              backLabel: "Kembali ke Detail Kelas",
                              breadcrumbLabel: `Detail Kelas · ${selectedClass.namaAngkatan}`,
                              participantSnapshot: p,
                            },
                          })
                        }
                      >
                        {p.nik}
                      </Button>
                    </Table.Cell>
                    <Table.Cell fontWeight="medium">{p.namaLengkap}</Table.Cell>
                    <Table.Cell fontSize="xs">
                      {p.tempatLahir}, {formatDateId(p.tanggalLahir)}
                    </Table.Cell>
                    <Table.Cell fontSize="xs">{p.pendidikanTerakhir}</Table.Cell>
                    {PARTICIPANT_BERKAS_LIST.map((req) => {
                      const doc = p.berkas[req.code]
                      return (
                        <Table.Cell key={req.code} textAlign="center">
                          {doc ? (
                            <Tooltip content={`Lihat ${req.code}`}>
                              <Button
                                size="2xs"
                                variant="ghost"
                                color="blue.600"
                                onClick={() =>
                                  setPreviewFile({
                                    file: doc,
                                    title: `${req.code} — ${p.namaLengkap}`,
                                  })
                                }
                                aria-label={`Lihat ${req.code} ${p.namaLengkap}`}
                              >
                                <Icon>
                                  <LuEye />
                                </Icon>
                              </Button>
                            </Tooltip>
                          ) : (
                            <Tooltip content="Berkas tidak tersedia">
                              <Box color="red.500" display="inline-flex">
                                <Icon fontSize="sm">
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
        </SectionCard>

        <FilePreviewModal
          file={previewFile?.file ?? null}
          title={previewFile?.title}
          onClose={() => setPreviewFile(null)}
        />
      </Stack>
    )
  }

  // === RENDER ADD / EDIT FORM VIEW ===
  if (mode === "form") {
    if (draftPreviewParticipant) {
      return (
        <PersonelDetailView
          participant={draftPreviewParticipant}
          lemdikNames={lemdik ? [lemdik.nama] : []}
          breadcrumbParentLabel={
            form.id ? "Edit Pengajuan Diklat" : "Tambah Pengajuan Diklat"
          }
          backLabel="Kembali ke Form Kelas"
          onBack={() => setDraftPreviewParticipant(null)}
        />
      )
    }

    return (
      <Stack gap="6">
        <HStack justify="space-between" flexWrap="wrap" gap="3">
          <Stack gap="0.5">
            <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
              {form.id
                ? "Edit & Ajukan Ulang Penyelenggaraan Diklat"
                : "Tambah Pengajuan Penyelenggaraan Diklat"}
            </Heading>
            <Text fontSize="sm" color="gray.500">
              Lengkapi Data Kelas beserta Daftar Peserta dan Berkas Persyaratan.
            </Text>
          </Stack>
          <Button variant="outline" size="sm" onClick={closeDetailOrForm}>
            <Icon>
              <LuChevronLeft />
            </Icon>
            Kembali ke Daftar
          </Button>
        </HStack>

        {form.previousNote && (
          <Box
            bg="red.50"
            borderWidth="1px"
            borderColor="red.300"
            rounded="2xl"
            p="4"
          >
            <HStack align="start" gap="3">
              <Icon fontSize="xl" color="red.600" mt="0.5">
                <LuTriangleAlert />
              </Icon>
              <Stack gap="0.5">
                <Text fontSize="sm" fontWeight="bold" color="red.800">
                  Catatan Pengembalian dari Inspektor Direktorat:
                </Text>
                <Text fontSize="sm" color="red.900">
                  {form.previousNote}
                </Text>
              </Stack>
            </HStack>
          </Box>
        )}

        {/* Bagian 1: Data Kelas */}
        <SectionCard
          icon={<LuGraduationCap />}
          title="Bagian 1 — Data Kelas & Surat Pemberitahuan"
          subtitle="Program diklat difilter otomatis berdasarkan kewenangan resmi lembaga Anda."
        >
          <Stack gap="5">
            <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="4">
              <Field
                label="Nama Angkatan / Batch"
                required
                errorText={formErrors.namaAngkatan}
                invalid={!!formErrors.namaAngkatan}
              >
                <Input
                  placeholder="Contoh: Batch 139 / Angkatan XII 2026"
                  value={form.namaAngkatan}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, namaAngkatan: e.target.value }))
                    setFormErrors((prev) => ({ ...prev, namaAngkatan: "" }))
                  }}
                />
              </Field>

              <Field
                label="Program Diklat (Sesuai Kewenangan Lemdik)"
                required
                helperText={`Kewenangan aktif: ${allowedPrograms.join(", ")}`}
                errorText={formErrors.programDiklat}
                invalid={!!formErrors.programDiklat}
              >
                <NativeSelectRoot>
                  <NativeSelectField
                    value={form.programDiklat}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, programDiklat: e.target.value }))
                      setFormErrors((prev) => ({ ...prev, programDiklat: "" }))
                    }}
                    items={allowedPrograms}
                  />
                </NativeSelectRoot>
              </Field>
            </Grid>

            <Field
              label="Alamat Penyelenggaraan Kelas"
              required
              errorText={formErrors.alamatPenyelenggaraan}
              invalid={!!formErrors.alamatPenyelenggaraan}
            >
              <Textarea
                rows={2}
                placeholder="Lokasi gedung/ruang pelaksanaan diklat"
                value={form.alamatPenyelenggaraan}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    alamatPenyelenggaraan: e.target.value,
                  }))
                  setFormErrors((prev) => ({ ...prev, alamatPenyelenggaraan: "" }))
                }}
              />
            </Field>

            <Grid templateColumns={{ base: "1fr", md: "1fr 1fr 1fr" }} gap="4">
              <Field
                label="Rencana Jumlah Peserta"
                required
                errorText={formErrors.jumlahPesertaRencana}
                invalid={!!formErrors.jumlahPesertaRencana}
              >
                <Input
                  type="number"
                  min={1}
                  value={form.jumlahPesertaRencana}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      jumlahPesertaRencana: e.target.value,
                    }))
                    setFormErrors((prev) => ({ ...prev, jumlahPesertaRencana: "" }))
                  }}
                />
              </Field>
              <Field
                label="Tanggal Mulai Kelas"
                required
                errorText={formErrors.tanggalMulai}
                invalid={!!formErrors.tanggalMulai}
              >
                <Input
                  type="date"
                  value={form.tanggalMulai}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, tanggalMulai: e.target.value }))
                    setFormErrors((prev) => ({ ...prev, tanggalMulai: "" }))
                  }}
                />
              </Field>
              <Field
                label="Tanggal Berakhir Kelas"
                required
                errorText={formErrors.tanggalBerakhir}
                invalid={!!formErrors.tanggalBerakhir}
              >
                <Input
                  type="date"
                  min={form.tanggalMulai || undefined}
                  value={form.tanggalBerakhir}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, tanggalBerakhir: e.target.value }))
                    setFormErrors((prev) => ({ ...prev, tanggalBerakhir: "" }))
                  }}
                />
              </Field>
            </Grid>

            <Separator />

            <Stack gap="4">
              <Heading fontSize="sm" color="gray.700" textTransform="uppercase">
                Surat Pemberitahuan Pelaksanaan Diklat
              </Heading>

              <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="4">
                <Field
                  label="Nomor Surat"
                  required
                  errorText={formErrors.nomorSurat}
                  invalid={!!formErrors.nomorSurat}
                >
                  <Input
                    placeholder="Contoh: 090/LGTC-AVSEC/XI/2026"
                    value={form.nomorSurat}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, nomorSurat: e.target.value }))
                      setFormErrors((prev) => ({ ...prev, nomorSurat: "" }))
                    }}
                  />
                </Field>
                <Field
                  label="Tanggal Surat"
                  required
                  errorText={formErrors.tanggalSurat}
                  invalid={!!formErrors.tanggalSurat}
                >
                  <Input
                    type="date"
                    value={form.tanggalSurat}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, tanggalSurat: e.target.value }))
                      setFormErrors((prev) => ({ ...prev, tanggalSurat: "" }))
                    }}
                  />
                </Field>
              </Grid>

              <Field
                label="Perihal Surat"
                required
                errorText={formErrors.perihal}
                invalid={!!formErrors.perihal}
              >
                <Input
                  placeholder="Contoh: Pemberitahuan Pelaksanaan Diklat Basic AVSEC Batch 139"
                  value={form.perihal}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, perihal: e.target.value }))
                    setFormErrors((prev) => ({ ...prev, perihal: "" }))
                  }}
                />
              </Field>

              <FileUploadField
                label="Upload Surat Pemberitahuan Pelaksanaan Diklat (PDF)"
                required
                kind="pdf"
                value={form.suratFile}
                onChange={(meta) => {
                  setForm((prev) => ({ ...prev, suratFile: meta }))
                  setFormErrors((prev) => ({ ...prev, suratFile: "" }))
                }}
                errorText={formErrors.suratFile}
              />
            </Stack>
          </Stack>
        </SectionCard>

        {/* Bagian 2: Daftar Peserta */}
        <SectionCard
          icon={<LuUsers />}
          title={`Bagian 2 — Daftar Peserta Diklat (${form.peserta.length})`}
          subtitle="Primary Key peserta menggunakan NIK KTP 16 digit (unik dalam 1 kelas)."
          action={
            <Button
              size="sm"
              colorPalette="blue"
              onClick={() => {
                setEditingParticipant(null)
                setParticipantModalOpen(true)
              }}
            >
              <Icon>
                <LuPlus />
              </Icon>
              Tambah Peserta
            </Button>
          }
        >
          <Stack gap="4">
            {formErrors.peserta && (
              <Box bg="red.50" borderWidth="1px" borderColor="red.200" rounded="xl" p="3">
                <Text fontSize="xs" color="red.600" fontWeight="semibold">
                  {formErrors.peserta}
                </Text>
              </Box>
            )}

            {form.peserta.length === 0 ? (
              <Box
                bg="gray.50"
                borderWidth="1px"
                borderStyle="dashed"
                borderColor="gray.300"
                rounded="xl"
                p="8"
                textAlign="center"
              >
                <Stack align="center" gap="2">
                  <Text fontSize="sm" color="gray.600" fontWeight="medium">
                    Belum ada peserta ditambahkan ke kelas ini.
                  </Text>
                  <Button
                    size="sm"
                    variant="outline"
                    colorPalette="blue"
                    onClick={() => {
                      setEditingParticipant(null)
                      setParticipantModalOpen(true)
                    }}
                  >
                    <Icon>
                      <LuPlus />
                    </Icon>
                    Tambah Peserta Pertama
                  </Button>
                </Stack>
              </Box>
            ) : (
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader>No.</Table.ColumnHeader>
                      <Table.ColumnHeader>NIK</Table.ColumnHeader>
                      <Table.ColumnHeader>Nama Lengkap</Table.ColumnHeader>
                      <Table.ColumnHeader>TTL</Table.ColumnHeader>
                      <Table.ColumnHeader>Pendidikan</Table.ColumnHeader>
                      <Table.ColumnHeader>Kelengkapan Berkas</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {form.peserta.map((p, idx) => {
                      const uploadedCount = PARTICIPANT_BERKAS_LIST.filter(
                        (b) => !!p.berkas[b.code],
                      ).length
                      const mandatoryMissing = PARTICIPANT_BERKAS_LIST.filter(
                        (b) => b.required && !p.berkas[b.code],
                      ).length
                      return (
                        <Table.Row key={p.id}>
                          <Table.Cell>{idx + 1}</Table.Cell>
                          <Table.Cell fontFamily="mono" fontSize="xs" fontWeight="semibold">
                            {p.nik}
                          </Table.Cell>
                          <Table.Cell fontWeight="medium">{p.namaLengkap}</Table.Cell>
                          <Table.Cell fontSize="xs">
                            {p.tempatLahir}, {formatDateId(p.tanggalLahir)}
                          </Table.Cell>
                          <Table.Cell fontSize="xs">{p.pendidikanTerakhir}</Table.Cell>
                          <Table.Cell>
                            <Badge
                              colorPalette={mandatoryMissing === 0 ? "green" : "red"}
                              variant="subtle"
                              borderRadius="full"
                            >
                              {uploadedCount}/{PARTICIPANT_BERKAS_LIST.length} berkas
                            </Badge>
                          </Table.Cell>
                          <Table.Cell textAlign="right">
                            <HStack gap="1" justify="flex-end">
                              <Button
                                size="xs"
                                variant="ghost"
                                colorPalette="blue"
                                onClick={() => setDraftPreviewParticipant(p)}
                                aria-label={`Lihat detail ${p.namaLengkap}`}
                              >
                                <Icon>
                                  <LuEye />
                                </Icon>
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                colorPalette="orange"
                                onClick={() => {
                                  setEditingParticipant(p)
                                  setParticipantModalOpen(true)
                                }}
                                aria-label={`Edit peserta ${p.namaLengkap}`}
                              >
                                <Icon>
                                  <LuPencil />
                                </Icon>
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                colorPalette="red"
                                onClick={() => setDeleteTargetParticipant(p)}
                                aria-label={`Hapus peserta ${p.namaLengkap}`}
                              >
                                <Icon>
                                  <LuTrash2 />
                                </Icon>
                              </Button>
                            </HStack>
                          </Table.Cell>
                        </Table.Row>
                      )
                    })}
                  </Table.Body>
                </Table.Root>
              </Box>
            )}
          </Stack>
        </SectionCard>

        {/* Footer Submit */}
        <HStack justify="flex-end" gap="3">
          <Button variant="outline" size="lg" onClick={closeDetailOrForm}>
            Batal
          </Button>
          <Button colorPalette="orange" size="lg" onClick={handleSubmitClass}>
            <Icon>
              <LuSend />
            </Icon>
            {form.id ? "Simpan & Ajukan Ulang ke Direktorat" : "Ajukan Penyelenggaraan Diklat"}
          </Button>
        </HStack>

        <ParticipantFormModal
          open={participantModalOpen}
          initialData={editingParticipant}
          existingNiks={form.peserta.map((p) => p.nik)}
          onSave={handleSaveParticipant}
          onClose={() => setParticipantModalOpen(false)}
        />

        <ConfirmDialog
          open={!!deleteTargetParticipant}
          title="Hapus Peserta dari Kelas?"
          description={`Peserta "${deleteTargetParticipant?.namaLengkap}" (NIK ${deleteTargetParticipant?.nik}) akan dihapus dari daftar peserta kelas ini.`}
          confirmLabel="Hapus Peserta"
          onConfirm={handleConfirmDeleteParticipant}
          onClose={() => setDeleteTargetParticipant(null)}
        />
      </Stack>
    )
  }

  // === RENDER LIST VIEW ===
  return (
    <Stack gap="6">
      <Flex justify="space-between" align={{ base: "start", sm: "center" }} flexWrap="wrap" gap="3">
        <Stack gap="1">
          <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
            Penyelenggaraan Diklat
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Kelola pengajuan kelas diklat milik <b>{lemdik?.nama}</b>.
          </Text>
        </Stack>
        <Button colorPalette="blue" size="md" onClick={openCreateForm}>
          <Icon>
            <LuPlus />
          </Icon>
          Tambah Diklat
        </Button>
      </Flex>

      {/* Stat Cards */}
      <SimpleGrid columns={{ base: 2, lg: 4 }} gap="4">
        <StatCard label="Total Kelas" value={stats.total} icon={LuGraduationCap} bg="blue.50" color="blue.600" />
        <StatCard label="Menunggu Verifikasi" value={stats.pengajuan} icon={LuClock} bg="orange.50" color="orange.600" />
        <StatCard label="Terverifikasi / Selesai" value={stats.terverifikasi} icon={LuCircleCheck} bg="green.50" color="green.600" />
        <StatCard label="Dikembalikan" value={stats.dikembalikan} icon={LuTriangleAlert} bg="red.50" color="red.600" />
      </SimpleGrid>

      {/* Filters & Table */}
      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        <Stack gap="4">
          <Flex gap="3" flexDir={{ base: "column", md: "row" }}>
            <Box pos="relative" flex="1">
              <Box pos="absolute" left="3" top="50%" transform="translateY(-50%)" color="gray.400" zIndex="1">
                <Icon fontSize="sm">
                  <LuSearch />
                </Icon>
              </Box>
              <Input
                pl="9"
                placeholder="Cari Nama Angkatan / Batch, Program Diklat, atau Nomor Surat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Box>
            <Box w={{ base: "full", md: "220px" }}>
              <NativeSelectRoot>
                <NativeSelectField
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  items={[
                    { value: "all", label: "Semua Status" },
                    { value: "menunggu_verifikasi", label: "Pengajuan" },
                    { value: "terverifikasi", label: "Terverifikasi" },
                    { value: "dikembalikan", label: "Dikembalikan" },
                    { value: "selesai", label: "Selesai" },
                  ]}
                />
              </NativeSelectRoot>
            </Box>
          </Flex>

          {filteredClasses.length === 0 ? (
            <Box py="12" textAlign="center" color="gray.500">
              <Text fontSize="sm">Tidak ada data penyelenggaraan diklat yang cocok.</Text>
            </Box>
          ) : (
            <>
              {/* Desktop Table */}
              <Box display={{ base: "none", lg: "block" }} overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                      <Table.ColumnHeader>Nama Angkatan / Batch</Table.ColumnHeader>
                      <Table.ColumnHeader>Program Diklat</Table.ColumnHeader>
                      <Table.ColumnHeader>Jadwal Pelaksanaan</Table.ColumnHeader>
                      <Table.ColumnHeader>Peserta</Table.ColumnHeader>
                      <Table.ColumnHeader>Status</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {filteredClasses.map((item, idx) => (
                      <Table.Row key={item.id}>
                        <Table.Cell>{idx + 1}</Table.Cell>
                        <Table.Cell>
                          <Stack gap="0.5">
                            <Text fontWeight="semibold" color="gray.900">
                              {item.namaAngkatan}
                            </Text>
                            <Text fontSize="xs" color="gray.500">
                              Surat: {item.suratPemberitahuan.nomorSurat}
                            </Text>
                            {item.status === "dikembalikan" && item.verifikasi?.catatan && (
                              <Box
                                mt="1"
                                bg="red.50"
                                borderWidth="1px"
                                borderColor="red.200"
                                rounded="md"
                                px="2.5"
                                py="1.5"
                              >
                                <Text fontSize="xs" color="red.700">
                                  <b>Catatan Inspektor:</b> {item.verifikasi.catatan}
                                </Text>
                              </Box>
                            )}
                          </Stack>
                        </Table.Cell>
                        <Table.Cell>
                          <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                            {item.programDiklat}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell fontSize="xs" whiteSpace="nowrap">
                          {formatDateRangeId(item.tanggalMulai, item.tanggalBerakhir)}
                        </Table.Cell>
                        <Table.Cell fontSize="xs">
                          <b>{item.peserta.length}</b> / {item.jumlahPesertaRencana} org
                        </Table.Cell>
                        <Table.Cell>
                          <StatusBadge variant="diklat" status={item.status} />
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <HStack gap="1.5" justify="flex-end">
                            <Button
                              size="xs"
                              variant="outline"
                              colorPalette="blue"
                              onClick={() => openDetail(item)}
                            >
                              Detail
                            </Button>
                            {(item.status === "dikembalikan" ||
                              item.status === "menunggu_verifikasi") && (
                              <Button
                                size="xs"
                                colorPalette="orange"
                                onClick={() => openEditForm(item)}
                              >
                                {item.status === "dikembalikan" ? "Perbaiki" : "Edit"}
                              </Button>
                            )}
                            {item.status !== "terverifikasi" && item.status !== "selesai" && (
                              <Button
                                size="xs"
                                variant="ghost"
                                colorPalette="red"
                                onClick={() => setDeleteTargetClass(item)}
                                aria-label={`Hapus kelas ${item.namaAngkatan}`}
                              >
                                <Icon>
                                  <LuTrash2 />
                                </Icon>
                              </Button>
                            )}
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Box>

              {/* Mobile Cards */}
              <Stack gap="3" display={{ base: "flex", lg: "none" }}>
                {filteredClasses.map((item) => (
                  <Box
                    key={item.id}
                    borderWidth="1px"
                    borderColor="gray.200"
                    rounded="xl"
                    p="4"
                    bg="gray.50/50"
                  >
                    <Stack gap="2.5">
                      <HStack justify="space-between" align="start">
                        <Stack gap="0.5">
                          <Text fontWeight="bold" fontSize="sm" color="gray.900">
                            {item.namaAngkatan}
                          </Text>
                          <Badge colorPalette="blue" variant="subtle" w="fit-content" borderRadius="full">
                            {item.programDiklat}
                          </Badge>
                        </Stack>
                        <StatusBadge variant="diklat" status={item.status} />
                      </HStack>
                      <Text fontSize="xs" color="gray.600">
                        Jadwal: {formatDateRangeId(item.tanggalMulai, item.tanggalBerakhir)} ·{" "}
                        <b>{item.peserta.length}</b> peserta
                      </Text>
                      {item.status === "dikembalikan" && item.verifikasi?.catatan && (
                        <Box bg="red.50" borderWidth="1px" borderColor="red.200" rounded="lg" p="2.5">
                          <Text fontSize="xs" color="red.700">
                            <b>Catatan Inspektor:</b> {item.verifikasi.catatan}
                          </Text>
                        </Box>
                      )}
                      <HStack gap="2" pt="1">
                        <Button size="xs" variant="outline" colorPalette="blue" flex="1" onClick={() => openDetail(item)}>
                          Detail
                        </Button>
                        {(item.status === "dikembalikan" || item.status === "menunggu_verifikasi") && (
                          <Button size="xs" colorPalette="orange" flex="1" onClick={() => openEditForm(item)}>
                            {item.status === "dikembalikan" ? "Edit & Ajukan Ulang" : "Edit"}
                          </Button>
                        )}
                      </HStack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </>
          )}
        </Stack>
      </Box>

      <ConfirmDialog
        open={!!deleteTargetClass}
        title="Hapus Pengajuan Diklat?"
        description={`Pengajuan kelas "${deleteTargetClass?.namaAngkatan}" (${deleteTargetClass?.programDiklat}) akan dihapus secara permanen.`}
        confirmLabel="Hapus Kelas"
        onConfirm={handleConfirmDeleteClass}
        onClose={() => setDeleteTargetClass(null)}
      />
    </Stack>
  )
}

function StatCard({
  label,
  value,
  icon: IconComp,
  bg,
  color,
}: {
  label: string
  value: number
  icon: React.ElementType
  bg: string
  color: string
}) {
  return (
    <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
      <HStack justify="space-between" align="start">
        <Stack gap="0.5">
          <Text fontSize="xs" color="gray.500" fontWeight="medium">
            {label}
          </Text>
          <Text fontSize="2xl" fontWeight="black" color="gray.900">
            {value}
          </Text>
        </Stack>
        <Box w="10" h="10" bg={bg} rounded="xl" display="flex" alignItems="center" justifyContent="center">
          <Icon color={color} fontSize="lg">
            <IconComp />
          </Icon>
        </Box>
      </HStack>
    </Box>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="0.5">
      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="medium" color="gray.900">
        {value}
      </Text>
    </Stack>
  )
}
