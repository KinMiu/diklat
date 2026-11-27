import { Center, Spinner, Stack, Text } from "@chakra-ui/react"
import { lazy, Suspense } from "react"
import { HashRouter, Navigate, Route, Routes } from "react-router-dom"
import { Toaster } from "@/components/ui/toaster"
import { getCurrentUser, getDefaultRouteForRole } from "@/services/authService"
import { ensureAppInitialized } from "@/services/bootstrapService"
import type { UserRole } from "@/types/domain"

const LoginPage = lazy(() => import("@/pages/auth/LoginPage"))
const RegisterLemdikPage = lazy(() => import("@/pages/auth/RegisterLemdikPage"))
const CheckCertificatePage = lazy(
  () => import("@/pages/public/CheckCertificatePage"),
)
const LemdikApp = lazy(() => import("@/pages/lemdik/LemdikApp"))
const DirektoratApp = lazy(() => import("@/pages/direktorat/DirektoratApp"))

// Inisialisasi data demo lokal (localStorage + lazy IndexedDB specs) sebelum render pertama
ensureAppInitialized()

function PageLoadingFallback() {
  return (
    <Center minH="100vh" bg="gray.50">
      <Stack align="center" gap="3">
        <Spinner size="lg" color="blue.600" />
        <Text fontSize="sm" color="gray.500" fontWeight="medium">
          Memuat halaman...
        </Text>
      </Stack>
    </Center>
  )
}

function RequireRole({
  children,
  role,
}: {
  children: React.ReactNode
  role: UserRole
}) {
  const user = getCurrentUser()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (user.role !== role) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<PageLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterLemdikPage />} />
          <Route path="/cek-sertifikat" element={<CheckCertificatePage />} />
          <Route
            path="/lemdik/*"
            element={
              <RequireRole role="lemdik">
                <LemdikApp />
              </RequireRole>
            }
          />
          <Route
            path="/direktorat/*"
            element={
              <RequireRole role="direktorat">
                <DirektoratApp />
              </RequireRole>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
      <Toaster />
    </HashRouter>
  )
}
