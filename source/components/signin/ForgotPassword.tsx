"use client";
import { ArrowLeftIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Button, Callout, Field, Input, PasswordInput } from "@/source/components/ui";
import { dur, ease } from "@/source/lib/motion";
import { notify } from "@/source/lib/notify";
import { AuthLayout } from "./AuthLayout";
import { CodeInput } from "./CodeInput";
import { EMAIL_ERROR, EMAIL_RE, OTP_RESEND_SECONDS, slideVariants, useCountdown } from "./shared";

type Step = "email" | "reset" | "done";
const MIN = 8;

const ForgotPassword = () => {
  const [step, setStep] = useState<Step>("email");
  const [dir, setDir] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState<"" | "send" | "resend" | "reset">("");
  const [errors, setErrors] = useState<{ email?: string; code?: string; password?: string; confirm?: string; form?: string }>({});
  const [codeDead, setCodeDead] = useState(false);
  const resend = useCountdown(0);

  async function sendCode(kind: "send" | "resend") {
    if (!EMAIL_RE.test(email.trim())) return setErrors({ email: EMAIL_ERROR });
    setErrors({});
    setBusy(kind);
    const res = await postApiJson(routes.user.getResetOtp, { email: email.trim() });
    setBusy("");
    if (res.error) {
      return setErrors({ [kind === "send" ? "email" : "form"]: res.errorMessage || "We could not send a code. Try again in a moment." });
    }
    resend.restart(OTP_RESEND_SECONDS);
    setCodeDead(false);
    if (kind === "send") {
      setDir(1);
      setStep("reset");
    } else {
      setCode("");
      notify.success("A new code is on its way.");
    }
  }

  async function reset() {
    const e: typeof errors = {};
    if (code.length !== 6) e.code = "Enter the 6-digit code from your email.";
    if (password.length < MIN) e.password = `Use at least ${MIN} characters.`;
    else if (confirm !== password) e.confirm = "The two passwords do not match.";
    if (Object.keys(e).length) return setErrors(e);
    setErrors({});
    setBusy("reset");
    const res = await postApiJson(routes.user.reset, { email: email.trim(), otp: code, newPassword: password });
    setBusy("");
    if (res.error) {
      const msg = res.errorMessage || "We could not reset your password. Try again.";
      if (/password/i.test(msg) && !/code/i.test(msg)) return setErrors({ password: msg });
      setCodeDead(/too many|request a new/i.test(msg));
      setCode("");
      return setErrors({ code: msg });
    }
    setDir(1);
    setStep("done");
  }

  const working = !!busy;
  const t = { duration: dur[2], ease: ease.out };

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        {step === "email" && (
          <motion.div key="email" custom={dir} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={t} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-h2 text-ink">Reset your password</h1>
              <p className="text-ink-2">Enter the email you signed up with. If it has a password account, we will send a reset code.</p>
            </div>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!working) sendCode("send");
              }}
              className="flex flex-col gap-4"
            >
              <Field label="Email" error={errors.email} hint="You can ask for a reset code once every 2 minutes.">
                <Input type="email" name="email" autoComplete="email" inputMode="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} disabled={working} />
              </Field>
              <Button type="submit" size="lg" block loading={busy === "send"} loadingText="Sending code…">
                Send reset code
              </Button>
            </form>
            <Button asChild variant="ghost" size="sm" leftIcon={<ArrowLeftIcon />} className="self-start">
              <Link href="/signin">Back to sign in</Link>
            </Button>
          </motion.div>
        )}

        {step === "reset" && (
          <motion.div key="reset" custom={dir} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={t} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-h2 text-ink">Check your email</h1>
              <p className="text-ink-2">
                If <strong className="font-semibold text-ink [overflow-wrap:anywhere]">{email.trim()}</strong> has a password account, a 6-digit reset code is on its way. Enter it with your new password.
              </p>
            </div>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!working) reset();
              }}
              className="flex flex-col gap-5"
            >
              {errors.form && (
                <Callout tone="stamp" role="alert">
                  {errors.form}
                </Callout>
              )}
              <Field label="Reset code" error={errors.code}>
                <CodeInput value={code} onChange={setCode} disabled={busy === "reset" || codeDead} invalid={!!errors.code} autoFocus />
              </Field>
              <Field label="New password" error={errors.password} hint={`At least ${MIN} characters.`}>
                <PasswordInput name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={working} />
              </Field>
              <Field label="Confirm new password" error={errors.confirm}>
                <PasswordInput name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={working} />
              </Field>
              <Button type="submit" size="lg" block loading={busy === "reset"} loadingText="Setting password…" disabled={codeDead}>
                Set new password
              </Button>
            </form>
            <div className="flex flex-col items-start gap-3 text-sm">
              {resend.left > 0 && !codeDead ? (
                <p className="text-ink-2" aria-live="polite">
                  You can ask for a new code in <span className="tabular-nums">{resend.left}</span>s.
                </p>
              ) : (
                <Button variant={codeDead ? "primary" : "link"} size="sm" onClick={() => sendCode("resend")} loading={busy === "resend"} loadingText="Sending…" disabled={busy === "reset"}>
                  {codeDead ? "Send a new code" : "Resend code"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeftIcon />}
                disabled={busy === "reset"}
                onClick={() => {
                  setDir(-1);
                  setStep("email");
                  setErrors({});
                  setCode("");
                }}
              >
                Use a different email
              </Button>
            </div>
          </motion.div>
        )}

        {step === "done" && (
          <motion.div key="done" custom={dir} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={t} className="flex flex-col gap-6">
            <span className="flex size-12 items-center justify-center rounded-full bg-leaf-soft text-leaf" aria-hidden>
              <CheckCircleIcon size={28} weight="fill" />
            </span>
            <div className="flex flex-col gap-2" role="status">
              <h1 className="font-display text-h2 text-ink">Your password is updated</h1>
              <p className="text-ink-2">You were signed out everywhere. Sign in with your new password.</p>
            </div>
            <Button asChild size="lg" block>
              <Link href="/signin">Sign in</Link>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
};

export default ForgotPassword;
