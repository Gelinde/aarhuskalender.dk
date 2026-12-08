import type { ReactNode } from "react";

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  step,
  autoComplete,
  children,
}: {
  label: string;
  name?: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  step?: string;
  autoComplete?: string;
  children?: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {required ? " *" : ""}
      </span>
      {children ?? (
        <input
          className="admin-input"
          name={name}
          type={type}
          defaultValue={defaultValue ?? ""}
          required={required}
          step={step}
          autoComplete={autoComplete}
        />
      )}
    </label>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 accent-black"
      />
      <span className="text-sm font-medium">{label}</span>
    </label>
  );
}

export function Select({
  label,
  name,
  defaultValue,
  required,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {required ? " *" : ""}
      </span>
      <select
        className="admin-input"
        name={name}
        defaultValue={defaultValue}
        required={required}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
