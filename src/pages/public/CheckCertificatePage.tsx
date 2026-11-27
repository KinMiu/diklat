import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from "@chakra-ui/react"
import { useCallback, useState } from "react"
import {
  LuAward,
  LuChevronLeft,
  LuCircleCheck,
  LuCircleX,
  LuPlane,
  LuQrCode,
  LuSearch,
  LuTriangleAlert,
} from "react-icons/lu"
import { useNavigate, useSearchParams } from "react-router-dom"
import { QrScanner } from "@/components/common/QrScanner"
import { StatusBadge } from "@/components/common/StatusBadge"
import { toaster } from "@/components/ui/toaster"
import {
  listVerifiedCertificatesAll,
  verifyCertificateByNumber,
} from "@/services/personelService"
import type { VerifiedCertificateRecord } from "@/types/domain"
import {
  extractCertificateNumberFromQr,
  formatDateId,
  getCertificateValidity,
  resolveCertificateDates,
} from "@/utils/format"

export default function CheckCertificatePage() {
  const [searchParams] = useSearchParams()
  const queryNomor = searchParams.get("nomor") ?? ""
  return <CheckCertificateContent key={queryNomor} initialQuery={queryNomor} />
}

function CheckCertificateContent({ initialQuery }: { initialQuery: string }) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<"nomor" | "qr">("nomor")
  const [initialLookup] = useState(() => {
    if (!initialQuery) {
      return {
        certNumber: "",
        checkedNumber: null as string | null,
        result: null as VerifiedCertificateRecord | null,
      }
    }
    const extracted = extractCertificateNumberFromQr(initialQuery)
    return {
      certNumber: extracted,
      checkedNumber: extracted || null,
      result: extracted ? verifyCertificateByNumber(extracted) : null,
    }
  })
  const [certNumber, setCertNumber] = useState(initialLookup.certNumber)
  const [checkedNumber, setCheckedNumber] = useState<string | null>(
    initialLookup.checkedNumber,
  )
  const [result, setResult] = useState<VerifiedCertificateRecord | null>(
    initialLookup.result,
  )
  const recentCertNumbers = listVerifiedCertificatesAll()
    .slice(0, 4)
    .map((c) => c.nomorSertifikat)

  const performLookup = useCallback((rawInput: string) => {
    const extracted = extractCertificateNumberFromQr(rawInput)
    if (!extracted) {
      toaster.error({
        title: "Nomor sertifikat kosong",
        description: "Masukkan nomor sertifikat atau pindai QR Code terlebih dahulu.",
      })
      return
    }
    setCertNumber(extracted)
    setCheckedNumber(extracted)
    const found = verifyCertificateByNumber(extracted)
    setResult(found)
    if (found) {
      const dates = resolveCertificateDates(found)
      const validity = getCertificateValidity(dates.berlakuHingga)
      if (validity.status === "kedaluwarsa") {
        toaster.create({
          title: "Sertifikat Kedaluwarsa",
          description: `Sertifikat atas nama ${found.namaLengkap} sudah habis masa berlaku 2 tahunnya.`,
          type: "warning",
        })
      } else if (validity.status === "akan_berakhir") {
        toaster.create({
          title: "Sertifikat Valid (Akan Berakhir)",
          description: `Terverifikasi atas nama ${found.namaLengkap} (${validity.daysRemaining} hari lagi).`,
          type: "info",
        })
      } else {
        toaster.create({
          title: "Sertifikat Valid & Aktif!",
          description: `Terverifikasi atas nama ${found.namaLengkap}.`,
          type: "success",
        })
      }
    } else {
      toaster.create({
        title: "Sertifikat Tidak Ditemukan",
        description: `Nomor ${extracted} tidak terdaftar atau belum terverifikasi Direktorat.`,
        type: "error",
      })
    }
  }, [])

  return (
    <Box bg="gray.50" minH="100vh">
      {/* Header Navbar */}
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
                  SIPPLP — Verifikasi Sertifikat Publik
                </Text>
                <Text fontSize="xs" color="gray.500" display={{ base: "none", sm: "block" }}>
                  Direktorat Keamanan Penerbangan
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

      {/* Hero Banner Ringkas */}
      <Box
        bg="linear-gradient(135deg, #050c1f 0%, #0a1628 55%, #1a3a6b 100%)"
        py={{ base: "8", md: "10" }}
        color="white"
        textAlign="center"
      >
        <Container maxW="3xl">
          <Stack gap="2" align="center">
            <Badge colorPalette="orange" size="md" px="3" py="1" borderRadius="full">
              Layanan Publik Direktorat
            </Badge>
            <Heading fontSize={{ base: "2xl", md: "3xl" }} fontWeight="black">
              Cek Keabsahan Sertifikat Kompetensi
            </Heading>
            <Text color="blue.100" fontSize="sm" maxW="xl">
              Verifikasi keaslian lisensi dan sertifikat personel keamanan penerbangan yang diterbitkan resmi oleh Direktorat Keamanan Penerbangan.
            </Text>
          </Stack>
        </Container>
      </Box>

      {/* Konten Utama */}
      <Container maxW="3xl" py={{ base: "6", md: "10" }}>
        <Stack gap="6">
          {/* Card Input Pencarian */}
          <Box
            bg="white"
            borderRadius="2xl"
            borderWidth="1px"
            borderColor="gray.200"
            p={{ base: "5", md: "7" }}
            shadow="sm"
          >
            <Tabs.Root
              value={activeTab}
              onValueChange={(d) => setActiveTab(d.value as "nomor" | "qr")}
              variant="subtle"
            >
              <Tabs.List mb="5">
                <Tabs.Trigger value="nomor">
                  <HStack gap="2">
                    <Icon>
                      <LuSearch />
                    </Icon>
                    <Text>Input Nomor Sertifikat</Text>
                  </HStack>
                </Tabs.Trigger>
                <Tabs.Trigger value="qr">
                  <HStack gap="2">
                    <Icon>
                      <LuQrCode />
                    </Icon>
                    <Text>Scan QR Code Kamera</Text>
                  </HStack>
                </Tabs.Trigger>
              </Tabs.List>

              {/* Tab 1: Input Nomor Manual */}
              <Tabs.Content value="nomor">
                <Stack gap="3">
                  <Text fontSize="xs" fontWeight="semibold" color="gray.600">
                    Masukkan nomor sertifikat kompetensi:
                  </Text>
                  <HStack gap="2">
                    <Input
                      placeholder="Contoh: CERT-BAVSEC-2026-0001"
                      value={certNumber}
                      onChange={(e) => setCertNumber(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") performLookup(certNumber)
                      }}
                      size="lg"
                      fontFamily="mono"
                      borderRadius="xl"
                      textTransform="uppercase"
                    />
                    <Button
                      colorPalette="blue"
                      size="lg"
                      px="6"
                      onClick={() => performLookup(certNumber)}
                    >
                      <Icon>
                        <LuSearch />
                      </Icon>
                      Periksa
                    </Button>
                  </HStack>

                  {recentCertNumbers.length > 0 && (
                    <HStack gap="2" pt="1" flexWrap="wrap">
                      <Text fontSize="2xs" color="gray.500">
                        Contoh tersimpan:
                      </Text>
                      {recentCertNumbers.map((num) => (
                        <Button
                          key={num}
                          size="2xs"
                          variant="outline"
                          fontFamily="mono"
                          onClick={() => {
                            setCertNumber(num)
                            performLookup(num)
                          }}
                        >
                          {num}
                        </Button>
                      ))}
                    </HStack>
                  )}
                </Stack>
              </Tabs.Content>

              {/* Tab 2: Pindai QR Scanner Kamera */}
              <Tabs.Content value="qr">
                <QrScanner
                  onDecoded={(raw) => {
                    setActiveTab("nomor")
                    performLookup(raw)
                  }}
                />
              </Tabs.Content>
            </Tabs.Root>
          </Box>

          {/* Hasil Verifikasi: DITEMUKAN */}
          {checkedNumber && result && (() => {
            const dates = resolveCertificateDates(result)
            const validity = getCertificateValidity(dates.berlakuHingga)
            const isExpired = validity.status === "kedaluwarsa"

            return (
              <Box
                bg="white"
                borderRadius="2xl"
                borderWidth="2px"
                borderColor={isExpired ? "red.500" : "green.500"}
                overflow="hidden"
                shadow="md"
              >
                {/* Header Banner */}
                <HStack
                  bg={isExpired ? "red.600" : "green.600"}
                  color="white"
                  px="6"
                  py="4"
                  justify="space-between"
                  flexWrap="wrap"
                  gap="2"
                >
                  <HStack gap="3">
                    <Icon fontSize="2xl">
                      {isExpired ? <LuTriangleAlert /> : <LuCircleCheck />}
                    </Icon>
                    <Stack gap="0">
                      <Heading fontSize="md" fontWeight="bold">
                        {isExpired
                          ? "Sertifikat Terdaftar — Masa Berlaku Habis (Kedaluwarsa)"
                          : "Sertifikat Valid & Aktif — Terverifikasi Direktorat"}
                      </Heading>
                      <Text fontSize="xs" color={isExpired ? "red.100" : "green.100"}>
                        {isExpired
                          ? "Sertifikat ini asli dan tercatat di Direktorat, namun masa berlaku 2 tahunnya telah berakhir. Diperlukan diklat perpanjangan (recurrent)."
                          : "Terdaftar resmi pada Daftar Personil Terverifikasi Direktorat Keamanan Penerbangan"}
                      </Text>
                    </Stack>
                  </HStack>
                  <HStack gap="2">
                    <StatusBadge variant="validity" status={validity.status} size="md" />
                    <Badge bg="whiteAlpha.200" color="white" px="3" py="1" borderRadius="full">
                      {result.nomorSertifikat}
                    </Badge>
                  </HStack>
                </HStack>

                {/* Body: Ringkas & Menjaga Privasi Data (Hanya 4 Informasi) */}
                <Box p={{ base: "5", md: "6" }}>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
                    {/* 1. Nama */}
                    <CertInfo label="Nama" value={result.namaLengkap} highlight />

                    {/* 2. Tempat, Tanggal Lahir */}
                    <CertInfo
                      label="Tempat, Tanggal Lahir"
                      value={`${result.tempatLahir}, ${formatDateId(result.tanggalLahir)}`}
                    />

                    {/* 3. Lulus Pelatihan */}
                    <Stack gap="1">
                      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
                        Lulus Pelatihan
                      </Text>
                      <HStack gap="2" align="center" flexWrap="wrap">
                        <Text fontSize="sm" fontWeight="bold" color="gray.900">
                          {result.programDiklat}
                        </Text>
                        <Badge colorPalette="green" variant="subtle" size="sm" borderRadius="full">
                          Lulus
                        </Badge>
                      </HStack>
                    </Stack>

                    {/* 4. Tanggal Berakhir Sertifikat */}
                    <Stack gap="1">
                      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
                        Tanggal Berakhir Sertifikat
                      </Text>
                      <HStack gap="2" align="center" flexWrap="wrap">
                        <Text fontSize="sm" fontWeight="bold" color={isExpired ? "red.600" : "gray.900"}>
                          {formatDateId(dates.berlakuHingga)}
                        </Text>
                        <StatusBadge variant="validity" status={validity.status} size="sm" />
                        {validity.status === "akan_berakhir" && (
                          <Badge colorPalette="orange" size="xs">
                            {validity.daysRemaining} hari lagi
                          </Badge>
                        )}
                      </HStack>
                    </Stack>
                  </SimpleGrid>
                </Box>
              </Box>
            )
          })()}

          {/* Hasil Verifikasi: TIDAK DITEMUKAN */}
          {checkedNumber && !result && (
            <Box
              bg="white"
              borderRadius="2xl"
              borderWidth="2px"
              borderColor="red.400"
              p="6"
              shadow="sm"
            >
              <HStack gap="4" align="start">
                <Box
                  w="12"
                  h="12"
                  bg="red.100"
                  rounded="xl"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <Icon fontSize="2xl" color="red.600">
                    <LuCircleX />
                  </Icon>
                </Box>
                <Stack gap="1.5">
                  <Heading fontSize="md" color="red.700">
                    Sertifikat Tidak Terdaftar / Belum Terverifikasi
                  </Heading>
                  <Text fontSize="sm" color="gray.700">
                    Nomor sertifikat <b>{checkedNumber}</b> tidak ditemukan pada database
                    Daftar Personil Terverifikasi Direktorat Keamanan Penerbangan.
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    Pastikan penulisan nomor sertifikat sudah benar atau pelaporan ujian
                    komprehensif dari Lembaga Diklat telah diverifikasi oleh Inspektor
                    Direktorat.
                  </Text>
                </Stack>
              </HStack>
            </Box>
          )}

          {!checkedNumber && (
            <Box
              bg="blue.50"
              borderWidth="1px"
              borderColor="blue.100"
              rounded="2xl"
              p="5"
              textAlign="center"
            >
              <HStack justify="center" gap="2" color="blue.700">
                <Icon>
                  <LuAward />
                </Icon>
                <Text fontSize="xs" fontWeight="medium">
                  Hanya sertifikat dari peserta Lulus yang pelaporan ujian komprehensifnya
                  telah berstatus Terverifikasi Direktorat yang tampil sebagai Valid.
                </Text>
              </HStack>
            </Box>
          )}
        </Stack>
      </Container>
    </Box>
  )
}

function CertInfo({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <Stack gap="0.5">
      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
        {label}
      </Text>
      <Text
        fontSize={highlight ? "md" : "sm"}
        fontWeight={highlight ? "bold" : "semibold"}
        color={highlight ? "gray.900" : "gray.800"}
      >
        {value || "-"}
      </Text>
    </Stack>
  )
}
