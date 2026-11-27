import {
  Box,
  Button,
  Center,
  HStack,
  Icon,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { LuCamera, LuCameraOff, LuImageUp } from "react-icons/lu"
import { toaster } from "@/components/ui/toaster"

interface QrScannerProps {
  onDecoded: (rawPayload: string) => void
}

export function QrScanner({ onDecoded }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState("")
  const [scanningImage, setScanningImage] = useState(false)

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  const startCamera = async () => {
    setCameraError("")
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Perangkat atau browser Anda tidak mendukung akses kamera. Gunakan opsi Unggah Gambar QR Code di bawah.",
      )
      return
    }

    try {
      const [{ default: jsQR }, stream] = await Promise.all([
        import("jsqr"),
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        }),
      ])
      streamRef.current = stream
      setCameraActive(true)

      requestAnimationFrame(() => {
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        video.setAttribute("playsinline", "true")
        video
          .play()
          .then(() => {
            const canvas = document.createElement("canvas")
            const ctx = canvas.getContext("2d", { willReadFrequently: true })

            const tick = () => {
              if (!streamRef.current || !videoRef.current) return
              if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
                canvas.width = video.videoWidth
                canvas.height = video.videoHeight
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
                const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: "dontInvert",
                })
                if (decoded?.data) {
                  stopCamera()
                  onDecoded(decoded.data)
                  return
                }
              }
              rafRef.current = requestAnimationFrame(tick)
            }
            rafRef.current = requestAnimationFrame(tick)
          })
          .catch(() => {
            setCameraError("Tidak dapat memulai pratinjau kamera.")
            stopCamera()
          })
      })
    } catch {
      setCameraError(
        "Akses kamera ditolak atau kamera tidak tersedia. Silakan unggah gambar QR Code sebagai alternatif.",
      )
      stopCamera()
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toaster.error({
        title: "Format tidak didukung",
        description: "Unggah file gambar QR Code berformat JPG, PNG, atau WebP.",
      })
      return
    }

    setScanningImage(true)
    let jsQR: (typeof import("jsqr"))["default"]
    try {
      const mod = await import("jsqr")
      jsQR = mod.default
    } catch {
      setScanningImage(false)
      toaster.error({
        title: "Gagal memuat modul QR Scanner",
        description: "Silakan coba lagi beberapa saat.",
      })
      return
    }

    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      try {
        const tryDecode = (width: number, height: number): string | null => {
          const canvas = document.createElement("canvas")
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext("2d", { willReadFrequently: true })
          if (!ctx) return null
          ctx.fillStyle = "#ffffff"
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(img, 0, 0, width, height)
          const imageData = ctx.getImageData(0, 0, width, height)
          const result = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          })
          return result?.data ?? null
        }

        // Coba resolusi asli, lalu skala lebih kecil bila gambar sangat besar
        let decodedData = tryDecode(img.naturalWidth, img.naturalHeight)
        if (!decodedData && Math.max(img.naturalWidth, img.naturalHeight) > 900) {
          const scale = 900 / Math.max(img.naturalWidth, img.naturalHeight)
          decodedData = tryDecode(
            Math.round(img.naturalWidth * scale),
            Math.round(img.naturalHeight * scale),
          )
        }

        if (decodedData) {
          onDecoded(decodedData)
        } else {
          toaster.error({
            title: "QR Code tidak terbaca",
            description:
              "Pastikan gambar memuat QR Code sertifikat yang jelas dan tidak terpotong.",
          })
        }
      } finally {
        URL.revokeObjectURL(objectUrl)
        setScanningImage(false)
      }
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      setScanningImage(false)
      toaster.error({
        title: "Gagal memuat gambar",
        description: "File gambar tidak dapat diproses.",
      })
    }

    img.src = objectUrl
  }

  return (
    <Stack gap="5">
      {/* Pemindai Kamera */}
      <Stack gap="3">
        <Box
          bg="gray.900"
          borderRadius="2xl"
          overflow="hidden"
          minH="260px"
          pos="relative"
          borderWidth="1px"
          borderColor="gray.200"
        >
          {cameraActive ? (
            <Box pos="relative" w="full" h="300px">
              <video
                ref={videoRef}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                muted
              />
              <Center pos="absolute" inset="0" pointerEvents="none">
                <Box
                  w="48"
                  h="48"
                  borderWidth="3px"
                  borderColor="orange.400"
                  borderRadius="2xl"
                  boxShadow="0 0 0 9999px rgba(0,0,0,0.35)"
                />
              </Center>
            </Box>
          ) : (
            <Center h="260px" p="6">
              <Stack align="center" gap="3" textAlign="center" maxW="sm">
                <Box
                  w="14"
                  h="14"
                  bg="whiteAlpha.100"
                  borderRadius="2xl"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Icon color="blue.300" fontSize="2xl">
                    <LuCamera />
                  </Icon>
                </Box>
                <Text color="white" fontWeight="semibold" fontSize="sm">
                  Pindai QR Code Sertifikat via Kamera
                </Text>
                <Text color="gray.400" fontSize="xs">
                  Arahkan kamera perangkat ke QR Code yang tertera pada sertifikat kompetensi.
                </Text>
                <Button colorPalette="blue" size="sm" onClick={startCamera}>
                  <Icon>
                    <LuCamera />
                  </Icon>
                  Aktifkan Kamera
                </Button>
              </Stack>
            </Center>
          )}
        </Box>

        {cameraActive && (
          <HStack justify="center">
            <Button variant="outline" colorPalette="red" size="sm" onClick={stopCamera}>
              <Icon>
                <LuCameraOff />
              </Icon>
              Matikan Kamera
            </Button>
          </HStack>
        )}

        {cameraError && (
          <Box
            bg="orange.50"
            borderWidth="1px"
            borderColor="orange.200"
            borderRadius="xl"
            px="4"
            py="3"
          >
            <Text fontSize="xs" color="orange.800">
              {cameraError}
            </Text>
          </Box>
        )}
      </Stack>

      <HStack gap="3">
        <Separator flex="1" />
        <Text fontSize="xs" color="gray.400" fontWeight="semibold" whiteSpace="nowrap">
          ATAU UNGGAH GAMBAR QR CODE
        </Text>
        <Separator flex="1" />
      </HStack>

      {/* Fallback Upload Gambar QR Code */}
      <Box
        borderWidth="1.5px"
        borderStyle="dashed"
        borderColor="blue.300"
        bg="blue.50/50"
        borderRadius="xl"
        p="5"
        textAlign="center"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          style={{ display: "none" }}
          onChange={handleImageUpload}
        />
        <Stack align="center" gap="2.5">
          <Icon fontSize="2xl" color="blue.600">
            <LuImageUp />
          </Icon>
          <Text fontSize="sm" fontWeight="semibold" color="gray.800">
            Upload Gambar QR Code (PC / Laptop tanpa kamera)
          </Text>
          <Text fontSize="xs" color="gray.500" maxW="md">
            Anda dapat mengunggah file JPEG/PNG QR Code yang diunduh dari Data Personel
            atau sertifikat kompetensi.
          </Text>
          <Button
            size="sm"
            colorPalette="orange"
            onClick={() => fileInputRef.current?.click()}
            loading={scanningImage}
          >
            <Icon>
              <LuImageUp />
            </Icon>
            Pilih Gambar QR Code
          </Button>
        </Stack>
      </Box>
    </Stack>
  )
}
