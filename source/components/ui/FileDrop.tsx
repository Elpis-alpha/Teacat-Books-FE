"use client";
import { FileIcon, ImageIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/source/lib/cn";
import { useFieldControl } from "./Field";
import { IconButton } from "./IconButton";

export type FileDropProps = {
  value: File | null;
  onChange: (file: File | null) => void;
  /** Accept list, e.g. "image/jpeg,image/png,image/webp" or ".epub". Extensions are checked too. */
  accept?: string;
  /** Bytes. */
  maxSize?: number;
  /** Show an image preview (for covers and banners). */
  preview?: "image" | "file";
  /** Current image (URL) shown before a new file is chosen. */
  currentUrl?: string | null;
  /** Aspect ratio of the preview box, e.g. "2 / 3" for covers. */
  previewAspect?: string;
  /** Main line inside the zone. */
  title?: React.ReactNode;
  /** Second line, e.g. "JPEG, PNG or WebP, up to 10 MB". */
  description?: React.ReactNode;
  disabled?: boolean;
  /** External error (also set when the file is rejected here). */
  error?: string | null;
  /** Called with a readable reason when a file is rejected. */
  onReject?: (reason: string) => void;
  id?: string;
  className?: string;
};

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function accepts(file: File, accept?: string) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return accept
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .some((a) => {
      if (!a) return false;
      if (a.startsWith(".")) return name.endsWith(a);
      if (a.endsWith("/*")) return type.startsWith(a.slice(0, -1));
      if (a === type) return true;
      // Some systems report EPUBs as octet-stream; match on extension.
      if (a === "application/epub+zip") return name.endsWith(".epub");
      return false;
    });
}

/**
 * Drag-and-drop zone with click fallback, type and size checks, preview and remove.
 *
 *   <Field label="Cover image" error={coverError}>
 *     <FileDrop preview="image" previewAspect="2 / 3" accept="image/jpeg,image/png,image/webp"
 *       maxSize={10 * 1024 * 1024} value={cover} onChange={setCover} onReject={setCoverError} />
 *   </Field>
 */
export function FileDrop({
  value,
  onChange,
  accept,
  maxSize,
  preview = "file",
  currentUrl,
  previewAspect = "3 / 2",
  title = "Drop a file here or choose one",
  description,
  disabled,
  error,
  onReject,
  id,
  className,
}: FileDropProps) {
  const field = useFieldControl({ id, disabled, invalid: !!error });
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const descId = useId();

  useEffect(() => {
    if (!value || preview !== "image") {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value, preview]);

  const take = (file: File | undefined) => {
    if (!file) return;
    if (!accepts(file, accept)) {
      const reason = "That file type is not accepted.";
      setLocalError(reason);
      onReject?.(reason);
      return;
    }
    if (maxSize && file.size > maxSize) {
      const reason = `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(maxSize)}.`;
      setLocalError(reason);
      onReject?.(reason);
      return;
    }
    setLocalError(null);
    onChange(file);
  };

  const shownError = error ?? localError;
  const imageSrc = objectUrl ?? (preview === "image" && !value ? currentUrl : null);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) take(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "relative flex items-center gap-4 rounded-card border border-dashed border-line-strong bg-card p-4",
          "transition-[border-color,background-color] duration-(--dur-1) ease-out",
          dragging && "border-leaf bg-leaf-soft/40",
          shownError && "border-stamp",
          disabled && "opacity-55",
        )}
      >
        {preview === "image" && (
          <div
            className="relative w-20 shrink-0 overflow-hidden rounded-[6px] bg-paper-sunk sm:w-24"
            style={{ aspectRatio: previewAspect }}
          >
            {imageSrc ? (
              <img src={imageSrc} alt="" className="absolute inset-0 size-full object-cover" />
            ) : (
              <ImageIcon aria-hidden className="absolute inset-0 m-auto size-6 text-ink-3" />
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {value ? (
            <div className="flex items-center gap-2">
              {preview === "file" && <FileIcon aria-hidden className="size-5 shrink-0 text-ink-3" />}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{value.name}</p>
                <p className="text-xs text-ink-3">{formatBytes(value.size)}</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm font-semibold text-ink">{title}</p>
              {description && (
                <p id={descId} className="text-sm text-ink-3">
                  {description}
                </p>
              )}
            </>
          )}
          <button
            type="button"
            id={field.id}
            disabled={field.disabled}
            aria-describedby={[field["aria-describedby"], description ? descId : null].filter(Boolean).join(" ") || undefined}
            onClick={() => inputRef.current?.click()}
            className="mt-2 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-leaf underline decoration-leaf/35 underline-offset-4 hover:decoration-leaf disabled:cursor-not-allowed"
          >
            <UploadSimpleIcon aria-hidden className="size-4" />
            {value ? "Choose another file" : "Choose a file"}
          </button>
        </div>
        {value && (
          <IconButton
            size="sm"
            label="Remove file"
            icon={<XIcon />}
            onClick={() => {
              onChange(null);
              setLocalError(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            disabled={disabled}
          />
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {localError && !error && (
        <p role="alert" className="text-sm text-stamp">
          {localError}
        </p>
      )}
    </div>
  );
}

export default FileDrop;
