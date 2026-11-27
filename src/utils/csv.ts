const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/

/**
 * Melakukan sanitasi sel CSV terhadap formula injection (Excel/Sheets)
 * serta escaping sesuai RFC 4180.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value)
  const safe = FORMULA_PREFIX_REGEX.test(raw) ? `'${raw}` : raw
  const escaped = safe.replace(/"/g, '""')
  return `"${escaped}"`
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines: string[] = [
    headers.map((h) => sanitizeCsvCell(h)).join(","),
    ...rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(",")),
  ]

  // UTF-8 BOM agar Excel membaca karakter dengan benar
  const csvContent = `\uFEFF${lines.join("\r\n")}`
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = url
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // Lepaskan ObjectURL setelah trigger unduhan
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}
