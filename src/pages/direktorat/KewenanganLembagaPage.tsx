import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { useMemo, useState } from "react"
import { LuEye, LuSearch } from "react-icons/lu"
import { FilePreviewModal } from "@/components/common/FilePreviewModal"
import {
  NativeSelectField,
  NativeSelectRoot,
} from "@/components/ui/native-select"
import { MASTER_KEWENANGAN, type Kewenangan } from "@/constants/kewenangan"
import { listLemdik } from "@/services/lemdikService"
import type { StoredFileMeta } from "@/types/domain"

export default function KewenanganLembagaPage() {
  const lemdikList = useMemo(() => listLemdik(), [])
  const [search, setSearch] = useState("")
  const [kewenanganFilter, setKewenanganFilter] = useState("all")
  const [previewPdf, setPreviewPdf] = useState<{
    file: StoredFileMeta
    title: string
  } | null>(null)

  const filtered = useMemo(() => {
    return lemdikList.filter((item) => {
      if (
        kewenanganFilter !== "all" &&
        !item.kewenangan.includes(kewenanganFilter as Kewenangan)
      ) {
        return false
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        return (
          item.nama.toLowerCase().includes(q) ||
          item.nib.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [lemdikList, kewenanganFilter, search])

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
          Kewenangan Lembaga Diklat
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Matriks kewenangan diklat penerbangan masing-masing Lembaga Diklat beserta
          pratinjau PDF Sertifikat Lembaga untuk verifikasi keselarasan.
        </Text>
      </Stack>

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
                placeholder="Cari nama Lembaga Diklat atau NIB..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Box>
            <Box w={{ base: "full", md: "280px" }}>
              <NativeSelectRoot>
                <NativeSelectField
                  value={kewenanganFilter}
                  onChange={(e) => setKewenanganFilter(e.target.value)}
                  items={[
                    { value: "all", label: "Semua Jenis Kewenangan" },
                    ...MASTER_KEWENANGAN.map((k) => ({ value: k, label: k })),
                  ]}
                />
              </NativeSelectRoot>
            </Box>
          </Flex>

          {filtered.length === 0 ? (
            <Box py="10" textAlign="center" color="gray.500">
              <Text fontSize="sm">Tidak ada lembaga diklat dengan kewenangan tersebut.</Text>
            </Box>
          ) : (
            <Box overflowX="auto">
              <Table.Root size="sm" variant="line">
                <Table.Header bg="gray.50">
                  <Table.Row>
                    <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                    <Table.ColumnHeader minW="220px">Lembaga Diklat</Table.ColumnHeader>
                    <Table.ColumnHeader>Daftar Kewenangan Resmi</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right" minW="170px">
                      Sertifikat Lemdik
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {filtered.map((item, idx) => (
                    <Table.Row key={item.id}>
                      <Table.Cell>{idx + 1}</Table.Cell>
                      <Table.Cell>
                        <Stack gap="0">
                          <Text fontWeight="bold" color="gray.900">
                            {item.nama}
                          </Text>
                          <Text fontSize="xs" color="gray.500">
                            {item.nomorSertifikatLemdik} · NIB {item.nib}
                          </Text>
                        </Stack>
                      </Table.Cell>
                      <Table.Cell>
                        <HStack gap="1.5" flexWrap="wrap">
                          {item.kewenangan.map((k) => (
                            <Badge
                              key={k}
                              colorPalette={
                                kewenanganFilter === k ? "orange" : "blue"
                              }
                              variant={kewenanganFilter === k ? "solid" : "subtle"}
                              borderRadius="full"
                              px="2.5"
                              py="0.5"
                            >
                              {k}
                            </Badge>
                          ))}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Button
                          size="xs"
                          variant="outline"
                          colorPalette="blue"
                          onClick={() =>
                            setPreviewPdf({
                              file: item.sertifikatFile,
                              title: `Sertifikat Lemdik — ${item.nama}`,
                            })
                          }
                        >
                          <Icon>
                            <LuEye />
                          </Icon>
                          Preview PDF
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Box>
          )}
        </Stack>
      </Box>

      <FilePreviewModal
        file={previewPdf?.file ?? null}
        title={previewPdf?.title}
        onClose={() => setPreviewPdf(null)}
      />
    </Stack>
  )
}
