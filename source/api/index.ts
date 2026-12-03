/**
 * Fetch client. Contract (unchanged): every helper resolves to the parsed JSON
 * body; failures are reported in the body as `{ error, errorMessage }`.
 * Network failures and invalid JSON become
 * `{ error: "failed-to-connect", errorMessage: "We could not reach the library. Check your connection and try again." }`.
 *
 * Typed use:
 *   const res = await getApiJson<{ books: BookInterface[]; count: number }>(url);
 *   if (res.error) { ...res.errorMessage... } else { res.books }
 * or throw-style with `unwrap(res)` inside `usePaginated` fetchers.
 */
import { getToken, ReqBodyType, ReqDataBodyType } from "./misc";

export type ApiFailure = { error: string; errorMessage?: string };

/**
 * A response body: either `T` (no `error`) or a failure. With the default `any`
 * old call sites keep compiling unchanged.
 */
export type ApiResult<T = any> = 0 extends 1 & T
  ? Record<string | number, any>
  :
      | (T & { error?: undefined; errorMessage?: undefined })
      | (Partial<T> & ApiFailure);

export const NETWORK_ERROR: ApiFailure = {
  error: "failed-to-connect",
  errorMessage:
    "We could not reach the library. Check your connection and try again.",
};

/** Error thrown by `unwrap()`; `code` is the API's `error` field. */
export class ApiRequestError extends Error {
  code: string;
  constructor(failure: ApiFailure) {
    super(failure.errorMessage || failure.error || "Something went wrong.");
    this.code = failure.error;
    this.name = "ApiRequestError";
  }
}

/** Returns the body when it has no `error`, otherwise throws `ApiRequestError`. */
export function unwrap<T>(res: ApiResult<T>): T {
  if (res && typeof res === "object" && res.error) {
    throw new ApiRequestError(res as ApiFailure);
  }
  return res as T;
}

/** True when the body is a failure. */
export function isApiError(res: unknown): res is ApiFailure {
  return !!res && typeof res === "object" && !!(res as ApiFailure).error;
}

// --- Central 401 handling --------------------------------------------------

type UnauthorizedHandler = (failure: ApiFailure) => void;
let onUnauthorized: UnauthorizedHandler | null = null;
let lastHandledToken: string | undefined;

/**
 * Registered once by `FetchAppData` (avoids an import cycle with the store).
 * Called when an authenticated call answers 401 "not authenticated".
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

const SESSION_401 = /not authenticated|authentication failed/i;

async function send<T>(
  url: string,
  init: RequestInit,
  explicitToken?: string,
): Promise<ApiResult<T>> {
  const token = explicitToken || getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  let body: any;
  try {
    response = await fetch(url, { ...init, headers });
    body = await response.json();
  } catch {
    return { ...NETWORK_ERROR } as ApiResult<T>;
  }

  if (
    response.status === 401 &&
    token &&
    !explicitToken &&
    typeof window !== "undefined" &&
    onUnauthorized &&
    lastHandledToken !== token &&
    SESSION_401.test(String(body?.errorMessage || ""))
  ) {
    lastHandledToken = token;
    try {
      onUnauthorized(body as ApiFailure);
    } catch (e) {
      console.error(e);
    }
  }

  if (body === null || typeof body !== "object") {
    return { ...NETWORK_ERROR } as ApiResult<T>;
  }
  return body as ApiResult<T>;
}

function toFormData(data: ReqDataBodyType) {
  const formData = new FormData();
  for (const name in data) formData.append(name, data[name]);
  return formData;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export const getApiJson = <T = any>(url: string, token?: string) =>
  send<T>(url, { method: "GET", headers: JSON_HEADERS }, token);

export const postApiJson = <T = any>(
  url: string,
  data: ReqBodyType = {},
  token?: string,
) =>
  send<T>(
    url,
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(data) },
    token,
  );

export const postApiFormData = <T = any>(
  url: string,
  data: ReqDataBodyType = {},
  token?: string,
) => send<T>(url, { method: "POST", body: toFormData(data) }, token);
