"use client";
/**
 * Auth helpers over the Redux `user` slice.
 *
 *   const { status, user, isSignedIn, isAdmin, isAuthor } = useUser();
 *   const signOut = useSignOut();
 *   const requireSignIn = useRequireSignIn();
 *   onClick={() => { if (!requireSignIn()) return; borrow(); }}
 */
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { postApiJson } from "../api";
import { removeToken } from "../api/misc";
import routes from "../api/routes";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { removeUserData, setUserLoading } from "../store/slice/userSlice";
import { notify } from "./notify";

export type AuthStatus = "loading" | "signed-in" | "signed-out";

export type UseUserResult = {
  /** "loading" until the bootstrap `user.me` call has finished. */
  status: AuthStatus;
  user: userDataType | undefined;
  isSignedIn: boolean;
  isAdmin: boolean;
  /** Approved author. */
  isAuthor: boolean;
};

export function useUser(): UseUserResult {
  const { available, tested, loading, data } = useAppSelector((s) => s.user);
  const status: AuthStatus =
    !tested || (loading && !available)
      ? "loading"
      : available && data
        ? "signed-in"
        : "signed-out";
  return {
    status,
    user: data,
    isSignedIn: status === "signed-in",
    isAdmin: status === "signed-in" && data?.isAdmin === true,
    isAuthor: status === "signed-in" && data?.author?.status === "approved",
  };
}

/**
 * Signs out. The token and the store are cleared even if the server call fails
 * (the session may already be gone), then a "Signed out" toast.
 */
export function useSignOut() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(
    async ({ redirectTo }: { redirectTo?: string } = {}) => {
      dispatch(setUserLoading(true));
      try {
        await postApiJson(routes.user.logout);
      } catch {
        /* best effort */
      } finally {
        removeToken();
        dispatch(removeUserData());
        notify.success("Signed out");
        const privateArea = /^\/(my-books|profile$|author|admin)/.test(pathname || "");
        if (redirectTo) router.push(redirectTo);
        else if (privateArea) router.push("/");
      }
    },
    [dispatch, router, pathname],
  );
}

/** Builds `/signin?next=<path>` for the current page (or a given path). */
export function signInHref(next?: string | null) {
  if (!next || next.startsWith("/signin")) return "/signin";
  return `/signin?next=${encodeURIComponent(next)}`;
}

/**
 * Returns a guard: when signed out it routes to `/signin?next=<current path>`
 * and returns false; when signed in it returns true.
 */
export function useRequireSignIn() {
  const { isSignedIn } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(() => {
    if (isSignedIn) return true;
    // Read the query at call time (useSearchParams would force a Suspense boundary).
    const qs = typeof window !== "undefined" ? window.location.search : "";
    router.push(signInHref(`${pathname}${qs}`));
    return false;
  }, [isSignedIn, router, pathname]);
}
