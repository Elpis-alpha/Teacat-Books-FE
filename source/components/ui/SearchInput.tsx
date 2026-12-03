"use client";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { forwardRef } from "react";
import { IconButton } from "./IconButton";
import { Input, type InputProps } from "./Input";

export type SearchInputProps = Omit<InputProps, "type" | "leftAdornment" | "rightAdornment"> & {
  /** Shows a clear button when there is a value. */
  onClear?: () => void;
  /** Keyboard hint shown on the right when empty, e.g. "/" or "⌘K". */
  shortcut?: string;
};

/**
 * Search box with a magnifier and a clear button.
 *
 *   <SearchInput aria-label="Search books" value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} />
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput({ onClear, shortcut, value, ...props }, ref) {
    const hasValue = value !== undefined && value !== null && String(value).length > 0;
    return (
      <Input
        ref={ref}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        {...props}
        value={value}
        className={`[&::-webkit-search-cancel-button]:appearance-none ${props.className ?? ""}`}
        leftAdornment={<MagnifyingGlassIcon />}
        rightAdornment={
          hasValue && onClear ? (
            <IconButton
              size="sm"
              label="Clear search"
              icon={<XIcon />}
              onClick={onClear}
              tooltip={false}
            />
          ) : shortcut ? (
            <kbd className="pointer-events-none mr-1.5 hidden rounded-[6px] border border-line bg-paper px-1.5 py-0.5 font-sans text-xs text-ink-3 md:inline-block">
              {shortcut}
            </kbd>
          ) : undefined
        }
      />
    );
  },
);

export default SearchInput;
