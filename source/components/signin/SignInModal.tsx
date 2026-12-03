"use client";
import { ArrowLeftIcon, DiscordLogoIcon, GoogleLogoIcon, XLogoIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postApiJson } from "@/source/api";
import { saveToken } from "@/source/api/misc";
import routes from "@/source/api/routes";
import { Button, Callout, Field, Input, PasswordInput } from "@/source/components/ui";
import { useUser } from "@/source/lib/auth";
import { dur, ease } from "@/source/lib/motion";
import { notify } from "@/source/lib/notify";
import { useAppDispatch } from "@/source/store/hooks";
import { setUserData } from "@/source/store/slice/userSlice";
import { CodeInput } from "./CodeInput";
import { AuthLegalLine, AuthLayout } from "./AuthLayout";
import { EMAIL_ERROR, EMAIL_RE, OTP_RESEND_SECONDS, safeNext, slideVariants, useCountdown } from "./shared";
import { makeOAuthToken, OAuthProvider, POPUP_BLOCKED_MESSAGE, useOAuthPopup } from "./useOAuthPopup";

type Busy = "" | "send" | "resend" | "verify" | OAuthProvider;

const PROVIDERS: { id: OAuthProvider; label: string; icon: React.ReactNode; start: string; login: string }[] = [
  { id: "google", label: "Continue with Google", icon: <GoogleLogoIcon weight="bold" />, start: routes.oauth.google, login: routes.oauth.googleLogin },
  { id: "twitter", label: "Continue with X", icon: <XLogoIcon weight="bold" />, start: routes.oauth.twitter, login: routes.oauth.twitterLogin },
  { id: "discord", label: "Continue with Discord", icon: <DiscordLogoIcon weight="bold" />, start: routes.oauth.discord, login: routes.oauth.discordLogin },
];

const SignInModal = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNext(search.get("next"));
  const { status } = useUser();
  const popup = useOAuthPopup();

  const [step, setStep] = useState<"credentials" | "code">("credentials");
  const [dir, setDir] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<Busy>("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; code?: string; form?: string }>({});
  const [codeDead, setCodeDead] = useState(false);
  const [sentAgain, setSentAgain] = useState(false);
  const resend = useCountdown(0);
  const emailRef = useRef<HTMLInputElement>(null);

  // Already signed in: go where they were headed.
  useEffect(() => {
    if (status === "signed-in") router.replace(next);
  }, [status, next, router]);

  const finish = (user: userDataType, token: string, message: string) => {
    saveToken(token);
    dispatch(setUserData(user));
    notify.success(message);
    router.replace(next);
  };

  async function requestCode(kind: "send" | "resend") {
    const e: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) e.email = EMAIL_ERROR;
    if (!password) e.password = "Enter your password.";
    if (e.email || e.password) return setErrors(e);
    setErrors({});
    setBusy(kind);
    const res = await postApiJson(routes.user.getSigninOtp, { email: email.trim(), password });
    setBusy("");
    if (res.error || !res.message) {
      const msg = res.errorMessage || "We could not send a code. Try again in a moment.";
      // Wrong credentials belong at the password field; everything else is form-level.
      if (/password|incorrect/i.test(msg)) setErrors({ password: msg });
      else setErrors({ form: msg });
      return;
    }
    resend.restart(OTP_RESEND_SECONDS);
    setCodeDead(false);
    if (kind === "send") {
      setDir(1);
      setCode("");
      setStep("code");
    } else {
      setCode("");
      setSentAgain(true);
      notify.success("A new code is on its way.");
    }
  }

  async function verify(value = code) {
    if (value.length !== 6) return setErrors({ code: "Enter the 6-digit code from your email." });
    setErrors({});
    setBusy("verify");
    const res = await postApiJson<{ user: userDataType; token: string }>(routes.user.signin, {
      email: email.trim(),
      password,
      otp: value,
    });
    if (res.error || !res.user || !res.token) {
      setBusy("");
      const msg = res.errorMessage || "That code did not work. Check it and try again.";
      setCodeDead(/too many|request a new/i.test(msg));
      setErrors({ code: msg });
      setCode("");
      return;
    }
    finish(res.user, res.token, "Signed in");
  }

  function oauth(p: (typeof PROVIDERS)[number]) {
    if (busy || popup.active) return;
    setErrors({});
    const token = makeOAuthToken();
    const result = popup.start(p.start, { token }, async (reason) => {
      if (reason === "timeout") {
        setBusy("");
        return setErrors({ form: "That sign-in took too long. Try again." });
      }
      const res = await postApiJson<{ data: userDataType; token: string }>(p.login, { token });
      if (res.error || !res.data || !res.token) {
        setBusy("");
        return setErrors({ form: res.errorMessage || "We could not finish signing you in. Try again." });
      }
      finish(res.data, res.token, "Signed in");
    });
    if (result === "blocked") return setErrors({ form: POPUP_BLOCKED_MESSAGE });
    if (result === "started") setBusy(p.id);
  }

  function back() {
    setDir(-1);
    setStep("credentials");
    setErrors({});
    setCode("");
    setSentAgain(false);
    setTimeout(() => emailRef.current?.focus(), 350);
  }

  const working = !!busy;

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        {step === "credentials" ? (
          <motion.div
            key="credentials"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: dur[2], ease: ease.out }}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-h2 text-ink">Sign in or create an account</h1>
              <p className="text-ink-2">
                Enter your email and a password. If you are new, we will create your account once you confirm the code we email you.
              </p>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!working) requestCode("send");
              }}
              className="flex flex-col gap-4"
            >
              {errors.form && (
                <Callout tone="stamp" role="alert">
                  {errors.form}
                </Callout>
              )}
              <Field label="Email" error={errors.email}>
                <Input
                  ref={emailRef}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={working}
                />
              </Field>
              <Field
                label="Password"
                error={errors.password}
                hint="At least 8 characters for new accounts."
                labelAction={
                  <Link href="/forgot-password" className="rounded-sm text-sm font-medium text-leaf underline decoration-leaf/35 underline-offset-4 hover:decoration-leaf">
                    Forgot password?
                  </Link>
                }
              >
                <PasswordInput name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={working} />
              </Field>
              <Button type="submit" size="lg" block loading={busy === "send"} loadingText="Sending code…" disabled={working && busy !== "send"}>
                Continue
              </Button>
            </form>

            <div className="flex items-center gap-4 text-sm text-ink-3" role="separator" aria-label="or">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="flex flex-col gap-3">
              {PROVIDERS.map((p) => (
                <Button
                  key={p.id}
                  variant="secondary"
                  size="lg"
                  block
                  leftIcon={p.icon}
                  loading={busy === p.id}
                  loadingText="Waiting for the sign-in window…"
                  disabled={working && busy !== p.id}
                  onClick={() => oauth(p)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
            <AuthLegalLine />
          </motion.div>
        ) : (
          <motion.div
            key="code"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: dur[2], ease: ease.out }}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-h2 text-ink">Check your email</h1>
              <p className="text-ink-2">
                We sent a 6-digit code to <strong className="[overflow-wrap:anywhere] font-semibold text-ink">{email.trim()}</strong>. It works for 15 minutes.
              </p>
            </div>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!working) verify();
              }}
              className="flex flex-col gap-5"
            >
              {errors.form && (
                <Callout tone="stamp" role="alert">
                  {errors.form}
                </Callout>
              )}
              <Field label="Sign-in code" error={errors.code} hint={sentAgain && !errors.code ? "A new code is on its way. Use the newest one." : undefined}>
                <CodeInput value={code} onChange={setCode} onComplete={verify} disabled={busy === "verify" || codeDead} invalid={!!errors.code} autoFocus />
              </Field>
              <Button type="submit" size="lg" block loading={busy === "verify"} loadingText="Signing in…" disabled={codeDead || code.length !== 6}>
                Sign in
              </Button>
            </form>
            <div className="flex flex-col items-start gap-3 text-sm">
              {resend.left > 0 && !codeDead ? (
                <p className="text-ink-2" aria-live="polite">
                  You can ask for a new code in <span className="tabular-nums">{resend.left}</span>s.
                </p>
              ) : (
                <Button
                  variant={codeDead ? "primary" : "link"}
                  size="sm"
                  onClick={() => requestCode("resend")}
                  loading={busy === "resend"}
                  loadingText="Sending…"
                  disabled={busy === "verify"}
                >
                  {codeDead ? "Send a new code" : "Resend code"}
                </Button>
              )}
              <Button variant="ghost" size="sm" leftIcon={<ArrowLeftIcon />} onClick={back} disabled={busy === "verify"}>
                Use a different email
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
};

export default SignInModal;
