"use client";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { forwardRef, useState } from "react";
import { IconButton } from "./IconButton";
import { Input, type InputProps } from "./Input";

export type PasswordInputProps = Omit<InputProps, "type" | "rightAdornment">;

/**
 * Password field with a show/hide toggle.
 *
 *   <Field label="Password"><PasswordInput autoComplete="current-password" … /></Field>
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <Input
        ref={ref}
        {...props}
        type={visible ? "text" : "password"}
        autoCapitalize="off"
        spellCheck={false}
        rightAdornment={
          <IconButton
            size="sm"
            label={visible ? "Hide password" : "Show password"}
            icon={visible ? <EyeSlashIcon /> : <EyeIcon />}
            onClick={() => setVisible((v) => !v)}
            disabled={props.disabled}
            tooltip={false}
          />
        }
      />
    );
  },
);

export default PasswordInput;
