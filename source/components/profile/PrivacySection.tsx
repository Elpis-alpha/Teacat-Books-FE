"use client";
import { useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Callout, Switch } from "@/source/components/ui";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setUserKeepBorrowHistoryPrivate } from "@/source/store/slice/userSlice";
import { ProfileSection } from "./ProfileSection";

const PrivacySection = () => {
  const stored = useAppSelector((s) => s.user.data)!.keepBorrowHistoryPrivate ?? false;
  const dispatch = useAppDispatch();
  const [value, setValue] = useState(stored);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(next: boolean) {
    const previous = value;
    setValue(next); // optimistic
    setSaving(true);
    setError(null);
    const res = await postApiJson(routes.user.edit, { keepBorrowHistoryPrivate: next });
    setSaving(false);
    if (res.error) {
      setValue(previous);
      return setError(res.errorMessage || "We could not save that setting. Try again.");
    }
    dispatch(setUserKeepBorrowHistoryPrivate(next));
    notify.success(next ? "Your borrowing is now private" : "Your name now shows on copies you hold");
  }

  return (
    <ProfileSection id="privacy" title="Privacy">
      <div className="flex max-w-3xl flex-col gap-4">
        {error && (
          <Callout tone="stamp" role="alert">
            {error}
          </Callout>
        )}
        <Switch
          labelFirst
          className="w-full"
          label="Keep my borrowing private"
          description="Other readers will see “A reader” instead of your name on copies you hold."
          checked={value}
          onCheckedChange={toggle}
          loading={saving}
        />
      </div>
    </ProfileSection>
  );
};

export default PrivacySection;
