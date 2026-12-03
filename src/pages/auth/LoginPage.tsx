import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Icon,
  Image,
  Input,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useState } from "react"
import {
  LuBuilding2,
  LuChevronDown,
  LuChevronUp,
  LuEye,
  LuEyeOff,
  LuInfo,
  LuLock,
  LuMail,
  LuQrCode,
  LuShieldCheck,
} from "react-icons/lu"
import { useNavigate } from "react-router-dom"
import { Field } from "@/components/ui/field"
import { toaster } from "@/components/ui/toaster"
import {
  getDefaultRouteForRole,
  getDemoAccounts,
  loginWithCredentials,
} from "@/services/authService"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [rejectNote, setRejectNote] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const navigate = useNavigate()

  const demoAccounts = getDemoAccounts()

  const handleLogin = () => {
    if (!email.trim() || !password) {
      setError("Email dan password wajib diisi.")
      setRejectNote(null)
      return
    }
    setLoading(true)
    setError("")
    setRejectNote(null)

    const result = loginWithCredentials(email, password)
    if (result.ok) {
      const user = result.user
      toaster.success({
        title: `Selamat datang, ${user.name}`,
        description:
          user.role === "direktorat"
            ? "Masuk sebagai Inspektor Direktorat."
            : `Masuk sebagai Admin ${user.lemdikName}.`,
      })
      navigate(getDefaultRouteForRole(user.role), { replace: true })
    } else {
      setError(result.message)
      if (result.code === "REJECTED" && result.note) {
        setRejectNote(result.note)
      }
    }
    setLoading(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin()
  }

  const applyDemoAccount = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError("")
  }

  return (
    <Flex minH="100vh" bg="gray.50">
      {/* Left Side — Aviation Directorate Branding */}
      <Box
        display={{ base: "none", lg: "flex" }}
        flex="1"
        bg="linear-gradient(135deg, #050c1f 0%, #0a1628 50%, #1a3a6b 100%)"
        pos="relative"
        overflow="hidden"
        alignItems="center"
        justifyContent="center"
        flexDir="column"
        gap="8"
        p="12"
      >
        <Box
          pos="absolute"
          bottom="-24"
          right="-24"
          w="520px"
          h="520px"
          rounded="full"
          bg="blue.600"
          opacity="0.14"
          filter="blur(80px)"
        />
        <Box
          pos="absolute"
          top="-20"
          left="-20"
          w="360px"
          h="360px"
          rounded="full"
          bg="orange.500"
          opacity="0.08"
          filter="blur(70px)"
        />
        <Box
          pos="absolute"
          inset="0"
          opacity="0.18"
          bgImage="url(/hero-banner.webp)"
          bgSize="cover"
          bgPos="center"
        />
        <Box
          pos="absolute"
          inset="0"
          bg="linear-gradient(to bottom, rgba(5,12,31,0.82), rgba(5,12,31,0.92))"
        />

        <Box pos="relative" textAlign="center" maxW="md">
          <Stack gap="6" align="center">
            <Box
              w="16"
              h="16"
              bg="white"
              rounded="2xl"
              display="flex"
              alignItems="center"
              justifyContent="center"
              shadow="2xl"
              borderWidth="1px"
              borderColor="whiteAlpha.300"
              p="2"
            >
              <Image
                src="/logo-kemenhub.webp"
                alt="Logo Kementerian Perhubungan"
                w="full"
                h="full"
                objectFit="contain"
              />
            </Box>

            <Stack gap="2" textAlign="center">
              <Badge
                colorPalette="orange"
                variant="solid"
                alignSelf="center"
                px="3"
                py="1"
                borderRadius="full"
                fontSize="xs"
              >
                DIREKTORAT BANDAR UDARA
              </Badge>
              <Heading
                fontSize="3xl"
                fontWeight="black"
                color="white"
                letterSpacing="tight"
                lineHeight="shorter"
              >
                Sistem Penyelenggaraan & Pengawasan Lemdik
              </Heading>
              <Text color="blue.200" fontSize="md" fontWeight="medium">
                Kementerian Perhubungan Republik Indonesia
              </Text>
            </Stack>

            <Box h="1px" w="48" bg="whiteAlpha.200" />

            <Text color="whiteAlpha.700" fontSize="sm" lineHeight="tall">
              Portal terpadu pengelolaan penyelenggaraan diklat penerbangan, verifikasi
              berkas peserta, pelaporan ujian komprehensif, serta validasi sertifikat
              kompetensi personel penerbangan.
            </Text>

            <HStack gap="3" pt="2" flexWrap="wrap" justify="center">
              <Button
                variant="outline"
                color="white"
                borderColor="whiteAlpha.300"
                _hover={{ bg: "whiteAlpha.100" }}
                size="sm"
                onClick={() => navigate("/cek-sertifikat")}
              >
                <Icon>
                  <LuQrCode />
                </Icon>
                Cek Keabsahan Sertifikat
              </Button>
              <Button
                colorPalette="orange"
                size="sm"
                onClick={() => navigate("/register")}
              >
                <Icon>
                  <LuBuilding2 />
                </Icon>
                Registrasi Lembaga Diklat
              </Button>
            </HStack>
          </Stack>
        </Box>
      </Box>

      {/* Right Side — Login Form */}
      <Flex flex="1" alignItems="center" justifyContent="center" p={{ base: "5", md: "8" }}>
        <Container maxW="md" w="full">
          <Stack gap="6">
            {/* Mobile Brand */}
            <HStack gap="3" display={{ lg: "none" }}>
              <Box
                w="10"
                h="10"
                bg="white"
                rounded="xl"
                display="flex"
                alignItems="center"
                justifyContent="center"
                borderWidth="1px"
                borderColor="gray.200"
                shadow="xs"
                p="1"
              >
                <Image
                  src="/logo-kemenhub.webp"
                  alt="Logo Kementerian Perhubungan"
                  w="full"
                  h="full"
                  objectFit="contain"
                />
              </Box>
              <Stack gap="0">
                <Text fontWeight="bold" fontSize="lg" color="gray.900" lineHeight="short">
                  SIPPLP Penerbangan
                </Text>
                <Text fontSize="xs" color="gray.500">
                  Direktorat Keamanan Penerbangan
                </Text>
              </Stack>
            </HStack>

            <Box
              bg="white"
              borderRadius="2xl"
              borderWidth="1px"
              borderColor="gray.200"
              p={{ base: "6", md: "8" }}
              shadow="sm"
            >
              <Stack gap="6">
                <Stack gap="1.5">
                  <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                    Masuk ke Sistem
                  </Heading>
                  <Text color="gray.500" fontSize="sm">
                    Gunakan akun Inspektor Direktorat atau Admin Lembaga Diklat Anda.
                  </Text>
                </Stack>

                <Stack gap="4">
                  <Field label="Email">
                    <Box pos="relative" w="full">
                      <Box
                        pos="absolute"
                        left="3"
                        top="50%"
                        transform="translateY(-50%)"
                        zIndex="1"
                        color="gray.500"
                      >
                        <Icon fontSize="sm">
                          <LuMail />
                        </Icon>
                      </Box>
                      <Input
                        type="email"
                        placeholder="nama@instansi.go.id"
                        pl="9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyDown={handleKeyDown}
                      />
                    </Box>
                  </Field>

                  <Field label="Password">
                    <Box pos="relative" w="full">
                      <Box
                        pos="absolute"
                        left="3"
                        top="50%"
                        transform="translateY(-50%)"
                        zIndex="1"
                        color="gray.500"
                      >
                        <Icon fontSize="sm">
                          <LuLock />
                        </Icon>
                      </Box>
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Masukkan password"
                        pl="9"
                        pr="10"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={handleKeyDown}
                      />
                      <Button
                        variant="ghost"
                        size="xs"
                        pos="absolute"
                        right="1.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="gray.500"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                      >
                        <Icon fontSize="sm">
                          {showPassword ? <LuEyeOff /> : <LuEye />}
                        </Icon>
                      </Button>
                    </Box>
                  </Field>

                  {error && (
                    <Box
                      bg="red.50"
                      rounded="lg"
                      px="4"
                      py="3"
                      borderWidth="1px"
                      borderColor="red.200"
                    >
                      <Text color="red.700" fontSize="sm">
                        {error}
                      </Text>
                      {rejectNote && (
                        <Box mt="2" pt="2" borderTopWidth="1px" borderColor="red.200">
                          <Text fontSize="xs" color="red.800" fontWeight="bold">
                            Catatan Penolakan Inspektor:
                          </Text>
                          <Text fontSize="xs" color="red.700" fontStyle="italic" mt="0.5">
                            "{rejectNote}"
                          </Text>
                        </Box>
                      )}
                    </Box>
                  )}

                  <Button
                    colorPalette="blue"
                    w="full"
                    size="lg"
                    onClick={handleLogin}
                    loading={loading}
                  >
                    Masuk
                  </Button>
                </Stack>

                <Separator />

                {/* Aksi Publik: Registrasi Lemdik & Cek Sertifikat */}
                <Stack gap="2.5">
                  <Button
                    variant="outline"
                    colorPalette="orange"
                    w="full"
                    size="md"
                    onClick={() => navigate("/register")}
                  >
                    <Icon>
                      <LuBuilding2 />
                    </Icon>
                    Register Lembaga Diklat
                  </Button>
                  <Button
                    variant="outline"
                    colorPalette="blue"
                    w="full"
                    size="md"
                    onClick={() => navigate("/cek-sertifikat")}
                  >
                    <Icon>
                      <LuQrCode />
                    </Icon>
                    Cek Sertifikat Kompetensi
                  </Button>
                </Stack>
              </Stack>
            </Box>

            {/* Collapsible Panel Kredensial Demo */}
            <Box
              bg="white"
              borderRadius="2xl"
              borderWidth="1px"
              borderColor="blue.200"
              overflow="hidden"
            >
              <Button
                variant="ghost"
                w="full"
                justifyContent="space-between"
                px="5"
                py="3.5"
                h="auto"
                bg="blue.50/70"
                _hover={{ bg: "blue.50" }}
                onClick={() => setDemoOpen(!demoOpen)}
              >
                <HStack gap="2">
                  <Icon color="blue.600">
                    <LuInfo />
                  </Icon>
                  <Text fontSize="xs" fontWeight="bold" color="blue.800">
                    Info Kredensial Demo (Klik untuk {demoOpen ? "Tutup" : "Lihat"})
                  </Text>
                </HStack>
                <Icon color="blue.600">
                  {demoOpen ? <LuChevronUp /> : <LuChevronDown />}
                </Icon>
              </Button>

              {demoOpen && (
                <Stack p="4" gap="2.5">
                  {demoAccounts.map((acc) => (
                    <Flex
                      key={acc.id}
                      justify="space-between"
                      align="center"
                      gap="2"
                      p="2.5"
                      bg="gray.50"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="gray.200"
                      flexWrap="wrap"
                    >
                      <Stack gap="0.5" minW="0">
                        <HStack gap="1.5">
                          <Icon
                            fontSize="xs"
                            color={acc.role === "direktorat" ? "orange.600" : "blue.600"}
                          >
                            {acc.role === "direktorat" ? <LuShieldCheck /> : <LuBuilding2 />}
                          </Icon>
                          <Text fontSize="xs" fontWeight="bold" color="gray.900">
                            {acc.role === "direktorat"
                              ? `Inspektor — ${acc.name}`
                              : acc.lemdikName}
                          </Text>
                        </HStack>
                        <Text fontSize="2xs" color="gray.600">
                          {acc.email} · pass: <b>{acc.password}</b>
                        </Text>
                      </Stack>
                      <Button
                        size="2xs"
                        variant="outline"
                        colorPalette="blue"
                        onClick={() => applyDemoAccount(acc.email, acc.password)}
                      >
                        Pakai
                      </Button>
                    </Flex>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </Container>
      </Flex>
    </Flex>
  )
}
