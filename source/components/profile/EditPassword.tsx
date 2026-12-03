"use client";
import { SignOutIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postApiJson } from "@/source/api";
import { removeToken } from "@/source/api/misc";
import routes from "@/source/api/routes";
import { Button, Callout, ConfirmDialog, Field, Input, PasswordInput } from "@/source/components/ui";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { removeUserData } from "@/source/store/slice/userSlice";
import { ProfileSection, SavedMark } from "./ProfileSection";

const MIN = 8;

const EditPassword = () => {
  const mail = useAppSelector((s) => s.user.data)!.mail;
  const dispatch = useAppDispatch();
  const router = useRouter();
  const isPassword = mail.authType === "password";

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<{ old?: string; next?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [confirmAll, setConfirmAll] = useState(false);

  async function change(e: React.FormEvent) {
    e.preventDefault();
    const v: typeof errors = {};
    if (!oldPassword) v.old = "Enter your current password.";
    if (newPassword.length < MIN) v.next = `Use at least ${MIN} characters.`;
    else if (newPassword === oldPassword) v.next = "Choose a password different from your current one.";
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    setSaved(false);
    const res = await postApiJson(routes.user.changePassword, { oldPassword, newPassword });
    setSaving(false);
    if (res.error) {
      const msg = res.errorMessage || "We could not change your password. Try again.";
      return setErrors(/incorrect|old|current|wrong/i.test(msg) ? { old: msg } : { form: msg });
    }
    setOldPassword("");
    setNewPassword("");
    setSaved(true);
    notify.success("Password changed. Other devices were signed out.");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2000);
  }

  async function signOutEverywhere() {
    const res = await postApiJson(routes.user.logoutAll);
    if (res.error) throw new Error(res.errorMessage || "We could not sign you out everywhere. Try again.");
    removeToken();
    dispatch(removeUserData());
    notify.success("Signed out of all devices");
    router.push("/signin");
  }

  const strength = newPassword.length === 0 ? null : newPassword.length < MIN ? "short" : newPassword.length < 12 ? "ok" : "good";

  return (
    <ProfileSection id="sign-in" title="Sign-in" description="How you get into your account.">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="flex max-w-xl flex-col gap-8">
        <Field label="Email" hint={isPassword ? "You sign in with a password." : "You sign in with Google."}>
          <Input value={mail.email} readOnly type="email" autoComplete="email" />
        </Field>

        {isPassword && (
          <form onSubmit={change} noValidate autoComplete="on" className="flex flex-col gap-5 border-t border-line pt-8">
            <h3 className="font-display text-h3 text-ink">Change password</h3>
            {errors.form && (
              <Callout tone="stamp" role="alert">
                {errors.form}
              </Callout>
            )}
            {/* lets password managers attach the new password to this account */}
            <input type="text" name="username" autoComplete="username" value={mail.email} readOnly hidden />
            <Field label="Current password" error={errors.old}>
              <PasswordInput name="current-password" autoComplete="current-password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} disabled={saving} />
            </Field>
            <Field
              label="New password"
              error={errors.next}
              hint={
                strength === "short"
                  ? `${MIN - newPassword.length} more ${MIN - newPassword.length === 1 ? "character" : "characters"} to go.`
                  : strength === "ok"
                    ? "Good. A longer password is stronger."
                    : strength === "good"
                      ? "Strong."
                      : `At least ${MIN} characters. Changing it signs out your other devices.`
              }
            >
              <PasswordInput name="new-password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} disabled={saving} />
            </Field>
            <div className="flex items-center gap-4">
              <Button type="submit" loading={saving} loadingText="Changing…" disabled={!oldPassword || !newPassword}>
                Change password
              </Button>
              <SavedMark show={saved} />
            </div>
          </form>
        )}

        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line pt-8 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
          <h3 className="font-display text-h3 text-ink">Devices</h3>
          <p className="text-sm text-ink-2">Signed in on a shared or lost device? End every session, including this one.</p>
          <Button variant="secondary" leftIcon={<SignOutIcon />} onClick={() => setConfirmAll(true)}>
            Sign out of all devices
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title="Sign out of all devices?"
        description="Every session ends, including this one. You will sign in again with your email and a code."
        confirmLabel="Sign out everywhere"
        loadingLabel="Signing out…"
        onConfirm={signOutEverywhere}
      />
    </ProfileSection>
  );
};

export default EditPassword;
