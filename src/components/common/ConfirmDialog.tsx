import { Button, HStack, Text } from "@chakra-ui/react"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  colorPalette?: "red" | "orange" | "blue"
  loading?: boolean
  children?: React.ReactNode
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  colorPalette = "red",
  loading = false,
  children,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      placement="center"
      size="sm"
    >
      <DialogContent rounded="2xl">
        <DialogHeader>
          <DialogTitle fontSize="lg" fontWeight="bold" color="gray.900">
            {title}
          </DialogTitle>
          <DialogCloseTrigger />
        </DialogHeader>
        <DialogBody>
          <Text fontSize="sm" color="gray.600" lineHeight="tall">
            {description}
          </Text>
          {children}
        </DialogBody>
        <DialogFooter>
          <HStack gap="2" justify="flex-end" w="full">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              {cancelLabel}
            </Button>
            <Button
              colorPalette={colorPalette}
              size="sm"
              onClick={onConfirm}
              loading={loading}
            >
              {confirmLabel}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
