"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, ChevronLeft, Eye, EyeOff, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/lib/icons";
import { MOCK_USERS, type User } from "@/lib/mock-data";
import type { PreviewUserKey } from "@/lib/types";
import { cn, pick } from "@/lib/utils";

type FieldErrors = Partial<Record<"identifier" | "password" | "name" | "mobile" | "email" | "terms", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^(?:\+98|0098|98|0)?9\d{9}$/;

const DEMO_ORDER: Array<Exclude<PreviewUserKey, "guest">> = ["buyer", "vip", "admin"];

const DEMO_ROLE_KEY = {
  buyer: "auth.demoBuyerRole",
  vip: "auth.demoVipRole",
  admin: "auth.demoAdminRole",
} as const;

const DEMO_NAME_KEY = {
  buyer: "auth.demoBuyer",
  vip: "auth.demoVip",
  admin: "auth.demoAdmin",
} as const;

type AuthApiResponse = {
  ok?: boolean;
  user?: User;
  error?: string;
  field?: string;
};

export function AuthModal() {
  const {
    config,
    lang,
    isPreview,
    authMode,
    setAuthMode,
    closeAuth,
    loginAs,
    loginWithUser,
    t,
    toast,
  } = useStore();
  const mode = authMode ?? "login";
  const identifierRef = useRef<HTMLInputElement>(null);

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

  function switchMode(next: "login" | "signup") {
    setAuthMode(next);
    setErrors({});
    setFormError(null);
    setShowPassword(false);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const next: FieldErrors = {};
    const id = identifier.trim();
    if (id.length < 3) next.identifier = t("auth.errIdentifierRequired");
    if (!loginPassword) next.password = t("auth.errPasswordRequired");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (isPreview) {
      toast(t("auth.previewOnlyDemo"), "info");
      return;
    }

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

    const next: FieldErrors = {};
    const cleanName = name.trim();
    const cleanMobile = mobile.trim().replace(/[\s-]/g, "");
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 3) next.name = t("auth.errName");
    if (!MOBILE_RE.test(cleanMobile)) next.mobile = t("auth.errMobile");
    if (!EMAIL_RE.test(cleanEmail)) next.email = t("auth.errEmail");
    if (signupPassword.length < 8) next.password = t("auth.errPassword");
    if (!terms) next.terms = t("auth.errTerms");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (isPreview) {
      toast(t("auth.previewOnlyDemo"), "info");
      return;
    }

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
        else if (data?.field === "terms") setErrors({ terms: message });
        else setFormError(message);
        return;
      }
      setSignupPassword("");
      loginWithUser(data.user, true);
    } catch {
      setFormError(t("auth.errNetwork"));
    } finally {
      setSubmitting(false);
    }
  }

  const titleId = "auth-modal-title";

  return (
    <Dialog
      onClose={closeAuth}
      labelledBy={titleId}
      className="s-auth-modal"
      initialFocusRef={mode === "login" ? identifierRef : undefined}
    >
      <button type="button" className="s-modal-close" onClick={closeAuth} aria-label={t("auth.close")}>
        <X size={19} aria-hidden="true" />
      </button>

      <div className="s-auth-layout">
        {/* ------------------------------- فرم ------------------------------- */}
        <div className="s-auth-main">
          <div className="s-auth-mobile-logo">
            <Logo showTagline={false} />
          </div>
          <h2 id={titleId} className="s-auth-title">
            {t(mode === "login" ? "auth.loginTitle" : "auth.signupTitle")}
          </h2>
          <p className="s-auth-subtitle">
            {t(mode === "login" ? "auth.loginSubtitle" : "auth.signupSubtitle")}
          </p>

          <div className="s-auth-tabs" role="tablist" aria-label={t("header.account")}>
            <button
              type="button"
              role="tab"
              id="auth-tab-login"
              aria-selected={mode === "login"}
              aria-controls="auth-panel"
              className={cn("s-auth-tab", mode === "login" && "is-active")}
              onClick={() => switchMode("login")}
            >
              {t("auth.loginTab")}
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-signup"
              aria-selected={mode === "signup"}
              aria-controls="auth-panel"
              className={cn("s-auth-tab", mode === "signup" && "is-active")}
              onClick={() => switchMode("signup")}
            >
              {t("auth.signupTab")}
            </button>
          </div>

          <div id="auth-panel" role="tabpanel" aria-labelledby={mode === "login" ? "auth-tab-login" : "auth-tab-signup"}>
            {formError && (
              <p className="s-form-error" role="alert">
                {formError}
              </p>
            )}

            {mode === "login" ? (
              <form className="s-form" onSubmit={handleLogin} noValidate aria-busy={submitting}>
                <div className="s-field">
                  <label htmlFor="auth-identifier" className="s-field-label">
                    {t("auth.identifier")}
                  </label>
                  <input
                    ref={identifierRef}
                    id="auth-identifier"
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
                    aria-describedby={errors.identifier ? "auth-identifier-error" : undefined}
                  />
                  {errors.identifier && (
                    <p id="auth-identifier-error" className="s-field-error" role="alert">
                      {errors.identifier}
                    </p>
                  )}
                </div>

                <div className="s-field">
                  <label htmlFor="auth-login-password" className="s-field-label">
                    {t("auth.password")}
                  </label>
                  <div className="s-password-wrap">
                    <input
                      id="auth-login-password"
                      name="password"
                      className={cn("s-input s-input--password", errors.password && "has-error")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder={t("auth.passwordPh")}
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "auth-login-password-error" : undefined}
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
                    <p id="auth-login-password-error" className="s-field-error" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div className="s-auth-row">
                  <label className="s-check">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                    />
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

                <button
                  type="submit"
                  className="s-btn s-btn--primary s-btn--lg s-btn--block"
                  disabled={submitting}
                >
                  <Icon name={config.auth.loginIcon} size={18} />
                  {submitting ? t("auth.submitting") : t("auth.submitLogin")}
                </button>
              </form>
            ) : (
              <form className="s-form" onSubmit={handleSignup} noValidate aria-busy={submitting}>
                <div className="s-field">
                  <label htmlFor="auth-name" className="s-field-label">
                    {t("auth.name")}
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    className={cn("s-input", errors.name && "has-error")}
                    type="text"
                    autoComplete="name"
                    placeholder={t("auth.namePh")}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "auth-name-error" : undefined}
                  />
                  {errors.name && (
                    <p id="auth-name-error" className="s-field-error" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="s-form-grid">
                  <div className="s-field">
                    <label htmlFor="auth-mobile" className="s-field-label">
                      {t("auth.mobile")}
                    </label>
                    <input
                      id="auth-mobile"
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
                      aria-describedby={errors.mobile ? "auth-mobile-error" : undefined}
                    />
                    {errors.mobile && (
                      <p id="auth-mobile-error" className="s-field-error" role="alert">
                        {errors.mobile}
                      </p>
                    )}
                  </div>
                  <div className="s-field">
                    <label htmlFor="auth-email" className="s-field-label">
                      {t("auth.email")}
                    </label>
                    <input
                      id="auth-email"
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
                      aria-describedby={errors.email ? "auth-email-error" : undefined}
                    />
                    {errors.email && (
                      <p id="auth-email-error" className="s-field-error" role="alert">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="s-field">
                  <label htmlFor="auth-signup-password" className="s-field-label">
                    {t("auth.passwordCreate")}
                  </label>
                  <div className="s-password-wrap">
                    <input
                      id="auth-signup-password"
                      name="new-password"
                      className={cn("s-input s-input--password", errors.password && "has-error")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("auth.passwordCreatePh")}
                      value={signupPassword}
                      onChange={(event) => setSignupPassword(event.target.value)}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "auth-signup-password-error" : undefined}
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
                    <p id="auth-signup-password-error" className="s-field-error" role="alert">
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
                      aria-describedby={errors.terms ? "auth-terms-error" : undefined}
                    />
                    <span>{t("auth.terms")}</span>
                  </label>
                  {errors.terms && (
                    <p id="auth-terms-error" className="s-field-error" role="alert">
                      {errors.terms}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="s-btn s-btn--primary s-btn--lg s-btn--block"
                  disabled={submitting}
                >
                  <Icon name={config.auth.signupIcon} size={18} />
                  {submitting ? t("auth.submitting") : t("auth.submitSignup")}
                </button>
              </form>
            )}
          </div>

          {isPreview && (
            <>
              <div className="s-auth-divider">
                <span>{t("auth.or")}</span>
              </div>

              <div className="s-auth-demo">
                <div className="s-auth-demo-head">
                  <strong>{t("auth.demoTitle")}</strong>
                  <span>{t("auth.demoHint")}</span>
                </div>
                <div className="s-auth-demo-list">
                  {DEMO_ORDER.map((key) => {
                    const demoUser = MOCK_USERS[key];
                    return (
                      <button key={key} type="button" className="s-demo-account" onClick={() => loginAs(key)}>
                        <span
                          className={cn("s-avatar s-avatar--sm", `s-avatar--${demoUser.avatarTone}`)}
                          aria-hidden="true"
                        >
                          {pick(demoUser.initials, lang)}
                        </span>
                        <span className="s-demo-account-copy">
                          <strong>{t(DEMO_NAME_KEY[key])}</strong>
                          <span>{t(DEMO_ROLE_KEY[key])}</span>
                        </span>
                        <ChevronLeft size={17} className="s-flip-rtl s-demo-account-arrow" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* ------------------------------ پنل برند ----------------------------- */}
        <aside className="s-auth-aside" aria-hidden="true">
          <div className="s-auth-aside-top">
            <Logo tone="light" showTagline={false} />
          </div>
          <div className="s-auth-aside-copy">
            <span className="s-auth-aside-eyebrow">{t("auth.sideEyebrow")}</span>
            <p className="s-auth-aside-title">{t("auth.sideTitle")}</p>
            <p className="s-auth-aside-text">{t("auth.sideText")}</p>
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
          </div>
          <div className="s-auth-receipt" dir="ltr">
            <div className="s-auth-receipt-row">
              <span>order.status</span>
              <b>DELIVERED</b>
            </div>
            <div className="s-auth-receipt-row">
              <span>license.key</span>
              <b>KDR-9F2A-••••-7Q</b>
            </div>
            <div className="s-auth-receipt-row">
              <span>delivery.time</span>
              <b>1.2s</b>
            </div>
          </div>
        </aside>
      </div>
    </Dialog>
  );
}
