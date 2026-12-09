'use client';

import { useCallback, useEffect, useState } from 'react';

import { ArrowRight, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { CodeInput } from '@/components/auth/code-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { api } from '@/lib/api';

type View = 'login' | 'register' | 'code' | 'registered' | 'forgot' | 'reset';
const RESEND_SECONDS = 60;
const msg = (e: unknown) => (e instanceof Error ? e.message : 'خطایی رخ داد.');

// The signed-in app is still the old SPA under /app until a later phase moves
// it here, so a full navigation (not router.push) is correct.
const goToApp = () => window.location.assign('/app');

export function LoginFlow() {
  const params = useSearchParams();
  const [view, setView] = useState<View>(params.get('mode') === 'register' ? 'register' : 'login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [expiresIn, setExpiresIn] = useState<number | null>(null);

  const go = (next: View) => {
    setError('');
    setNotice('');
    setView(next);
  };

  // Seed the CSRF token and bounce people who are already signed in.
  useEffect(() => {
    api
      .get('/api/auth/me')
      .then((r) => r.user && goToApp())
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/mark.svg" width={40} height={40} alt="" className="mx-auto mb-5 size-10 rounded-xl" />
          </Link>
          <h1 className="text-2xl font-bold">دیدگاه اخلاق</h1>
          <p className="text-muted-foreground mt-2 text-sm leading-loose">
            دوراهی‌ات را از هشت منظر فلسفه اخلاق ببین
          </p>
        </div>

        <Card>
          <CardContent className="space-y-4 p-6">
            {error && <Alert variant="destructive">{error}</Alert>}
            {notice && <Alert variant="ok">{notice}</Alert>}

            {view === 'login' && (
              <LoginForm busy={busy} setBusy={setBusy} setError={setError} onRegister={() => go('register')} onForgot={() => go('forgot')} />
            )}

            {view === 'register' && (
              <RegisterForm
                busy={busy}
                setBusy={setBusy}
                setError={setError}
                onLogin={() => go('login')}
                onDone={(res, addr) => {
                  setEmail(addr);
                  setExpiresIn(res.expiresInMinutes ?? null);
                  if (res.codeSent) {
                    setError('');
                    setNotice('');
                    setView('code');
                  } else {
                    setNotice(res.message || '');
                    setView('registered');
                  }
                }}
              />
            )}

            {view === 'code' && (
              <CodeStep
                email={email}
                minutes={expiresIn}
                setError={setError}
                onVerified={() => {
                  setNotice('ایمیل شما تأیید شد. حساب پس از تأیید مدیر فعال می‌شود.');
                  setView('registered');
                }}
              />
            )}

            {view === 'registered' && (
              <div className="space-y-4 text-center">
                <span className="bg-chart-2/15 mx-auto grid size-12 place-items-center rounded-full">
                  <ShieldCheck className="size-6" />
                </span>
                <p className="text-sm leading-loose">
                  ثبت‌نام شما انجام شد. حساب پس از <strong>تأیید مدیر</strong> فعال می‌شود و آن‌وقت می‌توانید تحلیل کنید.
                </p>
                <Button variant="outline" className="w-full" onClick={() => go('login')}>
                  بازگشت به ورود
                </Button>
              </div>
            )}

            {view === 'forgot' && (
              <ForgotForm
                busy={busy}
                setBusy={setBusy}
                setError={setError}
                onLogin={() => go('login')}
                onSent={(addr, res) => {
                  setEmail(addr);
                  setExpiresIn(res?.expiresInMinutes ?? null);
                  setError('');
                  setNotice('');
                  setView('reset');
                }}
              />
            )}

            {view === 'reset' && (
              <ResetForm
                email={email}
                minutes={expiresIn}
                setError={setError}
                onBack={() => { setError(''); setView('forgot'); }}
                onDone={() => {
                  setNotice('رمز تازه ثبت شد. حالا وارد شوید.');
                  setView('login');
                }}
              />
            )}
          </CardContent>
        </Card>

        <p className="text-muted-foreground mt-4 text-center text-xs leading-relaxed">
          این ابزار جایگزین مشاوره حقوقی، پزشکی یا روان‌شناختی نیست. فرایند آن برگرفته از چارچوب
          تصمیم‌گیری اخلاقی مرکز اخلاق کاربردی مارکولا (دانشگاه سانتا کلارا) است؛ این پروژه
          مستقل است و از سوی آن مرکز تأیید نشده است.
        </p>
      </div>
    </div>
  );
}

type Shared = { busy: boolean; setBusy: (b: boolean) => void; setError: (s: string) => void };

function Field({ id, label, hint, children }: { id: string; label: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

function LoginForm({ busy, setBusy, setError, onRegister, onForgot }: Shared & { onRegister: () => void; onForgot: () => void }) {
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/api/auth/login', { email: mail.trim(), password: pass });
      goToApp();
    } catch (err) {
      setError(msg(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="li-email" label="ایمیل">
        <Input id="li-email" type="email" required autoComplete="email" dir="ltr" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Field id="li-pass" label="رمز عبور">
        <Input id="li-pass" type="password" required autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
      </Field>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? 'در حال ورود…' : 'ورود'}
      </Button>
      <Separator />
      <div className="flex items-center justify-between text-xs">
        <button type="button" onClick={onForgot}
                className="text-muted-foreground hover:text-foreground -mx-2 flex h-11 items-center px-2">
          رمزم را فراموش کرده‌ام
        </button>
        <button type="button" onClick={onRegister}
                className="-mx-2 flex h-11 items-center px-2 font-medium underline-offset-4 hover:underline">
          ساخت حساب تازه
        </button>
      </div>
    </form>
  );
}

function RegisterForm({
  busy,
  setBusy,
  setError,
  onLogin,
  onDone,
}: Shared & { onLogin: () => void; onDone: (res: any, email: string) => void }) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');
  const [repeat, setRepeat] = useState('');
  const [captcha, setCaptcha] = useState('');
  // Date.now() in the initial state would differ between the server render and
  // hydration, so the image is requested only once mounted.
  const [nonce, setNonce] = useState(0);
  useEffect(() => setNonce(Date.now()), []);

  // Only flag a mismatch once the second field has been typed in.
  const mismatch = repeat.length > 0 && pass !== repeat;
  const reloadCaptcha = () => {
    setCaptcha('');
    setNonce(Date.now());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pass !== repeat) return setError('رمز عبور و تکرارش یکی نیستند.');
    setBusy(true);
    setError('');
    const addr = mail.trim();
    try {
      const r = await api.post('/api/auth/register', {
        firstName: first.trim(),
        lastName: last.trim(),
        email: addr,
        password: pass,
        captcha,
      });
      onDone(r, addr);
    } catch (err) {
      setError(msg(err));
      reloadCaptcha(); // the challenge is single-use
    } finally {
      setBusy(false);
    }
  };

  const optional = <span className="text-muted-foreground text-xs font-normal">اختیاری</span>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field id="rg-first" label={<>نام {optional}</>}>
          <Input id="rg-first" value={first} onChange={(e) => setFirst(e.target.value)} />
        </Field>
        <Field id="rg-last" label={<>نام خانوادگی {optional}</>}>
          <Input id="rg-last" value={last} onChange={(e) => setLast(e.target.value)} />
        </Field>
      </div>
      <Field id="rg-email" label="ایمیل">
        <Input id="rg-email" type="email" required autoComplete="email" dir="ltr" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Field id="rg-pass" label="رمز عبور" hint="حداقل ۸ نویسه.">
        <Input id="rg-pass" type="password" required minLength={8} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
      </Field>
      <Field id="rg-pass2" label="تکرار رمز عبور">
        <Input
          id="rg-pass2"
          type="password"
          required
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          aria-invalid={mismatch || undefined}
          aria-describedby={mismatch ? 'rg-pass2-err' : undefined}
          className={mismatch ? 'border-destructive' : ''}
        />
        {mismatch && (
          <p id="rg-pass2-err" className="text-destructive text-xs">
            با رمز بالا یکی نیست.
          </p>
        )}
      </Field>
      <Field id="rg-captcha" label="حاصل را وارد کنید">
        <div className="flex items-center gap-2">
          {nonce > 0 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/auth/captcha?v=${nonce}`} alt="تصویر امنیتی" className="border-border bg-card h-11 rounded-md border" />
          ) : (
            <div className="bg-muted h-11 w-24 rounded-md" aria-hidden />
          )}
          <Button type="button" variant="ghost" size="icon" onClick={reloadCaptcha} aria-label="تصویر تازه">
            <RefreshCw />
          </Button>
          <Input id="rg-captcha" required inputMode="numeric" dir="ltr" className="flex-1" value={captcha} onChange={(e) => setCaptcha(e.target.value)} />
        </div>
      </Field>
      {/* Disabled on mismatch too: submitting would burn the single-use CAPTCHA on an error already known. */}
      <Button type="submit" className="w-full" disabled={busy || mismatch}>
        {busy ? 'در حال ثبت…' : 'ثبت‌نام'}
      </Button>
      <button type="button" onClick={onLogin} className="text-muted-foreground hover:text-foreground h-11 w-full text-xs">
        حساب دارید؟ وارد شوید
      </button>
    </form>
  );
}

function CodeStep({ email, minutes, setError, onVerified }: { email: string; minutes: number | null; setError: (s: string) => void; onVerified: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    const t = setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = useCallback(
    async (value?: string) => {
      const entered = value ?? code;
      if (entered.length !== 6 || busy) return;
      setBusy(true);
      setError('');
      try {
        await api.post('/api/auth/verify-code', { code: entered });
        onVerified();
      } catch (err) {
        setError(msg(err));
        setCode(''); // clearing the row is the cue to type it again
      } finally {
        setBusy(false);
      }
    },
    [code, busy, onVerified, setError],
  );

  const again = async () => {
    setError('');
    try {
      await api.post('/api/auth/send-code');
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError(msg(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="text-center">
        <span className="bg-muted mx-auto mb-3 grid size-12 place-items-center rounded-full">
          <Mail className="size-6" />
        </span>
        <p className="text-sm leading-loose">
          کد شش‌رقمی را به <span dir="ltr" className="inline-block font-bold">{email}</span> فرستادیم.
        </p>
        {minutes && <p className="text-muted-foreground mt-1 text-xs">کد تا {minutes.toLocaleString('fa-IR')} دقیقه معتبر است.</p>}
      </div>
      <CodeInput value={code} onChange={setCode} onComplete={submit} disabled={busy} autoFocus />
      <Button className="w-full" disabled={busy || code.length !== 6} onClick={() => submit()}>
        {busy ? 'در حال بررسی…' : 'تأیید'}
      </Button>
      <button type="button" onClick={again} disabled={wait > 0} className="text-muted-foreground hover:text-foreground w-full text-xs disabled:opacity-50">
        {wait > 0 ? `ارسال دوباره تا ${wait.toLocaleString('fa-IR')} ثانیه دیگر` : 'کد را دوباره بفرست'}
      </button>
    </div>
  );
}

function ForgotForm({ busy, setBusy, setError, onLogin, onSent }: Shared & { onLogin: () => void; onSent: (email: string, res: any) => void }) {
  const [mail, setMail] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const addr = mail.trim();
    try {
      onSent(addr, await api.post('/api/auth/forgot', { email: addr }));
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-center text-sm leading-loose">نشانی ایمیل حسابتان را بنویسید تا کد بازیابی بفرستیم.</p>
      <Field id="fg-email" label="ایمیل">
        <Input id="fg-email" type="email" required autoComplete="email" dir="ltr" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? 'در حال ارسال…' : 'ارسال کد'}
      </Button>
      <button type="button" onClick={onLogin} className="text-muted-foreground hover:text-foreground flex w-full items-center justify-center gap-1 pt-1 text-xs">
        <ArrowRight className="size-3.5" /> بازگشت به ورود
      </button>
    </form>
  );
}

function ResetForm({ email, minutes, setError, onBack, onDone }: { email: string; minutes: number | null; setError: (s: string) => void; onBack: () => void; onDone: () => void }) {
  const [code, setCode] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/api/auth/reset', { email, code, password: pass });
      onDone();
    } catch (err) {
      setError(msg(err));
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-center text-sm leading-loose">
        کد فرستاده‌شده به <bdi dir="ltr" className="my-1 block break-all font-bold">{email}</bdi> و رمز تازه را وارد کنید.
        {minutes && <span className="text-muted-foreground mt-1 block text-xs">کد تا {minutes.toLocaleString('fa-IR')} دقیقه معتبر است.</span>}
      </p>
      <CodeInput value={code} onChange={setCode} disabled={busy} autoFocus />
      <Field id="np" label="رمز تازه" hint="حداقل ۸ نویسه.">
        <Input id="np" type="password" required minLength={8} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
      </Field>
      <Button type="submit" className="w-full" disabled={busy || code.length !== 6 || pass.length < 8}>
        {busy ? 'در حال ثبت…' : 'ثبت رمز تازه'}
      </Button>
      {/* Without this the step is a dead end: a mistyped address or a code
          that never arrived meant reloading the page. Going back and sending
          again is also how a new code is requested. */}
      <button type="button" onClick={onBack} disabled={busy}
              className="text-muted-foreground hover:text-foreground flex h-11 w-full items-center justify-center text-xs">
        کد نرسید یا ایمیل اشتباه است؟ دوباره بفرستید
      </button>
    </form>
  );
}
