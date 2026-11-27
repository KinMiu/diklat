import {
  Box,
  Button,
  HStack,
  Icon,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { useState } from "react"
import { LuLock, LuSave, LuShieldCheck } from "react-icons/lu"
import { Radio, RadioGroup } from "@/components/ui/radio"
import type { VerificationDecision, VerifikasiMeta } from "@/types/domain"
import { formatDateTimeId } from "@/utils/format"
import { StatusBadge } from "./StatusBadge"

interface VerificationCardProps {
  inspectorName: string
  currentVerification?: VerifikasiMeta
  onSave: (decision: VerificationDecision, catatan: string) => void
  saving?: boolean
  locked?: boolean
  lockedReason?: string
}

export function VerificationCard({
  inspectorName,
  currentVerification,
  onSave,
  saving = false,
  locked = false,
  lockedReason,
}: VerificationCardProps) {
  const [decision, setDecision] = useState<VerificationDecision>(
    currentVerification?.decision ?? "terverifikasi",
  )
  const [catatan, setCatatan] = useState<string>(currentVerification?.catatan ?? "")
  const [error, setError] = useState<string>("")

  const handleSubmit = () => {
    if (locked) return
    if (decision === "dikembalikan" && !catatan.trim()) {
      setError("Catatan Verifikasi wajib diisi apabila memilih status Dikembalikan.")
      return
    }
    setError("")
    onSave(decision, catatan.trim())
  }

  return (
    <Box
      bg="white"
      borderWidth="2px"
      borderColor={locked ? "green.500" : "blue.500"}
      borderRadius="xl"
      overflow="hidden"
      shadow="sm"
      h="fit-content"
    >
      {/* Header Banner */}
      <HStack
        bg={locked ? "green.600" : "blue.600"}
        color="white"
        px="5"
        py="3.5"
        gap="2.5"
      >
        <Icon fontSize="lg">
          {locked ? <LuLock /> : <LuShieldCheck />}
        </Icon>
        <Text fontWeight="bold" fontSize="md" letterSpacing="wide">
          {locked ? "Verifikasi Berkas (Final)" : "Verifikasi Berkas"}
        </Text>
      </HStack>

      <Stack p="5" gap="4">
        {/* Identitas Verifikator */}
        <Box
          bg="blue.50"
          borderRadius="lg"
          px="3.5"
          py="2.5"
          borderWidth="1px"
          borderColor="blue.100"
        >
          <Text fontSize="xs" color="blue.700">
            Verifikasi oleh:
          </Text>
          <Text fontSize="sm" fontWeight="bold" color="gray.900">
            {locked && currentVerification?.verifikatorName
              ? currentVerification.verifikatorName
              : inspectorName}
          </Text>
        </Box>

        {/* Radio Keputusan */}
        <Stack gap="2">
          <Text fontSize="xs" fontWeight="bold" color="gray.600" textTransform="uppercase">
            Keputusan Verifikasi
          </Text>
          <RadioGroup
            value={decision}
            disabled={locked}
            onValueChange={(details) => {
              if (locked) return
              if (details.value === "dikembalikan" || details.value === "terverifikasi") {
                setDecision(details.value)
                setError("")
              }
            }}
          >
            <HStack gap="6">
              <Radio value="dikembalikan" colorPalette="red">
                <Text fontSize="sm" fontWeight="semibold" color="red.700">
                  Dikembalikan
                </Text>
              </Radio>
              <Radio value="terverifikasi" colorPalette="green">
                <Text fontSize="sm" fontWeight="semibold" color="green.700">
                  Terverifikasi
                </Text>
              </Radio>
            </HStack>
          </RadioGroup>
        </Stack>

        {/* Catatan Verifikasi */}
        <Stack gap="1.5">
          <Text fontSize="xs" fontWeight="bold" color="gray.700">
            Catatan Verifikasi
            {!locked && decision === "dikembalikan" && (
              <Text as="span" color="red.500" ml="1">
                * (Wajib diisi)
              </Text>
            )}
          </Text>
          <Textarea
            rows={4}
            disabled={locked}
            readOnly={locked}
            placeholder={
              locked
                ? "Tidak ada catatan verifikasi."
                : decision === "dikembalikan"
                  ? "Tuliskan alasan pengembalian dan rincian berkas yang perlu diperbaiki..."
                  : "Catatan verifikasi (opsional)..."
            }
            value={catatan}
            onChange={(e) => {
              if (locked) return
              setCatatan(e.target.value)
              if (error) setError("")
            }}
            borderColor={error ? "red.400" : "gray.300"}
            fontSize="sm"
          />
          {error && (
            <Text fontSize="xs" color="red.600" fontWeight="medium">
              {error}
            </Text>
          )}
        </Stack>

        {locked ? (
          <Box
            bg="green.50"
            borderWidth="1px"
            borderColor="green.200"
            borderRadius="lg"
            px="3.5"
            py="3"
          >
            <HStack align="start" gap="2.5">
              <Icon color="green.600" fontSize="md" mt="0.5" flexShrink={0}>
                <LuLock />
              </Icon>
              <Text fontSize="xs" color="green.800" lineHeight="tall">
                {lockedReason ??
                  "Keputusan verifikasi sudah bersifat final dan tidak dapat diubah kembali."}
              </Text>
            </HStack>
          </Box>
        ) : (
          <Button
            colorPalette="blue"
            size="md"
            w="full"
            fontWeight="bold"
            letterSpacing="wide"
            onClick={handleSubmit}
            loading={saving}
          >
            <Icon>
              <LuSave />
            </Icon>
            SAVE VERIFIKASI BERKAS
          </Button>
        )}

        {currentVerification && (
          <Box
            pt="3"
            borderTopWidth="1px"
            borderColor="gray.100"
            fontSize="xs"
            color="gray.500"
          >
            <HStack justify="space-between" mb="1">
              <Text fontWeight="semibold" color="gray.600">
                Status Tersimpan:
              </Text>
              <StatusBadge variant="diklat" status={currentVerification.decision} />
            </HStack>
            <Text>
              Terakhir oleh <b>{currentVerification.verifikatorName}</b> pada{" "}
              {formatDateTimeId(currentVerification.verifiedAt)}
            </Text>
          </Box>
        )}
      </Stack>
    </Box>
  )
}
