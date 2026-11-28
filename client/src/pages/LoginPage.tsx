import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { describeError } from '@/api/describeError';
import { parseApiError } from '@/api/errors';
import { isProtectedPath, routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { LanguagesField } from '@/components/LanguagesField';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button, Card, CityField, Segmented, TextField } from '@/components/ui';
import { isWebGLAvailable } from '@/features/graph/webgl';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';

const AuthScene = lazy(() => import('@/features/auth/AuthScene'));

type Tab = 'login' | 'register';
type Fields = { nickname: string; email: string; password: string; city: string };
type Errors = Partial<Record<keyof Fields, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const emptyFields: Fields = { nickname: '', email: '', password: '', city: '' };

export function LoginPage() {
  const { t } = useTranslation();
  const { status, login, register } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('mode') === 'register' ? 'register' : 'login');
  const [fields, setFields] = useState<Fields>(emptyFields);
  const [languages, setLanguages] = useState<string[]>(['uk']);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const { fx } = useTheme();
  const reduced = usePrefersReducedMotion();
  const webgl = useMemo(() => isWebGLAvailable(), []);
  const showScene = webgl && fx === 'high' && !reduced;

  const from = (location.state as { from?: string } | null)?.from ?? routes.home;

  if (status === 'authenticated') {
    return <Navigate to={target ?? from} replace />;
  }

  const update = (name: keyof Fields) => (event: { target: { value: string } }) => {
    setFields((current) => ({ ...current, [name]: event.target.value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = (): Errors => {
    const found: Errors = {};
    if (!emailPattern.test(fields.email.trim())) {
      found.email = t('auth.errors.email');
    }
    if (tab === 'login' && !fields.password) {
      found.password = t('auth.errors.required');
    }
    if (tab === 'register') {
      const nickname = fields.nickname.trim();
      if (nickname.length < 2 || nickname.length > 30) {
        found.nickname = t('auth.errors.nickname');
      }
      if (fields.password.length < 8) {
        found.password = t('auth.errors.passwordShort');
      }
    }
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login(fields.email.trim(), fields.password);
      } else {
        setTarget(routes.games);
        await register({
          nickname: fields.nickname.trim(),
          email: fields.email.trim(),
          password: fields.password,
          city: fields.city.trim() || undefined,
          languages,
        });
      }
    } catch (caught) {
      setTarget(null);
      const error = parseApiError(caught);
      setFormError(
        error.code === 'UNAUTHENTICATED'
          ? t('auth.errors.invalidCredentials')
          : describeError(t, caught),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: ReadonlyArray<{ value: Tab; label: string }> = [
    { value: 'login', label: t('auth.login') },
    { value: 'register', label: t('auth.register') },
  ];

  return (
    <div className="auth-page">
      {showScene ? (
        <Suspense fallback={null}>
          <AuthScene />
        </Suspense>
      ) : null}
      <header className="auth-top">
        <Link className="brand" to={routes.home}>
          GamePlayerFinder
        </Link>
        <div className="header-tools">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <div className="auth-body">
        <section className="auth-hero">
          <Link className="back-link" to={isProtectedPath(from) ? routes.home : from}>
            ← {t('auth.continueGuest')}
          </Link>
          <h1>{t('auth.heroTitle')}</h1>
          <p>{t('auth.heroText')}</p>
          <ul>
            <li>{t('auth.bullets.catalog')}</li>
            <li>{t('auth.bullets.similar')}</li>
            <li>{t('auth.bullets.sessions')}</li>
          </ul>
        </section>
        <Card className="auth-card">
          <Segmented
            label={t('auth.tabs')}
            options={tabs}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setErrors({});
              setFormError(null);
            }}
          />
          <div key={tab} className={`auth-swap auth-swap-${tab}`}>
            <form className="auth-form" onSubmit={submit} noValidate>
              {tab === 'register' ? (
                <TextField
                  label={t('auth.nickname')}
                  hint={t('auth.nicknameHint')}
                  autoComplete="off"
                  value={fields.nickname}
                  onChange={update('nickname')}
                  error={errors.nickname}
                />
              ) : null}
              <TextField
                label={t('auth.email')}
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                value={fields.email}
                onChange={update('email')}
                error={errors.email}
              />
              <TextField
                label={t('auth.password')}
                type="password"
                hint={tab === 'register' ? t('auth.passwordHint') : undefined}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                value={fields.password}
                onChange={update('password')}
                error={errors.password}
              />
              {tab === 'register' ? (
                <>
                  <CityField
                    label={t('auth.city')}
                    value={fields.city}
                    onChange={(value) => setFields((current) => ({ ...current, city: value }))}
                  />
                  <LanguagesField value={languages} onChange={setLanguages} />
                </>
              ) : null}
              {formError ? (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              ) : null}
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? t('auth.submitting')
                  : tab === 'login'
                    ? t('auth.submitLogin')
                    : t('auth.submitRegister')}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
