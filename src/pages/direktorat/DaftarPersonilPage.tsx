import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { useMemo, useState } from "react"
import {
  LuAward,
  LuBuilding2,
  LuDownload,
  LuEye,
  LuSearch,
  LuUsers,
} from "react-icons/lu"
import { useNavigate, useSearchParams } from "react-router-dom"
import { StatusBadge } from "@/components/common/StatusBadge"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { toaster } from "@/components/ui/toaster"
import { MASTER_KEWENANGAN } from "@/constants/kewenangan"
import { listLemdik } from "@/services/lemdikService"
import { listGroupedPersonelAll } from "@/services/personelService"
import { downloadCsv } from "@/utils/csv"
import {
  formatDateId,
  formatDateRangeId,
  getCertificateValidity,
  resolveCertificateDates,
} from "@/utils/format"

export default function DaftarPersonilPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const allLemdik = useMemo(() => listLemdik(), [])
  const personelList = useMemo(() => listGroupedPersonelAll(), [])

  const initialProgram = searchParams.get("program") || "all"
  const initialLemdik = searchParams.get("lemdik") || "all"

  const [search, setSearch] = useState("")
  const [lemdikFilter, setLemdikFilter] = useState(initialLemdik)
  const [programFilter, setProgramFilter] = useState(initialProgram)

  const filtered = useMemo(() => {
    return personelList.filter((person) => {
      if (
        lemdikFilter !== "all" &&
        !person.sertifikatList.some((c) => c.lemdikId === lemdikFilter)
      ) {
        return false
      }
      if (
        programFilter !== "all" &&
        !person.sertifikatList.some((c) => c.programDiklat === programFilter)
      ) {
        return false
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const matchBasic =
          person.nik.toLowerCase().includes(q) ||
          person.namaLengkap.toLowerCase().includes(q)
        const matchCert = person.sertifikatList.some(
          (c) =>
            c.nomorSertifikat.toLowerCase().includes(q) ||
            c.lemdikName.toLowerCase().includes(q) ||
            c.programDiklat.toLowerCase().includes(q),
        )
        return matchBasic || matchCert
      }
      return true
    })
  }, [personelList, lemdikFilter, programFilter, search])

  const totalCertificates = useMemo(
    () => personelList.reduce((acc, p) => acc + p.sertifikatList.length, 0),
    [personelList],
  )

  const handleExportCsv = () => {
    const headers = [
      "NIK",
      "Nama Personel",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Pendidikan Terakhir",
      "Nomor Sertifikat",
      "Program Diklat",
      "Lembaga Diklat",
      "Batch / Angkatan",
      "Pelaksanaan",
      "Nilai Akhir",
      "Status Kelulusan",
      "Diverifikasi Oleh",
      "Tanggal Terbit",
      "Berlaku Hingga",
      "Status Masa Berlaku",
    ]

    const rows: Array<Array<string | number>> = []
    for (const person of filtered) {
      for (const cert of person.sertifikatList) {
        if (lemdikFilter !== "all" && cert.lemdikId !== lemdikFilter) continue
        if (programFilter !== "all" && cert.programDiklat !== programFilter) continue

        const dates = resolveCertificateDates(cert)
        const validity = getCertificateValidity(dates.berlakuHingga)

        rows.push([
          person.nik,
          person.namaLengkap,
          person.tempatLahir,
          formatDateId(person.tanggalLahir),
          person.pendidikanTerakhir,
          cert.nomorSertifikat,
          cert.programDiklat,
          cert.lemdikName,
          cert.namaAngkatan,
          formatDateRangeId(cert.tanggalMulai, cert.tanggalBerakhir),
          cert.nilaiAkhir.toFixed(2),
          "LULUS",
          cert.verifiedBy,
          formatDateId(dates.tanggalTerbit),
          formatDateId(dates.berlakuHingga),
          validity.label,
        ])
      }
    }

    if (rows.length === 0) {
      toaster.error({
        title: "Tidak ada data untuk diekspor",
        description: "Sesuaikan filter terlebih dahulu.",
      })
      return
    }

    const stamp = new Date().toISOString().slice(0, 10)
    downloadCsv(`daftar-personil-terverifikasi-${stamp}.csv`, headers, rows)
    toaster.success({
      title: "Export CSV berhasil",
      description: `${rows.length} baris sertifikat personel diekspor dengan aman.`,
    })
  }

  return (
    <Stack gap="6">
      <Flex justify="space-between" align={{ base: "start", sm: "center" }} flexWrap="wrap" gap="3">
        <Stack gap="1">
          <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
            Daftar Personil Terverifikasi
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Seluruh personel penerbangan yang telah lulus dan terverifikasi dari semua
            Lembaga Diklat.
          </Text>
        </Stack>
        <Button colorPalette="blue" size="sm" onClick={handleExportCsv}>
          <Icon>
            <LuDownload />
          </Icon>
          Export CSV
        </Button>
      </Flex>

      <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
          <HStack justify="space-between">
            <Stack gap="0.5">
              <Text fontSize="xs" color="gray.500" fontWeight="medium">
                Total Personel Unik (NIK)
              </Text>
              <Text fontSize="2xl" fontWeight="black" color="gray.900">
                {personelList.length}
              </Text>
            </Stack>
            <Box w="10" h="10" bg="blue.50" rounded="xl" display="flex" alignItems="center" justifyContent="center">
              <Icon color="blue.600" fontSize="lg">
                <LuUsers />
              </Icon>
            </Box>
          </HStack>
        </Box>
        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
          <HStack justify="space-between">
            <Stack gap="0.5">
              <Text fontSize="xs" color="gray.500" fontWeight="medium">
                Total Sertifikat Terverifikasi
              </Text>
              <Text fontSize="2xl" fontWeight="black" color="gray.900">
                {totalCertificates}
              </Text>
            </Stack>
            <Box w="10" h="10" bg="green.50" rounded="xl" display="flex" alignItems="center" justifyContent="center">
              <Icon color="green.600" fontSize="lg">
                <LuAward />
              </Icon>
            </Box>
          </HStack>
        </Box>
        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
          <HStack justify="space-between">
            <Stack gap="0.5">
              <Text fontSize="xs" color="gray.500" fontWeight="medium">
                Lembaga Diklat Aktif
              </Text>
              <Text fontSize="2xl" fontWeight="black" color="gray.900">
                {allLemdik.length}
              </Text>
            </Stack>
            <Box w="10" h="10" bg="orange.50" rounded="xl" display="flex" alignItems="center" justifyContent="center">
              <Icon color="orange.600" fontSize="lg">
                <LuBuilding2 />
              </Icon>
            </Box>
          </HStack>
        </Box>
      </SimpleGrid>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        <Stack gap="4">
          <Flex gap="3" flexDir={{ base: "column", lg: "row" }}>
            <Box pos="relative" flex="1">
              <Box pos="absolute" left="3" top="50%" transform="translateY(-50%)" color="gray.400" zIndex="1">
                <Icon fontSize="sm">
                  <LuSearch />
                </Icon>
              </Box>
              <Input
                pl="9"
                placeholder="Cari NIK, Nama Personel, atau Nomor Sertifikat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Box>
            <Box w={{ base: "full", lg: "260px" }}>
              <NativeSelectRoot>
                <NativeSelectField
                  value={lemdikFilter}
                  onChange={(e) => setLemdikFilter(e.target.value)}
                  items={[
                    { value: "all", label: "Semua Lembaga Diklat" },
                    ...allLemdik.map((l) => ({ value: l.id, label: l.nama })),
                  ]}
                />
              </NativeSelectRoot>
            </Box>
            <Box w={{ base: "full", lg: "240px" }}>
              <NativeSelectRoot>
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

          {filtered.length === 0 ? (
            <Box py="12" textAlign="center" color="gray.500">
              <Text fontSize="sm">Tidak ada data personil yang sesuai filter.</Text>
            </Box>
          ) : (
            <>
              <Box display={{ base: "none", lg: "block" }} overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                      <Table.ColumnHeader>NIK</Table.ColumnHeader>
                      <Table.ColumnHeader>Nama Personel</Table.ColumnHeader>
                      <Table.ColumnHeader>Lembaga Diklat</Table.ColumnHeader>
                      <Table.ColumnHeader>Sertifikat & Program Kompetensi</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {filtered.map((person, idx) => (
                      <Table.Row key={person.nik}>
                        <Table.Cell>{idx + 1}</Table.Cell>
                        <Table.Cell fontFamily="mono" fontSize="xs" fontWeight="semibold">
                          {person.nik}
                        </Table.Cell>
                        <Table.Cell>
                          <Stack gap="0">
                            <Text fontWeight="semibold" color="gray.900">
                              {person.namaLengkap}
                            </Text>
                            <Text fontSize="xs" color="gray.500">
                              {person.tempatLahir}, {formatDateId(person.tanggalLahir)}
                            </Text>
                          </Stack>
                        </Table.Cell>
                        <Table.Cell fontSize="xs" fontWeight="medium" color="gray.700">
                          {person.lemdikNames.join(", ")}
                        </Table.Cell>
                        <Table.Cell>
                          <Stack gap="1.5">
                            {person.sertifikatList.map((cert) => {
                              const dates = resolveCertificateDates(cert)
                              const validity = getCertificateValidity(dates.berlakuHingga)
                              return (
                                <HStack key={cert.id} gap="1.5" flexWrap="wrap" align="center">
                                  <Badge colorPalette="green" variant="subtle" borderRadius="full">
                                    {cert.programDiklat}
                                  </Badge>
                                  <Text fontSize="xs" fontFamily="mono" fontWeight="semibold">
                                    {cert.nomorSertifikat}
                                  </Text>
                                  <Text fontSize="2xs" color="gray.500">
                                    · Berlaku s.d. {formatDateId(dates.berlakuHingga)}
                                  </Text>
                                  <StatusBadge variant="validity" status={validity.status} size="sm" />
                                </HStack>
                              )
                            })}
                          </Stack>
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            size="xs"
                            variant="outline"
                            colorPalette="blue"
                            onClick={() => navigate(`/direktorat/personil/${person.nik}`)}
                          >
                            <Icon>
                              <LuEye />
                            </Icon>
                            Detail & QR
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Box>

              {/* Mobile Cards */}
              <Stack gap="3" display={{ base: "flex", lg: "none" }}>
                {filtered.map((person) => (
                  <Box key={person.nik} borderWidth="1px" borderColor="gray.200" rounded="xl" p="4">
                    <Stack gap="2">
                      <Stack gap="0">
                        <Text fontWeight="bold" fontSize="sm">
                          {person.namaLengkap}
                        </Text>
                        <Text fontSize="xs" fontFamily="mono" color="gray.500">
                          NIK: {person.nik}
                        </Text>
                        <Text fontSize="xs" color="gray.600">
                          {person.lemdikNames.join(", ")}
                        </Text>
                      </Stack>
                      <Stack gap="1">
                        {person.sertifikatList.map((cert) => {
                          const dates = resolveCertificateDates(cert)
                          const validity = getCertificateValidity(dates.berlakuHingga)
                          return (
                            <HStack key={cert.id} gap="1.5" flexWrap="wrap" align="center">
                              <Badge colorPalette="green" variant="subtle" borderRadius="full">
                                {cert.programDiklat}
                              </Badge>
                              <Text fontSize="xs" fontFamily="mono">
                                {cert.nomorSertifikat}
                              </Text>
                              <Text fontSize="2xs" color="gray.500">
                                · Berlaku s.d. {formatDateId(dates.berlakuHingga)}
                              </Text>
                              <StatusBadge variant="validity" status={validity.status} size="sm" />
                            </HStack>
                          )
                        })}
                      </Stack>
                      <Button
                        size="xs"
                        variant="outline"
                        colorPalette="blue"
                        onClick={() => navigate(`/direktorat/personil/${person.nik}`)}
                      >
                        Detail Personel, PDF & QR
                      </Button>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </>
          )}
        </Stack>
      </Box>
    </Stack>
  )
}
