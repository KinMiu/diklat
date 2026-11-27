import {
  LuAward,
  LuClipboardCheck,
  LuGraduationCap,
  LuLayoutDashboard,
} from "react-icons/lu"
import { Navigate, Route, Routes } from "react-router-dom"
import AdminLayout, { type NavItem } from "@/components/layout/AdminLayout"
import PersonelDetailPage from "@/pages/common/PersonelDetailPage"
import DataPersonelPage from "./DataPersonelPage"
import LemdikDashboardPage from "./LemdikDashboardPage"
import PelaporanUjianPage from "./PelaporanUjianPage"
import PenyelenggaraanDiklatPage from "./PenyelenggaraanDiklatPage"

const lemdikNavItems: NavItem[] = [
  {
    label: "Dashboard",
    path: "/lemdik/dashboard",
    icon: LuLayoutDashboard,
  },
  {
    label: "Penyelenggaraan Diklat",
    path: "/lemdik/penyelenggaraan",
    icon: LuGraduationCap,
  },
  {
    label: "Pelaporan Ujian Komprehensif",
    path: "/lemdik/ujian-komprehensif",
    icon: LuClipboardCheck,
  },
  {
    label: "Data Personel Lemdik",
    path: "/lemdik/personel",
    icon: LuAward,
  },
]

export default function LemdikApp() {
  return (
    <AdminLayout navItems={lemdikNavItems} panelSubtitle="Panel Admin Lemdik">
      <Routes>
        <Route path="dashboard" element={<LemdikDashboardPage />} />
        <Route path="penyelenggaraan" element={<PenyelenggaraanDiklatPage />} />
        <Route path="ujian-komprehensif" element={<PelaporanUjianPage />} />
        <Route path="personel" element={<DataPersonelPage />} />
        <Route path="personel/:nik" element={<PersonelDetailPage scope="lemdik" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  )
}
