import {
  Badge,
  Box,
  Button,
  Grid,
  HStack,
  Input,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useState } from "react"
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
import { Radio, RadioGroup } from "@/components/ui/radio"
import { toaster } from "@/components/ui/toaster"
import { KEWENANGAN_SHORT_CODE, type Kewenangan } from "@/constants/kewenangan"
import {
  calculateAverageScore,
  getExamScoreBreakdown,
  PASSING_SCORE_THRESHOLD,
} from "@/constants/penilaian"
import type { ParticipantExamResult } from "@/types/domain"
import { isValidScore } from "@/utils/validation"

interface ParticipantExamModalProps {
  open: boolean
  result: ParticipantExamResult | null
  programDiklat: Kewenangan
  readOnly?: boolean
  onSave: (updated: ParticipantExamResult) => void
  onClose: () => void
}

export function ParticipantExamModal(props: ParticipantExamModalProps) {
  const { open, result, onClose } = props
  if (!open || !result) return null
  return (
    <ParticipantExamModalContent
      key={result.participantId}
      {...props}
      result={result}
      onClose={onClose}
    />
  )
}

function ParticipantExamModalContent({
  open,
  result,
  programDiklat,
  readOnly = false,
  onSave,
  onClose,
}: Omit<ParticipantExamModalProps, "result"> & {
  result: ParticipantExamResult
}) {
  const [draft, setDraft] = useState<ParticipantExamResult>(() => {
    const cloned = structuredClone(result)
    const breakdown = getExamScoreBreakdown(cloned.scores)
    return {
      ...cloned,
      scores: {
        ujian_tulis: breakdown.ujianTulis,
        ujian_praktik: breakdown.ujianPraktik,
      },
    }
  })
  const [scoreInputs, setScoreInputs] = useState<{
    ujian_tulis: string
    ujian_praktik: string
  }>(() => {
    const breakdown = getExamScoreBreakdown(result.scores)
    return {
      ujian_tulis: String(breakdown.ujianTulis),
      ujian_praktik: String(breakdown.ujianPraktik),
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const liveAverage = calculateAverageScore(draft.scores)
  const shortCode = KEWENANGAN_SHORT_CODE[programDiklat] ?? "DIKLAT"
  const year = new Date().getFullYear()

  const handleScoreChange = (criterionId: "ujian_tulis" | "ujian_praktik", rawVal: string) => {
    const digitsOnly = rawVal.replace(/[^\d]/g, "")
    if (digitsOnly === "") {
      setScoreInputs((prev) => ({ ...prev, [criterionId]: "" }))
      setDraft((prev) => {
        if (!prev) return prev
        const nextScores = { ...prev.scores, [criterionId]: 0 }
        return {
          ...prev,
          scores: nextScores,
          nilaiAkhir: calculateAverageScore(nextScores),
        }
      })
      setErrors((prev) => ({ ...prev, [criterionId]: "" }))
      return
    }

    const normalizedNum = Math.min(100, Math.max(0, Number(digitsOnly)))
    setScoreInputs((prev) => ({ ...prev, [criterionId]: String(normalizedNum) }))
    setDraft((prev) => {
      if (!prev) return prev
      const nextScores = { ...prev.scores, [criterionId]: normalizedNum }
      return {
        ...prev,
        scores: nextScores,
        nilaiAkhir: calculateAverageScore(nextScores),
      }
    })
    setErrors((prev) => ({ ...prev, [criterionId]: "" }))
  }

  const handleScoreBlur = (criterionId: "ujian_tulis" | "ujian_praktik") => {
    if (scoreInputs[criterionId] === "") {
      setScoreInputs((prev) => ({ ...prev, [criterionId]: "0" }))
    }
  }

  const handleSave = () => {
    if (readOnly) {
      onClose()
      return
    }
    const e: Record<string, string> = {}
    const tulisVal = Number(draft.scores.ujian_tulis)
    const praktikVal = Number(draft.scores.ujian_praktik)
    if (!isValidScore(tulisVal)) {
      e.ujian_tulis = "Nilai Ujian Tulis harus antara 0–100."
    }
    if (!isValidScore(praktikVal)) {
      e.ujian_praktik = "Nilai Ujian Praktik harus antara 0–100."
    }
    if (!draft.evidenFile) {
      e.evidenFile = "File Eviden Ujian Tulis (.pdf) wajib diunggah."
    }
    if (!draft.videoPraktikFile) {
      e.videoPraktikFile = "File Video Ujian Praktik (.mp4 / .webm / .mov) wajib diunggah."
    }
    if (draft.statusKelulusan === "lulus") {
      if (!draft.nomorSertifikat?.trim()) {
        e.nomorSertifikat = "Nomor Sertifikat wajib diisi untuk peserta Lulus."
      }
      if (!draft.sertifikatFile) {
        e.sertifikatFile = "File PDF Sertifikat Kompetensi wajib diunggah untuk peserta Lulus."
      }
    }

    setErrors(e)
    if (Object.keys(e).length > 0) {
      toaster.error({
        title: "Data nilai / berkas belum lengkap",
        description:
          "Periksa kembali Nilai Ujian Tulis, Nilai Ujian Praktik, Eviden Tulis (PDF), Video Praktik, dan berkas sertifikat.",
      })
      return
    }

    onSave({
      ...draft,
      scores: {
        ujian_tulis: tulisVal,
        ujian_praktik: praktikVal,
      },
      nilaiAkhir: liveAverage,
      nomorSertifikat: draft.nomorSertifikat?.trim() || undefined,
    })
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
      <DialogContent maxW="860px" w="full" rounded="2xl">
        <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
          <Stack gap="0.5" pr="8">
            <DialogTitle fontSize="lg" fontWeight="bold" color="gray.900">
              {readOnly ? "Detail Nilai & Berkas Peserta" : "Input Nilai & Berkas Ujian Peserta"}
            </DialogTitle>
            <Text fontSize="xs" color="gray.500">
              {draft.namaLengkap} · NIK {draft.nik} · {programDiklat}
            </Text>
          </Stack>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody py="5" maxH="76vh" overflowY="auto">
          <Stack gap="6">
            {/* Ringkasan Nilai Akhir Live (50% Tulis + 50% Praktik) */}
            <HStack
              justify="space-between"
              bg="blue.50"
              borderWidth="1px"
              borderColor="blue.200"
              rounded="xl"
              p="4"
              flexWrap="wrap"
              gap="3"
            >
              <Stack gap="0">
                <Text fontSize="xs" fontWeight="bold" color="blue.700">
                  NILAI AKHIR (50% UJIAN TULIS + 50% UJIAN PRAKTIK)
                </Text>
                <Text fontSize="3xl" fontWeight="black" color="blue.900">
                  {liveAverage.toFixed(2)}
                </Text>
              </Stack>
              <Badge
                colorPalette={liveAverage >= PASSING_SCORE_THRESHOLD ? "green" : "orange"}
                size="lg"
                borderRadius="full"
                px="3.5"
              >
                {liveAverage >= PASSING_SCORE_THRESHOLD
                  ? `Memenuhi KKM (>= ${PASSING_SCORE_THRESHOLD})`
                  : `Di bawah KKM (< ${PASSING_SCORE_THRESHOLD})`}
              </Badge>
            </HStack>

            {/* 2 Komponen Penilaian Utama */}
            <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="4">
              {/* Bagian 1: Ujian Tulis */}
              <Box
                p="4"
                minW="0"
                bg="gray.50"
                borderWidth="1px"
                borderColor={errors.ujian_tulis || errors.evidenFile ? "red.300" : "gray.200"}
                rounded="xl"
              >
                <Stack gap="4">
                  <HStack justify="space-between" align="center">
                    <Text fontSize="sm" fontWeight="bold" color="gray.900">
                      1. Ujian Tulis
                    </Text>
                    <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                      Bobot 50%
                    </Badge>
                  </HStack>

                  <Field
                    label="Nilai Ujian Tulis (0–100)"
                    required
                    errorText={errors.ujian_tulis}
                    invalid={!!errors.ujian_tulis}
                  >
                    <Input
                      type="text"
                      inputMode="numeric"
                      bg="white"
                      fontWeight="bold"
                      disabled={readOnly}
                      value={scoreInputs.ujian_tulis}
                      onFocus={(e) => {
                        if (!readOnly && e.currentTarget.value === "0") {
                          e.currentTarget.select()
                        }
                      }}
                      onBlur={() => handleScoreBlur("ujian_tulis")}
                      onChange={(e) => handleScoreChange("ujian_tulis", e.target.value)}
                      aria-label="Nilai Ujian Tulis"
                    />
                  </Field>

                  <FileUploadField
                    label="Eviden Ujian Tulis (PDF)"
                    required
                    kind="pdf"
                    compact
                    disabled={readOnly}
                    value={draft.evidenFile}
                    onChange={(meta) => {
                      setDraft((prev) => (prev ? { ...prev, evidenFile: meta } : prev))
                      setErrors((prev) => ({ ...prev, evidenFile: "" }))
                    }}
                    errorText={errors.evidenFile}
                    helperText="Lembar jawaban / berita acara ujian tulis dalam format PDF (maks. 5 MB)."
                  />
                </Stack>
              </Box>

              {/* Bagian 2: Ujian Praktik */}
              <Box
                p="4"
                minW="0"
                bg="gray.50"
                borderWidth="1px"
                borderColor={
                  errors.ujian_praktik || errors.videoPraktikFile ? "red.300" : "gray.200"
                }
                rounded="xl"
              >
                <Stack gap="4">
                  <HStack justify="space-between" align="center">
                    <Text fontSize="sm" fontWeight="bold" color="gray.900">
                      2. Ujian Praktik
                    </Text>
                    <Badge colorPalette="purple" variant="subtle" borderRadius="full">
                      Bobot 50%
                    </Badge>
                  </HStack>

                  <Field
                    label="Nilai Ujian Praktik (0–100)"
                    required
                    errorText={errors.ujian_praktik}
                    invalid={!!errors.ujian_praktik}
                  >
                    <Input
                      type="text"
                      inputMode="numeric"
                      bg="white"
                      fontWeight="bold"
                      disabled={readOnly}
                      value={scoreInputs.ujian_praktik}
                      onFocus={(e) => {
                        if (!readOnly && e.currentTarget.value === "0") {
                          e.currentTarget.select()
                        }
                      }}
                      onBlur={() => handleScoreBlur("ujian_praktik")}
                      onChange={(e) => handleScoreChange("ujian_praktik", e.target.value)}
                      aria-label="Nilai Ujian Praktik"
                    />
                  </Field>

                  <FileUploadField
                    label="Video Ujian Praktik (MP4 / WebM / MOV)"
                    required
                    kind="video"
                    compact
                    disabled={readOnly}
                    value={draft.videoPraktikFile}
                    onChange={(meta) => {
                      setDraft((prev) => (prev ? { ...prev, videoPraktikFile: meta } : prev))
                      setErrors((prev) => ({ ...prev, videoPraktikFile: "" }))
                    }}
                    errorText={errors.videoPraktikFile}
                    helperText="Rekaman video unjuk kerja ujian praktik peserta (maks. 50 MB)."
                  />
                </Stack>
              </Box>
            </Grid>

            <Separator />

            {/* Status Kelulusan */}
            <Stack gap="2">
              <Text fontSize="xs" fontWeight="bold" color="gray.600" textTransform="uppercase">
                Keputusan Status Kelulusan
              </Text>
              <RadioGroup
                value={draft.statusKelulusan}
                disabled={readOnly}
                onValueChange={(details) => {
                  if (details.value === "lulus" || details.value === "tidak_lulus") {
                    setDraft((prev) =>
                      prev ? { ...prev, statusKelulusan: details.value as "lulus" | "tidak_lulus" } : prev,
                    )
                  }
                }}
              >
                <HStack gap="6">
                  <Radio value="lulus" colorPalette="green">
                    <Text fontSize="sm" fontWeight="semibold" color="green.700">
                      Lulus
                    </Text>
                  </Radio>
                  <Radio value="tidak_lulus" colorPalette="red">
                    <Text fontSize="sm" fontWeight="semibold" color="red.700">
                      Tidak Lulus
                    </Text>
                  </Radio>
                </HStack>
              </RadioGroup>
              {draft.statusKelulusan === "lulus" && liveAverage < PASSING_SCORE_THRESHOLD && (
                <Text fontSize="xs" color="orange.700">
                  Perhatian: Nilai akhir berada di bawah {PASSING_SCORE_THRESHOLD}, pastikan keputusan
                  kelulusan sesuai berita acara ujian.
                </Text>
              )}
            </Stack>

            <Separator />

            {/* Sertifikat Kompetensi (Wajib bila Lulus) */}
            <Box
              p="4"
              rounded="xl"
              borderWidth="1px"
              borderColor={draft.statusKelulusan === "lulus" ? "green.200" : "gray.200"}
              bg={draft.statusKelulusan === "lulus" ? "green.50/40" : "gray.50"}
            >
              <Stack gap="4">
                <HStack justify="space-between" flexWrap="wrap">
                  <Text fontSize="sm" fontWeight="bold" color="gray.800">
                    Sertifikat Kompetensi
                  </Text>
                  <Badge
                    colorPalette={draft.statusKelulusan === "lulus" ? "green" : "gray"}
                    borderRadius="full"
                  >
                    {draft.statusKelulusan === "lulus"
                      ? "Wajib untuk Peserta Lulus"
                      : "Opsional (Tidak Lulus)"}
                  </Badge>
                </HStack>

                <Field
                  label="Nomor Sertifikat Kompetensi"
                  required={draft.statusKelulusan === "lulus"}
                  helperText="Masa berlaku sertifikat (2 tahun) ditetapkan otomatis saat laporan ujian diverifikasi Inspektor Direktorat."
                  errorText={errors.nomorSertifikat}
                  invalid={!!errors.nomorSertifikat}
                >
                  <Input
                    bg="white"
                    disabled={readOnly}
                    placeholder={`Contoh: CERT-${shortCode}-${year}-0010`}
                    value={draft.nomorSertifikat ?? ""}
                    onChange={(e) => {
                      setDraft((prev) =>
                        prev ? { ...prev, nomorSertifikat: e.target.value } : prev,
                      )
                      setErrors((prev) => ({ ...prev, nomorSertifikat: "" }))
                    }}
                  />
                </Field>

                <FileUploadField
                  label="Upload File Sertifikat Kompetensi (PDF)"
                  required={draft.statusKelulusan === "lulus"}
                  kind="pdf"
                  disabled={readOnly}
                  value={draft.sertifikatFile}
                  onChange={(meta) => {
                    setDraft((prev) => (prev ? { ...prev, sertifikatFile: meta } : prev))
                    setErrors((prev) => ({ ...prev, sertifikatFile: "" }))
                  }}
                  errorText={errors.sertifikatFile}
                />
              </Stack>
            </Box>
          </Stack>
        </DialogBody>

        <DialogFooter borderTopWidth="1px" borderColor="gray.100">
          <HStack gap="2" justify="flex-end" w="full">
            <Button variant="outline" size="sm" onClick={onClose}>
              {readOnly ? "Tutup" : "Batal"}
            </Button>
            {!readOnly && (
              <Button colorPalette="blue" size="sm" onClick={handleSave}>
                Simpan Nilai & Berkas
              </Button>
            )}
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
