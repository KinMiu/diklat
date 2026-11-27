import { Badge } from "@chakra-ui/react"
import {
  CERTIFICATE_VALIDITY_META,
  DIKLAT_STATUS_META,
  EXAM_STATUS_META,
  KELULUSAN_STATUS_META,
  LEMDIK_STATUS_META,
} from "@/constants/status"

type StatusVariant = "diklat" | "exam" | "lemdik" | "kelulusan" | "validity"

interface StatusBadgeProps {
  variant: StatusVariant
  status: string
  size?: "sm" | "md" | "lg"
}

export function StatusBadge({ variant, status, size = "sm" }: StatusBadgeProps) {
  const map =
    variant === "diklat"
      ? DIKLAT_STATUS_META
      : variant === "exam"
        ? EXAM_STATUS_META
        : variant === "lemdik"
          ? LEMDIK_STATUS_META
          : variant === "kelulusan"
            ? KELULUSAN_STATUS_META
            : CERTIFICATE_VALIDITY_META

  const meta = map[status] ?? { label: status, colorPalette: "gray" as const }

  return (
    <Badge
      colorPalette={meta.colorPalette}
      variant="subtle"
      size={size}
      px="2.5"
      py="0.5"
      borderRadius="full"
      fontWeight="semibold"
      whiteSpace="nowrap"
    >
      {meta.label}
    </Badge>
  )
}
