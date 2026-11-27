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
  Table,
  Text,
} from "@chakra-ui/react"
import { useMemo } from "react"
import {
  LuArrowRight,
  LuAward,
  LuClipboardCheck,
  LuGraduationCap,
  LuRotateCcw,
  LuShieldCheck,
  LuUsers,
} from "react-icons/lu"
import { useNavigate } from "react-router-dom"

import { DashboardBanner } from "@/components/common/DashboardBanner"
import { PieChartCard } from "@/components/common/PieChartCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { getCurrentUser } from "@/services/authService"
import { getLemdikDashboardStats } from "@/services/dashboardService"
import { formatDateRangeId } from "@/utils/format"

export default function LemdikDashboardPage() {
  const navigate = useNavigate()
  const user = getCurrentUser()
  const lemdikId = user?.lemdikId ?? ""

  const stats = useMemo(() => getLemdikDashboardStats(lemdikId), [lemdikId])

  return (
    <Stack gap="6">
      {/* 1. Header Banner Biru Elegan */}
      <DashboardBanner
        title="Dashboard"
        subtitle={user?.lemdikName ?? "Panel Administrasi Lembaga Diklat"}
        actions={
          <>
            <Button
              size="sm"
              bg="white"
              color="blue.700"
              fontWeight="semibold"
              _hover={{ bg: "blue.50" }}
              shadow="xs"
              onClick={() => navigate("/lemdik/penyelenggaraan")}
            >
              <Icon>
                <LuGraduationCap />
              </Icon>
              Penyelenggaraan Diklat
            </Button>
            <Button
              size="sm"
              variant="outline"
              color="white"
              borderColor="whiteAlpha.400"
              _hover={{ bg: "whiteAlpha.200" }}
              onClick={() => navigate("/lemdik/ujian-komprehensif")}
            >
              <Icon>
                <LuClipboardCheck />
              </Icon>
              Pelaporan Ujian
            </Button>
          </>
        }
      />

      {/* 2. Baris 4 Kartu KPI Ringkas */}
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap="4">
        {/* KPI 1: Total Penyelenggaraan */}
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
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "blue.300" }}
          onClick={() => navigate("/lemdik/penyelenggaraan")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Penyelenggaraan
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.totalDiklat}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Total Angkatan Kelas
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg="blue.50"
              color="blue.600"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuGraduationCap />
              </Icon>
            </Box>
          </HStack>
        </Box>

        {/* KPI 2: Perlu Revisi */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor={stats.perluRevisiCount > 0 ? "red.200" : "gray.200"}
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "red.300" }}
          onClick={() => navigate("/lemdik/penyelenggaraan")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Perlu Revisi
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color={stats.perluRevisiCount > 0 ? "red.600" : "gray.900"}>
                {stats.perluRevisiCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Dikembalikan Inspektor
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg={stats.perluRevisiCount > 0 ? "red.50" : "gray.100"}
              color={stats.perluRevisiCount > 0 ? "red.600" : "gray.500"}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Icon fontSize="lg">
                <LuRotateCcw />
              </Icon>
            </Box>
          </HStack>
        </Box>

        {/* KPI 3: Siap Lapor Ujian */}
        <Box
          as="button"
          bg="white"
          p="4"
          rounded="xl"
          borderWidth="1px"
          borderColor={stats.siapLaporUjianCount > 0 ? "orange.200" : "gray.200"}
          shadow="xs"
          textAlign="left"
          cursor="pointer"
          transition="all 0.15s"
          _hover={{ transform: "translateY(-1px)", shadow: "sm", borderColor: "orange.300" }}
          onClick={() => navigate("/lemdik/ujian-komprehensif")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Siap Lapor Ujian
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.siapLaporUjianCount}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Kelas Terverifikasi
              </Text>
            </Stack>
            <Box
              w="10"
              h="10"
              rounded="xl"
              bg={stats.siapLaporUjianCount > 0 ? "orange.50" : "gray.100"}
              color={stats.siapLaporUjianCount > 0 ? "orange.600" : "gray.500"}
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

        {/* KPI 4: Personel Tersertifikasi */}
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
          onClick={() => navigate("/lemdik/personel")}
        >
          <HStack justify="space-between" align="start">
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                Personel Lemdik
              </Text>
              <Heading fontSize="2xl" fontWeight="bold" color="gray.900">
                {stats.totalPersonelUnik}
              </Heading>
              <Text fontSize="2xs" color="gray.500">
                Personel Tersertifikasi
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
                <LuUsers />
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
                Ringkasan Diklat & Personel Lembaga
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
              Personel Lemdik
            </Text>
          </HStack>
        </Flex>

        {/* Grid 4 Kartu Pie Chart */}
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4">
          <PieChartCard
            title="Personel Berdasarkan Program"
            items={stats.chartProgram}
          />
          <PieChartCard
            title="Status Penyelenggaraan Diklat"
            items={stats.chartStatusDiklat}
          />
          <PieChartCard
            title="Status Pelaporan Ujian"
            items={stats.chartStatusUjian}
          />
          <PieChartCard
            title="Hasil Kelulusan Peserta"
            items={stats.chartKelulusan}
          />
        </SimpleGrid>
      </Stack>

      {/* 4. Seksi Bawah — Kewenangan Aktif & Kelas Diklat Terbaru */}
      <SimpleGrid columns={{ base: 1, lg: 3 }} gap="6" alignItems="start">
        {/* Kolom Kiri: Kewenangan Aktif */}
        <Box bg="white" borderWidth="1px" borderColor="gray.200" rounded="2xl" p="5" shadow="xs">
          <Stack gap="3">
            <HStack gap="2">
              <Icon color="blue.600">
                <LuAward />
              </Icon>
              <Heading fontSize="sm" fontWeight="bold" color="gray.900">
                Kewenangan Aktif ({stats.kewenanganAktif.length})
              </Heading>
            </HStack>

            <Text fontSize="xs" color="gray.500">
              Program pelatihan yang telah disetujui Direktorat Keamanan Penerbangan untuk diselenggarakan oleh lembaga Anda:
            </Text>

            <Flex gap="2" flexWrap="wrap">
              {stats.kewenanganAktif.length === 0 ? (
                <Text fontSize="xs" color="gray.400">
                  Belum ada kewenangan terdaftar.
                </Text>
              ) : (
                stats.kewenanganAktif.map((kew) => (
                  <Badge key={kew} colorPalette="blue" size="sm" variant="subtle" borderRadius="full">
                    {kew}
                  </Badge>
                ))
              )}
            </Flex>
          </Stack>
        </Box>

        {/* Kolom Kanan: Kelas Diklat Terbaru (Maks. 5) */}
        <Box
          gridColumn={{ lg: "span 2" }}
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          rounded="2xl"
          p={{ base: "4", md: "5" }}
          shadow="xs"
        >
          <HStack justify="space-between" mb="3" flexWrap="wrap" gap="2">
            <HStack gap="2">
              <Icon color="blue.600">
                <LuGraduationCap />
              </Icon>
              <Heading fontSize="sm" fontWeight="bold" color="gray.900">
                Aktivitas Kelas Diklat Terbaru ({stats.recentClasses.length})
              </Heading>
            </HStack>

            <Button
              size="2xs"
              variant="ghost"
              colorPalette="blue"
              onClick={() => navigate("/lemdik/penyelenggaraan")}
            >
              Lihat Semua Kelas <LuArrowRight />
            </Button>
          </HStack>

          {stats.recentClasses.length === 0 ? (
            <Box py="8" textAlign="center" color="gray.500">
              <Text fontSize="xs">Belum ada kelas diklat yang didaftarkan.</Text>
            </Box>
          ) : (
            <Box overflowX="auto">
              <Table.Root size="sm" variant="line">
                <Table.Header bg="gray.50">
                  <Table.Row>
                    <Table.ColumnHeader>Angkatan & Program</Table.ColumnHeader>
                    <Table.ColumnHeader>Jadwal</Table.ColumnHeader>
                    <Table.ColumnHeader>Status Diklat</Table.ColumnHeader>
                    <Table.ColumnHeader>Status Ujian</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">Aksi</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {stats.recentClasses.map((cls) => (
                    <Table.Row key={cls.id}>
                      <Table.Cell>
                        <Stack gap="0">
                          <Text fontSize="xs" fontWeight="bold" color="gray.900">
                            {cls.namaAngkatan}
                          </Text>
                          <Text fontSize="2xs" color="gray.500">
                            {cls.programDiklat} · {cls.jumlahPeserta} Peserta
                          </Text>
                        </Stack>
                      </Table.Cell>

                      <Table.Cell fontSize="2xs" color="gray.600" whiteSpace="nowrap">
                        {formatDateRangeId(cls.tanggalMulai, cls.tanggalBerakhir)}
                      </Table.Cell>

                      <Table.Cell>
                        <StatusBadge variant="diklat" status={cls.diklatStatus} />
                      </Table.Cell>

                      <Table.Cell>
                        {cls.examStatus === "belum_dilaporkan" ? (
                          <Badge size="xs" colorPalette="gray" variant="subtle" borderRadius="full">
                            Belum Lapor
                          </Badge>
                        ) : cls.examStatus ? (
                          <StatusBadge variant="exam" status={cls.examStatus} />
                        ) : (
                          <Text fontSize="2xs" color="gray.400">-</Text>
                        )}
                      </Table.Cell>

                      <Table.Cell textAlign="right">
                        <Button
                          size="2xs"
                          variant="subtle"
                          colorPalette="blue"
                          onClick={() => {
                            if (cls.diklatStatus === "terverifikasi" || cls.diklatStatus === "selesai") {
                              navigate("/lemdik/ujian-komprehensif")
                            } else {
                              navigate("/lemdik/penyelenggaraan")
                            }
                          }}
                        >
                          Buka
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Box>
          )}
        </Box>
      </SimpleGrid>
    </Stack>
  )
}
