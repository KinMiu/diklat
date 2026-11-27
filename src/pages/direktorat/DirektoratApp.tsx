import {
  LuAward,
  LuBuilding2,
  LuClipboardCheck,
  LuFolderCheck,
  LuLayoutDashboard,
  LuListChecks,
  LuShieldCheck,
  LuUserPlus,
  LuUsers,
} from "react-icons/lu"
import { Navigate, Route, Routes } from "react-router-dom"
import AdminLayout, { type NavItem } from "@/components/layout/AdminLayout"
import PersonelDetailPage from "@/pages/common/PersonelDetailPage"
import DaftarPersonilPage from "./DaftarPersonilPage"
import DirektoratDashboardPage from "./DirektoratDashboardPage"
import KewenanganLembagaPage from "./KewenanganLembagaPage"
import ListLembagaPage from "./ListLembagaPage"
import PermohonanAkunPage from "./PermohonanAkunPage"
import VerifikasiDataPage from "./VerifikasiDataPage"
import VerifikasiUjianPage from "./VerifikasiUjianPage"

const direktoratNavItems: NavItem[] = [
  {
    label: "Dashboard",
    path: "/direktorat/dashboard",
    icon: LuLayoutDashboard,
  },
  {
    label: "Penyelenggara Diklat",
    path: "/direktorat/penyelenggara/lembaga",
    icon: LuBuilding2,
    children: [
      {
        label: "List Lembaga Diklat",
        path: "/direktorat/penyelenggara/lembaga",
        icon: LuListChecks,
      },
      {
        label: "Kewenangan Lembaga",
        path: "/direktorat/penyelenggara/kewenangan",
        icon: LuAward,
      },
    ],
  },
  {
    label: "Verifikasi Data",
    path: "/direktorat/verifikasi/basic-avsec",
    icon: LuFolderCheck,
    children: [
      {
        label: "Pengajuan Basic AVSEC",
        path: "/direktorat/verifikasi/basic-avsec",
        icon: LuShieldCheck,
      },
    ],
  },
  {
    label: "Permohonan Akun",
    path: "/direktorat/permohonan-akun",
    icon: LuUserPlus,
  },
  {
    label: "Ujian Komprehensif",
    path: "/direktorat/ujian-komprehensif",
    icon: LuClipboardCheck,
  },
  {
    label: "Daftar Personil",
    path: "/direktorat/personil",
    icon: LuUsers,
  },
]

export default function DirektoratApp() {
  return (
    <AdminLayout
      navItems={direktoratNavItems}
      panelSubtitle="Panel Inspektor Direktorat"
    >
      <Routes>
        <Route path="dashboard" element={<DirektoratDashboardPage />} />
        <Route path="penyelenggara/lembaga" element={<ListLembagaPage />} />
        <Route path="penyelenggara/kewenangan" element={<KewenanganLembagaPage />} />
        <Route
          path="verifikasi/basic-avsec"
          element={<VerifikasiDataPage defaultProgram="Basic AVSEC" />}
        />
        <Route path="permohonan-akun" element={<PermohonanAkunPage />} />
        <Route path="ujian-komprehensif" element={<VerifikasiUjianPage />} />
        <Route path="personil" element={<DaftarPersonilPage />} />
        <Route path="personil/:nik" element={<PersonelDetailPage scope="direktorat" />} />
        <Route
          path="*"
          element={<Navigate to="dashboard" replace />}
        />
      </Routes>
    </AdminLayout>
  )
}
