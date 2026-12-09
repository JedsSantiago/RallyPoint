"use client";

import { useState } from "react";
import { validateGuest, type Guest } from "@/lib/guest";

type Props = { onSubmit(g: Guest): void; submitting: boolean };

const fields = [
  { key: "name", label: "Full name", type: "text", autoComplete: "name", inputMode: undefined },
  { key: "mobile", label: "Mobile number", type: "tel", autoComplete: "tel", inputMode: "tel" },
  { key: "email", label: "Email", type: "email", autoComplete: "email", inputMode: "email" },
] as const;

/** Guest details form (id="guest-form" so a submit button outside it can submit it). */
export default function GuestForm({ onSubmit, submitting }: Props) {
  const [values, setValues] = useState<Guest>({ name: "", mobile: "", email: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Guest, string>>>({});

  return (
    <form
      id="guest-form"
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const r = validateGuest(values);
        if (r.ok) onSubmit(r.guest);
        else setErrors(r.errors);
      }}
    >
      {fields.map((f) => (
        <div key={f.key}>
          <label htmlFor={f.key} className="mb-1 block text-sm font-medium">
            {f.label}
          </label>
          <input
            id={f.key}
            type={f.type}
            inputMode={f.inputMode}
            autoComplete={f.autoComplete}
            value={values[f.key]}
            disabled={submitting}
            aria-invalid={!!errors[f.key]}
            aria-describedby={errors[f.key] ? `${f.key}-error` : undefined}
            onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            className={`min-h-12 w-full rounded-xl border bg-paper px-4 outline-none focus:border-olive ${
              errors[f.key] ? "border-clay" : "border-line"
            }`}
          />
          {errors[f.key] && (
            <p id={`${f.key}-error`} className="mt-1 text-sm text-clay">
              {errors[f.key]}
            </p>
          )}
        </div>
      ))}
    </form>
  );
}
