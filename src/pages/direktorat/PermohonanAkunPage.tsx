import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  Separator,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { useMemo, useState } from "react"
import {
  LuArrowLeft,
  LuBuilding2,
  LuCheck,
  LuCheckCheck,
  LuClock,
  LuCopy,
  LuEye,
  LuFileText,
  LuKeyRound,
  LuMail,
  LuMapPin,
  LuPhone,
  LuSearch,
  LuShieldAlert,
  LuShieldCheck,
  LuX,
} from "react-icons/lu"

import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Field } from "@/components/ui/field"
import { toaster } from "@/components/ui/toaster"
import { getCurrentUser } from "@/services/authService"
import {
  listLemdikRegistrations,
  reviewLemdikRegistration,
} from "@/services/lemdikService"
import type {
  StoredAccount,
  StoredFileMeta,
} from "@/types/domain"
import {
  addYearsToIsoDate,
  CERTIFICATE_VALIDITY_YEARS,
  formatDateTimeId,
  formatYearNow,
} from "@/utils/format"

export default function PermohonanAkunPage() {
  const currentUser = getCurrentUser()
  const [dataVersion, setDataVersion] = useState(0)

  const registrations = useMemo(() => {
    // dataVersion dependency triggers refetch
    void dataVersion
    return listLemdikRegistrations()
  }, [dataVersion])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>("semua")
  const [searchQuery, setSearchQuery] = useState("")

  const [previewPdf, setPreviewPdf] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  // Dialog State
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [approvalCatatan, setApprovalCatatan] = useState("")
  const [rejectionCatatan, setRejectionCatatan] = useState("")
  const [rejectionError, setRejectionError] = useState("")
  const [processing, setProcessing] = useState(false)

  // Result Banner State (just approved account)
  const [issuedResult, setIssuedResult] = useState<{
    lemdikName: string
    account: StoredAccount
  } | null>(null)
  const [copiedPass, setCopiedPass] = useState(false)

  const selectedReg = useMemo(
    () => registrations.find((r) => r.id === selectedId) || null,
    [registrations, selectedId],
  )

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((r) => {
      if (statusFilter !== "semua" && r.status !== statusFilter) {
        return false
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const matchesName = r.namaLemdik.toLowerCase().includes(q)
        const matchesNib = r.nib.toLowerCase().includes(q)
        const matchesEmail = r.email.toLowerCase().includes(q)
        if (!matchesName && !matchesNib && !matchesEmail) return false
      }
      return true
    })
  }, [registrations, statusFilter, searchQuery])

  const countPending = useMemo(
    () => registrations.filter((r) => r.status === "menunggu_verifikasi").length,
    [registrations],
  )
  const countApproved = useMemo(
    () => registrations.filter((r) => r.status === "disetujui").length,
    [registrations],
  )
  const countRejected = useMemo(
    () => registrations.filter((r) => r.status === "ditolak").length,
    [registrations],
  )

  const handleApprove = () => {
    if (!selectedReg || !currentUser) return
    setProcessing(true)

    try {
      const currentYear = formatYearNow()
      const res = reviewLemdikRegistration(currentUser, {
        registrationId: selectedReg.id,
        decision: "disetujui",
        catatan: approvalCatatan.trim() || "Persyaratan administrasi lengkap dan disetujui.",
        nomorSertifikatLemdik: `SK-LEMDIK/DKP/${String(registrations.length + 1).padStart(3, "0")}/${currentYear}`,
        berlakuHingga: addYearsToIsoDate(new Date().toISOString(), CERTIFICATE_VALIDITY_YEARS),
      })

      toaster.create({
        title: "Permohonan Berhasil Disetujui",
        description: `Akun login diterbitkan untuk ${selectedReg.namaLemdik}.`,
        type: "success",
      })

      if (res.issuedAccount) {
        setIssuedResult({
          lemdikName: selectedReg.namaLemdik,
          account: res.issuedAccount,
        })
      }

      setApproveDialogOpen(false)
      setApprovalCatatan("")
      setDataVersion((v) => v + 1)
    } catch (err) {
      toaster.create({
        title: "Gagal Menyetujui Permohonan",
        description: err instanceof Error ? err.message : "Terjadi kesalahan sistem.",
        type: "error",
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = () => {
    if (!selectedReg || !currentUser) return
    if (!rejectionCatatan.trim()) {
      setRejectionError("Catatan alasan penolakan wajib diisi.")
      return
    }

    setProcessing(true)
    setRejectionError("")

    try {
      reviewLemdikRegistration(currentUser, {
        registrationId: selectedReg.id,
        decision: "ditolak",
        catatan: rejectionCatatan.trim(),
      })

      toaster.create({
        title: "Permohonan Ditolak",
        description: `Status permohonan ${selectedReg.namaLemdik} telah diperbarui.`,
        type: "info",
      })

      setRejectDialogOpen(false)
      setRejectionCatatan("")
      setDataVersion((v) => v + 1)
    } catch (err) {
      toaster.create({
        title: "Gagal Menolak Permohonan",
        description: err instanceof Error ? err.message : "Terjadi kesalahan sistem.",
        type: "error",
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleCopyPassword = (text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedPass(true)
    setTimeout(() => setCopiedPass(false), 2000)
    toaster.create({
      title: "Password Disalin",
      description: "Password default disalin ke clipboard.",
      type: "info",
    })
  }

  // --- DETAIL VIEW ---
  if (selectedReg) {
    const isPending = selectedReg.status === "menunggu_verifikasi"
    const isApproved = selectedReg.status === "disetujui"
    const isRejected = selectedReg.status === "ditolak"

    return (
      <Stack gap="6">
        {/* Header with Back button */}
        <HStack justify="space-between" align="center" flexWrap="wrap" gap="3">
          <HStack gap="3">
            <IconButton
              aria-label="Kembali ke daftar"
              variant="outline"
              size="sm"
              onClick={() => setSelectedId(null)}
            >
              <LuArrowLeft />
            </IconButton>
            <Stack gap="0">
              <HStack gap="2.5" align="center">
                <Heading fontSize="xl" fontWeight="bold" color="gray.900">
                  {selectedReg.namaLemdik}
                </Heading>
                <StatusBadge variant="lemdik" status={selectedReg.status} />
              </HStack>
              <Text fontSize="xs" color="gray.500">
                NIB: {selectedReg.nib} · Diajukan pada {formatDateTimeId(selectedReg.submittedAt)}
              </Text>
            </Stack>
          </HStack>

          <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
            Tutup Detail
          </Button>
        </HStack>

        {/* Issued Account Notification Card if newly approved */}
        {issuedResult && (
          <Box
            p="5"
            bg="green.50"
            borderWidth="1px"
            borderColor="green.200"
            rounded="2xl"
          >
            <HStack align="start" gap="3.5">
              <Box
                w="10"
                h="10"
                bg="green.100"
                rounded="xl"
                display="flex"
                alignItems="center"
                justifyContent="center"
                color="green.700"
                flexShrink={0}
              >
                <LuKeyRound fontSize="1.25rem" />
              </Box>
              <Stack gap="2" flex="1">
                <Stack gap="0.5">
                  <Text fontSize="sm" fontWeight="bold" color="green.900">
                    Akun Login Berhasil Diterbitkan!
                  </Text>
                  <Text fontSize="xs" color="green.800">
                    Lembaga Diklat <b>{issuedResult.lemdikName}</b> telah aktif dan siap login
                    menggunakan kredensial berikut:
                  </Text>
                </Stack>

                <HStack
                  gap="4"
                  bg="white"
                  p="3"
                  rounded="lg"
                  borderWidth="1px"
                  borderColor="green.200"
                  flexWrap="wrap"
                >
                  <Stack gap="0">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      EMAIL LOGIN
                    </Text>
                    <Text fontSize="xs" fontWeight="semibold" color="gray.800">
                      {issuedResult.account.email}
                    </Text>
                  </Stack>

                  <Separator orientation="vertical" h="8" />

                  <Stack gap="0">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      PASSWORD DEFAULT
                    </Text>
                    <HStack gap="2">
                      <Text fontSize="xs" fontWeight="mono" color="gray.900">
                        {issuedResult.account.password}
                      </Text>
                      <IconButton
                        aria-label="Salin password"
                        size="2xs"
                        variant="ghost"
                        onClick={() => handleCopyPassword(issuedResult.account.password)}
                      >
                        {copiedPass ? <LuCheckCheck /> : <LuCopy />}
                      </IconButton>
                    </HStack>
                  </Stack>

                  <Separator orientation="vertical" h="8" />

                  <Stack gap="0">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      STATUS AKUN
                    </Text>
                    <Badge colorPalette="green" size="xs">
                      Aktif (Wajib Ganti Password)
                    </Badge>
                  </Stack>
                </HStack>
              </Stack>
            </HStack>
          </Box>
        )}

        {/* 2-Column Content Layout */}
        <Grid templateColumns={{ base: "1fr", lg: "7fr 5fr" }} gap="6" alignItems="start">
          {/* Left Column: Data Permohonan & 3 Berkas Dokumen */}
          <Stack gap="6">
            {/* Profil Lembaga */}
            <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="6" shadow="xs">
              <Stack gap="4">
                <HStack gap="2">
                  <Icon color="blue.600">
                    <LuBuilding2 />
                  </Icon>
                  <Heading fontSize="sm" fontWeight="bold" color="gray.900">
                    Informasi Lembaga Diklat
                  </Heading>
                </HStack>

                <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                  <Stack gap="1">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      NAMA RESMI LEMBAGA
                    </Text>
                    <Text fontSize="xs" fontWeight="semibold" color="gray.800">
                      {selectedReg.namaLemdik}
                    </Text>
                  </Stack>

                  <Stack gap="1">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      NOMOR INDUK BERUSAHA (NIB)
                    </Text>
                    <Text fontSize="xs" fontWeight="mono" color="gray.800">
                      {selectedReg.nib}
                    </Text>
                  </Stack>

                  <Stack gap="1">
                    <HStack gap="1" color="gray.500">
                      <LuMail fontSize="0.75rem" />
                      <Text fontSize="2xs" fontWeight="bold">
                        EMAIL RESMI
                      </Text>
                    </HStack>
                    <Text fontSize="xs" fontWeight="semibold" color="blue.600">
                      {selectedReg.email}
                    </Text>
                  </Stack>

                  <Stack gap="1">
                    <HStack gap="1" color="gray.500">
                      <LuPhone fontSize="0.75rem" />
                      <Text fontSize="2xs" fontWeight="bold">
                        NO. HP / TELEPON
                      </Text>
                    </HStack>
                    <Text fontSize="xs" color="gray.800">
                      {selectedReg.noHp}
                    </Text>
                  </Stack>
                </Grid>

                <Stack gap="1">
                  <HStack gap="1" color="gray.500">
                    <LuMapPin fontSize="0.75rem" />
                    <Text fontSize="2xs" fontWeight="bold">
                      ALAMAT LENGKAP
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color="gray.700" lineHeight="tall">
                    {selectedReg.alamat}
                  </Text>
                </Stack>

                <Stack gap="2">
                  <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                    RUANG LINGKUP KEWENANGAN DIKLAT DIAJUKAN
                  </Text>
                  <HStack gap="2" flexWrap="wrap">
                    {selectedReg.kewenangan.map((k) => (
                      <Badge key={k} colorPalette="blue" variant="subtle" size="sm" borderRadius="full">
                        {k}
                      </Badge>
                    ))}
                  </HStack>
                </Stack>
              </Stack>
            </Box>

            {/* Dokumen Persyaratan (3 PDF) */}
            <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="6" shadow="xs">
              <Stack gap="4">
                <HStack gap="2">
                  <Icon color="blue.600">
                    <LuFileText />
                  </Icon>
                  <Heading fontSize="sm" fontWeight="bold" color="gray.900">
                    Dokumen Persyaratan Administrasi (3 Berkas PDF)
                  </Heading>
                </HStack>

                <Stack gap="3">
                  {/* Berkas 1: Sertifikat Lemdik */}
                  <Flex
                    justify="space-between"
                    align="center"
                    p="3"
                    bg="gray.50"
                    borderWidth="1px"
                    borderColor="gray.200"
                    rounded="xl"
                  >
                    <HStack gap="3">
                      <Box w="8" h="8" rounded="lg" bg="blue.100" color="blue.700" display="flex" alignItems="center" justifyContent="center">
                        <LuFileText fontSize="1rem" />
                      </Box>
                      <Stack gap="0">
                        <Text fontSize="xs" fontWeight="bold" color="gray.900">
                          Sertifikat Persetujuan Lembaga Diklat
                        </Text>
                        <Text fontSize="2xs" color="gray.500">
                          {selectedReg.sertifikatLemdikFile.name} · {(selectedReg.sertifikatLemdikFile.size / 1024).toFixed(0)} KB
                        </Text>
                      </Stack>
                    </HStack>
                    <Button
                      size="xs"
                      variant="outline"
                      colorPalette="blue"
                      onClick={() =>
                        setPreviewPdf({
                          file: selectedReg.sertifikatLemdikFile,
                          title: `Sertifikat Lembaga Diklat — ${selectedReg.namaLemdik}`,
                        })
                      }
                    >
                      <LuEye /> Pratinjau
                    </Button>
                  </Flex>

                  {/* Berkas 2: Surat Permohonan */}
                  <Flex
                    justify="space-between"
                    align="center"
                    p="3"
                    bg="gray.50"
                    borderWidth="1px"
                    borderColor="gray.200"
                    rounded="xl"
                  >
                    <HStack gap="3">
                      <Box w="8" h="8" rounded="lg" bg="orange.100" color="orange.700" display="flex" alignItems="center" justifyContent="center">
                        <LuFileText fontSize="1rem" />
                      </Box>
                      <Stack gap="0">
                        <Text fontSize="xs" fontWeight="bold" color="gray.900">
                          Surat Permohonan Akun Resmi
                        </Text>
                        <Text fontSize="2xs" color="gray.500">
                          {selectedReg.suratPermohonanFile.name} · {(selectedReg.suratPermohonanFile.size / 1024).toFixed(0)} KB
                        </Text>
                      </Stack>
                    </HStack>
                    <Button
                      size="xs"
                      variant="outline"
                      colorPalette="blue"
                      onClick={() =>
                        setPreviewPdf({
                          file: selectedReg.suratPermohonanFile,
                          title: `Surat Permohonan Akun — ${selectedReg.namaLemdik}`,
                        })
                      }
                    >
                      <LuEye /> Pratinjau
                    </Button>
                  </Flex>

                  {/* Berkas 3: Pakta Integritas */}
                  <Flex
                    justify="space-between"
                    align="center"
                    p="3"
                    bg="gray.50"
                    borderWidth="1px"
                    borderColor="gray.200"
                    rounded="xl"
                  >
                    <HStack gap="3">
                      <Box w="8" h="8" rounded="lg" bg="green.100" color="green.700" display="flex" alignItems="center" justifyContent="center">
                        <LuFileText fontSize="1rem" />
                      </Box>
                      <Stack gap="0">
                        <Text fontSize="xs" fontWeight="bold" color="gray.900">
                          Pakta Integritas Lembaga Diklat
                        </Text>
                        <Text fontSize="2xs" color="gray.500">
                          {selectedReg.paktaIntegritasFile.name} · {(selectedReg.paktaIntegritasFile.size / 1024).toFixed(0)} KB
                        </Text>
                      </Stack>
                    </HStack>
                    <Button
                      size="xs"
                      variant="outline"
                      colorPalette="blue"
                      onClick={() =>
                        setPreviewPdf({
                          file: selectedReg.paktaIntegritasFile,
                          title: `Pakta Integritas — ${selectedReg.namaLemdik}`,
                        })
                      }
                    >
                      <LuEye /> Pratinjau
                    </Button>
                  </Flex>
                </Stack>
              </Stack>
            </Box>
          </Stack>

          {/* Right Column: Verifikasi & Aksi Inspektor */}
          <Stack gap="6">
            <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="6" shadow="xs">
              <Stack gap="4">
                <HStack gap="2">
                  <Icon color="orange.600">
                    <LuShieldCheck />
                  </Icon>
                  <Heading fontSize="sm" fontWeight="bold" color="gray.900">
                    Pemeriksaan & Keputusan Inspektor
                  </Heading>
                </HStack>

                {/* Status Pending -> Tindakan Setuju / Tolak */}
                {isPending && (
                  <Stack gap="4">
                    <Box p="3.5" bg="blue.50" borderWidth="1px" borderColor="blue.200" rounded="xl">
                      <Text fontSize="xs" color="blue.800" lineHeight="tall">
                        Pastikan seluruh data permohonan dan 3 dokumen PDF telah diverifikasi
                        keabsahannya sebelum memberikan keputusan persetujuan.
                      </Text>
                    </Box>

                    <Stack gap="2.5">
                      <Button
                        colorPalette="blue"
                        size="md"
                        w="full"
                        onClick={() => {
                          setApprovalCatatan("Persyaratan administrasi lengkap dan disetujui.")
                          setApproveDialogOpen(true)
                        }}
                      >
                        <LuCheck /> Setujui Permohonan & Terbitkan Akun
                      </Button>

                      <Button
                        variant="outline"
                        colorPalette="red"
                        size="md"
                        w="full"
                        onClick={() => {
                          setRejectionCatatan("")
                          setRejectionError("")
                          setRejectDialogOpen(true)
                        }}
                      >
                        <LuX /> Tolak Permohonan
                      </Button>
                    </Stack>
                  </Stack>
                )}

                {/* Status Disetujui */}
                {isApproved && (
                  <Stack gap="3">
                    <Box p="4" bg="green.50" borderWidth="1px" borderColor="green.200" rounded="xl">
                      <Stack gap="1.5">
                        <HStack gap="2">
                          <Icon color="green.600">
                            <LuCheck />
                          </Icon>
                          <Text fontSize="xs" fontWeight="bold" color="green.900">
                            Permohonan Telah Disetujui
                          </Text>
                        </HStack>
                        <Text fontSize="xs" color="green.800">
                          Diverifikasi oleh: <b>{selectedReg.review?.verifikatorName || "Inspektor"}</b>
                        </Text>
                        <Text fontSize="2xs" color="green.700">
                          Waktu: {selectedReg.review ? formatDateTimeId(selectedReg.review.reviewedAt) : "-"}
                        </Text>
                        {selectedReg.review?.catatan && (
                          <Text fontSize="xs" color="green.800" fontStyle="italic" mt="1">
                            "{selectedReg.review.catatan}"
                          </Text>
                        )}
                      </Stack>
                    </Box>

                    <Box p="3" bg="gray.50" borderWidth="1px" borderColor="gray.200" rounded="xl">
                      <Stack gap="1" fontSize="xs">
                        <Text fontWeight="semibold" color="gray.800">
                          Akun Login Aktif:
                        </Text>
                        <Text color="gray.600">
                          Email: <b>{selectedReg.email}</b>
                        </Text>
                        <Text color="gray.600">
                          Password Awal: <code>lemdik123</code>
                        </Text>
                      </Stack>
                    </Box>
                  </Stack>
                )}

                {/* Status Ditolak */}
                {isRejected && (
                  <Box p="4" bg="red.50" borderWidth="1px" borderColor="red.200" rounded="xl">
                    <Stack gap="1.5">
                      <HStack gap="2">
                        <Icon color="red.600">
                          <LuShieldAlert />
                        </Icon>
                        <Text fontSize="xs" fontWeight="bold" color="red.900">
                          Permohonan Ditolak
                        </Text>
                      </HStack>
                      <Text fontSize="xs" color="red.800">
                        Diperiksa oleh: <b>{selectedReg.review?.verifikatorName || "Inspektor"}</b>
                      </Text>
                      <Text fontSize="2xs" color="red.700">
                        Waktu: {selectedReg.review ? formatDateTimeId(selectedReg.review.reviewedAt) : "-"}
                      </Text>
                      <Box mt="2" p="2.5" bg="white" rounded="lg" borderWidth="1px" borderColor="red.200">
                        <Text fontSize="2xs" color="red.800" fontWeight="bold">
                          ALASAN PENOLAKAN:
                        </Text>
                        <Text fontSize="xs" color="red.700" mt="0.5">
                          {selectedReg.review?.catatan || "-"}
                        </Text>
                      </Box>
                    </Stack>
                  </Box>
                )}
              </Stack>
            </Box>
          </Stack>
        </Grid>

        {/* Dialog Persetujuan */}
        <ConfirmDialog
          open={approveDialogOpen}
          title="Konfirmasi Persetujuan Permohonan Akun"
          description={`Anda akan menyetujui permohonan dari ${selectedReg.namaLemdik}. Lembaga ini akan resmi terdaftar sebagai Lembaga Diklat aktif dengan masa berlaku sertifikat 2 tahun, dan akun login akan otomatis diterbitkan dengan email ${selectedReg.email} dan password default lemdik123.`}
          confirmLabel="Setujui & Terbitkan Akun"
          colorPalette="blue"
          loading={processing}
          onConfirm={handleApprove}
          onClose={() => setApproveDialogOpen(false)}
        />

        {/* Dialog Penolakan */}
        <ConfirmDialog
          open={rejectDialogOpen}
          title="Tolak Permohonan Akun Lemdik"
          description={`Berikan alasan penolakan permohonan untuk ${selectedReg.namaLemdik}. Catatan ini akan ditampilkan kepada pemohon saat mencoba login.`}
          confirmLabel="Tolak Permohonan"
          colorPalette="red"
          loading={processing}
          onConfirm={handleReject}
          onClose={() => {
            setRejectDialogOpen(false)
            setRejectionError("")
          }}
        >
          <Stack gap="2" mt="3">
            <Field
              label="Alasan / Catatan Penolakan"
              required
              errorText={rejectionError}
              invalid={!!rejectionError}
            >
              <Textarea
                rows={3}
                placeholder="Contoh: Dokumen Pakta Integritas belum ditandatangani di atas meterai resmi."
                value={rejectionCatatan}
                onChange={(e) => {
                  setRejectionCatatan(e.target.value)
                  if (rejectionError) setRejectionError("")
                }}
              />
            </Field>
          </Stack>
        </ConfirmDialog>

        <FilePreviewModal
          file={previewPdf?.file ?? null}
          title={previewPdf?.title}
          onClose={() => setPreviewPdf(null)}
        />
      </Stack>
    )
  }

  // --- LIST VIEW ---
  return (
    <Stack gap="6">
      <Stack gap="1">
        <HStack gap="2.5" flexWrap="wrap">
          <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
            Permohonan Akun Lembaga Diklat
          </Heading>
          {countPending > 0 && (
            <Badge colorPalette="orange" variant="solid" borderRadius="full" px="3">
              {countPending} Menunggu Verifikasi
            </Badge>
          )}
        </HStack>
        <Text fontSize="sm" color="gray.500">
          Kelola permohonan pendaftaran lembaga diklat baru, verifikasi berkas persyaratan, dan terbitkan akun login resmi.
        </Text>
      </Stack>

      {/* Filter Tabs & Search Bar */}
      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="4" shadow="xs">
        <Stack gap="4">
          <Flex justify="space-between" align="center" flexWrap="wrap" gap="3">
            <Tabs.Root
              value={statusFilter}
              onValueChange={(e) => setStatusFilter(e.value)}
              variant="subtle"
            >
              <Tabs.List>
                <Tabs.Trigger value="semua">
                  Semua ({registrations.length})
                </Tabs.Trigger>
                <Tabs.Trigger value="menunggu_verifikasi">
                  Menunggu Verifikasi ({countPending})
                </Tabs.Trigger>
                <Tabs.Trigger value="disetujui">
                  Disetujui ({countApproved})
                </Tabs.Trigger>
                <Tabs.Trigger value="ditolak">
                  Ditolak ({countRejected})
                </Tabs.Trigger>
              </Tabs.List>
            </Tabs.Root>

            <HStack gap="2" w={{ base: "full", sm: "auto" }}>
              <Box pos="relative" w={{ base: "full", sm: "64" }}>
                <Box
                  pos="absolute"
                  left="3"
                  top="50%"
                  transform="translateY(-50%)"
                  color="gray.400"
                >
                  <LuSearch fontSize="0.875rem" />
                </Box>
                <Input
                  size="sm"
                  pl="9"
                  placeholder="Cari nama, NIB, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  borderRadius="lg"
                />
              </Box>
            </HStack>
          </Flex>
        </Stack>
      </Box>

      {/* Table List View */}
      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        <HStack justify="space-between" mb="4" flexWrap="wrap" gap="2">
          <HStack gap="2">
            <Icon color="blue.600">
              <LuClock />
            </Icon>
            <Heading fontSize="md" fontWeight="bold" color="gray.900">
              Daftar Permohonan ({filteredRegistrations.length})
            </Heading>
          </HStack>
        </HStack>

        {filteredRegistrations.length === 0 ? (
          <Box py="12" textAlign="center" color="gray.500">
            <Text fontSize="sm">Tidak ada permohonan akun yang sesuai dengan filter.</Text>
          </Box>
        ) : (
          <Box overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader>Lembaga Diklat & NIB</Table.ColumnHeader>
                  <Table.ColumnHeader>Kontak</Table.ColumnHeader>
                  <Table.ColumnHeader>Kewenangan</Table.ColumnHeader>
                  <Table.ColumnHeader>Tanggal Pengajuan</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filteredRegistrations.map((reg, idx) => (
                  <Table.Row key={reg.id}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell>
                      <Stack gap="0">
                        <Text fontWeight="bold" color="gray.900">
                          {reg.namaLemdik}
                        </Text>
                        <Text fontSize="xs" fontFamily="mono" color="gray.500">
                          NIB: {reg.nib}
                        </Text>
                        <Text fontSize="xs" color="gray.500" lineClamp={1}>
                          {reg.alamat}
                        </Text>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell fontSize="xs">
                      <Stack gap="0">
                        <Text fontWeight="medium" color="blue.600">
                          {reg.email}
                        </Text>
                        <Text color="gray.500">{reg.noHp}</Text>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell>
                      <HStack gap="1" flexWrap="wrap" maxW="200px">
                        {reg.kewenangan.map((k) => (
                          <Badge key={k} colorPalette="blue" variant="subtle" borderRadius="full" size="xs">
                            {k}
                          </Badge>
                        ))}
                      </HStack>
                    </Table.Cell>
                    <Table.Cell fontSize="xs" whiteSpace="nowrap">
                      {formatDateTimeId(reg.submittedAt)}
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge variant="lemdik" status={reg.status} />
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        size="xs"
                        variant="subtle"
                        colorPalette="blue"
                        onClick={() => setSelectedId(reg.id)}
                      >
                        <LuEye /> Periksa & Verifikasi
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
        )}
      </Box>

      <FilePreviewModal
        file={previewPdf?.file ?? null}
        title={previewPdf?.title}
        onClose={() => setPreviewPdf(null)}
      />
    </Stack>
  )
}
