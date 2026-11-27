import {
  Box,
  Button,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  Separator,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { useState } from "react"
import { LuPlus, LuTrash2 } from "react-icons/lu"
import { FileUploadField } from "@/components/common/FileUploadField"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { toaster } from "@/components/ui/toaster"
import {
  JENJANG_PENDIDIKAN_OPTIONS,
  PARTICIPANT_BERKAS_LIST,
  PENDIDIKAN_OPTIONS,
} from "@/constants/berkas"
import type {
  DiklatParticipant,
  ParticipantDocuments,
  RiwayatDiklatItem,
  RiwayatOrganisasiItem,
  RiwayatPekerjaanItem,
  RiwayatPendidikanItem,
} from "@/types/domain"
import { generateId, generateNomorPermohonan } from "@/utils/format"
import { isValidEmail, isValidNik, isValidPhone } from "@/utils/validation"

interface ParticipantFormModalProps {
  open: boolean
  initialData?: DiklatParticipant | null
  existingNiks: string[]
  onSave: (participant: DiklatParticipant) => void
  onClose: () => void
}

function createEmptyParticipant(): DiklatParticipant {
  return {
    id: generateId("peserta"),
    nomorPermohonan: generateNomorPermohonan(),
    nik: "",
    namaLengkap: "",
    tempatLahir: "",
    tanggalLahir: "",
    alamat: "",
    noHp: "",
    email: "",
    pendidikanTerakhir: PENDIDIKAN_OPTIONS[0],
    riwayatPendidikan: [
      {
        id: generateId("rp"),
        jenjang: "SMA / SMK / MA",
        namaInstitusi: "",
        tahunLulus: "",
      },
    ],
    riwayatKeluarga: {
      namaAyah: "",
      ttlAyah: "",
      namaIbu: "",
      ttlIbu: "",
    },
    riwayatDiklat: [],
    riwayatPekerjaan: [],
    riwayatOrganisasi: [],
    berkas: {},
  }
}

export function ParticipantFormModal(props: ParticipantFormModalProps) {
  if (!props.open) return null
  return (
    <ParticipantFormModalContent
      key={props.initialData?.id ?? "new-participant"}
      {...props}
    />
  )
}

function ParticipantFormModalContent({
  open,
  initialData,
  existingNiks,
  onSave,
  onClose,
}: ParticipantFormModalProps) {
  const [form, setForm] = useState<DiklatParticipant>(() => {
    if (initialData) {
      const cloned = structuredClone(initialData)
      return {
        ...cloned,
        riwayatPekerjaan: cloned.riwayatPekerjaan ?? [],
        riwayatOrganisasi: cloned.riwayatOrganisasi ?? [],
      }
    }
    return createEmptyParticipant()
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setField = <K extends keyof DiklatParticipant>(
    key: K,
    value: DiklatParticipant[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const updatePendidikan = (
    id: string,
    patch: Partial<RiwayatPendidikanItem>,
  ) => {
    setForm((prev) => ({
      ...prev,
      riwayatPendidikan: prev.riwayatPendidikan.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))
    setErrors((prev) => {
      if (!prev.riwayatPendidikan) return prev
      const next = { ...prev }
      delete next.riwayatPendidikan
      return next
    })
  }

  const setKeluargaField = (
    key: "namaAyah" | "ttlAyah" | "namaIbu" | "ttlIbu",
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      riwayatKeluarga: {
        ...prev.riwayatKeluarga,
        [key]: value,
      },
    }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const addPendidikan = () => {
    setForm((prev) => ({
      ...prev,
      riwayatPendidikan: [
        ...prev.riwayatPendidikan,
        {
          id: generateId("rp"),
          jenjang: JENJANG_PENDIDIKAN_OPTIONS[2],
          namaInstitusi: "",
          tahunLulus: "",
        },
      ],
    }))
  }

  const removePendidikan = (id: string) => {
    setForm((prev) => ({
      ...prev,
      riwayatPendidikan: prev.riwayatPendidikan.filter((item) => item.id !== id),
    }))
  }

  const updateDiklatHistory = (
    id: string,
    patch: Partial<RiwayatDiklatItem>,
  ) => {
    setForm((prev) => ({
      ...prev,
      riwayatDiklat: prev.riwayatDiklat.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))
  }

  const addDiklatHistory = () => {
    setForm((prev) => ({
      ...prev,
      riwayatDiklat: [
        ...prev.riwayatDiklat,
        {
          id: generateId("rd"),
          namaDiklat: "",
          penyelenggara: "",
          tahun: "",
        },
      ],
    }))
  }

  const removeDiklatHistory = (id: string) => {
    setForm((prev) => ({
      ...prev,
      riwayatDiklat: prev.riwayatDiklat.filter((item) => item.id !== id),
    }))
  }

  const addPekerjaan = () => {
    setForm((prev) => ({
      ...prev,
      riwayatPekerjaan: [
        ...(prev.riwayatPekerjaan ?? []),
        {
          id: generateId("rwk"),
          namaPerusahaan: "",
          jabatan: "",
          tahunMulai: "",
          tahunSelesai: "",
          lokasi: "",
        },
      ],
    }))
  }

  const updatePekerjaan = (id: string, patch: Partial<RiwayatPekerjaanItem>) => {
    setForm((prev) => ({
      ...prev,
      riwayatPekerjaan: (prev.riwayatPekerjaan ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))
  }

  const removePekerjaan = (id: string) => {
    setForm((prev) => ({
      ...prev,
      riwayatPekerjaan: (prev.riwayatPekerjaan ?? []).filter((item) => item.id !== id),
    }))
  }

  const addOrganisasi = () => {
    setForm((prev) => ({
      ...prev,
      riwayatOrganisasi: [
        ...(prev.riwayatOrganisasi ?? []),
        {
          id: generateId("rwo"),
          namaOrganisasi: "",
          kedudukan: "",
          tahunMulai: "",
          tahunSelesai: "",
          tempat: "",
          namaPimpinan: "",
        },
      ],
    }))
  }

  const updateOrganisasi = (id: string, patch: Partial<RiwayatOrganisasiItem>) => {
    setForm((prev) => ({
      ...prev,
      riwayatOrganisasi: (prev.riwayatOrganisasi ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))
  }

  const removeOrganisasi = (id: string) => {
    setForm((prev) => ({
      ...prev,
      riwayatOrganisasi: (prev.riwayatOrganisasi ?? []).filter((item) => item.id !== id),
    }))
  }

  const setBerkas = <K extends keyof ParticipantDocuments>(
    code: K,
    file: ParticipantDocuments[K],
  ) => {
    setForm((prev) => ({
      ...prev,
      berkas: { ...prev.berkas, [code]: file },
    }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[`berkas_${code}`]
      return next
    })
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}

    if (!isValidNik(form.nik)) {
      e.nik = "NIK wajib 16 digit numerik."
    } else {
      const isDuplicate = existingNiks.some(
        (n) => n === form.nik && (!initialData || initialData.nik !== form.nik),
      )
      if (isDuplicate) {
        e.nik = "NIK ini sudah terdaftar pada kelas diklat yang sama."
      }
    }

    if (!form.namaLengkap.trim()) e.namaLengkap = "Nama lengkap wajib diisi."
    if (!form.tempatLahir.trim()) e.tempatLahir = "Tempat lahir wajib diisi."
    if (!form.tanggalLahir) e.tanggalLahir = "Tanggal lahir wajib diisi."
    if (!form.alamat.trim()) e.alamat = "Alamat wajib diisi."
    if (!isValidPhone(form.noHp)) e.noHp = "Nomor HP tidak valid (9–15 digit)."
    if (!isValidEmail(form.email)) e.email = "Format email tidak valid."
    if (!form.pendidikanTerakhir) e.pendidikanTerakhir = "Pendidikan terakhir wajib dipilih."

    if (
      form.riwayatPendidikan.length === 0 ||
      !form.riwayatPendidikan.some(
        (rp) => rp.namaInstitusi.trim() && rp.tahunLulus.trim(),
      )
    ) {
      e.riwayatPendidikan = "Isi minimal 1 riwayat pendidikan secara lengkap."
    }

    if (!form.riwayatKeluarga.namaAyah.trim()) e.namaAyah = "Nama ayah wajib diisi."
    if (!form.riwayatKeluarga.ttlAyah.trim()) e.ttlAyah = "Tempat/tgl lahir ayah wajib diisi."
    if (!form.riwayatKeluarga.namaIbu.trim()) e.namaIbu = "Nama ibu wajib diisi."
    if (!form.riwayatKeluarga.ttlIbu.trim()) e.ttlIbu = "Tempat/tgl lahir ibu wajib diisi."

    for (const req of PARTICIPANT_BERKAS_LIST) {
      if (req.required && !form.berkas[req.code]) {
        e[`berkas_${req.code}`] = `Berkas ${req.code} wajib diunggah.`
      }
    }

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = () => {
    if (!validate()) {
      toaster.error({
        title: "Data peserta belum lengkap",
        description: "Periksa kembali biodata, riwayat, dan berkas persyaratan wajib.",
      })
      return
    }

    const cleaned: DiklatParticipant = {
      ...form,
      nik: form.nik.trim(),
      namaLengkap: form.namaLengkap.trim(),
      tempatLahir: form.tempatLahir.trim(),
      alamat: form.alamat.trim(),
      noHp: form.noHp.trim(),
      email: form.email.trim(),
      riwayatPendidikan: form.riwayatPendidikan
        .map((r) => ({
          ...r,
          namaInstitusi: r.namaInstitusi.trim(),
          tahunLulus: r.tahunLulus.trim(),
        }))
        .filter((r) => r.namaInstitusi || r.tahunLulus),
      riwayatKeluarga: {
        namaAyah: form.riwayatKeluarga.namaAyah.trim(),
        ttlAyah: form.riwayatKeluarga.ttlAyah.trim(),
        namaIbu: form.riwayatKeluarga.namaIbu.trim(),
        ttlIbu: form.riwayatKeluarga.ttlIbu.trim(),
      },
      riwayatDiklat: form.riwayatDiklat
        .map((r) => ({
          ...r,
          namaDiklat: r.namaDiklat.trim(),
          penyelenggara: r.penyelenggara.trim(),
          tahun: r.tahun.trim(),
        }))
        .filter((r) => r.namaDiklat),
      riwayatPekerjaan: (form.riwayatPekerjaan ?? [])
        .map((r) => ({
          ...r,
          namaPerusahaan: r.namaPerusahaan.trim(),
          jabatan: r.jabatan.trim(),
          tahunMulai: r.tahunMulai.trim(),
          tahunSelesai: r.tahunSelesai.trim(),
          lokasi: r.lokasi.trim(),
        }))
        .filter((r) => r.namaPerusahaan !== ""),
      riwayatOrganisasi: (form.riwayatOrganisasi ?? [])
        .map((r) => ({
          ...r,
          namaOrganisasi: r.namaOrganisasi.trim(),
          kedudukan: r.kedudukan.trim(),
          tahunMulai: r.tahunMulai.trim(),
          tahunSelesai: r.tahunSelesai.trim(),
          tempat: r.tempat.trim(),
          namaPimpinan: r.namaPimpinan.trim(),
        }))
        .filter((r) => r.namaOrganisasi !== ""),
    }

    onSave(cleaned)
    onClose()
  }

  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      size="xl"
      placement="center"
    >
      <DialogContent maxW="960px" w="full" rounded="2xl">
        <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
          <DialogTitle fontSize="lg" fontWeight="bold" color="gray.900">
            {initialData ? "Edit Data Peserta Diklat" : "Tambah Peserta Diklat Baru"}
          </DialogTitle>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody py="5" maxH="76vh" overflowY="auto">
          <Stack gap="6">
            {/* a. Biodata Diri */}
            <Box>
              <Heading fontSize="sm" color="blue.700" textTransform="uppercase" mb="3">
                a. Biodata Diri Peserta
              </Heading>
              <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="4">
                <Field
                  label="NIK KTP (Primary Key — 16 Digit)"
                  required
                  errorText={errors.nik}
                  invalid={!!errors.nik}
                >
                  <Input
                    placeholder="Contoh: 3173011504980001"
                    maxLength={16}
                    value={form.nik}
                    onChange={(e) =>
                      setField("nik", e.target.value.replace(/\D/g, ""))
                    }
                  />
                </Field>
                <Field
                  label="Nama Lengkap"
                  required
                  errorText={errors.namaLengkap}
                  invalid={!!errors.namaLengkap}
                >
                  <Input
                    placeholder="Sesuai KTP"
                    value={form.namaLengkap}
                    onChange={(e) => setField("namaLengkap", e.target.value)}
                  />
                </Field>
                <Field
                  label="Tempat Lahir"
                  required
                  errorText={errors.tempatLahir}
                  invalid={!!errors.tempatLahir}
                >
                  <Input
                    placeholder="Kota/Kabupaten kelahiran"
                    value={form.tempatLahir}
                    onChange={(e) => setField("tempatLahir", e.target.value)}
                  />
                </Field>
                <Field
                  label="Tanggal Lahir"
                  required
                  errorText={errors.tanggalLahir}
                  invalid={!!errors.tanggalLahir}
                >
                  <Input
                    type="date"
                    value={form.tanggalLahir}
                    onChange={(e) => setField("tanggalLahir", e.target.value)}
                  />
                </Field>
                <Field
                  label="No. HP"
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
                <Field
                  label="Email"
                  required
                  errorText={errors.email}
                  invalid={!!errors.email}
                >
                  <Input
                    type="email"
                    placeholder="peserta@email.com"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                  />
                </Field>
                <Field
                  label="Pendidikan Terakhir"
                  required
                  errorText={errors.pendidikanTerakhir}
                  invalid={!!errors.pendidikanTerakhir}
                >
                  <NativeSelectRoot>
                    <NativeSelectField
                      value={form.pendidikanTerakhir}
                      onChange={(e) => setField("pendidikanTerakhir", e.target.value)}
                      items={[...PENDIDIKAN_OPTIONS]}
                    />
                  </NativeSelectRoot>
                </Field>
                <Field label="Nomor Permohonan (Otomatis)">
                  <Input value={form.nomorPermohonan} readOnly bg="gray.50" />
                </Field>
              </Grid>
              <Box mt="4">
                <Field
                  label="Alamat Lengkap"
                  required
                  errorText={errors.alamat}
                  invalid={!!errors.alamat}
                >
                  <Textarea
                    rows={2}
                    placeholder="Alamat lengkap sesuai KTP"
                    value={form.alamat}
                    onChange={(e) => setField("alamat", e.target.value)}
                  />
                </Field>
              </Box>
            </Box>

            <Separator />

            {/* b. Riwayat Pendidikan */}
            <Box>
              <HStack justify="space-between" mb="3" flexWrap="wrap" gap="2">
                <Heading fontSize="sm" color="blue.700" textTransform="uppercase">
                  b. Riwayat Pendidikan
                </Heading>
                <Button size="xs" variant="outline" colorPalette="blue" onClick={addPendidikan}>
                  <Icon>
                    <LuPlus />
                  </Icon>
                  Tambah Pendidikan
                </Button>
              </HStack>

              <Stack gap="3">
                {form.riwayatPendidikan.map((rp) => (
                  <Grid
                    key={rp.id}
                    templateColumns={{ base: "1fr", md: "180px 1fr 120px auto" }}
                    gap="2.5"
                    alignItems="end"
                    bg="gray.50"
                    p="3"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="gray.200"
                  >
                    <Field label="Jenjang">
                      <NativeSelectRoot size="sm">
                        <NativeSelectField
                          value={rp.jenjang}
                          onChange={(e) =>
                            updatePendidikan(rp.id, { jenjang: e.target.value })
                          }
                          items={[...JENJANG_PENDIDIKAN_OPTIONS]}
                        />
                      </NativeSelectRoot>
                    </Field>
                    <Field label="Nama Sekolah / Institusi">
                      <Input
                        size="sm"
                        placeholder="Nama sekolah / kampus"
                        value={rp.namaInstitusi}
                        onChange={(e) =>
                          updatePendidikan(rp.id, { namaInstitusi: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Tahun Lulus">
                      <Input
                        size="sm"
                        placeholder="2020"
                        maxLength={4}
                        value={rp.tahunLulus}
                        onChange={(e) =>
                          updatePendidikan(rp.id, {
                            tahunLulus: e.target.value.replace(/\D/g, ""),
                          })
                        }
                      />
                    </Field>
                    <Button
                      size="sm"
                      variant="ghost"
                      colorPalette="red"
                      disabled={form.riwayatPendidikan.length <= 1}
                      onClick={() => removePendidikan(rp.id)}
                      aria-label="Hapus baris pendidikan"
                    >
                      <Icon>
                        <LuTrash2 />
                      </Icon>
                    </Button>
                  </Grid>
                ))}
                {errors.riwayatPendidikan && (
                  <Text fontSize="xs" color="red.600">
                    {errors.riwayatPendidikan}
                  </Text>
                )}
              </Stack>
            </Box>

            <Separator />

            {/* c. Riwayat Keluarga */}
            <Box>
              <Heading fontSize="sm" color="blue.700" textTransform="uppercase" mb="3">
                c. Riwayat Keluarga
              </Heading>
              <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="4">
                <Field
                  label="Nama Ayah"
                  required
                  errorText={errors.namaAyah}
                  invalid={!!errors.namaAyah}
                >
                  <Input
                    placeholder="Nama lengkap ayah kandung"
                    value={form.riwayatKeluarga.namaAyah}
                    onChange={(e) => setKeluargaField("namaAyah", e.target.value)}
                  />
                </Field>
                <Field
                  label="Tempat / Tanggal Lahir Ayah"
                  required
                  errorText={errors.ttlAyah}
                  invalid={!!errors.ttlAyah}
                >
                  <Input
                    placeholder="Contoh: Jakarta, 10 Mei 1970"
                    value={form.riwayatKeluarga.ttlAyah}
                    onChange={(e) => setKeluargaField("ttlAyah", e.target.value)}
                  />
                </Field>
                <Field
                  label="Nama Ibu"
                  required
                  errorText={errors.namaIbu}
                  invalid={!!errors.namaIbu}
                >
                  <Input
                    placeholder="Nama lengkap ibu kandung"
                    value={form.riwayatKeluarga.namaIbu}
                    onChange={(e) => setKeluargaField("namaIbu", e.target.value)}
                  />
                </Field>
                <Field
                  label="Tempat / Tanggal Lahir Ibu"
                  required
                  errorText={errors.ttlIbu}
                  invalid={!!errors.ttlIbu}
                >
                  <Input
                    placeholder="Contoh: Bandung, 15 Agustus 1973"
                    value={form.riwayatKeluarga.ttlIbu}
                    onChange={(e) => setKeluargaField("ttlIbu", e.target.value)}
                  />
                </Field>
              </Grid>
            </Box>

            <Separator />

            {/* d. Riwayat Diklat Sebelumnya (Opsional) */}
            <Box>
              <HStack justify="space-between" mb="3" flexWrap="wrap" gap="2">
                <Stack gap="0">
                  <Heading fontSize="sm" color="blue.700" textTransform="uppercase">
                    d. Riwayat Diklat Sebelumnya (Opsional)
                  </Heading>
                  <Text fontSize="xs" color="gray.500">
                    Kosongkan jika peserta merupakan peserta baru (Initial).
                  </Text>
                </Stack>
                <Button
                  size="xs"
                  variant="outline"
                  colorPalette="blue"
                  onClick={addDiklatHistory}
                >
                  <Icon>
                    <LuPlus />
                  </Icon>
                  Tambah Riwayat Diklat
                </Button>
              </HStack>

              {form.riwayatDiklat.length === 0 ? (
                <Text fontSize="xs" color="gray.500" fontStyle="italic">
                  Belum ada riwayat diklat ditambahkan.
                </Text>
              ) : (
                <Stack gap="2.5">
                  {form.riwayatDiklat.map((rd) => (
                    <Grid
                      key={rd.id}
                      templateColumns={{ base: "1fr", md: "1fr 1fr 110px auto" }}
                      gap="2.5"
                      alignItems="end"
                      bg="gray.50"
                      p="3"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="gray.200"
                    >
                      <Field label="Nama Diklat">
                        <Input
                          size="sm"
                          placeholder="Contoh: Basic AVSEC"
                          value={rd.namaDiklat}
                          onChange={(e) =>
                            updateDiklatHistory(rd.id, { namaDiklat: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Penyelenggara">
                        <Input
                          size="sm"
                          placeholder="Nama Lemdik"
                          value={rd.penyelenggara}
                          onChange={(e) =>
                            updateDiklatHistory(rd.id, {
                              penyelenggara: e.target.value,
                            })
                          }
                        />
                      </Field>
                      <Field label="Tahun">
                        <Input
                          size="sm"
                          placeholder="2024"
                          maxLength={4}
                          value={rd.tahun}
                          onChange={(e) =>
                            updateDiklatHistory(rd.id, {
                              tahun: e.target.value.replace(/\D/g, ""),
                            })
                          }
                        />
                      </Field>
                      <Button
                        size="sm"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => removeDiklatHistory(rd.id)}
                        aria-label="Hapus riwayat diklat"
                      >
                        <Icon>
                          <LuTrash2 />
                        </Icon>
                      </Button>
                    </Grid>
                  ))}
                </Stack>
              )}
            </Box>

            <Separator />

            {/* e. Riwayat Pekerjaan (Opsional) */}
            <Box>
              <HStack justify="space-between" mb="3" flexWrap="wrap" gap="2">
                <Stack gap="0">
                  <Heading fontSize="sm" color="blue.700" textTransform="uppercase">
                    e. Riwayat Pekerjaan (Opsional)
                  </Heading>
                  <Text fontSize="xs" color="gray.500">
                    Kosongkan jika belum memiliki riwayat pekerjaan / fresh graduate.
                  </Text>
                </Stack>
                <Button
                  size="xs"
                  variant="outline"
                  colorPalette="blue"
                  onClick={addPekerjaan}
                >
                  <Icon>
                    <LuPlus />
                  </Icon>
                  Tambah Pekerjaan
                </Button>
              </HStack>

              {(!form.riwayatPekerjaan || form.riwayatPekerjaan.length === 0) ? (
                <Text fontSize="xs" color="gray.500" fontStyle="italic">
                  Belum ada riwayat pekerjaan ditambahkan.
                </Text>
              ) : (
                <Stack gap="3">
                  {form.riwayatPekerjaan.map((rwk) => (
                    <Box
                      key={rwk.id}
                      bg="gray.50"
                      p="3"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="gray.200"
                    >
                      <Grid
                        templateColumns={{
                          base: "1fr",
                          md: "2fr 1.5fr 110px 130px 1.5fr auto",
                        }}
                        gap="2.5"
                        alignItems="end"
                      >
                        <Field label="Nama Perusahaan / Instansi">
                          <Input
                            size="sm"
                            placeholder="PT Angkasa Pura / Maskapai / dll"
                            value={rwk.namaPerusahaan}
                            onChange={(e) =>
                              updatePekerjaan(rwk.id, {
                                namaPerusahaan: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Jabatan / Posisi">
                          <Input
                            size="sm"
                            placeholder="Avsec Officer / Teknisi / Staff"
                            value={rwk.jabatan}
                            onChange={(e) =>
                              updatePekerjaan(rwk.id, { jabatan: e.target.value })
                            }
                          />
                        </Field>
                        <Field label="Tahun Mulai">
                          <Input
                            size="sm"
                            placeholder="2020"
                            maxLength={4}
                            value={rwk.tahunMulai}
                            onChange={(e) =>
                              updatePekerjaan(rwk.id, {
                                tahunMulai: e.target.value.replace(/\D/g, ""),
                              })
                            }
                          />
                        </Field>
                        <Field label="Tahun Selesai">
                          <Input
                            size="sm"
                            placeholder="2023 / Sekarang"
                            value={rwk.tahunSelesai}
                            onChange={(e) =>
                              updatePekerjaan(rwk.id, {
                                tahunSelesai: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Lokasi / Unit Kerja">
                          <Input
                            size="sm"
                            placeholder="Bandara Soekarno-Hatta / Jakarta"
                            value={rwk.lokasi}
                            onChange={(e) =>
                              updatePekerjaan(rwk.id, { lokasi: e.target.value })
                            }
                          />
                        </Field>
                        <Button
                          size="sm"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => removePekerjaan(rwk.id)}
                          aria-label="Hapus riwayat pekerjaan"
                        >
                          <Icon>
                            <LuTrash2 />
                          </Icon>
                        </Button>
                      </Grid>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Separator />

            {/* f. Keterangan Organisasi (Opsional) */}
            <Box>
              <HStack justify="space-between" mb="3" flexWrap="wrap" gap="2">
                <Stack gap="0">
                  <Heading fontSize="sm" color="blue.700" textTransform="uppercase">
                    f. Keterangan Organisasi (Opsional)
                  </Heading>
                  <Text fontSize="xs" color="gray.500">
                    Kosongkan jika tidak memiliki keikutsertaan organisasi.
                  </Text>
                </Stack>
                <Button
                  size="xs"
                  variant="outline"
                  colorPalette="blue"
                  onClick={addOrganisasi}
                >
                  <Icon>
                    <LuPlus />
                  </Icon>
                  Tambah Organisasi
                </Button>
              </HStack>

              {(!form.riwayatOrganisasi || form.riwayatOrganisasi.length === 0) ? (
                <Text fontSize="xs" color="gray.500" fontStyle="italic">
                  Belum ada keterangan organisasi ditambahkan.
                </Text>
              ) : (
                <Stack gap="3">
                  {form.riwayatOrganisasi.map((rwo) => (
                    <Box
                      key={rwo.id}
                      bg="gray.50"
                      p="3"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="gray.200"
                    >
                      <Grid
                        templateColumns={{
                          base: "1fr",
                          md: "2fr 1.5fr 110px 130px 1.5fr 1.5fr auto",
                        }}
                        gap="2.5"
                        alignItems="end"
                      >
                        <Field label="Nama Organisasi">
                          <Input
                            size="sm"
                            placeholder="Nama organisasi profesi/kemasyarakatan"
                            value={rwo.namaOrganisasi}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, {
                                namaOrganisasi: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Kedudukan dlm Organisasi">
                          <Input
                            size="sm"
                            placeholder="Ketua / Anggota / Sekretaris"
                            value={rwo.kedudukan}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, {
                                kedudukan: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Tahun Mulai">
                          <Input
                            size="sm"
                            placeholder="2019"
                            maxLength={4}
                            value={rwo.tahunMulai}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, {
                                tahunMulai: e.target.value.replace(/\D/g, ""),
                              })
                            }
                          />
                        </Field>
                        <Field label="Tahun Selesai">
                          <Input
                            size="sm"
                            placeholder="2022 / Sekarang"
                            value={rwo.tahunSelesai}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, {
                                tahunSelesai: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Tempat / Kota">
                          <Input
                            size="sm"
                            placeholder="Jakarta / Surabaya"
                            value={rwo.tempat}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, { tempat: e.target.value })
                            }
                          />
                        </Field>
                        <Field label="Nama Pimpinan">
                          <Input
                            size="sm"
                            placeholder="Nama ketua/pimpinan"
                            value={rwo.namaPimpinan}
                            onChange={(e) =>
                              updateOrganisasi(rwo.id, {
                                namaPimpinan: e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Button
                          size="sm"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => removeOrganisasi(rwo.id)}
                          aria-label="Hapus keterangan organisasi"
                        >
                          <Icon>
                            <LuTrash2 />
                          </Icon>
                        </Button>
                      </Grid>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Separator />

            {/* g. Upload Berkas Persyaratan Diklat (Dipecah 8 kolom sesuai Direktorat) */}
            <Box>
              <Stack gap="1" mb="3">
                <Heading fontSize="sm" color="blue.700" textTransform="uppercase">
                  g. Upload Berkas Persyaratan Diklat (Per Jenis Berkas)
                </Heading>
                <Text fontSize="xs" color="gray.500">
                  PHOTO menerima gambar (JPG/PNG/WebP) atau PDF; seluruh berkas lainnya wajib
                  format PDF (.pdf).
                </Text>
              </Stack>

              <SimpleGrid columns={{ base: 1, md: 2 }} gap="3.5">
                {PARTICIPANT_BERKAS_LIST.map((req) => (
                  <Box
                    key={req.code}
                    p="3"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={
                      errors[`berkas_${req.code}`] ? "red.300" : "gray.200"
                    }
                    bg="white"
                  >
                    <FileUploadField
                      label={`${req.code} — ${req.description}`}
                      required={req.required}
                      kind={req.acceptKind}
                      value={form.berkas[req.code]}
                      onChange={(meta) => setBerkas(req.code, meta)}
                      errorText={errors[`berkas_${req.code}`]}
                      compact
                    />
                  </Box>
                ))}
              </SimpleGrid>
            </Box>
          </Stack>
        </DialogBody>

        <DialogFooter borderTopWidth="1px" borderColor="gray.100">
          <HStack gap="2" justify="flex-end" w="full">
            <Button variant="outline" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button colorPalette="blue" size="sm" onClick={handleSave}>
              {initialData ? "Simpan Perubahan Peserta" : "Tambahkan ke Kelas"}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
