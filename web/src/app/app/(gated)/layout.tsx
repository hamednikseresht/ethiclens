import { AppFrame } from '@legacy/components/AppFrame';

export default function GatedLayout({ children }: { children: React.ReactNode }) {
  return <AppFrame>{children}</AppFrame>;
}
