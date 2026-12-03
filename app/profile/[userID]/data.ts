import { cookies } from "next/headers";
import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import type { PublicUser } from "@/source/components/profile/PublicProfilePage";
import { tokenCookieName } from "@/source/config";

export const loadUser = cache(async (userID: string) => {
  if (!/^[a-f0-9]{24}$/i.test(userID)) return null;
  const token = (await cookies()).get(tokenCookieName)?.value;
  const res = await getApiJson<{ user: PublicUser }>(routes.user.one(userID), token);
  return res.error || !res.user?.id ? null : res.user;
});
