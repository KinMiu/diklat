import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Image,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useState } from "react"
import {
  LuBuilding2,
  LuChevronDown,
  LuChevronRight,
  LuKeyRound,
  LuLogOut,
  LuMenu,
  LuRotateCcw,
  LuShieldCheck,
  LuX,
} from "react-icons/lu"
import { useLocation, useNavigate } from "react-router-dom"
import { ChangePasswordModal } from "@/components/common/ChangePasswordModal"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { toaster } from "@/components/ui/toaster"
import {
  getCurrentUser,
  isCurrentUserUsingDefaultPassword,
  logoutSession,
} from "@/services/authService"
import { resetDemoData } from "@/services/bootstrapService"

export interface NavItem {
  label: string
  path: string
  icon: React.ElementType
  children?: { label: string; path: string; icon: React.ElementType }[]
}

interface AdminLayoutProps {
  children: React.ReactNode
  navItems: NavItem[]
  panelSubtitle: string
}

export default function AdminLayout({
  children,
  navItems,
  panelSubtitle,
}: AdminLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const isDefaultPassword = isCurrentUserUsingDefaultPassword()
  const user = getCurrentUser()

  const [expanded, setExpanded] = useState<string[]>(() =>
    navItems
      .filter((item) => item.children && item.children.length > 0)
      .map((item) => item.label),
  )

  const handleLogout = () => {
    logoutSession()
    navigate("/login", { replace: true })
  }

  const handleResetDemo = async () => {
    setResetting(true)
    try {
      await resetDemoData()
      toaster.success({
        title: "Data demo direset",
        description: "Seluruh data lokal telah dikembalikan ke kondisi awal demo.",
      })
      setResetOpen(false)
      navigate("/login", { replace: true })
    } finally {
      setResetting(false)
    }
  }

  const toggleExpand = (label: string) => {
    setExpanded((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
    )
  }

  const isRouteActive = (targetPath: string) =>
    location.pathname === targetPath || location.pathname.startsWith(`${targetPath}/`)

  const renderSidebarContent = () => (
    <Stack h="full" justify="space-between" overflowY="auto">
      <Stack gap="0">
        {/* Brand Header */}
        <Box px="5" py="5" borderBottom="1px solid" borderColor="gray.200">
          <HStack gap="3">
            <Box
              w="10"
              h="10"
              rounded="xl"
              display="flex"
              alignItems="center"
              justifyContent="center"
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              shadow="2xs"
              p="1"
              flexShrink={0}
            >
              <Image
                src="/logo-kemenhub.webp"
                alt="Logo Kementerian Perhubungan"
                w="full"
                h="full"
                objectFit="contain"
              />
            </Box>
            <Stack gap="0" minW="0">
              <Text fontWeight="bold" fontSize="md" color="gray.900" lineHeight="short">
                SIPPLP
              </Text>
              <Text fontSize="xs" color="gray.500" lineClamp={1}>
                {panelSubtitle}
              </Text>
            </Stack>
          </HStack>

          {user?.role === "lemdik" && user.lemdikName && (
            <Box
              mt="3.5"
              px="3"
              py="2"
              bg="blue.50"
              borderWidth="1px"
              borderColor="blue.100"
              rounded="lg"
            >
              <HStack gap="2" align="start">
                <Icon color="blue.600" fontSize="sm" mt="0.5" flexShrink={0}>
                  <LuBuilding2 />
                </Icon>
                <Stack gap="0" minW="0">
                  <Text fontSize="2xs" color="blue.600" fontWeight="bold" letterSpacing="wider">
                    LEMBAGA DIKLAT
                  </Text>
                  <Text fontSize="xs" fontWeight="semibold" color="gray.800" lineClamp={2}>
                    {user.lemdikName}
                  </Text>
                </Stack>
              </HStack>
            </Box>
          )}

          {user?.role === "direktorat" && (
            <Box
              mt="3.5"
              px="3"
              py="2"
              bg="orange.50"
              borderWidth="1px"
              borderColor="orange.200"
              rounded="lg"
            >
              <HStack gap="2" align="center">
                <Icon color="orange.600" fontSize="sm" flexShrink={0}>
                  <LuShieldCheck />
                </Icon>
                <Text fontSize="xs" fontWeight="semibold" color="orange.800" lineClamp={1}>
                  Direktorat Keamanan Penerbangan
                </Text>
              </HStack>
            </Box>
          )}
        </Box>

        {/* Nav Items */}
        <Stack gap="1" p="3">
          {navItems.map((item) => {
            const hasChildren = !!item.children && item.children.length > 0
            const isExpanded = expanded.includes(item.label)
            const childActive =
              hasChildren && item.children!.some((c) => isRouteActive(c.path))
            const isActive = !hasChildren && isRouteActive(item.path)

            if (hasChildren) {
              return (
                <Stack key={item.label} gap="1">
                  <Button
                    variant="ghost"
                    justifyContent="flex-start"
                    textAlign="left"
                    gap="2.5"
                    px="3"
                    h="10"
                    w="full"
                    fontWeight={childActive ? "semibold" : "medium"}
                    bg={childActive ? "blue.50" : "transparent"}
                    color={childActive ? "blue.700" : "gray.700"}
                    _hover={{ bg: "gray.100", color: "gray.900" }}
                    borderRadius="lg"
                    onClick={() => toggleExpand(item.label)}
                  >
                    <Icon fontSize="md" flexShrink={0}>
                      <item.icon />
                    </Icon>
                    <Text fontSize="sm" flex="1" minW="0" textAlign="left" lineClamp={1}>
                      {item.label}
                    </Text>
                    <Icon fontSize="xs" color="gray.400" flexShrink={0}>
                      {isExpanded ? <LuChevronDown /> : <LuChevronRight />}
                    </Icon>
                  </Button>
                  {isExpanded && (
                    <Stack gap="1" pl="4" mt="0.5">
                      {item.children!.map((child) => {
                        const childIs = isRouteActive(child.path)
                        return (
                          <Button
                            key={child.path}
                            variant="ghost"
                            justifyContent="flex-start"
                            textAlign="left"
                            gap="2.5"
                            px="3"
                            h="9"
                            w="full"
                            fontWeight={childIs ? "semibold" : "normal"}
                            bg={childIs ? "blue.50" : "transparent"}
                            color={childIs ? "blue.600" : "gray.600"}
                            _hover={{ bg: "gray.100", color: "gray.900" }}
                            borderRadius="lg"
                            onClick={() => {
                              navigate(child.path)
                              setSidebarOpen(false)
                            }}
                          >
                            <Icon fontSize="sm" flexShrink={0}>
                              <child.icon />
                            </Icon>
                            <Text fontSize="xs" flex="1" minW="0" textAlign="left" lineClamp={1}>
                              {child.label}
                            </Text>
                          </Button>
                        )
                      })}
                    </Stack>
                  )}
                </Stack>
              )
            }

            return (
              <Button
                key={item.path}
                variant="ghost"
                justifyContent="flex-start"
                textAlign="left"
                gap="2.5"
                px="3"
                h="10"
                w="full"
                fontWeight={isActive ? "semibold" : "medium"}
                bg={isActive ? "blue.50" : "transparent"}
                color={isActive ? "blue.700" : "gray.700"}
                _hover={{ bg: "gray.100", color: "gray.900" }}
                borderRadius="lg"
                onClick={() => {
                  navigate(item.path)
                  setSidebarOpen(false)
                }}
              >
                <Icon fontSize="md" flexShrink={0}>
                  <item.icon />
                </Icon>
                <Text fontSize="sm" flex="1" minW="0" textAlign="left" lineClamp={1}>
                  {item.label}
                </Text>
              </Button>
            )
          })}
        </Stack>
      </Stack>

      {/* Footer User Info + Actions */}
      <Box px="3.5" py="4" borderTop="1px solid" borderColor="gray.200">
        <Stack gap="2">
          <Box bg="gray.50" rounded="xl" p="3" borderWidth="1px" borderColor="gray.100">
            <Stack gap="1">
              <HStack justify="space-between" align="center">
                <Text fontSize="sm" fontWeight="semibold" color="gray.900" lineClamp={1}>
                  {user?.name}
                </Text>
                <Badge
                  colorPalette={user?.role === "direktorat" ? "orange" : "blue"}
                  size="sm"
                  borderRadius="full"
                >
                  {user?.role === "direktorat" ? "Direktorat" : "Lemdik"}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="gray.500" lineClamp={1}>
                {user?.jabatan}
              </Text>
            </Stack>
          </Box>

          <Button
            variant="ghost"
            justifyContent="flex-start"
            gap="3"
            px="3.5"
            h="9"
            color="gray.600"
            _hover={{ bg: "blue.50", color: "blue.700" }}
            borderRadius="lg"
            onClick={() => setPasswordModalOpen(true)}
          >
            <Icon fontSize="sm">
              <LuKeyRound />
            </Icon>
            <HStack justify="space-between" flex="1">
              <Text fontSize="xs" fontWeight="medium">
                Ganti Password
              </Text>
              {isDefaultPassword && (
                <Badge colorPalette="orange" size="xs" variant="solid">
                  Default
                </Badge>
              )}
            </HStack>
          </Button>

          <Button
            variant="ghost"
            justifyContent="flex-start"
            gap="3"
            px="3.5"
            h="9"
            color="gray.600"
            _hover={{ bg: "orange.50", color: "orange.700" }}
            borderRadius="lg"
            onClick={() => setResetOpen(true)}
          >
            <Icon fontSize="sm">
              <LuRotateCcw />
            </Icon>
            <Text fontSize="xs" fontWeight="medium">
              Reset Data Demo
            </Text>
          </Button>

          <Button
            variant="ghost"
            justifyContent="flex-start"
            gap="3"
            px="3.5"
            h="9"
            color="red.600"
            _hover={{ bg: "red.50" }}
            borderRadius="lg"
            onClick={handleLogout}
          >
            <Icon fontSize="sm">
              <LuLogOut />
            </Icon>
            <Text fontSize="xs" fontWeight="semibold">
              Keluar
            </Text>
          </Button>
        </Stack>
      </Box>
    </Stack>
  )

  return (
    <Flex minH="100vh" w="full" maxW="100vw" overflowX="hidden" bg="gray.50">
      {/* Desktop Sidebar */}
      <Box
        display={{ base: "none", md: "flex" }}
        flexDir="column"
        w="64"
        bg="white"
        borderRight="1px solid"
        borderColor="gray.200"
        pos="fixed"
        h="100vh"
        top="0"
        left="0"
        zIndex="docked"
      >
        {renderSidebarContent()}
      </Box>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <Box
          pos="fixed"
          inset="0"
          zIndex="overlay"
          bg="blackAlpha.600"
          display={{ md: "none" }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <Box
        display={{ base: "flex", md: "none" }}
        flexDir="column"
        pos="fixed"
        h="100vh"
        w="72"
        bg="white"
        borderRight="1px solid"
        borderColor="gray.200"
        zIndex="modal"
        top="0"
        left="0"
        transform={sidebarOpen ? "translateX(0)" : "translateX(-100%)"}
        transition="transform 0.25s"
      >
        {renderSidebarContent()}
      </Box>

      {/* Main Content */}
      <Box
        flex="1"
        minW="0"
        w="full"
        maxW="100%"
        ml={{ base: "0", md: "64" }}
        minH="100vh"
        overflowX="hidden"
      >
        {/* Mobile Topbar */}
        <Flex
          display={{ base: "flex", md: "none" }}
          alignItems="center"
          justifyContent="space-between"
          h="14"
          px="4"
          bg="white"
          borderBottom="1px solid"
          borderColor="gray.200"
          gap="3"
        >
          <HStack gap="2.5" align="center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Buka atau tutup menu navigasi"
            >
              <Icon>{sidebarOpen ? <LuX /> : <LuMenu />}</Icon>
            </Button>
            <HStack gap="2" align="center">
              <Image
                src="/logo-kemenhub.webp"
                alt="Logo Kementerian Perhubungan"
                w="7"
                h="7"
                objectFit="contain"
                flexShrink={0}
              />
              <Text fontWeight="bold" fontSize="md" color="gray.900">
                SIPPLP
              </Text>
            </HStack>
          </HStack>
          <Badge
            colorPalette={user?.role === "direktorat" ? "orange" : "blue"}
            size="sm"
            borderRadius="full"
          >
            {user?.role === "direktorat" ? "Direktorat" : "Lemdik"}
          </Badge>
        </Flex>

        <Box p={{ base: "4", md: "7" }} minW="0" maxW="100%">
          {children}
        </Box>
      </Box>

      <ConfirmDialog
        open={resetOpen}
        title="Reset Data Demo?"
        description="Seluruh perubahan data di localStorage dan file upload di IndexedDB akan dihapus lalu diisi ulang dengan data demo bawaan. Anda akan diarahkan kembali ke halaman Login."
        confirmLabel="Reset Sekarang"
        colorPalette="orange"
        loading={resetting}
        onConfirm={handleResetDemo}
        onClose={() => setResetOpen(false)}
      />

      <ChangePasswordModal
        open={passwordModalOpen}
        onOpenChange={setPasswordModalOpen}
      />
    </Flex>
  )
}
