import { Box, Button, Heading, Icon, Stack, Text } from "@chakra-ui/react"
import { useMemo } from "react"
import { LuChevronLeft, LuUserX } from "react-icons/lu"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { PersonelDetailView } from "@/components/common/PersonelDetailView"
import { getCurrentUser } from "@/services/authService"
import { getPersonelDetailByNik } from "@/services/personelService"
import type { ParticipantProfileData } from "@/types/domain"

interface PersonelDetailLocationState {
  backTo?: string
  backLabel?: string
  breadcrumbLabel?: string
  participantSnapshot?: ParticipantProfileData
}

interface PersonelDetailPageProps {
  scope: "direktorat" | "lemdik"
}

export default function PersonelDetailPage({ scope }: PersonelDetailPageProps) {
  const { nik = "" } = useParams<{ nik: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const user = getCurrentUser()

  const navState = (location.state as PersonelDetailLocationState | null) ?? null
  const defaultBackPath =
    scope === "direktorat" ? "/direktorat/personil" : "/lemdik/personel"
  const defaultBreadcrumbLabel =
    scope === "direktorat" ? "Daftar Personil" : "Data Personel Lemdik"

  const detail = useMemo(() => {
    const scopedLemdikId = scope === "lemdik" ? user?.lemdikId : undefined
    return getPersonelDetailByNik(nik, scopedLemdikId)
  }, [nik, scope, user?.lemdikId])

  const handleBack = () => {
    if (navState?.backTo) {
      navigate(navState.backTo)
    } else {
      navigate(defaultBackPath)
    }
  }

  const profile = detail?.profile ?? navState?.participantSnapshot ?? null
  const certificates = detail?.certificates ?? []
  const lemdikNames = detail?.lemdikNames ?? []

  if (!profile) {
    return (
      <Box
        bg="white"
        borderWidth="1px"
        borderColor="gray.200"
        rounded="2xl"
        p="10"
        textAlign="center"
        shadow="xs"
      >
        <Stack align="center" gap="3" maxW="md" mx="auto">
          <Box
            w="14"
            h="14"
            bg="gray.100"
            rounded="2xl"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Icon fontSize="2xl" color="gray.500">
              <LuUserX />
            </Icon>
          </Box>
          <Heading fontSize="lg" color="gray.900">
            Data Personel Tidak Ditemukan
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Personel dengan NIK <b>{nik || "-"}</b> tidak tersedia pada lingkup akses Anda.
          </Text>
          <Button size="sm" colorPalette="blue" onClick={handleBack}>
            <Icon>
              <LuChevronLeft />
            </Icon>
            Kembali
          </Button>
        </Stack>
      </Box>
    )
  }

  return (
    <PersonelDetailView
      participant={profile}
      certificates={certificates}
      lemdikNames={lemdikNames}
      trainingRecords={detail?.trainingRecords}
      breadcrumbParentLabel={navState?.breadcrumbLabel ?? defaultBreadcrumbLabel}
      backLabel={navState?.backLabel ?? "Kembali"}
      onBack={handleBack}
    />
  )
}
