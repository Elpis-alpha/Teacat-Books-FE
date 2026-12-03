"use client";
import { useEffect, useRef } from "react";
import { getApiJson, setUnauthorizedHandler } from "@/source/api";
import { getToken, removeToken } from "@/source/api/misc";
import routes from "@/source/api/routes";
import { notify } from "@/source/lib/notify";
import { useAppDispatch } from "@/source/store/hooks";
import { removeUserData, setUserData, setUserLoading } from "@/source/store/slice/userSlice";

const RETRY_DELAYS = [1500, 4000];

/**
 * Headless: restores the session from the token cookie once, and registers the
 * central 401 handler (clears token and user once, UI falls back to signed out).
 */
const FetchAppData = () => {
  const dispatch = useAppDispatch();
  const started = useRef(false);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      removeToken();
      dispatch(removeUserData());
      notify.info("Your session has ended. Sign in again to continue.", { id: "session-ended" });
    });
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;

    const login = async (attempt = 0): Promise<void> => {
      if (!getToken()) {
        dispatch(removeUserData());
        return;
      }
      dispatch(setUserLoading(true));
      const response = await getApiJson<{ user: userDataType }>(routes.user.me);
      if (cancelled) return;
      if (response.error === "failed-to-connect" && attempt < RETRY_DELAYS.length) {
        // A network blip is not a sign-out: keep the token and try again.
        setTimeout(() => !cancelled && login(attempt + 1), RETRY_DELAYS[attempt]);
        return;
      }
      if (response.error || !response.user) {
        if (response.error !== "failed-to-connect") removeToken();
        dispatch(removeUserData());
        return;
      }
      dispatch(setUserData(response.user));
    };

    login();
    return () => {
      cancelled = true;
      started.current = false;
    };
  }, [dispatch]);

  return null;
};
export default FetchAppData;
