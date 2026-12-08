import type { ReactNode } from "react";

const colClass = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
} as const;

export type SeoColumn = {
  title: string;
  text: ReactNode;
};

export default function SeoText({
  title,
  columns,
}: {
  title?: string;
  columns: SeoColumn[];
}) {
  const cols = Math.min(columns.length, 3) as 1 | 2 | 3;

  return (
    <section className="rounded-t-4xl bg-[#eb4e28] px-8 pt-16 pb-20 text-white sm:px-12 sm:pt-20 lg:rounded-t-[4rem] lg:px-16 lg:pt-24 lg:pb-28">
      {title ? <h2 className="text-white">{title}</h2> : null}
      <div className={`grid gap-12 lg:gap-16 ${colClass[cols]} ${title ? "mt-10" : ""}`}>
        {columns.map((column, index) => (
          <div key={column.title || index}>
            {column.title ? <h2 className="text-white">{column.title}</h2> : null}
            <div className={column.title ? "mt-4 space-y-4" : "space-y-4"}>
              {typeof column.text === "string" ? <p>{column.text}</p> : column.text}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
