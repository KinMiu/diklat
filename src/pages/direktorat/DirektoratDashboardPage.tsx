import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useMemo } from "react"
import {
  LuArrowRight,
  LuAward,
  LuBuilding2,
  LuClipboardCheck,
  LuFolderCheck,
  LuShieldCheck,
  LuUserPlus,
} from "react-icons/lu"
import { useNavigate } from "react-router-dom"

import { DashboardBanner } from "@/components/common/DashboardBanner"
import { PieChartCard } from "@/components/common/PieChartCard"
import { getDirektoratDashboardStats } from "@/services/dashboardService"
import { formatDateTimeId } from "@/utils/format"

export default function DirektoratDashboardPage() {
  const navigate = useNavigate()
  const stats = useMemo(() => getDirektoratDashboardStats(), [])

  return (
    <Stack gap="6">
      {/* 1. Header Banner Biru Elegan */}
      <DashboardBanner
        title="Dashboard"
        subtitle="Direktorat Keamanan Penerbangan — Ringkasan Pengawasan & Personel"
        actions={
          <>
            <Button
              size="sm"
              bg="white"
              color="blue.700"
              fontWeight="semibold"
              _hover={{ bg: "blue.50" }}
              shadow="xs"
              onClick={() => navigate("/direktorat/verifikasi/basic-avsec")}
            >
              <Icon>
                <LuFolderCheck />
              </Icon>
              Verifikasi Data
            </Button>
            <Button
              size="sm"
              variant="outline"
              color="white"
              borderColor="whiteAlpha.400"
              _hover={{ bg: "whiteAlpha.200" }}
              onClick={() => navigate("/direktorat/permohonan-akun")}
            >
              <Icon>
                <LuUserPlus />
              </Icon>
              Permohonan Akun
            </Button>
          </>
        }
      />

      {/* 2. Baris 4 Kartu KPI / Antrean Cepat */}
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap="4">
        {/* KPI 1: Pengajuan Diklat Menunggu */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor={stats.pendingDiklatCount > 0 ? "blue.200" : "gray.200"}
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "blue.300" }}
          onClick={() => navigate("/direktorat/verifikasi/basic-avsec")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Pengajuan Diklat
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.pendingDiklatCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Menunggu Verifikasi
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg={stats.pendingDiklatCount > 0 ? "blue.50" : "gray.100"}
              color={stats.pendingDiklatCount > 0 ? "blue.600" : "gray.500"}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuFolderCheck />
              </Icon>
            </Box>
          </HStack>
        </Box>

        {/* KPI 2: Ujian Komprehensif Menunggu */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor={stats.pendingExamCount > 0 ? "orange.200" : "gray.200"}
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "orange.300" }}
          onClick={() => navigate("/direktorat/ujian-komprehensif")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Ujian Komprehensif
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.pendingExamCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Menunggu Verifikasi
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg={stats.pendingExamCount > 0 ? "orange.50" : "gray.100"}
              color={stats.pendingExamCount > 0 ? "orange.600" : "gray.500"}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuClipboardCheck />
              </Icon>
            </Box>
          </HStack>
        </Box>

        {/* KPI 3: Permohonan Akun Menunggu */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor={stats.pendingAccountCount > 0 ? "purple.200" : "gray.200"}
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "purple.300" }}
          onClick={() => navigate("/direktorat/permohonan-akun")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Permohonan Akun
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.pendingAccountCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Menunggu Persetujuan
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg={stats.pendingAccountCount > 0 ? "purple.50" : "gray.100"}
              color={stats.pendingAccountCount > 0 ? "purple.600" : "gray.500"}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuUserPlus />
              </Icon>
            </Box>
          </HStack>
        </Box>

        {/* KPI 4: Lembaga Diklat Aktif */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor="gray.200"
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "green.300" }}
          onClick={() => navigate("/direktorat/penyelenggara/lembaga")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Lembaga Diklat
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.activeLemdikCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Lembaga Aktif Terdaftar
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg="green.50"
              color="green.600"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuBuilding2 />
              </Icon>
            </Box>
          </HStack>
        </Box>
      </SimpleGrid>

      {/* 3. Seksi Utama 4 Pie Chart (Gaya Referensi) */}
      <Stack gap="4">
        {/* Header Seksi */}
        <Flex justify="space-between" align="flex-end" flexWrap="wrap" gap="2">
          <Stack gap="0.5">
            <HStack gap="2">
              <Icon color="blue.600">
                <LuShieldCheck />
              </Icon>
              <Heading fontSize="md" fontWeight="bold" color="gray.900">
                Personel & Penyelenggaraan Diklat
              </Heading>
            </HStack>
            <HStack gap="2" flexWrap="wrap">
              <Text fontSize="xs" color="gray.500">
                Total Sertifikat Terverifikasi: <b>{stats.totalSertifikatTerverifikasi.toLocaleString("id-ID")}</b>
              </Text>
              {stats.expiringCertificatesCount > 0 && (
                <Badge colorPalette="orange" size="xs">
                  {stats.expiringCertificatesCount} Akan Berakhir
                </Badge>
              )}
              {stats.expiredCertificatesCount > 0 && (
                <Badge colorPalette="red" size="xs">
                  {stats.expiredCertificatesCount} Kedaluwarsa
                </Badge>
              )}
            </HStack>
          </Stack>

          <HStack gap="3" align="baseline">
            <Heading fontSize="2xl" fontWeight="bold" color="gray.800">
              {stats.totalPersonelUnik.toLocaleString("id-ID")}
            </Heading>
            <Text fontSize="xs" color="gray.500" fontWeight="medium">
              Personel Terverifikasi
            </Text>
          </HStack>
        </Flex>

        {/* Grid 4 Kartu Pie Chart */}
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4">
          <PieChartCard
            title="Berdasarkan Program / Lisensi"
            items={stats.chartProgram}
          />
          <PieChartCard
            title="Status Pengajuan Diklat"
            items={stats.chartStatusDiklat}
          />
          <PieChartCard
            title="Status Ujian Komprehensif"
            items={stats.chartStatusUjian}
          />
          <PieChartCard
            title="Personel per Lembaga Diklat"
            items={stats.chartPersonelPerLemdik}
          />
        </SimpleGrid>
      </Stack>

      {/* 4. Seksi Bawah — Antrean Verifikasi Terbaru */}
      <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p={{ base: "4", md: "6" }} shadow="xs">
        <HStack justify="space-between" mb="4" flexWrap="wrap" gap="2">
          <HStack gap="2">
            <Icon color="blue.600">
              <LuAward />
            </Icon>
            <Heading fontSize="sm" fontWeight="bold" color="gray.900">
              Antrean Verifikasi Terbaru ({stats.pendingTasks.length})
            </Heading>
          </HStack>
          <Text fontSize="xs" color="gray.500">
            Daftar pengajuan menunggu tindakan pemeriksaan
          </Text>
        </HStack>

        {stats.pendingTasks.length === 0 ? (
          <Box py="10" textAlign="center" color="gray.500">
            <Text fontSize="sm" fontWeight="medium">
              Semua antrean verifikasi telah ditangani.
            </Text>
            <Text fontSize="xs" color="gray.400" mt="1">
              Tidak ada berkas diklat, ujian, atau akun yang berstatus menunggu verifikasi saat ini.
            </Text>
          </Box>
        ) : (
          <Stack gap="2.5">
            {stats.pendingTasks.map((task) => (
              <Flex
                key={task.id}
                p="3.5"
                rounded="xl"
                borderWidth="1px"
                borderColor="gray.200"
                bg="gray.50"
                justify="space-between"
                align="center"
                flexWrap="wrap"
                gap="3"
                transition="all 0.15s"
                _hover={{ bg: "white", borderColor: "blue.300", shadow: "xs" }}
              >
                <HStack gap="3" minW="0" flex="1">
                  <Badge colorPalette={task.badgeColor} size="sm" variant="subtle" borderRadius="full">
                    {task.badgeLabel}
                  </Badge>

                  <Stack gap="0" minW="0">
                    <Text fontSize="xs" fontWeight="bold" color="gray.900" lineClamp={1}>
                      {task.title}
                    </Text>
                    <Text fontSize="2xs" color="gray.500" lineClamp={1}>
                      {task.subtitle} · Diajukan {formatDateTimeId(task.timestamp)}
                    </Text>
                  </Stack>
                </HStack>

                <Button
                  size="xs"
                  colorPalette="blue"
                  variant="outline"
                  onClick={() => navigate(task.to)}
                >
                  Periksa <LuArrowRight />
                </Button>
              </Flex>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  )
}
