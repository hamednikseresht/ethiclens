import AdminLayout from '@legacy/pages/admin/AdminLayout';

export const metadata = { title: 'پنل مدیریت', robots: { index: false } };

export default function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayout>{children}</AdminLayout>;
}
