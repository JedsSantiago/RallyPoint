"use client";

import { useState } from "react";
import { validateGuest, type Guest } from "@/lib/guest";
import type { Market } from "@/lib/market";

type Props = { country: Market["phone"]; onSubmit(g: Guest): void; submitting: boolean };

const fields = [
  { key: "name", label: "Full name", type: "text", autoComplete: "name", inputMode: undefined, placeholder: "", wide: true },
  { key: "mobile", label: "Mobile number", type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "09XX XXX XXXX", wide: false },
  { key: "email", label: "Email", type: "email", autoComplete: "email", inputMode: "email", placeholder: "you@example.com", wide: false },
] as const;

/** Guest details form (id="guest-form" so a submit button outside it can submit it). */
export default function GuestForm({ country, onSubmit, submitting }: Props) {
  const [values, setValues] = useState<Guest>({ name: "", mobile: "", email: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Guest, string>>>({});

  return (
    <form
      id="guest-form"
      noValidate
      className="mt-5 grid gap-y-[22px] lg:mt-8 lg:grid-cols-2 lg:gap-x-[19px] lg:gap-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const r = validateGuest(values, country);
        if (r.ok) onSubmit(r.guest);
        else setErrors(r.errors);
      }}
    >
      {fields.map((f) => (
        <div key={f.key} className={f.wide ? "lg:col-span-2" : ""}>
          <label htmlFor={f.key} className="mb-2 block text-[14px] font-semibold lg:text-[13px]">
            {f.label}
          </label>
          <input
            id={f.key}
            type={f.type}
            inputMode={f.inputMode}
            autoComplete={f.autoComplete}
            placeholder={f.key === "mobile" && country === "US" ? "(212) 555-0123" : f.placeholder}
            value={values[f.key]}
            disabled={submitting}
            aria-invalid={!!errors[f.key]}
            aria-describedby={errors[f.key] ? `${f.key}-error` : undefined}
            onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            className={`h-[51px] w-full rounded-[14px] border bg-paper px-[17px] text-[17px] outline-none placeholder:text-muted/70 focus:border-olive focus:ring-2 focus:ring-olive/20 lg:rounded-[12px] lg:px-4 lg:text-[16px] ${
              errors[f.key] ? "border-clay" : "border-muted/60"
            }`}
          />
          {errors[f.key] && (
            <p id={`${f.key}-error`} className="mt-1.5 text-sm text-clay">
              {errors[f.key]}
            </p>
          )}
        </div>
      ))}
    </form>
  );
}
