import { getToken } from "@/source/api/misc";
import { NETWORK_ERROR, type ApiFailure } from "@/source/api";

export type UploadResult<T> = (T & { error?: undefined; errorMessage?: undefined }) | (Partial<T> & ApiFailure);

export type UploadOptions = {
  /** 0..1, fired as bytes leave the browser. */
  onProgress?: (fraction: number) => void;
  /** Fired once every byte has been sent (the server may still be working). */
  onSent?: () => void;
  signal?: AbortSignal;
};

/**
 * POST multipart form data with real upload progress (`XMLHttpRequest`).
 * Same contract as `postApiFormData`: it never throws, failures come back as
 * `{ error, errorMessage }`, the bearer token is added from the cookie.
 */
export function uploadWithProgress<T = Record<string, unknown>>(
  url: string,
  fields: Record<string, string | Blob>,
  { onProgress, onSent, signal }: UploadOptions = {},
): Promise<UploadResult<T>> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    for (const key in fields) body.append(key, fields[key]);

    xhr.open("POST", url);
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress?.(Math.min(1, e.loaded / e.total));
    };
    xhr.upload.onload = () => {
      onProgress?.(1);
      onSent?.();
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (parsed && typeof parsed === "object") return resolve(parsed as UploadResult<T>);
      } catch {
        /* fall through */
      }
      resolve({ ...NETWORK_ERROR } as UploadResult<T>);
    };
    xhr.onerror = () => resolve({ ...NETWORK_ERROR } as UploadResult<T>);
    xhr.ontimeout = xhr.onerror;
    xhr.onabort = () =>
      resolve({ error: "aborted", errorMessage: "The upload was cancelled." } as UploadResult<T>);
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    xhr.send(body);
  });
}
