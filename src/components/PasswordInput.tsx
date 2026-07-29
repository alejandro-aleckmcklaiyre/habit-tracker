"use client";

import { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react/dist/ssr";

type PasswordInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
};

/**
 * Password field with a show/hide toggle. Wraps a plain input so it still
 * works uncontrolled inside Server Action forms (name/required/etc. pass
 * straight through).
 */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={
          className ??
          "w-full rounded-lg border border-zinc-900/15 bg-transparent px-3 py-2 pr-10 text-sm outline-none placeholder:text-zinc-400 focus:border-accent dark:border-white/15"
        }
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 transition-colors hover:text-zinc-800 dark:hover:text-zinc-200"
      >
        {visible ? <EyeSlash size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
