import {
  Badge,
  Box,
  Button,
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
import { LuBuilding2, LuEye, LuSearch } from "react-icons/lu"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import { StatusBadge } from "@/components/common/StatusBadge"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { listLemdik } from "@/services/lemdikService"
import type { Lemdik, StoredFileMeta } from "@/types/domain"
import { formatDateId, getCertificateValidity } from "@/utils/format"

export default function ListLembagaPage() {
  const lemdikList = useMemo(() => listLemdik(), [])
  const [search, setSearch] = useState("")
  const [selectedLemdik, setSelectedLemdik] = useState<Lemdik | null>(null)
  const [previewPdf, setPreviewPdf] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  const filtered = useMemo(() => {
    if (!search.trim()) return lemdikList
    const q = search.trim().toLowerCase()
    return lemdikList.filter(
      (l) =>
        l.nama.toLowerCase().includes(q) ||
        l.nib.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.alamat.toLowerCase().includes(q),
    )
  }, [lemdikList, search])

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
          List Lembaga Diklat
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Daftar seluruh Lembaga Diklat (Lemdik) penerbangan yang terdaftar dan diawasi Direktorat.
        </Text>
      </Stack>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        <Stack gap="4">
          <Box pos="relative" maxW="md">
            <Box pos="absolute" left="3" top="50%" transform="translateY(-50%)" color="gray.400" zIndex="1">
              <Icon fontSize="sm">
                <LuSearch />
              </Icon>
            </Box>
            <Input
              pl="9"
              placeholder="Cari Nama Lemdik, NIB, Alamat, atau Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>

          <Box display={{ base: "none", lg: "block" }} overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                  <Table.ColumnHeader>Nama Lembaga Diklat</Table.ColumnHeader>
                  <Table.ColumnHeader>NIB</Table.ColumnHeader>
                  <Table.ColumnHeader>Alamat</Table.ColumnHeader>
                  <Table.ColumnHeader>Kontak</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Kewenangan</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filtered.map((item, idx) => (
                  <Table.Row key={item.id}>
                    <Table.Cell>{idx + 1}</Table.Cell>
                    <Table.Cell>
                      <Stack gap="1">
                        <Text fontWeight="bold" color="gray.900">
                          {item.nama}
                        </Text>
                        <Text fontSize="xs" color="gray.500">
                          {item.nomorSertifikatLemdik}
                        </Text>
                        <HStack gap="1.5" align="center">
                          <Text fontSize="2xs" color="gray.500">
                            Berlaku s.d. {formatDateId(item.berlakuHingga)}
                          </Text>
                          <StatusBadge
                            variant="validity"
                            status={getCertificateValidity(item.berlakuHingga).status}
                            size="sm"
                          />
                        </HStack>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell fontFamily="mono" fontSize="xs">
                      {item.nib}
                    </Table.Cell>
                    <Table.Cell fontSize="xs" maxW="240px">
                      <Text lineClamp={2}>{item.alamat}</Text>
                    </Table.Cell>
                    <Table.Cell fontSize="xs">
                      <Stack gap="0">
                        <Text>{item.email}</Text>
                        <Text color="gray.500">{item.noHp}</Text>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell textAlign="center">
                      <Badge colorPalette="blue" variant="subtle" borderRadius="full" px="2.5">
                        {item.kewenangan.length} Program
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge variant="lemdik" status={item.status} />
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        size="xs"
                        variant="outline"
                        colorPalette="blue"
                        onClick={() => setSelectedLemdik(item)}
                      >
                        <Icon>
                          <LuEye />
                        </Icon>
                        Detail
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>

          {/* Mobile Cards */}
          <Stack gap="3" display={{ base: "flex", lg: "none" }}>
            {filtered.map((item) => (
              <Box key={item.id} borderWidth="1px" borderColor="gray.200" rounded="xl" p="4">
                <Stack gap="2">
                  <HStack justify="space-between" align="start">
                    <Stack gap="0">
                      <Text fontWeight="bold" fontSize="sm">
                        {item.nama}
                      </Text>
                      <Text fontSize="xs" fontFamily="mono" color="gray.500">
                        NIB: {item.nib}
                      </Text>
                    </Stack>
                    <StatusBadge variant="lemdik" status={item.status} />
                  </HStack>
                  <HStack gap="1.5" align="center">
                    <Text fontSize="2xs" color="gray.500">
                      Berlaku s.d. {formatDateId(item.berlakuHingga)}
                    </Text>
                    <StatusBadge
                      variant="validity"
                      status={getCertificateValidity(item.berlakuHingga).status}
                      size="sm"
                    />
                  </HStack>
                  <Text fontSize="xs" color="gray.600">
                    {item.alamat}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {item.email} · {item.noHp}
                  </Text>
                  <HStack justify="space-between" pt="1">
                    <Badge colorPalette="blue" variant="subtle" borderRadius="full">
                      {item.kewenangan.length} Kewenangan
                    </Badge>
                    <Button
                      size="xs"
                      variant="outline"
                      colorPalette="blue"
                      onClick={() => setSelectedLemdik(item)}
                    >
                      Detail & Sertifikat
                    </Button>
                  </HStack>
                </Stack>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Box>

      {/* Modal Detail Lemdik */}
      <DialogRoot
        open={!!selectedLemdik}
        onOpenChange={(d) => {
          if (!d.open) setSelectedLemdik(null)
        }}
        size="lg"
        placement="center"
      >
        <DialogContent rounded="2xl" maxW="680px">
          <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
            <HStack gap="2.5" pr="8">
              <Icon color="blue.600" fontSize="xl">
                <LuBuilding2 />
              </Icon>
              <DialogTitle fontSize="lg" fontWeight="bold" color="gray.900">
                {selectedLemdik?.nama}
              </DialogTitle>
            </HStack>
            <DialogCloseTrigger />
          </DialogHeader>
          {selectedLemdik && (
            <DialogBody py="5">
              <Stack gap="5">
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3.5" bg="gray.50" p="4" rounded="xl" borderWidth="1px" borderColor="gray.200">
                  <MetaRow label="NIB" value={selectedLemdik.nib} />
                  <MetaRow label="Nomor Sertifikat Lemdik" value={selectedLemdik.nomorSertifikatLemdik} />
                  <MetaRow label="Email" value={selectedLemdik.email} />
                  <MetaRow label="No. HP / Telepon" value={selectedLemdik.noHp} />
                  <MetaRow label="Tanggal Terdaftar" value={formatDateId(selectedLemdik.tanggalTerdaftar)} />
                  <Stack gap="0.5">
                    <Text fontSize="2xs" color="gray.500" fontWeight="bold">
                      BERLAKU HINGGA
                    </Text>
                    <HStack gap="2" align="center">
                      <Text fontSize="xs" color="gray.800" fontWeight="medium">
                        {formatDateId(selectedLemdik.berlakuHingga)}
                      </Text>
                      <StatusBadge
                        variant="validity"
                        status={getCertificateValidity(selectedLemdik.berlakuHingga).status}
                        size="sm"
                      />
                    </HStack>
                  </Stack>
                  <Box gridColumn={{ sm: "span 2" }}>
                    <MetaRow label="Alamat" value={selectedLemdik.alamat} />
                  </Box>
                </SimpleGrid>

                <Stack gap="2">
                  <Text fontSize="xs" fontWeight="bold" color="gray.600" textTransform="uppercase">
                    Daftar Kewenangan Dimiliki ({selectedLemdik.kewenangan.length})
                  </Text>
                  <HStack gap="2" flexWrap="wrap">
                    {selectedLemdik.kewenangan.map((k) => (
                      <Badge key={k} colorPalette="blue" variant="subtle" px="3" py="1" borderRadius="full">
                        {k}
                      </Badge>
                    ))}
                  </HStack>
                </Stack>

                <Box bg="blue.50" borderWidth="1px" borderColor="blue.200" rounded="xl" p="4">
                  <HStack justify="space-between" flexWrap="wrap" gap="3">
                    <Stack gap="0">
                      <Text fontSize="xs" fontWeight="bold" color="blue.800">
                        Sertifikat Lembaga Diklat (PDF)
                      </Text>
                      <Text fontSize="xs" color="blue.700">
                        {selectedLemdik.sertifikatFile.name}
                      </Text>
                    </Stack>
                    <Button
                      size="sm"
                      colorPalette="blue"
                      onClick={() =>
                        setPreviewPdf({
                          file: selectedLemdik.sertifikatFile,
                          title: `Sertifikat Lemdik — ${selectedLemdik.nama}`,
                        })
                      }
                    >
                      <Icon>
                        <LuEye />
                      </Icon>
                      Preview PDF Sertifikat
                    </Button>
                  </HStack>
                </Box>
              </Stack>
            </DialogBody>
          )}
          <DialogFooter borderTopWidth="1px" borderColor="gray.100">
            <Button size="sm" colorPalette="blue" onClick={() => setSelectedLemdik(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      <FilePreviewModal
        file={previewPdf?.file ?? null}
        title={previewPdf?.title}
        onClose={() => setPreviewPdf(null)}
      />
    </Stack>
  )
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="0">
      <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="medium" color="gray.900">
        {value}
      </Text>
    </Stack>
  )
}
