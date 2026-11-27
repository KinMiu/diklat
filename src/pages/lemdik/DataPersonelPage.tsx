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
import { LuAward, LuEye, LuSearch, LuShieldCheck, LuUsers } from "react-icons/lu"
import { useNavigate, useSearchParams } from "react-router-dom"
import { StatusBadge } from "@/components/common/StatusBadge"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { getCurrentUser } from "@/services/authService"
import { getLemdikById } from "@/services/lemdikService"
import { listGroupedPersonelByLemdik } from "@/services/personelService"
import {
  formatDateId,
  getCertificateValidity,
  resolveCertificateDates,
} from "@/utils/format"

export default function DataPersonelPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const user = getCurrentUser()
  const lemdikId = user?.lemdikId ?? ""
  const lemdik = useMemo(() => getLemdikById(lemdikId), [lemdikId])

  const personelList = useMemo(
    () => listGroupedPersonelByLemdik(lemdikId),
    [lemdikId],
  )

  const initialProgram = searchParams.get("program") || "all"

  const [search, setSearch] = useState("")
  const [programFilter, setProgramFilter] = useState(initialProgram)

  const filtered = useMemo(() => {
    return personelList.filter((person) => {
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
            c.programDiklat.toLowerCase().includes(q),
        )
        return matchBasic || matchCert
      }
      return true
    })
  }, [personelList, programFilter, search])

  const totalSertifikat = useMemo(
    () => personelList.reduce((acc, p) => acc + p.sertifikatList.length, 0),
    [personelList],
  )

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
          Data Personel Lemdik
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Personel lulusan <b>{lemdik?.nama}</b> yang telah memiliki Sertifikat Kompetensi
          dan Pelaporan Ujian Komprehensif-nya <b>Terverifikasi Inspektor Direktorat</b>.
        </Text>
      </Stack>

      <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
          <HStack justify="space-between">
            <Stack gap="0.5">
              <Text fontSize="xs" color="gray.500" fontWeight="medium">
                Personel Unik (NIK)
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
                {totalSertifikat}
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
                Status Database
              </Text>
              <Text fontSize="md" fontWeight="bold" color="green.700">
                Sinkron Cek Sertifikat
              </Text>
            </Stack>
            <Box w="10" h="10" bg="orange.50" rounded="xl" display="flex" alignItems="center" justifyContent="center">
              <Icon color="orange.600" fontSize="lg">
                <LuShieldCheck />
              </Icon>
            </Box>
          </HStack>
        </Box>
      </SimpleGrid>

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
                placeholder="Cari NIK, Nama Personel, atau Nomor Sertifikat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Box>
            <Box w={{ base: "full", md: "260px" }}>
              <NativeSelectRoot>
                <NativeSelectField
                  value={programFilter}
                  onChange={(e) => setProgramFilter(e.target.value)}
                  items={[
                    { value: "all", label: "Semua Program Diklat" },
                    ...(lemdik?.kewenangan ?? []).map((k) => ({ value: k, label: k })),
                  ]}
                />
              </NativeSelectRoot>
            </Box>
          </Flex>

          {filtered.length === 0 ? (
            <Box py="12" textAlign="center" color="gray.500">
              <Text fontSize="sm">Belum ada personel terverifikasi yang cocok dengan filter.</Text>
            </Box>
          ) : (
            <>
              <Box display={{ base: "none", lg: "block" }} overflowX="auto">
                <Table.Root size="sm" variant="line">
                  <Table.Header bg="gray.50">
                    <Table.Row>
                      <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                      <Table.ColumnHeader>NIK (Primary Key)</Table.ColumnHeader>
                      <Table.ColumnHeader>Nama Personel</Table.ColumnHeader>
                      <Table.ColumnHeader>Tempat, Tgl Lahir</Table.ColumnHeader>
                      <Table.ColumnHeader>Riwayat Sertifikat Kompetensi</Table.ColumnHeader>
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
                              {person.pendidikanTerakhir}
                            </Text>
                          </Stack>
                        </Table.Cell>
                        <Table.Cell fontSize="xs">
                          {person.tempatLahir}, {formatDateId(person.tanggalLahir)}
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
                                  <Text fontSize="xs" fontFamily="mono" color="gray.700" fontWeight="semibold">
                                    {cert.nomorSertifikat}
                                  </Text>
                                  <Text fontSize="2xs" color="gray.500">
                                    ({cert.namaAngkatan}) · Berlaku s.d. {formatDateId(dates.berlakuHingga)}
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
                            colorPalette="blue"
                            variant="outline"
                            onClick={() => navigate(`/lemdik/personel/${person.nik}`)}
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
                    <Stack gap="2.5">
                      <Stack gap="0.5">
                        <Text fontWeight="bold" fontSize="sm" color="gray.900">
                          {person.namaLengkap}
                        </Text>
                        <Text fontSize="xs" fontFamily="mono" color="gray.500">
                          NIK: {person.nik}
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
                        colorPalette="blue"
                        variant="outline"
                        onClick={() => navigate(`/lemdik/personel/${person.nik}`)}
                      >
                        Detail Personel, PDF & QR Code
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
