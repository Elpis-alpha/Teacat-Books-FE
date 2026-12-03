"use client";
import { CameraIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { postApiFormData, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Avatar, Button, Callout, Field, Input, Spinner, Textarea, useConfirm } from "@/source/components/ui";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setUserAvatar, setUserBio, setUserName } from "@/source/store/slice/userSlice";
import { ProfileSection, SavedMark } from "./ProfileSection";

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const BIO_MAX = 500;
const NAME_MAX = 60;

const EditNameImageBio = () => {
  const user = useAppSelector((s) => s.user.data)!;
  const dispatch = useAppDispatch();
  const confirm = useConfirm();

  // Avatar
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState<"" | "upload" | "remove">("");
  const [avatarError, setAvatarError] = useState<string | null>(null);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarError(null);
    if (!TYPES.includes(file.type)) return setAvatarError("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setAvatarError("That image is over 10 MB. Choose a smaller one.");
    setPreview(URL.createObjectURL(file));
    setAvatarBusy("upload");
    const res = await postApiFormData<{ image: string }>(routes.user.uploadAvatar, { image: file });
    setAvatarBusy("");
    setPreview(null); // on failure the old avatar simply shows again; it is never reset
    if (res.error || !res.image) {
      return setAvatarError(res.errorMessage || "We could not upload that photo. Try again.");
    }
    dispatch(setUserAvatar(res.image));
    notify.success("Photo updated");
  }

  async function removeAvatar() {
    const ok = await confirm({
      title: "Remove your photo?",
      description: "Your profile goes back to the default picture with your initials.",
      confirmLabel: "Remove photo",
    });
    if (!ok) return;
    setAvatarError(null);
    setAvatarBusy("remove");
    const res = await postApiJson<{ image: string }>(routes.user.resetAvatar);
    setAvatarBusy("");
    if (res.error) return setAvatarError(res.errorMessage || "We could not remove your photo. Try again.");
    dispatch(setUserAvatar(res.image ?? ""));
    notify.success("Photo removed");
  }

  // Name and bio
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio ?? "");
  const [errors, setErrors] = useState<{ name?: string; bio?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const nameChanged = name.trim() !== user.name.trim();
  const bioChanged = bio.trim() !== (user.bio ?? "").trim();
  const dirty = nameChanged || bioChanged;

  function validate(n = name, b = bio) {
    const e: typeof errors = {};
    if (!n.trim()) e.name = "Enter your name.";
    else if (n.trim().length > NAME_MAX) e.name = `Keep your name under ${NAME_MAX} characters.`;
    if (b.length > BIO_MAX) e.bio = `Keep your bio under ${BIO_MAX} characters.`;
    return e;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length || !dirty) return;
    setSaving(true);
    setSaved(false);
    const body: Record<string, string> = {};
    if (nameChanged) body.name = name.trim();
    if (bioChanged) body.bio = bio.trim();
    const res = await postApiJson(routes.user.edit, body);
    setSaving(false);
    if (res.error) return setErrors({ form: res.errorMessage || "We could not save your changes. Try again." });
    if (nameChanged) dispatch(setUserName(name.trim()));
    if (bioChanged) dispatch(setUserBio(bio.trim()));
    setName(name.trim());
    setBio(bio.trim());
    setSaved(true);
    notify.success("Profile saved");
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 2000);
  }


  return (
    <ProfileSection id="profile" title="Profile" description="What other readers see on your public profile.">
      <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 lg:flex-col lg:items-start lg:gap-5">
          <div className="relative size-24 shrink-0">
            {preview ? (
              <img src={preview} alt="" className="size-24 rounded-full object-cover" />
            ) : (
              <Avatar src={user.avatar} name={user.name} size={96} />
            )}
            {avatarBusy && (
              <span
                className="absolute inset-0 flex items-center justify-center rounded-full bg-scrim text-white"
                role="status"
                aria-label={avatarBusy === "upload" ? "Uploading photo" : "Removing photo"}
              >
                <Spinner size={26} />
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileRef} type="file" accept={TYPES.join(",")} className="sr-only" tabIndex={-1} aria-label="Choose a profile photo" onChange={onFile} />
              <Button
                variant="secondary"
                leftIcon={<CameraIcon />}
                loading={avatarBusy === "upload"}
                loadingText="Uploading…"
                disabled={avatarBusy === "remove"}
                onClick={() => fileRef.current?.click()}
              >
                Change photo
              </Button>
              <Button
                variant="ghost"
                leftIcon={<TrashIcon />}
                loading={avatarBusy === "remove"}
                loadingText="Removing…"
                disabled={avatarBusy === "upload"}
                onClick={removeAvatar}
              >
                Remove
              </Button>
            </div>
            {avatarError ? (
              <p role="alert" className="text-sm text-stamp">
                {avatarError}
              </p>
            ) : (
              <p className="text-sm text-ink-3">JPG, PNG or WebP, up to 10 MB.</p>
            )}
          </div>
        </div>

        <form onSubmit={save} noValidate className="flex max-w-2xl flex-col gap-5">
          {errors.form && (
            <Callout tone="stamp" role="alert">
              {errors.form}
            </Callout>
          )}
          <Field label="Name" error={errors.name}>
            <Input
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: validate(e.target.value, bio).name }));
              }}
              disabled={saving}
            />
          </Field>
          <Field label="Bio" optional error={errors.bio} count={{ value: bio.length, max: BIO_MAX }} hint="A line or two about what you read or write.">
            <Textarea
              name="bio"
              rows={4}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                if (errors.bio) setErrors((p) => ({ ...p, bio: validate(name, e.target.value).bio }));
              }}
              disabled={saving}
            />
          </Field>
          <div className="flex items-center gap-4">
            <Button type="submit" loading={saving} loadingText="Saving…" disabled={!dirty}>
              Save changes
            </Button>
            <SavedMark show={saved && !dirty} />
          </div>
        </form>
      </div>
    </ProfileSection>
  );
};

export default EditNameImageBio;
