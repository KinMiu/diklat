import { Badge, Box, Button, HStack, Stack, Table, Text } from "@chakra-ui/react"
import {
  getExamScoreBreakdown,
  KRITERIA_PENILAIAN,
  PASSING_SCORE_THRESHOLD,
} from "@/constants/penilaian"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { StatusBadge } from "./StatusBadge"

interface ScoreDetailModalProps {
  open: boolean
  participantName: string
  nik: string
  scores: Record<string, number>
  statusKelulusan: "lulus" | "tidak_lulus"
  onClose: () => void
}

export function ScoreDetailModal({
  open,
  participantName,
  nik,
  scores,
  statusKelulusan,
  onClose,
}: ScoreDetailModalProps) {
  const breakdown = getExamScoreBreakdown(scores)

  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      size="lg"
      placement="center"
    >
      <DialogContent rounded="2xl" maxW="720px">
        <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
          <Stack gap="0.5" pr="8">
            <DialogTitle fontSize="lg" fontWeight="bold" color="gray.900">
              Rincian Nilai Ujian Komprehensif
            </DialogTitle>
            <Text fontSize="xs" color="gray.500">
              {participantName} · NIK {nik}
            </Text>
          </Stack>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody py="4">
          <Stack gap="4">
            <HStack
              justify="space-between"
              bg="blue.50"
              borderWidth="1px"
              borderColor="blue.100"
              rounded="xl"
              p="4"
              flexWrap="wrap"
              gap="3"
            >
              <Stack gap="0">
                <Text fontSize="xs" color="blue.700" fontWeight="semibold">
                  NILAI AKHIR (50% TULIS + 50% PRAKTIK)
                </Text>
                <Text fontSize="2xl" fontWeight="black" color="blue.900">
                  {breakdown.nilaiAkhir.toFixed(2)}
                </Text>
              </Stack>
              <Stack align={{ base: "start", sm: "end" }} gap="1">
                <Text fontSize="xs" color="gray.600">
                  Status Kelulusan
                </Text>
                <StatusBadge variant="kelulusan" status={statusKelulusan} size="md" />
              </Stack>
            </HStack>

            <Box overflowX="auto" borderWidth="1px" borderColor="gray.200" rounded="xl">
              <Table.Root size="sm" variant="line">
                <Table.Header bg="gray.50">
                  <Table.Row>
                    <Table.ColumnHeader w="12">No.</Table.ColumnHeader>
                    <Table.ColumnHeader>Komponen Penilaian</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="center" w="24">
                      Bobot
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right" w="28">
                      Nilai (0–100)
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {KRITERIA_PENILAIAN.map((item) => {
                    const val =
                      item.id === "ujian_tulis"
                        ? breakdown.ujianTulis
                        : breakdown.ujianPraktik
                    return (
                      <Table.Row key={item.id}>
                        <Table.Cell fontWeight="semibold" color="gray.600">
                          {item.number}
                        </Table.Cell>
                        <Table.Cell>
                          <Text fontSize="sm" fontWeight="medium" color="gray.800">
                            {item.label}
                          </Text>
                          <Text fontSize="xs" color="gray.500">
                            {item.description}
                          </Text>
                        </Table.Cell>
                        <Table.Cell textAlign="center">
                          <Badge colorPalette="blue" variant="subtle" size="sm">
                            50%
                          </Badge>
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Badge
                            colorPalette={
                              val >= PASSING_SCORE_THRESHOLD ? "green" : "red"
                            }
                            variant="subtle"
                            px="2.5"
                            py="1"
                            borderRadius="md"
                            fontWeight="bold"
                          >
                            {val}
                          </Badge>
                        </Table.Cell>
                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table.Root>
            </Box>
          </Stack>
        </DialogBody>

        <DialogFooter borderTopWidth="1px" borderColor="gray.100">
          <Button size="sm" colorPalette="blue" onClick={onClose}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
