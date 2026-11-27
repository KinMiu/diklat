import { useState } from "react"
import {
  Badge,
  Box,
  Button,
  HStack,
  Icon,
  IconButton,
  Input,
  Stack,
  Text,
} from "@chakra-ui/react"
import { LuCheck, LuEye, LuEyeOff, LuKeyRound, LuShieldAlert } from "react-icons/lu"

import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog"
import { toaster } from "@/components/ui/toaster"
import {
  changeCurrentUserPassword,
  isCurrentUserUsingDefaultPassword,
} from "@/services/authService"

interface ChangePasswordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function ChangePasswordModal({
  open,
  onOpenChange,
  onSuccess,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const isDefault = isCurrentUserUsingDefaultPassword()

  const handleResetForm = () => {
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setErrorMessage(null)
    setLoading(false)
  }

  const handleSubmit = () => {
    setErrorMessage(null)

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setErrorMessage("Semua kolom password wajib diisi.")
      return
    }

    if (newPassword.trim().length < 6) {
      setErrorMessage("Password baru minimal 6 karakter.")
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Konfirmasi password baru tidak cocok.")
      return
    }

    if (newPassword === currentPassword) {
      setErrorMessage("Password baru tidak boleh sama dengan password saat ini.")
      return
    }

    setLoading(true)
    try {
      const res = changeCurrentUserPassword(currentPassword, newPassword, confirmPassword)
      if (!res.ok) {
        setErrorMessage(res.message)
        setLoading(false)
        return
      }

      toaster.create({
        title: "Password Berhasil Diubah",
        description: "Gunakan password baru Anda untuk login berikutnya.",
        type: "success",
      })

      handleResetForm()
      onOpenChange(false)
      onSuccess?.()
    } catch {
      setErrorMessage("Terjadi kesalahan saat mengubah password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <DialogRoot
      open={open}
      onOpenChange={(e) => {
        if (!e.open) handleResetForm()
        onOpenChange(e.open)
      }}
      size="md"
      placement="center"
    >
      <DialogContent>
        <DialogHeader>
          <HStack gap="2.5">
            <Box
              w="9"
              h="9"
              rounded="lg"
              bg="blue.50"
              color="blue.600"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuKeyRound />
              </Icon>
            </Box>
            <Stack gap="0">
              <DialogTitle fontSize="md" fontWeight="bold">
                Ganti Password Akun
              </DialogTitle>
              <Text fontSize="xs" color="gray.500">
                Perbarui kata sandi untuk mengamankan akses akun Anda
              </Text>
            </Stack>
          </HStack>
        </DialogHeader>

        <DialogBody>
          <Stack gap="4">
            {isDefault && (
              <Box p="3" bg="orange.50" borderWidth="1px" borderColor="orange.200" rounded="lg">
                <HStack gap="2" align="start">
                  <Icon color="orange.600" fontSize="sm" mt="0.5" flexShrink={0}>
                    <LuShieldAlert />
                  </Icon>
                  <Stack gap="0.5">
                    <HStack gap="2">
                      <Text fontSize="xs" fontWeight="bold" color="orange.900">
                        Peringatan Keamanan
                      </Text>
                      <Badge colorPalette="orange" size="xs">
                        Password Default
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" color="orange.800" lineHeight="short">
                      Akun Anda saat ini masih menggunakan password default dari sistem.
                      Sangat disarankan segera mengganti password demi keamanan.
                    </Text>
                  </Stack>
                </HStack>
              </Box>
            )}

            {errorMessage && (
              <Box p="3" bg="red.50" borderWidth="1px" borderColor="red.200" rounded="lg">
                <Text fontSize="xs" color="red.700" fontWeight="medium">
                  {errorMessage}
                </Text>
              </Box>
            )}

            {/* Password Saat Ini */}
            <Stack gap="1.5">
              <Text fontSize="xs" fontWeight="semibold" color="gray.700">
                Password Saat Ini <Text as="span" color="red.500">*</Text>
              </Text>
              <HStack gap="1">
                <Input
                  type={showCurrent ? "text" : "password"}
                  placeholder="Masukkan password saat ini"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  size="sm"
                  borderRadius="lg"
                />
                <IconButton
                  aria-label="Toggle password visibility"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCurrent(!showCurrent)}
                >
                  <Icon>{showCurrent ? <LuEyeOff /> : <LuEye />}</Icon>
                </IconButton>
              </HStack>
            </Stack>

            {/* Password Baru */}
            <Stack gap="1.5">
              <Text fontSize="xs" fontWeight="semibold" color="gray.700">
                Password Baru <Text as="span" color="red.500">*</Text>
              </Text>
              <HStack gap="1">
                <Input
                  type={showNew ? "text" : "password"}
                  placeholder="Minimal 6 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  size="sm"
                  borderRadius="lg"
                />
                <IconButton
                  aria-label="Toggle password visibility"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNew(!showNew)}
                >
                  <Icon>{showNew ? <LuEyeOff /> : <LuEye />}</Icon>
                </IconButton>
              </HStack>
            </Stack>

            {/* Konfirmasi Password Baru */}
            <Stack gap="1.5">
              <Text fontSize="xs" fontWeight="semibold" color="gray.700">
                Konfirmasi Password Baru <Text as="span" color="red.500">*</Text>
              </Text>
              <HStack gap="1">
                <Input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Ketik ulang password baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  size="sm"
                  borderRadius="lg"
                />
                <IconButton
                  aria-label="Toggle password visibility"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  <Icon>{showConfirm ? <LuEyeOff /> : <LuEye />}</Icon>
                </IconButton>
              </HStack>
            </Stack>
          </Stack>
        </DialogBody>

        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              handleResetForm()
              onOpenChange(false)
            }}
            disabled={loading}
          >
            Batal
          </Button>
          <Button
            colorPalette="blue"
            size="sm"
            onClick={handleSubmit}
            loading={loading}
          >
            <Icon>
              <LuCheck />
            </Icon>
            Simpan Password
          </Button>
        </DialogFooter>

        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
