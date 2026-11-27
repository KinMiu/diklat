import {
  Box,
  Button,
  Center,
  HStack,
  Icon,
  Image,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useEffect, useRef, useState } from "react"
import { LuEye, LuImagePlus, LuTrash2 } from "react-icons/lu"
import { toaster } from "@/components/ui/toaster"
import { getFileBlob, saveFile } from "@/storage/fileStore"
import type { StoredFileMeta } from "@/types/domain"
import { validateUploadedFile } from "@/utils/validation"
import { FilePreviewModal } from "./FilePreviewModal"

interface PhotoTileProps {
  file: StoredFileMeta
  readOnly?: boolean
  onPreview: (file: StoredFileMeta) => void
  onRemove?: (fileId: string) => void
}

function PhotoThumbnailTile({ file, readOnly, onPreview, onRemove }: PhotoTileProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    getFileBlob(file.id)
      .then((blob) => {
        if (cancelled) return
        if (blob) {
          objectUrl = URL.createObjectURL(blob)
          setUrl(objectUrl)
        }
        setLoading(false)
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [file.id])

  return (
    <Box
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="xl"
      overflow="hidden"
      shadow="xs"
    >
      <Box
        h="32"
        bg="gray.100"
        pos="relative"
        cursor="pointer"
        onClick={() => onPreview(file)}
      >
        {loading ? (
          <Center h="full">
            <Spinner size="sm" color="blue.500" />
          </Center>
        ) : url ? (
          <Image src={url} alt={file.name} w="full" h="full" objectFit="cover" />
        ) : (
          <Center h="full">
            <Text fontSize="xs" color="gray.400">
              Gagal memuat
            </Text>
          </Center>
        )}
      </Box>
      <HStack px="2.5" py="2" justify="space-between" gap="1">
        <Text fontSize="xs" color="gray.700" fontWeight="medium" lineClamp={1} flex="1">
          {file.name}
        </Text>
        <HStack gap="1" flexShrink={0}>
          <Button
            size="2xs"
            variant="ghost"
            colorPalette="blue"
            onClick={() => onPreview(file)}
            aria-label={`Perbesar foto ${file.name}`}
          >
            <Icon>
              <LuEye />
            </Icon>
          </Button>
          {!readOnly && onRemove && (
            <Button
              size="2xs"
              variant="ghost"
              colorPalette="red"
              onClick={() => onRemove(file.id)}
              aria-label={`Hapus foto ${file.name}`}
            >
              <Icon>
                <LuTrash2 />
              </Icon>
            </Button>
          )}
        </HStack>
      </HStack>
    </Box>
  )
}

interface MultiPhotoUploadProps {
  files: StoredFileMeta[]
  onChange?: (next: StoredFileMeta[]) => void
  readOnly?: boolean
  emptyText?: string
}

export function MultiPhotoUpload({
  files,
  onChange,
  readOnly = false,
  emptyText = "Belum ada foto dokumentasi yang diunggah.",
}: MultiPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [previewFile, setPreviewFile] = useState<StoredFileMeta | null>(null)

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (selected.length === 0 || !onChange) return

    setUploading(true)
    const uploaded: StoredFileMeta[] = []
    let rejectedCount = 0

    for (const file of selected) {
      const check = validateUploadedFile(file, "image")
      if (!check.valid) {
        rejectedCount++
        toaster.error({
          title: `File ditolak: ${file.name}`,
          description: check.error,
        })
        continue
      }
      try {
        const meta = await saveFile(file)
        uploaded.push(meta)
      } catch {
        rejectedCount++
      }
    }

    if (uploaded.length > 0) {
      onChange([...files, ...uploaded])
      toaster.success({
        title: `${uploaded.length} foto berhasil diunggah`,
        description:
          rejectedCount > 0 ? `${rejectedCount} file tidak valid dilewati.` : undefined,
      })
    }
    setUploading(false)
  }

  const handleRemove = (id: string) => {
    if (!onChange) return
    onChange(files.filter((f) => f.id !== id))
  }

  return (
    <Stack gap="3">
      {!readOnly && (
        <>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            style={{ display: "none" }}
            onChange={handleSelect}
          />
          <HStack justify="space-between" flexWrap="wrap" gap="2">
            <Text fontSize="xs" color="gray.500">
              Unggah foto dokumentasi pelaksanaan/ujian (JPG, PNG, WebP — maks. 5 MB/foto).
            </Text>
            <Button
              size="sm"
              variant="outline"
              colorPalette="blue"
              onClick={() => inputRef.current?.click()}
              loading={uploading}
            >
              <Icon>
                <LuImagePlus />
              </Icon>
              Tambah Foto Dokumentasi
            </Button>
          </HStack>
        </>
      )}

      {files.length === 0 ? (
        <Box
          bg="gray.50"
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="gray.300"
          borderRadius="xl"
          p="6"
          textAlign="center"
        >
          <Text fontSize="sm" color="gray.500">
            {emptyText}
          </Text>
        </Box>
      ) : (
        <SimpleGrid columns={{ base: 2, sm: 3, lg: 4 }} gap="3">
          {files.map((file) => (
            <PhotoThumbnailTile
              key={file.id}
              file={file}
              readOnly={readOnly}
              onPreview={setPreviewFile}
              onRemove={handleRemove}
            />
          ))}
        </SimpleGrid>
      )}

      <FilePreviewModal
        file={previewFile}
        title={previewFile?.name}
        onClose={() => setPreviewFile(null)}
      />
    </Stack>
  )
}
