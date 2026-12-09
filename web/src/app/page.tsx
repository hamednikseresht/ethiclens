import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

// Phase 1 placeholder: proves tokens, Shabnam, RTL, dark mode and the UI kit.
// Phase 2 replaces this with the real landing page.
export default function Home() {
  return (
    <main className="container py-16">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold">دیدگاه اخلاق</h1>
        <ThemeToggle />
      </div>
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>نمونه کیت رابط</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input placeholder="دوراهی خود را بنویسید" />
          <div className="flex items-center gap-3">
            <Switch id="s" defaultChecked />
            <label htmlFor="s" className="text-sm">اعداد ۱۲۳ فارسی</label>
          </div>
          <Button>شروع تحلیل</Button>
        </CardContent>
      </Card>
    </main>
  );
}
