export interface DummyPdfSpec {
  kind: "pdf"
  category: string
  title: string
  subtitle: string
  documentNumber?: string
  dateLabel?: string
  fields: Array<{ label: string; value: string }>
  footerNote?: string
}

export interface DummyImageSpec {
  kind: "image"
  variant: "pas_foto" | "dokumentasi"
  title: string
  subtitle: string
  initials?: string
  accentColor?: string
}

export interface DummyVideoSpec {
  kind: "video"
  title: string
  subtitle: string
}

export type DummyAssetSpec = DummyPdfSpec | DummyImageSpec | DummyVideoSpec

/**
 * Menghasilkan file PDF valid nyata menggunakan jsPDF untuk data demo
 * sehingga setiap pratinjau PDF dapat dibuka langsung di modal/browser.
 */
export async function generateDummyPdfBlob(spec: DummyPdfSpec): Promise<Blob> {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  // Header biru resmi
  doc.setFillColor(12, 36, 72)
  doc.rect(0, 0, 210, 36, "F")

  doc.setFillColor(37, 99, 235)
  doc.rect(0, 36, 210, 3, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text("KEMENTERIAN PERHUBUNGAN REPUBLIK INDONESIA", 105, 13, { align: "center" })
  doc.setFontSize(13)
  doc.text("DIREKTORAT JENDERAL PERHUBUNGAN UDARA", 105, 21, { align: "center" })
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9.5)
  doc.text(
    "Sistem Informasi Penyelenggaraan & Pengawasan Lembaga Diklat Penerbangan",
    105,
    29,
    { align: "center" },
  )

  // Badge kategori
  doc.setFillColor(239, 246, 255)
  doc.setDrawColor(191, 219, 254)
  doc.roundedRect(20, 46, 170, 24, 3, 3, "FD")

  doc.setTextColor(30, 64, 175)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(9)
  doc.text(spec.category.toUpperCase(), 105, 53, { align: "center" })

  doc.setTextColor(15, 23, 42)
  doc.setFontSize(14)
  doc.text(spec.title, 105, 61, { align: "center" })

  doc.setTextColor(71, 85, 105)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9.5)
  doc.text(spec.subtitle, 105, 67, { align: "center" })

  let y = 82

  if (spec.documentNumber || spec.dateLabel) {
    doc.setFontSize(9.5)
    doc.setTextColor(51, 65, 85)
    if (spec.documentNumber) {
      doc.setFont("helvetica", "bold")
      doc.text("Nomor Dokumen:", 20, y)
      doc.setFont("helvetica", "normal")
      doc.text(spec.documentNumber, 56, y)
    }
    if (spec.dateLabel) {
      doc.setFont("helvetica", "bold")
      doc.text("Tanggal:", 135, y)
      doc.setFont("helvetica", "normal")
      doc.text(spec.dateLabel, 154, y)
    }
    y += 10
  }

  // Garis pemisah
  doc.setDrawColor(226, 232, 240)
  doc.line(20, y - 3, 190, y - 3)
  y += 4

  // Tabel key-value
  for (const field of spec.fields) {
    if (y > 245) break
    doc.setFillColor(248, 250, 252)
    doc.rect(20, y - 5, 56, 10, "F")
    doc.setDrawColor(226, 232, 240)
    doc.rect(20, y - 5, 56, 10)
    doc.rect(76, y - 5, 114, 10)

    doc.setTextColor(51, 65, 85)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(9)
    doc.text(field.label, 23, y + 1.5)

    doc.setTextColor(15, 23, 42)
    doc.setFont("helvetica", "normal")
    const clipped = doc.splitTextToSize(field.value || "-", 108)
    doc.text(clipped[0] ?? "-", 79, y + 1.5)
    y += 10
  }

  // Area pengesahan
  y = Math.max(y + 18, 195)
  doc.setDrawColor(37, 99, 235)
  doc.setFillColor(239, 246, 255)
  doc.roundedRect(20, y, 170, 32, 3, 3, "FD")

  doc.setTextColor(30, 64, 175)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(9.5)
  doc.text("DOKUMEN ELEKTRONIK — DATA DEMO SIPPLP", 26, y + 10)

  doc.setTextColor(51, 65, 85)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8.5)
  const note =
    spec.footerNote ??
    "Dokumen ini merupakan berkas PDF pratinjau otomatis untuk pengujian Sistem Informasi Penyelenggaraan & Pengawasan Lembaga Diklat Penerbangan."
  const wrappedNote = doc.splitTextToSize(note, 158)
  doc.text(wrappedNote, 26, y + 17)

  // Footer halaman
  doc.setTextColor(148, 163, 184)
  doc.setFontSize(8)
  doc.text(
    "Dicetak secara elektronik oleh SIPPLP — Direktorat Keamanan Penerbangan",
    105,
    285,
    { align: "center" },
  )

  return doc.output("blob")
}

/**
 * Menghasilkan gambar PNG (pas foto atau foto dokumentasi diklat) untuk data demo.
 */
export async function generateDummyImageBlob(spec: DummyImageSpec): Promise<Blob> {
  const canvas = document.createElement("canvas")
  const isPasFoto = spec.variant === "pas_foto"
  canvas.width = isPasFoto ? 400 : 960
  canvas.height = isPasFoto ? 520 : 600

  const ctx = canvas.getContext("2d")
  if (!ctx) {
    return new Blob([], { type: "image/png" })
  }

  const accent = spec.accentColor ?? (isPasFoto ? "#1d4ed8" : "#0f3d7a")

  if (isPasFoto) {
    // Background merah/biru khas pas foto resmi
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
    grad.addColorStop(0, accent)
    grad.addColorStop(1, "#0f172a")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Siluet pundak & kepala
    ctx.fillStyle = "rgba(255,255,255,0.18)"
    ctx.beginPath()
    ctx.arc(200, 185, 72, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.ellipse(200, 380, 128, 115, 0, Math.PI, Math.PI * 2)
    ctx.fill()

    // Inisial peserta
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 56px Arial"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(spec.initials ?? "PS", 200, 188)

    // Label bawah
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)"
    ctx.fillRect(0, 420, 400, 100)
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 20px Arial"
    ctx.fillText(spec.title.slice(0, 26), 200, 456)
    ctx.fillStyle = "#cbd5e1"
    ctx.font = "15px Arial"
    ctx.fillText(spec.subtitle.slice(0, 34), 200, 488)
  } else {
    // Foto dokumentasi kelas/praktik diklat penerbangan
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, "#0a1628")
    grad.addColorStop(0.55, accent)
    grad.addColorStop(1, "#1e40af")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Pola grid halus
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.lineWidth = 1
    for (let x = 0; x < canvas.width; x += 48) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }
    for (let y = 0; y < canvas.height; y += 48) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }

    // Ilustrasi ruang kelas / simulasi bandara
    ctx.fillStyle = "rgba(255,255,255,0.1)"
    ctx.beginPath()
    ctx.roundRect(70, 70, 820, 360, 20)
    ctx.fill()

    // Papan proyeksi / radar di tengah
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)"
    ctx.beginPath()
    ctx.roundRect(140, 110, 680, 190, 14)
    ctx.fill()

    ctx.fillStyle = "#fb923c"
    ctx.font = "bold 20px Arial"
    ctx.textAlign = "center"
    ctx.fillText("DOKUMENTASI PELAKSANAAN & UJIAN KOMPREHENSIF", 480, 168)

    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 34px Arial"
    ctx.fillText(spec.title, 480, 224)

    ctx.fillStyle = "#bfdbfe"
    ctx.font = "22px Arial"
    ctx.fillText(spec.subtitle, 480, 266)

    // Bar peserta di bawah layar
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.22)"
      ctx.beginPath()
      ctx.arc(215 + i * 105, 360, 24, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(185 + i * 105, 390, 60, 26, 8)
      ctx.fill()
    }

    // Footer bar
    ctx.fillStyle = "rgba(5, 12, 31, 0.85)"
    ctx.fillRect(0, 485, canvas.width, 115)
    ctx.fillStyle = "#ffffff"
    ctx.textAlign = "left"
    ctx.font = "bold 24px Arial"
    ctx.fillText(spec.title, 48, 535)
    ctx.fillStyle = "#94a3b8"
    ctx.font = "18px Arial"
    ctx.fillText(spec.subtitle, 48, 570)
  }

  return await new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob ?? new Blob([], { type: "image/png" }))
      },
      "image/png",
      0.92,
    )
  })
}

export async function generateDummyVideoBlob(spec: DummyVideoSpec): Promise<Blob> {
  const fallbackImage = () =>
    generateDummyImageBlob({
      kind: "image",
      variant: "dokumentasi",
      title: spec.title,
      subtitle: spec.subtitle,
    })

  if (
    typeof document === "undefined" ||
    typeof MediaRecorder === "undefined"
  ) {
    return fallbackImage()
  }

  const canvas = document.createElement("canvas")
  canvas.width = 640
  canvas.height = 360

  const ctx = canvas.getContext("2d")
  if (!ctx || typeof canvas.captureStream !== "function") {
    return fallbackImage()
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ]
  const supportedMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "video/webm"

  const drawFrame = (progress: number) => {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, "#050c1f")
    grad.addColorStop(0.6, "#0f2847")
    grad.addColorStop(1, "#1d4ed8")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Bingkai area praktik
    ctx.strokeStyle = "rgba(255,255,255,0.16)"
    ctx.lineWidth = 2
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48)

    // Indikator REC
    ctx.fillStyle = "#ef4444"
    ctx.beginPath()
    ctx.arc(54, 54, 7, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 14px Arial"
    ctx.textAlign = "left"
    ctx.fillText("SIMULASI VIDEO UJIAN PRAKTIK", 70, 59)

    // Judul & subjudul
    ctx.textAlign = "center"
    ctx.fillStyle = "#fb923c"
    ctx.font = "bold 15px Arial"
    ctx.fillText("DIREKTORAT BANDAR UDARA", canvas.width / 2, 130)

    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 24px Arial"
    ctx.fillText(spec.title.slice(0, 38), canvas.width / 2, 175)

    ctx.fillStyle = "#bfdbfe"
    ctx.font = "16px Arial"
    ctx.fillText(spec.subtitle.slice(0, 50), canvas.width / 2, 208)

    // Progress bar animasi
    const barW = 420
    const barX = (canvas.width - barW) / 2
    const barY = 265
    ctx.fillStyle = "rgba(255,255,255,0.2)"
    ctx.fillRect(barX, barY, barW, 10)
    ctx.fillStyle = "#38bdf8"
    ctx.fillRect(barX, barY, Math.max(12, barW * progress), 10)

    ctx.fillStyle = "#cbd5e1"
    ctx.font = "12px monospace"
    ctx.fillText(
      `00:00.${String(Math.floor(progress * 9)).padStart(1, "0")} / 00:01.0`,
      canvas.width / 2,
      298,
    )
  }

  return await new Promise<Blob>((resolve) => {
    try {
      const stream = canvas.captureStream(24)
      const recorder = new MediaRecorder(stream, { mimeType: supportedMime })
      const chunks: BlobPart[] = []

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data)
        }
      }

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (chunks.length === 0) {
          void fallbackImage().then(resolve)
          return
        }
        resolve(new Blob(chunks, { type: "video/webm" }))
      }

      recorder.onerror = () => {
        stream.getTracks().forEach((t) => t.stop())
        void fallbackImage().then(resolve)
      }

      drawFrame(0)
      recorder.start(150)

      const start = performance.now()
      const durationMs = 900
      const interval = window.setInterval(() => {
        const elapsed = performance.now() - start
        const progress = Math.min(1, elapsed / durationMs)
        drawFrame(progress)
        if (elapsed >= durationMs) {
          window.clearInterval(interval)
          if (recorder.state !== "inactive") {
            recorder.stop()
          }
        }
      }, 60)
    } catch {
      void fallbackImage().then(resolve)
    }
  })
}

export async function generateDummyAssetBlob(spec: DummyAssetSpec): Promise<Blob> {
  if (spec.kind === "pdf") {
    return await generateDummyPdfBlob(spec)
  }
  if (spec.kind === "video") {
    return await generateDummyVideoBlob(spec)
  }
  return generateDummyImageBlob(spec)
}
