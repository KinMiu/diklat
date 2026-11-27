import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react"
import { useState } from "react"
import {
  LuAward,
  LuBuilding2,
  LuChevronLeft,
  LuChevronRight,
  LuCircleCheck,
  LuFileCheck2,
  LuInfo,
  LuPlane,
} from "react-icons/lu"
import { useNavigate } from "react-router-dom"
import { FileUploadField } from "@/components/common/FileUploadField"
import { SectionCard } from "@/components/common/SectionCard"
import { StepIndicator } from "@/components/common/StepIndicator"
import { Checkbox } from "@/components/ui/checkbox"
import { Field } from "@/components/ui/field"
import { toaster } from "@/components/ui/toaster"
import { MASTER_KEWENANGAN, type Kewenangan } from "@/constants/kewenangan"
import { submitLemdikRegistration } from "@/services/lemdikService"
import type { StoredFileMeta } from "@/types/domain"
import { isValidEmail, isValidNib, isValidPhone } from "@/utils/validation"

const STEPS = [
  { title: "Data Lembaga Diklat" },
  { title: "Sertifikat & Kewenangan" },
  { title: "Berkas Permohonan Akun" },
] as const

interface FormState {
  namaLemdik: string
  alamat: string
  email: string
  noHp: string
  nib: string
  sertifikatLemdikFile?: StoredFileMeta
  kewenangan: Kewenangan[]
  suratPermohonanFile?: StoredFileMeta
  paktaIntegritasFile?: StoredFileMeta
}

const initialState: FormState = {
  namaLemdik: "",
  alamat: "",
  email: "",
  noHp: "",
  nib: "",
  kewenangan: [],
}

type FormErrors = Partial<Record<keyof FormState, string>>

export default function RegisterLemdikPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<FormState>(initialState)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState<string | null>(null)

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const toggleKewenangan = (item: Kewenangan, checked: boolean) => {
    setForm((prev) => {
      const next = checked
        ? prev.kewenangan.includes(item)
          ? prev.kewenangan
          : [...prev.kewenangan, item]
        : prev.kewenangan.filter((k) => k !== item)
      return { ...prev, kewenangan: next }
    })
    setErrors((prev) => ({ ...prev, kewenangan: undefined }))
  }

  const validateStep = (s: number): boolean => {
    const e: FormErrors = {}

    if (s === 0) {
      if (!form.namaLemdik.trim()) e.namaLemdik = "Nama Lembaga Diklat wajib diisi."
      if (!form.alamat.trim()) e.alamat = "Alamat lembaga wajib diisi."
      if (!form.email.trim()) e.email = "Email resmi wajib diisi."
      else if (!isValidEmail(form.email)) e.email = "Format email tidak valid."
      if (!form.noHp.trim()) e.noHp = "Nomor HP / telepon wajib diisi."
      else if (!isValidPhone(form.noHp)) e.noHp = "Nomor HP harus terdiri dari 9–15 digit."
      if (!form.nib.trim()) e.nib = "NIB (Nomor Induk Berusaha) wajib diisi."
      else if (!isValidNib(form.nib)) e.nib = "NIB harus berupa 10–16 digit angka (standar 13 digit)."
    }

    if (s === 1) {
      if (!form.sertifikatLemdikFile) {
        e.sertifikatLemdikFile = "Sertifikat Lembaga Diklat (.pdf) wajib diunggah."
      }
      if (form.kewenangan.length === 0) {
        e.kewenangan = "Pilih minimal 1 kewenangan sesuai Sertifikat Lembaga Diklat."
      }
    }

    if (s === 2) {
      if (!form.suratPermohonanFile) {
        e.suratPermohonanFile = "Surat Permohonan Akun (.pdf) wajib diunggah."
      }
      if (!form.paktaIntegritasFile) {
        e.paktaIntegritasFile = "Pakta Integritas (.pdf) wajib diunggah."
      }
    }

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleNext = () => {
    if (!validateStep(step)) {
      toaster.error({
        title: "Data belum lengkap",
        description: "Mohon periksa kembali field wajib pada tahap ini.",
      })
      return
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handlePrev = () => {
    setStep((s) => Math.max(s - 1, 0))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSubmit = () => {
    if (!validateStep(2)) {
      toaster.error({
        title: "Berkas belum lengkap",
        description: "Unggah Surat Permohonan Akun dan Pakta Integritas (.pdf).",
      })
      return
    }
    if (
      !form.sertifikatLemdikFile ||
      !form.suratPermohonanFile ||
      !form.paktaIntegritasFile
    ) {
      return
    }

    setSubmitting(true)
    try {
      const created = submitLemdikRegistration({
        namaLemdik: form.namaLemdik,
        alamat: form.alamat,
        email: form.email,
        noHp: form.noHp,
        nib: form.nib,
        kewenangan: form.kewenangan,
        sertifikatLemdikFile: form.sertifikatLemdikFile,
        suratPermohonanFile: form.suratPermohonanFile,
        paktaIntegritasFile: form.paktaIntegritasFile,
      })
      setSubmittedId(created.id)
      toaster.success({
        title: "Pengajuan registrasi terkirim!",
        description: "Berkas Anda menunggu verifikasi Inspektor Direktorat.",
      })
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (err) {
      toaster.error({
        title: "Pengajuan registrasi ditolak",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan pengajuan registrasi.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const TopNav = (
    <Box
      as="nav"
      position="sticky"
      top="0"
      zIndex="banner"
      bg="white"
      borderBottomWidth="1px"
      borderColor="gray.200"
      shadow="xs"
    >
      <Container maxW="5xl">
        <Flex h="16" alignItems="center" justifyContent="space-between">
          <HStack gap="3" cursor="pointer" onClick={() => navigate("/login")}>
            <Box
              w="9"
              h="9"
              bg="linear-gradient(135deg, #0a1628 0%, #1d4ed8 100%)"
              rounded="xl"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon color="white" fontSize="lg">
                <LuPlane />
              </Icon>
            </Box>
            <Stack gap="0">
              <Text fontWeight="bold" fontSize="sm" color="gray.900" lineHeight="short">
                SIPPLP — Direktorat Keamanan Penerbangan
              </Text>
              <Text fontSize="xs" color="gray.500" display={{ base: "none", sm: "block" }}>
                Registrasi Lembaga Diklat Penerbangan
              </Text>
            </Stack>
          </HStack>
          <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>
            <Icon>
              <LuChevronLeft />
            </Icon>
            Kembali ke Login
          </Button>
        </Flex>
      </Container>
    </Box>
  )

  if (submittedId) {
    return (
      <Box bg="gray.50" minH="100vh">
        {TopNav}
        <Container maxW="lg" py={{ base: "10", md: "16" }}>
          <Box
            bg="white"
            borderRadius="2xl"
            borderWidth="1px"
            borderColor="gray.200"
            p={{ base: "6", md: "10" }}
            shadow="sm"
          >
            <VStack gap="5" textAlign="center">
              <Box
                w="20"
                h="20"
                borderRadius="full"
                bg="green.100"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <Icon fontSize="4xl" color="green.600">
                  <LuCircleCheck />
                </Icon>
              </Box>
              <VStack gap="2">
                <Badge colorPalette="orange" size="lg" px="4" borderRadius="full">
                  Status: Menunggu Verifikasi Direktorat
                </Badge>
                <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                  Pengajuan Registrasi Diterima
                </Heading>
                <Text color="gray.600" fontSize="sm" lineHeight="tall">
                  Terima kasih, pengajuan pendaftaran atas nama{" "}
                  <b>{form.namaLemdik}</b> (NIB: <b>{form.nib}</b>) beserta 3 dokumen PDF
                  persyaratan telah diterima sistem.
                </Text>
                <Text color="gray.600" fontSize="sm" lineHeight="tall">
                  Berkas permohonan akan diperiksa oleh <b>Inspektor Direktorat</b>.
                  Jika disetujui, akun login Lembaga Diklat akan <b>diterbitkan secara otomatis</b> menggunakan
                  email resmi (<b>{form.email}</b>) dengan password default <code>lemdik123</code>.
                </Text>
              </VStack>

              <Box
                w="full"
                bg="gray.50"
                borderWidth="1px"
                borderColor="gray.200"
                rounded="xl"
                p="4"
                textAlign="left"
              >
                <Stack gap="1.5" fontSize="xs" color="gray.700">
                  <Text>
                    <b>ID Pengajuan:</b> {submittedId}
                  </Text>
                  <Text>
                    <b>Email Kontak:</b> {form.email}
                  </Text>
                  <Text>
                    <b>Kewenangan Diajukan:</b> {form.kewenangan.join(", ")}
                  </Text>
                </Stack>
              </Box>

              <HStack gap="3" w="full" pt="2">
                <Button
                  variant="outline"
                  flex="1"
                  size="md"
                  onClick={() => {
                    setForm(initialState)
                    setStep(0)
                    setSubmittedId(null)
                    setErrors({})
                  }}
                >
                  Daftar Lembaga Lain
                </Button>
                <Button
                  colorPalette="blue"
                  flex="1"
                  size="md"
                  onClick={() => navigate("/login")}
                >
                  Kembali ke Login
                </Button>
              </HStack>
            </VStack>
          </Box>
        </Container>
      </Box>
    )
  }

  return (
    <Box bg="gray.50" minH="100vh">
      {TopNav}

      <Container maxW="3xl" py={{ base: "6", md: "10" }}>
        <VStack gap="2" mb="6" textAlign="center">
          <Badge colorPalette="orange" size="lg" px="4" borderRadius="full">
            Pendaftaran Lembaga Diklat Baru
          </Badge>
          <Heading fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold" color="gray.900">
            Registrasi Lembaga Diklat (Lemdik)
          </Heading>
          <Text color="gray.600" fontSize="sm" maxW="xl">
            Lengkapi data lembaga, sertifikat & kewenangan, serta berkas permohonan akun.
            Akun login akan diterbitkan oleh Direktorat setelah verifikasi disetujui.
          </Text>
        </VStack>

        {/* Step Indicator */}
        <Box
          bg="white"
          borderRadius="2xl"
          borderWidth="1px"
          borderColor="gray.200"
          p="5"
          mb="6"
          shadow="sm"
        >
          <StepIndicator steps={STEPS} current={step} />
        </Box>

        {/* Step 1: Data Lembaga Diklat */}
        {step === 0 && (
          <SectionCard
            icon={<LuBuilding2 />}
            title="Step 1 — Data Lembaga Diklat"
            subtitle="Isi identitas resmi lembaga sesuai dokumen perizinan berusaha (NIB)."
          >
            <Stack gap="4">
              <Field
                label="Nama Lembaga Diklat (Lemdik)"
                required
                errorText={errors.namaLemdik}
                invalid={!!errors.namaLemdik}
              >
                <Input
                  placeholder="Contoh: PT Aero Nusantara Diklat Penerbangan"
                  value={form.namaLemdik}
                  onChange={(e) => setField("namaLemdik", e.target.value)}
                />
              </Field>

              <Field
                label="Alamat Lengkap Lembaga"
                required
                errorText={errors.alamat}
                invalid={!!errors.alamat}
              >
                <Textarea
                  rows={3}
                  placeholder="Jalan, Nomor, Kecamatan, Kota/Kabupaten, Provinsi, Kode Pos"
                  value={form.alamat}
                  onChange={(e) => setField("alamat", e.target.value)}
                />
              </Field>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                <Field
                  label="Email Resmi Lembaga"
                  required
                  helperText="Email ini akan didaftarkan sebagai username akun login setelah disetujui."
                  errorText={errors.email}
                  invalid={!!errors.email}
                >
                  <Input
                    type="email"
                    placeholder="sekretariat@lemdik.co.id"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                  />
                </Field>
                <Field
                  label="Nomor HP / Telepon"
                  required
                  errorText={errors.noHp}
                  invalid={!!errors.noHp}
                >
                  <Input
                    type="tel"
                    placeholder="081234567890"
                    value={form.noHp}
                    onChange={(e) => setField("noHp", e.target.value)}
                  />
                </Field>
              </Grid>

              <Field
                label="NIB (Nomor Induk Berusaha)"
                required
                helperText="Masukkan 13 digit NIB resmi dari sistem OSS."
                errorText={errors.nib}
                invalid={!!errors.nib}
              >
                <Input
                  placeholder="Contoh: 9120102837461"
                  maxLength={16}
                  value={form.nib}
                  onChange={(e) => setField("nib", e.target.value.replace(/\D/g, ""))}
                />
              </Field>
            </Stack>
          </SectionCard>
        )}

        {/* Step 2: Sertifikat & Kewenangan (WAJIB digabung dalam 1 step) */}
        {step === 1 && (
          <SectionCard
            icon={<LuAward />}
            title="Step 2 — Sertifikat & Kewenangan"
            subtitle="Unggah Sertifikat Lembaga Diklat dan pilih kewenangan yang selaras."
          >
            <Stack gap="6">
              <FileUploadField
                label="Upload Sertifikat Lembaga Diklat"
                required
                kind="pdf"
                value={form.sertifikatLemdikFile}
                onChange={(meta) => setField("sertifikatLemdikFile", meta)}
                errorText={errors.sertifikatLemdikFile}
                helperText="Unggah scan Sertifikat Persetujuan Lembaga Diklat resmi dalam format PDF."
              />

              <Box
                bg="blue.50"
                borderWidth="1px"
                borderColor="blue.200"
                rounded="xl"
                p="4"
              >
                <HStack align="start" gap="2.5">
                  <Icon color="blue.600" fontSize="lg" mt="0.5" flexShrink={0}>
                    <LuInfo />
                  </Icon>
                  <Text fontSize="xs" color="blue.800" lineHeight="tall">
                    <b>Catatan Keselarasan Kewenangan:</b> Daftar kewenangan yang Anda
                    pilih di bawah <b>wajib sesuai</b> dengan daftar kewenangan yang
                    tercantum pada Sertifikat Lembaga Diklat yang diunggah di atas.
                    Inspektor Direktorat akan memeriksa kesesuaiannya.
                  </Text>
                </HStack>
              </Box>

              <Stack gap="2.5">
                <HStack justify="space-between" flexWrap="wrap">
                  <Text fontSize="sm" fontWeight="semibold" color="gray.800">
                    Pilih Kewenangan Diklat Penerbangan{" "}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </Text>
                  <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                    {form.kewenangan.length} dipilih
                  </Badge>
                </HStack>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap="2.5">
                  {MASTER_KEWENANGAN.map((item) => {
                    const isChecked = form.kewenangan.includes(item)
                    return (
                      <Box
                        key={item}
                        px="3.5"
                        py="3"
                        borderRadius="xl"
                        borderWidth="1px"
                        borderColor={isChecked ? "blue.400" : "gray.200"}
                        bg={isChecked ? "blue.50/70" : "white"}
                        transition="all 0.15s"
                      >
                        <Checkbox
                          colorPalette="blue"
                          checked={isChecked}
                          onCheckedChange={(details) =>
                            toggleKewenangan(item, details.checked === true)
                          }
                        >
                          <Text fontSize="sm" fontWeight={isChecked ? "semibold" : "normal"}>
                            {item}
                          </Text>
                        </Checkbox>
                      </Box>
                    )
                  })}
                </SimpleGrid>

                {errors.kewenangan && (
                  <Text fontSize="xs" color="red.600" fontWeight="medium">
                    {errors.kewenangan}
                  </Text>
                )}
              </Stack>
            </Stack>
          </SectionCard>
        )}

        {/* Step 3: Berkas Permohonan Akun */}
        {step === 2 && (
          <SectionCard
            icon={<LuFileCheck2 />}
            title="Step 3 — Berkas Permohonan Akun"
            subtitle="Unggah Surat Permohonan Akun dan Pakta Integritas berformat PDF."
          >
            <Stack gap="6">
              <FileUploadField
                label="Upload Surat Permohonan Akun"
                required
                kind="pdf"
                value={form.suratPermohonanFile}
                onChange={(meta) => setField("suratPermohonanFile", meta)}
                errorText={errors.suratPermohonanFile}
                helperText="Surat resmi permohonan akun SIPPLP bertanda tangan pimpinan Lemdik (PDF)."
              />

              <FileUploadField
                label="Upload Pakta Integritas"
                required
                kind="pdf"
                value={form.paktaIntegritasFile}
                onChange={(meta) => setField("paktaIntegritasFile", meta)}
                errorText={errors.paktaIntegritasFile}
                helperText="Dokumen Pakta Integritas penyelenggaraan diklat bermeterai & ditandatangani (PDF)."
              />

              <Box
                bg="orange.50"
                borderWidth="1px"
                borderColor="orange.200"
                rounded="xl"
                p="4"
              >
                <Text fontSize="xs" color="orange.900" lineHeight="tall">
                  <b>Ringkasan Pengajuan:</b> {form.namaLemdik} (NIB {form.nib}) ·{" "}
                  {form.kewenangan.length} kewenangan ({form.kewenangan.join(", ")}).
                  Pastikan seluruh berkas PDF dapat terbaca jelas sebelum mengirim.
                </Text>
              </Box>
            </Stack>
          </SectionCard>
        )}

        {/* Navigation Buttons */}
        <HStack gap="3" mt="8" justify="space-between">
          <Button
            variant="outline"
            size="lg"
            onClick={handlePrev}
            disabled={step === 0 || submitting}
          >
            <Icon>
              <LuChevronLeft />
            </Icon>
            Sebelumnya
          </Button>

          {step < STEPS.length - 1 ? (
            <Button colorPalette="orange" size="lg" onClick={handleNext}>
              Selanjutnya
              <Icon>
                <LuChevronRight />
              </Icon>
            </Button>
          ) : (
            <Button
              colorPalette="orange"
              size="lg"
              onClick={handleSubmit}
              loading={submitting}
            >
              <Icon>
                <LuCircleCheck />
              </Icon>
              Kirim Pengajuan Registrasi
            </Button>
          )}
        </HStack>
      </Container>
    </Box>
  )
}
