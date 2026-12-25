"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Icon } from "@/lib/icons";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "login" | "signup";
type FieldErrors = Partial<Record<"identifier" | "password" | "name" | "mobile" | "email" | "terms", string>>;

type AuthApiResponse = {
  ok?: boolean;
  user?: User;
  error?: string;
  field?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^(?:\+98|0098|98|0)?9\d{9}$/;

export function LoginForm({ initialMode, next }: { initialMode: Mode; next: string }) {
  const { config, t, toast, loginWithUser } = useStore();
  const router = useRouter();
  const identifierRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setErrors({});
    setFormError(null);
    setShowPassword(false);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const fieldErrors: FieldErrors = {};
    const id = identifier.trim();
    if (id.length < 3) fieldErrors.identifier = t("auth.errIdentifierRequired");
    if (!loginPassword) fieldErrors.password = t("auth.errPasswordRequired");
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id, password: loginPassword, remember }),
      });
      const data = (await response.json().catch(() => null)) as AuthApiResponse | null;
      if (!response.ok || !data?.ok || !data.user) {
        setFormError(data?.error || t("auth.errNetwork"));
        return;
      }
      setLoginPassword("");
      router.replace(next);
      loginWithUser(data.user, false);
    } catch {
      setFormError(t("auth.errNetwork"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const fieldErrors: FieldErrors = {};
    const cleanName = name.trim();
    const cleanMobile = mobile.trim().replace(/[\s-]/g, "");
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 3) fieldErrors.name = t("auth.errName");
    if (!MOBILE_RE.test(cleanMobile)) fieldErrors.mobile = t("auth.errMobile");
    if (!EMAIL_RE.test(cleanEmail)) fieldErrors.email = t("auth.errEmail");
    if (signupPassword.length < 8) fieldErrors.password = t("auth.errPassword");
    if (!terms) fieldErrors.terms = t("auth.errTerms");
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          mobile: cleanMobile,
          email: cleanEmail,
          password: signupPassword,
          terms: true,
        }),
      });
      const data = (await response.json().catch(() => null)) as AuthApiResponse | null;
      if (!response.ok || !data?.ok || !data.user) {
        const message = data?.error || t("auth.errNetwork");
        if (data?.field === "email") setErrors({ email: message });
        else if (data?.field === "mobile" || data?.field === "phone") setErrors({ mobile: message });
        else setFormError(message);
        return;
      }
      setSignupPassword("");
      router.replace(next);
      loginWithUser(data.user, true);
    } catch {
      setFormError(t("auth.errNetwork"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="s-main s-login-page">
      <div className="s-container">
        <div className="s-login-card">
          <div className="s-login-main">
            <Link href="/" className="s-login-back">
              <ArrowLeft size={16} className="s-flip-rtl" aria-hidden="true" />
              {t("common.back")}
            </Link>
            <h1 className="s-auth-title">{t(mode === "login" ? "auth.loginTitle" : "auth.signupTitle")}</h1>
            <p className="s-auth-subtitle">{t(mode === "login" ? "auth.loginSubtitle" : "auth.signupSubtitle")}</p>

            <div className="s-auth-tabs" role="tablist" aria-label={t("header.account")}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={cn("s-auth-tab", mode === "login" && "is-active")}
                onClick={() => switchMode("login")}
              >
                {t("auth.loginTab")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={cn("s-auth-tab", mode === "signup" && "is-active")}
                onClick={() => switchMode("signup")}
              >
                {t("auth.signupTab")}
              </button>
            </div>

            {formError && (
              <p className="s-form-error" role="alert">
                {formError}
              </p>
            )}

            {mode === "login" ? (
              <form className="s-form" onSubmit={handleLogin} noValidate aria-busy={submitting}>
                <div className="s-field">
                  <label htmlFor="login-identifier" className="s-field-label">
                    {t("auth.identifier")}
                  </label>
                  <input
                    ref={identifierRef}
                    id="login-identifier"
                    name="identifier"
                    className={cn("s-input s-input--ltr", errors.identifier && "has-error")}
                    type="text"
                    inputMode="email"
                    autoComplete="username"
                    dir="ltr"
                    placeholder={t("auth.identifierPh")}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    aria-invalid={Boolean(errors.identifier)}
                    aria-describedby={errors.identifier ? "login-identifier-error" : undefined}
                  />
                  {errors.identifier && (
                    <p id="login-identifier-error" className="s-field-error" role="alert">
                      {errors.identifier}
                    </p>
                  )}
                </div>

                <div className="s-field">
                  <label htmlFor="login-password" className="s-field-label">
                    {t("auth.password")}
                  </label>
                  <div className="s-password-wrap">
                    <input
                      id="login-password"
                      name="password"
                      className={cn("s-input s-input--password", errors.password && "has-error")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder={t("auth.passwordPh")}
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "login-password-error" : undefined}
                    />
                    <button
                      type="button"
                      className="s-password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? t("auth.passwordHide") : t("auth.passwordShow")}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="login-password-error" className="s-field-error" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div className="s-auth-row">
                  <label className="s-check">
                    <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                    <span>{t("auth.remember")}</span>
                  </label>
                  <button
                    type="button"
                    className="s-text-link"
                    onClick={() => toast(t("auth.forgotUnavailable"), "info")}
                  >
                    {t("auth.forgot")}
                  </button>
                </div>

                <button type="submit" className="s-btn s-btn--primary s-btn--lg s-btn--block" disabled={submitting}>
                  <Icon name={config.auth.loginIcon} size={18} />
                  {submitting ? t("auth.submitting") : t("auth.submitLogin")}
                </button>
              </form>
            ) : (
              <form className="s-form" onSubmit={handleSignup} noValidate aria-busy={submitting}>
                <div className="s-field">
                  <label htmlFor="signup-name" className="s-field-label">
                    {t("auth.name")}
                  </label>
                  <input
                    id="signup-name"
                    name="name"
                    className={cn("s-input", errors.name && "has-error")}
                    type="text"
                    autoComplete="name"
                    placeholder={t("auth.namePh")}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && (
                    <p className="s-field-error" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="s-form-grid">
                  <div className="s-field">
                    <label htmlFor="signup-mobile" className="s-field-label">
                      {t("auth.mobile")}
                    </label>
                    <input
                      id="signup-mobile"
                      name="mobile"
                      className={cn("s-input s-input--ltr", errors.mobile && "has-error")}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      placeholder={t("auth.mobilePh")}
                      value={mobile}
                      onChange={(event) => setMobile(event.target.value)}
                      aria-invalid={Boolean(errors.mobile)}
                    />
                    {errors.mobile && (
                      <p className="s-field-error" role="alert">
                        {errors.mobile}
                      </p>
                    )}
                  </div>
                  <div className="s-field">
                    <label htmlFor="signup-email" className="s-field-label">
                      {t("auth.email")}
                    </label>
                    <input
                      id="signup-email"
                      name="email"
                      className={cn("s-input s-input--ltr", errors.email && "has-error")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      dir="ltr"
                      placeholder={t("auth.emailPh")}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && (
                      <p className="s-field-error" role="alert">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="s-field">
                  <label htmlFor="signup-password" className="s-field-label">
                    {t("auth.passwordCreate")}
                  </label>
                  <div className="s-password-wrap">
                    <input
                      id="signup-password"
                      name="new-password"
                      className={cn("s-input s-input--password", errors.password && "has-error")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("auth.passwordCreatePh")}
                      value={signupPassword}
                      onChange={(event) => setSignupPassword(event.target.value)}
                      aria-invalid={Boolean(errors.password)}
                    />
                    <button
                      type="button"
                      className="s-password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? t("auth.passwordHide") : t("auth.passwordShow")}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="s-field-error" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div className="s-field">
                  <label className="s-check s-check--terms">
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(event) => setTerms(event.target.checked)}
                      aria-invalid={Boolean(errors.terms)}
                    />
                    <span>{t("auth.terms")}</span>
                  </label>
                  {errors.terms && (
                    <p className="s-field-error" role="alert">
                      {errors.terms}
                    </p>
                  )}
                </div>

                <button type="submit" className="s-btn s-btn--primary s-btn--lg s-btn--block" disabled={submitting}>
                  <Icon name={config.auth.signupIcon} size={18} />
                  {submitting ? t("auth.submitting") : t("auth.submitSignup")}
                </button>
              </form>
            )}

            <p className="s-login-note">
              <ShieldCheck size={15} aria-hidden="true" />
              {t("auth.sideText")}
            </p>
          </div>

          <aside className="s-login-aside" aria-hidden="true">
            <span className="s-auth-aside-eyebrow">{t("auth.sideEyebrow")}</span>
            <p className="s-auth-aside-title">{t("auth.sideTitle")}</p>
            <ul className="s-auth-points">
              {(["auth.point1", "auth.point2", "auth.point3"] as const).map((point) => (
                <li key={point}>
                  <span className="s-auth-point-icon">
                    <Check size={13} strokeWidth={2.6} />
                  </span>
                  {t(point)}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </main>
  );
}
