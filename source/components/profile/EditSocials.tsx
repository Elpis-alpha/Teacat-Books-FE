"use client";
import { DiscordLogoIcon, GoogleLogoIcon, LinkBreakIcon, LinkIcon, XLogoIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import { getToken } from "@/source/api/misc";
import routes from "@/source/api/routes";
import { Button, Callout, useConfirm } from "@/source/components/ui";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setUserDiscord, setUserMail, setUserTwitter } from "@/source/store/slice/userSlice";
import { OAuthProvider, POPUP_BLOCKED_MESSAGE, useOAuthPopup } from "../signin/useOAuthPopup";
import { ProfileSection } from "./ProfileSection";

type Row = {
  id: OAuthProvider;
  name: string;
  icon: React.ReactNode;
  connected: boolean;
  /** "Connected as @name" with an optional link. */
  detail?: { text: string; href?: string };
  canDisconnect: boolean;
};

const EditSocials = () => {
  const dispatch = useAppDispatch();
  const confirm = useConfirm();
  const { mail, twitter, discord } = useAppSelector((s) => s.user.data)!;
  const popup = useOAuthPopup();
  const [busy, setBusy] = useState<"" | `connect-${OAuthProvider}` | `disconnect-${OAuthProvider}`>("");
  const [error, setError] = useState<string | null>(null);

  const rows: Row[] = [
    {
      id: "google",
      name: "Google",
      icon: <GoogleLogoIcon weight="bold" />,
      connected: mail.authType === "google",
      detail: { text: mail.email, href: `mailto:${mail.email}` },
      canDisconnect: false,
    },
    {
      id: "twitter",
      name: "X (Twitter)",
      icon: <XLogoIcon weight="bold" />,
      connected: !!twitter.active,
      detail: twitter.active
        ? { text: `@${twitter.username}`, href: `https://twitter.com/intent/user?user_id=${twitter.id}` }
        : undefined,
      canDisconnect: true,
    },
    {
      id: "discord",
      name: "Discord",
      icon: <DiscordLogoIcon weight="bold" />,
      connected: !!discord.active,
      detail: discord.active
        ? { text: discord.username ?? "Connected", href: `https://discordapp.com/users/${discord.id}` }
        : undefined,
      canDisconnect: true,
    },
  ];

  function connect(row: Row) {
    if (busy || popup.active) return;
    setError(null);
    const token = "___:" + getToken();
    const result = popup.start(routes.oauth[row.id], { token }, async (reason) => {
      if (reason === "timeout") {
        setBusy("");
        return setError(`Connecting ${row.name} took too long. Try again.`);
      }
      const res = await getApiJson<{ user: userDataType }>(routes.user.me);
      setBusy("");
      const u = res.user;
      const ok =
        !res.error &&
        u &&
        (row.id === "google" ? u.mail?.authType === "google" : row.id === "twitter" ? u.twitter?.active : u.discord?.active);
      if (!ok) return setError(res.errorMessage || `We could not connect ${row.name}. Try again.`);
      if (row.id === "google") dispatch(setUserMail(u.mail));
      else if (row.id === "twitter") dispatch(setUserTwitter(u.twitter));
      else dispatch(setUserDiscord(u.discord));
      notify.success(`${row.name} connected`);
    });
    if (result === "blocked") return setError(POPUP_BLOCKED_MESSAGE);
    if (result === "started") setBusy(`connect-${row.id}`);
  }

  async function disconnect(row: Row) {
    if (busy) return;
    const ok = await confirm({
      title: `Disconnect ${row.name}?`,
      description: "It will no longer show on your public profile. You can connect it again any time.",
      confirmLabel: `Disconnect ${row.name}`,
    });
    if (!ok) return;
    setError(null);
    setBusy(`disconnect-${row.id}`);
    const res = await postApiJson(row.id === "twitter" ? routes.oauth.twitterDisconnect : routes.oauth.discordDisconnect);
    setBusy("");
    if (res.error) return setError(res.errorMessage || `We could not disconnect ${row.name}. Try again.`);
    dispatch(row.id === "twitter" ? setUserTwitter({ active: false }) : setUserDiscord({ active: false }));
    notify.success(`${row.name} disconnected`);
  }

  return (
    <ProfileSection id="connected" title="Connected accounts" description="Link accounts to sign in faster and show them on your public profile.">
      <div className="flex max-w-3xl flex-col gap-4">
        {error && (
          <Callout tone="stamp" role="alert">
            {error}
          </Callout>
        )}
        <ul className="flex flex-col divide-y divide-line rounded-control border border-line">
          {rows.map((r) => {
            const connecting = busy === `connect-${r.id}`;
            const disconnecting = busy === `disconnect-${r.id}`;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-paper-sunk text-ink [&_svg]:size-5" aria-hidden>
                  {r.icon}
                </span>
                <div className="min-w-[8rem] flex-1">
                  <p className="font-semibold text-ink">{r.name}</p>
                  <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">
                    {r.connected ? (
                      <>
                        Connected{r.detail ? " as " : ""}
                        {r.detail &&
                          (r.detail.href ? (
                            <a href={r.detail.href} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
                              {r.detail.text}
                            </a>
                          ) : (
                            r.detail.text
                          ))}
                      </>
                    ) : (
                      "Not connected"
                    )}
                  </p>
                </div>
                {!r.connected ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<LinkIcon />}
                    loading={connecting}
                    loadingText="Waiting…"
                    disabled={!!busy && !connecting}
                    onClick={() => connect(r)}
                    aria-label={`Connect ${r.name}`}
                  >
                    Connect
                  </Button>
                ) : r.canDisconnect ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<LinkBreakIcon />}
                    loading={disconnecting}
                    loadingText="Disconnecting…"
                    disabled={!!busy && !disconnecting}
                    onClick={() => disconnect(r)}
                    aria-label={`Disconnect ${r.name}`}
                  >
                    Disconnect
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </ProfileSection>
  );
};

export default EditSocials;
