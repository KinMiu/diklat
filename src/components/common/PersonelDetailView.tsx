import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
} from "@chakra-ui/react"
import { useEffect, useMemo, useState } from "react"
import {
  LuAward,
  LuBuilding2,
  LuChevronLeft,
  LuChevronRight,
  LuCopy,
  LuEye,
  LuEyeOff,
  LuFileText,
  LuQrCode,
  LuUser,
} from "react-icons/lu"
import { PARTICIPANT_BERKAS_LIST } from "@/constants/berkas"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { QrCode } from "@/components/ui/qr-code"
import { toaster } from "@/components/ui/toaster"
import { Tooltip } from "@/components/ui/tooltip"
import { getFileBlob } from "@/storage/fileStore"
import type {
  ParticipantProfileData,
  PersonelTrainingRecordItem,
  StoredFileMeta,
  VerifiedCertificateRecord,
} from "@/types/domain"
import {
  buildCertificateQrValue,
  formatDateId,
  formatDateRangeId,
  getCertificateValidity,
  resolveCertificateDates,
} from "@/utils/format"
import { FilePreviewModal } from "./FilePreviewModal"
import { ScoreDetailModal } from "./ScoreDetailModal"
import { SectionCard } from "./SectionCard"
import { StatusBadge } from "./StatusBadge"

interface PersonelDetailViewProps {
  participant: ParticipantProfileData
  certificates?: VerifiedCertificateRecord[]
  lemdikNames?: string[]
  trainingRecords?: PersonelTrainingRecordItem[]
  breadcrumbParentLabel: string
  backLabel?: string
  onBack: () => void
}

export function PersonelDetailView({
  participant,
  certificates = [],
  lemdikNames = [],
  trainingRecords,
  breadcrumbParentLabel,
  backLabel = "Kembali",
  onBack,
}: PersonelDetailViewProps) {
  const [previewFile, setPreviewFile] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)
  const [scoreCert, setScoreCert] = useState<VerifiedCertificateRecord | null>(null)
  const [qrCert, setQrCert] = useState<VerifiedCertificateRecord | null>(null)
  const [loadedPhoto, setLoadedPhoto] = useState<{
    fileId: string
    url: string | null
  } | null>(null)

  const photoFile = participant.berkas.PHOTO
  const isImagePhoto =
    !!photoFile &&
    (photoFile.mimeType.startsWith("image/") ||
      /\.(png|jpe?g|webp)$/i.test(photoFile.name))

  useEffect(() => {
    if (!photoFile || !isImagePhoto) return
    let cancelled = false
    let objectUrl: string | null = null

    getFileBlob(photoFile.id)
      .then((blob) => {
        if (cancelled) return
        if (blob && blob.type.startsWith("image/")) {
          objectUrl = URL.createObjectURL(blob)
          setLoadedPhoto({ fileId: photoFile.id, url: objectUrl })
        } else {
          setLoadedPhoto({ fileId: photoFile.id, url: null })
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedPhoto({ fileId: photoFile.id, url: null })
      })

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [photoFile, isImagePhoto])

  const photoUrl =
    photoFile && loadedPhoto?.fileId === photoFile.id ? loadedPhoto.url : null

  const initials = participant.namaLengkap
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase()

  const resolvedTrainingRecords: PersonelTrainingRecordItem[] = useMemo(() => {
    if (trainingRecords && trainingRecords.length > 0) {
      return trainingRecords
    }
    const list: PersonelTrainingRecordItem[] = []
    certificates.forEach((c) => {
      list.push({
        id: `cert-${c.id}`,
        sumber: "sistem",
        namaDiklat: c.programDiklat,
        namaAngkatan: c.namaAngkatan,
        penyelenggara: c.lemdikName,
        periode: formatDateRangeId(c.tanggalMulai, c.tanggalBerakhir),
        statusLabel: "Lulus & Tersertifikasi",
        statusColor: "green",
        nomorSertifikat: c.nomorSertifikat,
      })
    })
    participant.riwayatDiklat.forEach((rd) => {
      list.push({
        id: rd.id,
        sumber: "manual",
        namaDiklat: rd.namaDiklat,
        penyelenggara: rd.penyelenggara || "-",
        periode: rd.tahun || "-",
        statusLabel: "Riwayat Diklat",
        statusColor: "blue",
      })
    })
    return list
  }, [trainingRecords, certificates, participant.riwayatDiklat])

  return (
    <Stack gap="6">
      {/* Breadcrumb & Tombol Kembali */}
      <Flex
        justify="space-between"
        align={{ base: "start", sm: "center" }}
        flexWrap="wrap"
        gap="3"
      >
        <Stack gap="1">
          <HStack gap="1.5" fontSize="xs" color="gray.500" flexWrap="wrap">
            <Button
              variant="plain"
              size="xs"
              color="blue.600"
              p="0"
              h="auto"
              onClick={onBack}
            >
              {breadcrumbParentLabel}
            </Button>
            <Icon>
              <LuChevronRight />
            </Icon>
            <Text fontWeight="semibold" color="gray.700">
              {participant.namaLengkap}
            </Text>
          </HStack>
          <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
            Detail Profil Personel / Peserta
          </Heading>
        </Stack>

        <Button variant="outline" bg="white" size="sm" onClick={onBack}>
          <Icon>
            <LuChevronLeft />
          </Icon>
          {backLabel}
        </Button>
      </Flex>

      {/* Profile Hero Summary Banner */}
      <Box
        bg="linear-gradient(135deg, #0a1628 0%, #1a3a6b 100%)"
        borderRadius="2xl"
        p={{ base: "5", md: "6" }}
        color="white"
        shadow="sm"
      >
        <Flex
          gap="5"
          align={{ base: "start", sm: "center" }}
          justify="space-between"
          flexDir={{ base: "column", sm: "row" }}
        >
          <HStack gap="4" align="center">
            <Box
              w="20"
              h="24"
              rounded="xl"
              overflow="hidden"
              bg="whiteAlpha.200"
              borderWidth="2px"
              borderColor="whiteAlpha.300"
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              cursor={photoFile ? "pointer" : "default"}
              onClick={() => {
                if (photoFile) {
                  setPreviewFile({
                    file: photoFile,
                    title: `Pas Foto — ${participant.namaLengkap}`,
                  })
                }
              }}
            >
              {photoUrl ? (
                <Image
                  src={photoUrl}
                  alt={participant.namaLengkap}
                  w="full"
                  h="full"
                  objectFit="cover"
                />
              ) : (
                <Text fontSize="xl" fontWeight="black" color="white">
                  {initials || "PS"}
                </Text>
              )}
            </Box>

            <Stack gap="1.5">
              <Heading fontSize={{ base: "xl", md: "2xl" }} fontWeight="black">
                {participant.namaLengkap}
              </Heading>
              <HStack gap="2" flexWrap="wrap">
                <Badge
                  bg="blue.500"
                  color="white"
                  px="2.5"
                  py="0.5"
                  borderRadius="full"
                  fontFamily="mono"
                >
                  NIK: {participant.nik}
                </Badge>
                {participant.nomorPermohonan && (
                  <Badge
                    bg="whiteAlpha.200"
                    color="white"
                    px="2.5"
                    py="0.5"
                    borderRadius="full"
                    fontFamily="mono"
                  >
                    No. Permohonan: {participant.nomorPermohonan}
                  </Badge>
                )}
                {certificates.length > 0 && (
                  <Badge
                    colorPalette="green"
                    variant="solid"
                    px="2.5"
                    py="0.5"
                    borderRadius="full"
                  >
                    {certificates.length} Sertifikat Terverifikasi
                  </Badge>
                )}
              </HStack>
              {lemdikNames.length > 0 && (
                <HStack gap="1.5" fontSize="xs" color="blue.200">
                  <Icon>
                    <LuBuilding2 />
                  </Icon>
                  <Text>{lemdikNames.join(" · ")}</Text>
                </HStack>
              )}
            </Stack>
          </HStack>
        </Flex>
      </Box>

      {/* Biodata Diri Lengkap */}
      <SectionCard icon={<LuUser />} title="Biodata Diri">
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap="4">
          <InfoRow label="Nama Lengkap" value={participant.namaLengkap} />
          <InfoRow label="NIK (Primary Key)" value={participant.nik} mono />
          <InfoRow
            label="Tempat, Tanggal Lahir"
            value={`${participant.tempatLahir}, ${formatDateId(participant.tanggalLahir)}`}
          />
          <InfoRow
            label="Pendidikan Terakhir"
            value={participant.pendidikanTerakhir}
          />
          <InfoRow label="Email" value={participant.email} />
          <InfoRow label="No. HP" value={participant.noHp} />
          <Box gridColumn={{ base: "1 / -1", md: "span 3" }}>
            <InfoRow label="Alamat Lengkap" value={participant.alamat} />
          </Box>
        </SimpleGrid>
      </SectionCard>

      {/* Berkas Persyaratan Diklat (8 Berkas Terpecah) */}
      <SectionCard
        icon={<LuFileText />}
        title="Berkas Persyaratan Diklat"
        subtitle="Klik ikon mata biru untuk pratinjau dokumen PDF atau pas foto."
      >
        <SimpleGrid columns={{ base: 2, sm: 4 }} gap="3">
          {PARTICIPANT_BERKAS_LIST.map((req) => {
            const docFile = participant.berkas[req.code]
            return (
              <Flex
                key={req.code}
                justify="space-between"
                align="center"
                px="3.5"
                py="3"
                rounded="xl"
                borderWidth="1px"
                borderColor={docFile ? "blue.200" : "gray.200"}
                bg={docFile ? "blue.50/70" : "gray.50"}
                gap="2"
              >
                <Stack gap="0" minW="0">
                  <Text fontSize="xs" fontWeight="bold" color="gray.900">
                    {req.code}
                  </Text>
                  <Text fontSize="2xs" color="gray.500" lineClamp={1}>
                    {docFile ? docFile.name : "Tidak tersedia"}
                  </Text>
                </Stack>
                {docFile ? (
                  <Tooltip content={`Lihat ${req.description}`}>
                    <Button
                      size="xs"
                      variant="ghost"
                      colorPalette="blue"
                      onClick={() =>
                        setPreviewFile({
                          file: docFile,
                          title: `${req.code} — ${participant.namaLengkap}`,
                        })
                      }
                      aria-label={`Lihat berkas ${req.code}`}
                    >
                      <Icon fontSize="md">
                        <LuEye />
                      </Icon>
                    </Button>
                  </Tooltip>
                ) : (
                  <Tooltip content="Berkas tidak tersedia">
                    <Box color="red.400" px="1.5" display="inline-flex">
                      <Icon fontSize="md">
                        <LuEyeOff />
                      </Icon>
                    </Box>
                  </Tooltip>
                )}
              </Flex>
            )
          })}
        </SimpleGrid>
      </SectionCard>

      {/* PANEL 6 TAB TABEL - Disesuaikan dengan tema aplikasi (Navy / Blue / Slate) */}
      <Box
        bg="white"
        borderWidth="1px"
        borderColor="gray.200"
        rounded="2xl"
        shadow="xs"
        overflow="hidden"
      >
        <Tabs.Root defaultValue="pekerjaan" variant="plain" w="full">
          {/* Tab Header Strip - Menggunakan gaya clean tab bar selaras dengan tema website */}
          <Box
            bg="gray.50"
            borderBottomWidth="1px"
            borderColor="gray.200"
            px={{ base: "2", md: "3" }}
            pt="2"
            overflowX="auto"
          >
            <Tabs.List
              bg="transparent"
              borderBottom="none"
              gap="1"
              w="full"
              display="flex"
              flexWrap="nowrap"
            >
              <Tabs.Trigger
                value="pekerjaan"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Informasi Pekerjaan
              </Tabs.Trigger>

              <Tabs.Trigger
                value="pendidikan"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Informasi Pendidikan
              </Tabs.Trigger>

              <Tabs.Trigger
                value="organisasi"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Keterangan Organisasi
              </Tabs.Trigger>

              <Tabs.Trigger
                value="keluarga"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Informasi Keluarga
              </Tabs.Trigger>

              <Tabs.Trigger
                value="lisensi"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Sertifikat Kompetensi
                {certificates.length > 0 && (
                  <Badge
                    ml="1.5"
                    colorPalette="blue"
                    variant="solid"
                    borderRadius="full"
                    fontSize="2xs"
                    px="1.5"
                    py="0.5"
                  >
                    {certificates.length}
                  </Badge>
                )}
              </Tabs.Trigger>

              <Tabs.Trigger
                value="training"
                flex={{ base: "none", lg: "1" }}
                justifyContent="center"
                textAlign="center"
                color="gray.600"
                fontWeight="semibold"
                fontSize={{ base: "2xs", md: "xs" }}
                textTransform="uppercase"
                letterSpacing="normal"
                px={{ base: "2.5", md: "2.5", xl: "3" }}
                py="2.5"
                roundedTop="lg"
                cursor="pointer"
                whiteSpace="nowrap"
                borderBottomWidth="2px"
                borderColor="transparent"
                mb="-1px"
                transition="all 0.15s ease"
                _hover={{ color: "blue.700", bg: "blackAlpha.50" }}
                _selected={{
                  color: "blue.700",
                  fontWeight: "bold",
                  borderColor: "blue.600",
                  bg: "white",
                  shadow: "2xs",
                }}
              >
                Training Record
                {resolvedTrainingRecords.length > 0 && (
                  <Badge
                    ml="1.5"
                    colorPalette="blue"
                    variant="subtle"
                    borderRadius="full"
                    fontSize="2xs"
                    px="1.5"
                    py="0.5"
                  >
                    {resolvedTrainingRecords.length}
                  </Badge>
                )}
              </Tabs.Trigger>
            </Tabs.List>
          </Box>

          {/* Tab Content Tables - Clean layout matching website table design */}
          <Box bg="white">
            {/* 1. INFORMASI PEKERJAAN */}
            <Tabs.Content value="pekerjaan" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="14"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Perusahaan
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Jabatan
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun Mulai
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun Selesai
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Lokasi
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {!participant.riwayatPekerjaan ||
                    participant.riwayatPekerjaan.length === 0 ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={6}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada data riwayat pekerjaan.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      participant.riwayatPekerjaan.map((rwk, idx) => (
                        <Table.Row key={rwk.id} _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            {idx + 1}
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            {rwk.namaPerusahaan}
                          </Table.Cell>
                          <Table.Cell color="gray.700" fontSize="xs">
                            {rwk.jabatan || "-"}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color="gray.600" fontSize="xs">
                            {rwk.tahunMulai || "-"}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color="gray.600" fontSize="xs">
                            {rwk.tahunSelesai || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {rwk.lokasi || "-"}
                          </Table.Cell>
                        </Table.Row>
                      ))
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>

            {/* 2. INFORMASI PENDIDIKAN */}
            <Tabs.Content value="pendidikan" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="14"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="44"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Jenjang
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Sekolah / Institusi
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun Lulus
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {!participant.riwayatPendidikan ||
                    participant.riwayatPendidikan.length === 0 ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={4}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada data riwayat pendidikan.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      participant.riwayatPendidikan.map((rp, idx) => (
                        <Table.Row key={rp.id} _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            {idx + 1}
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            {rp.jenjang}
                          </Table.Cell>
                          <Table.Cell color="gray.700" fontSize="xs">
                            {rp.namaInstitusi}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color="gray.600" fontSize="xs">
                            {rp.tahunLulus}
                          </Table.Cell>
                        </Table.Row>
                      ))
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>

            {/* 3. KETERANGAN ORGANISASI */}
            <Tabs.Content value="organisasi" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="14"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Organisasi
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Kedudukan
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun Mulai
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun Selesai
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tempat
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Pimpinan
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {!participant.riwayatOrganisasi ||
                    participant.riwayatOrganisasi.length === 0 ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={7}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada data keterangan organisasi.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      participant.riwayatOrganisasi.map((rwo, idx) => (
                        <Table.Row key={rwo.id} _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            {idx + 1}
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            {rwo.namaOrganisasi}
                          </Table.Cell>
                          <Table.Cell color="gray.700" fontSize="xs">
                            {rwo.kedudukan || "-"}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color="gray.600" fontSize="xs">
                            {rwo.tahunMulai || "-"}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color="gray.600" fontSize="xs">
                            {rwo.tahunSelesai || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {rwo.tempat || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {rwo.namaPimpinan || "-"}
                          </Table.Cell>
                        </Table.Row>
                      ))
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>

            {/* 4. INFORMASI KELUARGA */}
            <Tabs.Content value="keluarga" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="14"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="44"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Hubungan
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Lengkap
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tempat / Tgl Lahir
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {!participant.riwayatKeluarga?.namaAyah &&
                    !participant.riwayatKeluarga?.namaIbu ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={4}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada data keluarga.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      <>
                        <Table.Row _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            1
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            Ayah Kandung
                          </Table.Cell>
                          <Table.Cell fontWeight="medium" color="gray.800" fontSize="xs">
                            {participant.riwayatKeluarga?.namaAyah || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {participant.riwayatKeluarga?.ttlAyah || "-"}
                          </Table.Cell>
                        </Table.Row>
                        <Table.Row _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            2
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            Ibu Kandung
                          </Table.Cell>
                          <Table.Cell fontWeight="medium" color="gray.800" fontSize="xs">
                            {participant.riwayatKeluarga?.namaIbu || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {participant.riwayatKeluarga?.ttlIbu || "-"}
                          </Table.Cell>
                        </Table.Row>
                      </>
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>

            {/* 5. SERTIFIKAT KOMPETENSI */}
            <Tabs.Content value="lisensi" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="12"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="44"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No. Sertifikat
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Program Diklat
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Lembaga Diklat
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Angkatan / Batch
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="32"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tanggal Terbit
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="36"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Berlaku Hingga
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="28"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Status
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="20"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nilai
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="auto"
                        minW="48"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Aksi
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {certificates.length === 0 ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={10}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada data sertifikat kompetensi terverifikasi.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      certificates.map((cert, idx) => {
                        const dates = resolveCertificateDates(cert)
                        const validity = getCertificateValidity(dates.berlakuHingga)

                        return (
                          <Table.Row key={cert.id} _hover={{ bg: "gray.50/80" }}>
                            <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                              {idx + 1}
                            </Table.Cell>
                            <Table.Cell>
                              <Badge
                                colorPalette="green"
                                variant="subtle"
                                fontFamily="mono"
                                fontSize="xs"
                                px="2.5"
                                py="0.5"
                                borderRadius="md"
                              >
                                {cert.nomorSertifikat}
                              </Badge>
                            </Table.Cell>
                            <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                              {cert.programDiklat}
                            </Table.Cell>
                            <Table.Cell color="gray.700" fontSize="xs">
                              {cert.lemdikName}
                            </Table.Cell>
                            <Table.Cell color="gray.600" fontSize="xs">
                              {cert.namaAngkatan}
                            </Table.Cell>
                            <Table.Cell color="gray.600" fontSize="xs">
                              {formatDateId(dates.tanggalTerbit)}
                            </Table.Cell>
                            <Table.Cell>
                              <Stack gap="1">
                                <Text fontSize="xs" color="gray.800" fontWeight="medium">
                                  {formatDateId(dates.berlakuHingga)}
                                </Text>
                                <HStack gap="1">
                                  <StatusBadge
                                    variant="validity"
                                    status={validity.status}
                                    size="sm"
                                  />
                                  {validity.status === "akan_berakhir" && (
                                    <Badge colorPalette="orange" size="sm">
                                      {validity.daysRemaining}h
                                    </Badge>
                                  )}
                                </HStack>
                              </Stack>
                            </Table.Cell>
                            <Table.Cell>
                              <StatusBadge
                                variant="kelulusan"
                                status={cert.statusKelulusan}
                                size="sm"
                              />
                            </Table.Cell>
                            <Table.Cell
                              textAlign="center"
                              fontWeight="bold"
                              color="gray.900"
                              fontSize="xs"
                            >
                              {cert.nilaiAkhir.toFixed(2)}
                            </Table.Cell>
                            <Table.Cell>
                              <HStack gap="1.5" justify="center" flexWrap="wrap">
                                {cert.sertifikatFile && (
                                  <Tooltip content="Pratinjau PDF Sertifikat">
                                    <Button
                                      size="xs"
                                      colorPalette="green"
                                      onClick={() =>
                                        setPreviewFile({
                                          file: cert.sertifikatFile!,
                                          title: `Sertifikat ${cert.nomorSertifikat}`,
                                        })
                                      }
                                    >
                                      <Icon>
                                        <LuEye />
                                      </Icon>
                                      PDF
                                    </Button>
                                  </Tooltip>
                                )}
                                <Tooltip content="Lihat & Unduh QR Code">
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    colorPalette="blue"
                                    onClick={() => setQrCert(cert)}
                                  >
                                    <Icon>
                                      <LuQrCode />
                                    </Icon>
                                    QR
                                  </Button>
                                </Tooltip>
                                <Tooltip content="Rincian Nilai (Ujian Tulis & Praktik)">
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    colorPalette="purple"
                                    onClick={() => setScoreCert(cert)}
                                  >
                                    <Icon>
                                      <LuAward />
                                    </Icon>
                                    Nilai
                                  </Button>
                                </Tooltip>
                              </HStack>
                            </Table.Cell>
                          </Table.Row>
                        )
                      })
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>

            {/* 6. TRAINING RECORD */}
            <Tabs.Content value="training" p="0">
              <Box overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader
                        w="12"
                        textAlign="center"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        No
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Nama Diklat / Training
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Penyelenggara / Lembaga
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="36"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Tahun / Periode
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="40"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Sumber Data
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        w="28"
                        color="gray.700"
                        fontWeight="semibold"
                        fontSize="xs"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        py="3.5"
                      >
                        Status / Hasil
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {resolvedTrainingRecords.length === 0 ? (
                      <Table.Row>
                        <Table.Cell
                          colSpan={6}
                          textAlign="center"
                          py="10"
                          color="gray.400"
                          fontStyle="italic"
                          fontSize="xs"
                        >
                          Belum ada riwayat training tercatat.
                        </Table.Cell>
                      </Table.Row>
                    ) : (
                      resolvedTrainingRecords.map((rec, idx) => (
                        <Table.Row key={rec.id} _hover={{ bg: "gray.50/80" }}>
                          <Table.Cell textAlign="center" color="gray.500" fontSize="xs">
                            {idx + 1}
                          </Table.Cell>
                          <Table.Cell fontWeight="semibold" color="gray.900" fontSize="xs">
                            {rec.namaDiklat}
                          </Table.Cell>
                          <Table.Cell color="gray.700" fontSize="xs">
                            {rec.penyelenggara || "-"}
                          </Table.Cell>
                          <Table.Cell color="gray.600" fontSize="xs">
                            {rec.periode || "-"}
                          </Table.Cell>
                          <Table.Cell>
                            <Badge
                              colorPalette={
                                rec.sumber === "sistem" ? "green" : "blue"
                              }
                              variant="subtle"
                              size="sm"
                              borderRadius="full"
                            >
                              {rec.sumber === "sistem"
                                ? "Sertifikasi Resmi"
                                : "Riwayat Diklat Peserta"}
                            </Badge>
                          </Table.Cell>
                          <Table.Cell>
                            <Badge
                              colorPalette={rec.statusColor}
                              variant="subtle"
                              size="sm"
                              borderRadius="full"
                            >
                              {rec.statusLabel}
                            </Badge>
                          </Table.Cell>
                        </Table.Row>
                      ))
                    )}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Tabs.Content>
          </Box>
        </Tabs.Root>
      </Box>

      {/* Modal Pratinjau File / PDF */}
      <FilePreviewModal
        file={previewFile?.file ?? null}
        title={previewFile?.title}
        onClose={() => setPreviewFile(null)}
      />

      {/* Modal Rincian Nilai Ujian */}
      {scoreCert && (
        <ScoreDetailModal
          open={!!scoreCert}
          participantName={scoreCert.namaLengkap}
          nik={scoreCert.nik}
          scores={scoreCert.scores}
          statusKelulusan={scoreCert.statusKelulusan}
          onClose={() => setScoreCert(null)}
        />
      )}

      {/* Modal QR Code Sertifikat */}
      {qrCert && (
        <DialogRoot
          open={!!qrCert}
          onOpenChange={(details) => {
            if (!details.open) setQrCert(null)
          }}
          placement="center"
          size="md"
        >
          <DialogContent rounded="2xl">
            <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
              <DialogTitle fontSize="md" fontWeight="bold" color="gray.900">
                QR Code Sertifikat Kompetensi
              </DialogTitle>
              <DialogCloseTrigger />
            </DialogHeader>
            <DialogBody py="6">
              {(() => {
                const certUuid = qrCert.certificateUuid ?? qrCert.id
                return (
                  <Stack align="center" gap="4">
                    <Box textAlign="center">
                      <Text fontSize="sm" fontWeight="bold" color="gray.900">
                        {qrCert.programDiklat}
                      </Text>
                      <Text fontSize="xs" color="gray.500" fontFamily="mono">
                        {qrCert.nomorSertifikat}
                      </Text>
                      <HStack justify="center" gap="1.5" mt="1.5">
                        <Badge variant="subtle" colorPalette="blue" size="sm" fontFamily="mono" px="2">
                          UUID: {certUuid}
                        </Badge>
                        <IconButton
                          aria-label="Salin ID Verifikasi"
                          size="2xs"
                          variant="ghost"
                          colorPalette="gray"
                          onClick={() => {
                            void navigator.clipboard.writeText(certUuid)
                            toaster.create({
                              title: "ID Verifikasi Disalin",
                              description: certUuid,
                              type: "success",
                            })
                          }}
                        >
                          <Icon fontSize="xs">
                            <LuCopy />
                          </Icon>
                        </IconButton>
                      </HStack>
                    </Box>
                    <Box
                      p="4"
                      bg="white"
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="gray.200"
                      shadow="sm"
                    >
                      <QrCode
                        value={buildCertificateQrValue(certUuid)}
                        size={200}
                        downloadable
                        downloadName={`QR-${qrCert.nomorSertifikat}.jpg`}
                        downloadTitle="SERTIFIKAT KOMPETENSI"
                        downloadSubtitle={qrCert.programDiklat.toUpperCase()}
                        downloadInfo={[
                          { label: "ID Verifikasi", value: certUuid },
                          { label: "No. Sertifikat", value: qrCert.nomorSertifikat },
                          { label: "Nama Personel", value: qrCert.namaLengkap },
                          { label: "NIK", value: qrCert.nik },
                          { label: "Lemdik", value: qrCert.lemdikName },
                        ]}
                      />
                    </Box>
                    <Text fontSize="2xs" color="gray.500" textAlign="center" maxW="xs">
                      Scan QR code ini untuk memverifikasi keabsahan sertifikat pada menu Cek Sertifikat Publik.
                    </Text>
                  </Stack>
                )
              })()}
            </DialogBody>
          </DialogContent>
        </DialogRoot>
      )}
    </Stack>
  )
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value?: string
  mono?: boolean
}) {
  return (
    <Stack gap="0.5">
      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
        {label}
      </Text>
      <Text
        fontSize="sm"
        color="gray.900"
        fontWeight="medium"
        fontFamily={mono ? "mono" : undefined}
      >
        {value || "-"}
      </Text>
    </Stack>
  )
}
