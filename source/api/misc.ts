import Cookies from "universal-cookie";
import { tokenCookieName } from "../config";

/** Session token from the cookie (client only; returns undefined on the server). */
export const getToken = (): string | undefined => {
  try {
    const cookie = new Cookies();
    const value = cookie.get(tokenCookieName);
    return typeof value === "string" && value ? value : undefined;
  } catch {
    return undefined;
  }
};

export const saveToken = (token: string) => {
  const cookie = new Cookies();

  // stay signed in for 7 days
  cookie.set(tokenCookieName, token, {
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    sameSite: "lax",
  });
};

export const removeToken = () => {
  const cookie = new Cookies();
  cookie.remove(tokenCookieName, { path: "/" });
};

/** `?limit=&skip=&sort=field:dir` (sort is encoded). */
export const generateLSSB = (limit = 10, skip = 0, sortBy = "createdAt:desc") =>
  `?limit=${encodeURIComponent(limit)}&skip=${encodeURIComponent(skip)}&sort=${encodeURIComponent(sortBy)}`;

export type APIFunctionType = () => Promise<Record<string | number, any>>;
export type ReqBodyType = Record<string | number, any>;
export type ReqDataBodyType = Record<string, string | Blob>;
