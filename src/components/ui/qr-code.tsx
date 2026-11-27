import { Button, VStack, Text } from "@chakra-ui/react"
import ReactQrCode from "react-qr-code"
import { useRef, type ReactNode } from "react"

interface DownloadInfoItem {
  label: string
  value: string
}

interface QrCodeProps {
  value: string
  size?: number | string
  downloadable?: boolean
  downloadName?: string
  downloadTitle?: string
  downloadSubtitle?: string
  downloadFooter?: string
  downloadInfo?: DownloadInfoItem[]
  children?: ReactNode
}

export function QrCode({
  value,
  size = 200,
  downloadable = false,
  downloadName = "qr-sertifikat.jpg",
  downloadTitle = "SERTIFIKAT KOMPETENSI",
  downloadSubtitle = "DIREKTORAT KEAMANAN PENERBANGAN",
  downloadFooter = "Scan QR pada halaman Cek Sertifikat untuk verifikasi keabsahan",
  downloadInfo,
  children,
}: QrCodeProps) {
  const qrRef = useRef<HTMLDivElement>(null)
  const pixelSize = typeof size === "number" ? size : Number.parseInt(size, 10) || 200

  const downloadJpeg = () => {
    const svg = qrRef.current?.querySelector("svg")
    if (!svg) return

    const svgMarkup = new XMLSerializer().serializeToString(svg)
    const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" })
    const imageUrl = URL.createObjectURL(svgBlob)
    const image = new Image()

    image.onload = () => {
      const renderQrSize = Math.max(260, pixelSize)
      const canvasWidth = Math.max(760, renderQrSize + 140)
      const outerPadding = 48
      const cardPadding = 36
      const headerHeight = 112
      const qrAreaSize = renderQrSize + cardPadding * 2
      const infoWidth = canvasWidth - outerPadding * 2 - cardPadding * 2
      const labelWidth = 175
      const valueWidth = infoWidth - labelWidth
      const lineHeight = 32
      const measureCanvas = document.createElement("canvas")
      const measureContext = measureCanvas.getContext("2d")
      if (!measureContext) {
        URL.revokeObjectURL(imageUrl)
        return
      }
      const wrapText = (text: string, maxWidth: number, font: string): string[] => {
        measureContext.font = font
        const words = (text || "-").split(" ")
        const lines: string[] = []
        let current = ""
        words.forEach((word) => {
          const candidate = current ? `${current} ${word}` : word
          if (measureContext.measureText(candidate).width > maxWidth && current) {
            lines.push(current)
            current = word
          } else {
            current = candidate
          }
        })
        if (current) lines.push(current)
        return lines.length > 0 ? lines : ["-"]
      }

      const infoRows = (downloadInfo || []).map((item) => ({
        item,
        lines: wrapText(item.value, valueWidth, "bold 22px Arial"),
      }))
      const infoHeight = infoRows.reduce(
        (height, row) => height + Math.max(1, row.lines.length) * lineHeight + 18,
        0,
      )
      const canvasHeight =
        outerPadding * 2 + headerHeight + qrAreaSize + 36 + infoHeight + 40

      const canvas = document.createElement("canvas")
      canvas.width = canvasWidth
      canvas.height = canvasHeight
      const context = canvas.getContext("2d")
      if (!context) {
        URL.revokeObjectURL(imageUrl)
        return
      }

      context.fillStyle = "#F3F6FA"
      context.fillRect(0, 0, canvas.width, canvas.height)

      const cardX = outerPadding
      const cardY = outerPadding
      const cardWidth = canvasWidth - outerPadding * 2
      const cardHeight = canvasHeight - outerPadding * 2
      context.fillStyle = "#FFFFFF"
      context.beginPath()
      context.roundRect(cardX, cardY, cardWidth, cardHeight, 24)
      context.fill()

      context.fillStyle = "#0F294D"
      context.beginPath()
      context.roundRect(cardX, cardY, cardWidth, headerHeight, 24)
      context.fill()
      context.fillRect(cardX, cardY + headerHeight - 24, cardWidth, 24)

      context.fillStyle = "#FFFFFF"
      context.font = "bold 28px Arial"
      context.textAlign = "center"
      context.fillText(downloadTitle, canvasWidth / 2, cardY + 50)
      context.fillStyle = "#BFDBFE"
      context.font = "18px Arial"
      context.fillText(downloadSubtitle, canvasWidth / 2, cardY + 84)

      // Quiet zone putih tebal agar mudah di-scan kamera maupun upload gambar
      const qrX = canvasWidth / 2 - renderQrSize / 2
      const qrY = cardY + headerHeight + cardPadding
      context.fillStyle = "#FFFFFF"
      context.fillRect(qrX - 24, qrY - 24, renderQrSize + 48, renderQrSize + 48)
      context.drawImage(image, qrX, qrY, renderQrSize, renderQrSize)

      let yPos = qrY + renderQrSize + cardPadding + 28
      if (downloadInfo && downloadInfo.length > 0) {
        context.textAlign = "left"
        infoRows.forEach(({ item, lines }) => {
          context.fillStyle = "#64748B"
          context.font = "18px Arial"
          context.fillText(item.label.toUpperCase(), cardX + cardPadding, yPos)

          context.fillStyle = "#0F172A"
          context.font = "bold 22px Arial"
          lines.forEach((line, lineIndex) => {
            context.fillText(
              line,
              cardX + cardPadding + labelWidth,
              yPos + lineIndex * lineHeight,
            )
          })
          yPos += Math.max(1, lines.length) * lineHeight + 18
        })
      }

      context.fillStyle = "#64748B"
      context.font = "17px Arial"
      context.textAlign = "center"
      context.fillText(downloadFooter, canvasWidth / 2, canvasHeight - outerPadding - 20)

      const link = document.createElement("a")
      link.href = canvas.toDataURL("image/jpeg", 0.96)
      link.download = downloadName
      link.click()
      URL.revokeObjectURL(imageUrl)
    }

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl)
    }

    image.src = imageUrl
  }

  return (
    <VStack gap="3">
      <div
        ref={qrRef}
        style={{
          padding: 12,
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          display: "inline-block",
        }}
      >
        <ReactQrCode
          value={value}
          size={pixelSize}
          bgColor="#ffffff"
          fgColor="#0f172a"
          style={{ display: "block", width: pixelSize, height: pixelSize }}
        />
      </div>
      {children}
      {downloadable && (
        <Button size="sm" variant="outline" colorPalette="blue" onClick={downloadJpeg}>
          <Text>Unduh QR Code JPEG</Text>
        </Button>
      )}
    </VStack>
  )
}
