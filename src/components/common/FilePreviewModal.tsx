import {
  Box,
  Button,
  Center,
  HStack,
  Icon,
  Image,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useEffect, useState } from "react"
import { LuDownload, LuExternalLink, LuFileWarning } from "react-icons/lu"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { getFileBlob } from "@/storage/fileStore"
import type { StoredFileMeta } from "@/types/domain"
import { formatFileSize } from "@/utils/format"

interface FilePreviewModalProps {
  file: StoredFileMeta | null
  title?: string
  onClose: () => void
}

interface LoadedPreview {
  fileId: string
  objectUrl: string | null
  mime: string
  notFound: boolean
}

export function FilePreviewModal({ file, title, onClose }: FilePreviewModalProps) {
  const [loaded, setLoaded] = useState<LoadedPreview | null>(null)

  useEffect(() => {
    if (!file) return

    let cancelled = false
    let createdUrl: string | null = null

    getFileBlob(file.id)
      .then((blob) => {
        if (cancelled) return
        if (!blob) {
          setLoaded({
            fileId: file.id,
            objectUrl: null,
            mime: file.mimeType,
            notFound: true,
          })
          return
        }
        createdUrl = URL.createObjectURL(blob)
        setLoaded({
          fileId: file.id,
          objectUrl: createdUrl,
          mime: blob.type || file.mimeType,
          notFound: false,
        })
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded({
            fileId: file.id,
            objectUrl: null,
            mime: file.mimeType,
            notFound: true,
          })
        }
      })

    return () => {
      cancelled = true
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [file])

  const isCurrent = !!file && loaded?.fileId === file.id
  const loading = !!file && !isCurrent
  const objectUrl = isCurrent ? loaded.objectUrl : null
  const notFound = isCurrent ? loaded.notFound : false
  const resolvedMime = isCurrent ? loaded.mime : (file?.mimeType ?? "")

  const isPdf =
    resolvedMime.includes("pdf") ||
    (file?.mimeType ?? "").includes("pdf") ||
    (file?.name ?? "").toLowerCase().endsWith(".pdf")

  const isImage =
    resolvedMime.startsWith("image/") || (file?.mimeType ?? "").startsWith("image/")

  const isVideo =
    resolvedMime.startsWith("video/") ||
    (file?.mimeType ?? "").startsWith("video/") ||
    /\.(mp4|webm|mov)$/i.test(file?.name ?? "")

  const handleDownload = () => {
    if (!objectUrl || !file) return
    const a = document.createElement("a")
    a.href = objectUrl
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <DialogRoot
      open={!!file}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      size="xl"
      placement="center"
    >
      <DialogContent maxW="920px" w="full" rounded="2xl">
        <DialogHeader borderBottomWidth="1px" borderColor="gray.100">
          <Stack gap="0.5" pr="8">
            <DialogTitle fontSize="md" fontWeight="bold" color="gray.900">
              {title || file?.name || "Pratinjau Dokumen"}
            </DialogTitle>
            {file && (
              <Text fontSize="xs" color="gray.500">
                {file.name} · {formatFileSize(file.size)}
              </Text>
            )}
          </Stack>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody py="4">
          {loading && (
            <Center h="55vh">
              <Stack align="center" gap="3">
                <Spinner size="lg" color="blue.500" />
                <Text fontSize="sm" color="gray.500">
                  Memuat pratinjau dokumen dari penyimpanan lokal...
                </Text>
              </Stack>
            </Center>
          )}

          {!loading && notFound && (
            <Center h="40vh">
              <Stack align="center" gap="3" textAlign="center" maxW="sm">
                <Icon fontSize="4xl" color="orange.400">
                  <LuFileWarning />
                </Icon>
                <Text fontWeight="semibold" color="gray.800">
                  File tidak ditemukan di IndexedDB
                </Text>
                <Text fontSize="xs" color="gray.500">
                  Berkas mungkin telah dihapus dari penyimpanan browser. Silakan unggah
                  ulang berkas terkait.
                </Text>
              </Stack>
            </Center>
          )}

          {!loading && objectUrl && isPdf && (
            <Box
              w="full"
              h={{ base: "60vh", md: "68vh" }}
              borderRadius="xl"
              overflow="hidden"
              borderWidth="1px"
              borderColor="gray.200"
              bg="gray.100"
            >
              <iframe
                src={objectUrl}
                title={file?.name ?? "PDF Preview"}
                style={{ width: "100%", height: "100%", border: "none" }}
              />
            </Box>
          )}

          {!loading && objectUrl && !isPdf && isImage && (
            <Center
              bg="gray.900"
              borderRadius="xl"
              p="4"
              minH="40vh"
              maxH="70vh"
              overflow="hidden"
            >
              <Image
                src={objectUrl}
                alt={file?.name ?? "Pratinjau Gambar"}
                maxH="64vh"
                maxW="full"
                objectFit="contain"
                borderRadius="lg"
              />
            </Center>
          )}

          {!loading && objectUrl && !isPdf && !isImage && isVideo && (
            <Box bg="black" rounded="xl" overflow="hidden" w="full">
              <video
                src={objectUrl}
                controls
                playsInline
                style={{
                  width: "100%",
                  maxHeight: "68vh",
                  display: "block",
                  backgroundColor: "#000",
                }}
              />
            </Box>
          )}

          {!loading && objectUrl && !isPdf && !isImage && !isVideo && (
            <Center h="36vh">
              <Stack align="center" gap="3">
                <Text fontSize="sm" color="gray.600">
                  Format file ini tidak dapat dipratinjau langsung di browser.
                </Text>
                <Button colorPalette="blue" size="sm" onClick={handleDownload}>
                  <Icon>
                    <LuDownload />
                  </Icon>
                  Unduh File
                </Button>
              </Stack>
            </Center>
          )}
        </DialogBody>

        <DialogFooter borderTopWidth="1px" borderColor="gray.100">
          <HStack gap="2" justify="space-between" w="full" flexWrap="wrap">
            <HStack gap="2">
              {objectUrl && (
                <>
                  <Button size="sm" variant="outline" onClick={handleDownload}>
                    <Icon>
                      <LuDownload />
                    </Icon>
                    Unduh
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    colorPalette="blue"
                    onClick={() => window.open(objectUrl, "_blank", "noopener,noreferrer")}
                  >
                    <Icon>
                      <LuExternalLink />
                    </Icon>
                    Buka di Tab Baru
                  </Button>
                </>
              )}
            </HStack>
            <Button size="sm" colorPalette="blue" onClick={onClose}>
              Tutup
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
