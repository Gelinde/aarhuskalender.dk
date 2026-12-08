"use client";

export default function DeleteButton({
  action,
  id,
  extra,
  label = "Slet",
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  extra?: Record<string, string>;
  label?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("Er du sikker?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      {extra &&
        Object.entries(extra).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      <button type="submit" className="text-sm underline">
        {label}
      </button>
    </form>
  );
}
