import { Box, Button, HStack, Icon, Stack, Text } from "@chakra-ui/react"
import { useRef, useState } from "react"
import { LuEye, LuFileText, LuTrash2, LuUpload, LuVideo } from "react-icons/lu"
import { toaster } from "@/components/ui/toaster"
import { saveFile } from "@/storage/fileStore"
import type { StoredFileMeta } from "@/types/domain"
import { formatFileSize } from "@/utils/format"
import { type UploadFileKind, validateUploadedFile } from "@/utils/validation"
import { FilePreviewModal } from "./FilePreviewModal"

interface FileUploadFieldProps {
  label?: string
  helperText?: string
  required?: boolean
  kind: UploadFileKind
  value?: StoredFileMeta
  onChange: (meta: StoredFileMeta | undefined) => void
  errorText?: string
  compact?: boolean
  disabled?: boolean
}

export function FileUploadField({
  label,
  helperText,
  required = false,
  kind,
  value,
  onChange,
  errorText,
  compact = false,
  disabled = false,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const acceptAttr =
    kind === "pdf"
      ? ".pdf,application/pdf"
      : kind === "image"
        ? ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        : kind === "video"
          ? ".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
          : ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    const check = validateUploadedFile(file, kind)
    if (!check.valid) {
      toaster.error({
        title: "File tidak valid",
        description: check.error,
      })
      return
    }

    setUploading(true)
    try {
      const meta = await saveFile(file)
      onChange(meta)
      toaster.success({
        title: "Berkas berhasil diunggah",
        description: `${meta.name} (${formatFileSize(meta.size)})`,
      })
    } catch {
      toaster.error({
        title: "Gagal menyimpan berkas",
        description: "Terjadi kesalahan saat menyimpan berkas ke IndexedDB.",
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Stack gap="1.5" w="full" minW="0">
      {label && (
        <Text fontSize={compact ? "xs" : "sm"} fontWeight="semibold" color="gray.700">
          {label}
          {required && (
            <Text as="span" color="red.500" ml="1">
              *
            </Text>
          )}
        </Text>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        style={{ display: "none" }}
        onChange={handleFileSelected}
        disabled={disabled || uploading}
      />

      {value ? (
        <HStack
          justify="space-between"
          gap="2"
          w="full"
          minW="0"
          px={compact ? "3" : "4"}
          py={compact ? "2" : "3"}
          bg="blue.50"
          borderWidth="1px"
          borderColor={errorText ? "red.400" : "blue.200"}
          borderRadius="xl"
        >
          <HStack gap="2.5" minW="0" flex="1" overflow="hidden">
            <Icon color="blue.600" fontSize={compact ? "md" : "lg"} flexShrink={0}>
              {kind === "video" ? <LuVideo /> : <LuFileText />}
            </Icon>
            <Stack gap="0" minW="0" flex="1">
              <Text
                fontSize={compact ? "xs" : "sm"}
                fontWeight="semibold"
                color="gray.800"
                truncate
              >
                {value.name}
              </Text>
              <Text fontSize="2xs" color="gray.500">
                {formatFileSize(value.size)}
              </Text>
            </Stack>
          </HStack>

          <HStack gap="1" flexShrink={0}>
            <Button
              size="xs"
              variant="outline"
              colorPalette="blue"
              onClick={() => setPreviewOpen(true)}
              aria-label={`Lihat pratinjau ${value.name}`}
            >
              <Icon>
                <LuEye />
              </Icon>
              {!compact && "Lihat"}
            </Button>
            {!disabled && (
              <>
                <Button
                  size="xs"
                  variant="ghost"
                  colorPalette="gray"
                  onClick={() => inputRef.current?.click()}
                  loading={uploading}
                  aria-label={`Ganti file ${value.name}`}
                >
                  Ganti
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  colorPalette="red"
                  onClick={() => onChange(undefined)}
                  aria-label={`Hapus file ${value.name}`}
                >
                  <Icon>
                    <LuTrash2 />
                  </Icon>
                </Button>
              </>
            )}
          </HStack>
        </HStack>
      ) : (
        <Box
          borderWidth="1.5px"
          borderStyle="dashed"
          borderColor={errorText ? "red.400" : "gray.300"}
          borderRadius="xl"
          p={compact ? "2.5" : "4"}
          bg={disabled ? "gray.100" : "gray.50"}
          _hover={disabled ? undefined : { borderColor: "blue.400", bg: "blue.50" }}
          transition="all 0.2s"
          cursor={disabled ? "not-allowed" : "pointer"}
          onClick={() => {
            if (!disabled && !uploading) inputRef.current?.click()
          }}
        >
          <HStack justify="center" gap="2.5">
            <Icon color="blue.500" fontSize={compact ? "md" : "lg"}>
              <LuUpload />
            </Icon>
            <Stack gap="0" textAlign="left">
              <Text fontSize={compact ? "xs" : "sm"} fontWeight="medium" color="gray.700">
                {uploading ? "Mengunggah berkas..." : "Pilih atau Unggah File"}
              </Text>
              <Text fontSize="2xs" color="gray.500">
                {kind === "pdf"
                  ? "Khusus format PDF (.pdf), maks. 5 MB"
                  : kind === "image"
                    ? "Format JPG / PNG / WebP, maks. 5 MB"
                    : kind === "video"
                      ? "Format MP4 / WebM / MOV, maks. 50 MB"
                      : "Format JPG / PNG / WebP atau PDF, maks. 5 MB"}
              </Text>
            </Stack>
          </HStack>
        </Box>
      )}

      {helperText && !errorText && (
        <Text fontSize="xs" color="gray.500">
          {helperText}
        </Text>
      )}
      {errorText && (
        <Text fontSize="xs" color="red.600" fontWeight="medium">
          {errorText}
        </Text>
      )}

      <FilePreviewModal
        file={previewOpen ? (value ?? null) : null}
        title={label || value?.name}
        onClose={() => setPreviewOpen(false)}
      />
    </Stack>
  )
}
