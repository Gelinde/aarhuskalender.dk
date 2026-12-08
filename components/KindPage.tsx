import type { ReactNode } from "react";
import ActivityMapSection from "@/components/ActivityMapSection";
import KindBrowse from "@/components/KindBrowse";
import PageTitle from "@/components/PageTitle";
import SeoText, { type SeoColumn } from "@/components/SeoText";
import { parseSeoSections, replaceCount } from "@/lib/public/category-copy";
import { listKindCards, listKindCategories } from "@/lib/public/queries";
import type { ActivityKind } from "@/lib/types";

export default async function KindPage({
  kind,
  title,
  description,
  emptyLabel,
  categorySlug,
  body,
  showDates = true,
  showMap = false,
  showKinds = false,
  seo,
  children,
}: {
  kind?: ActivityKind;
  title: string;
  description: string;
  emptyLabel: string;
  categorySlug?: string;
  body?: string | null;
  showDates?: boolean;
  showMap?: boolean;
  showKinds?: boolean;
  seo?: SeoColumn[];
  children?: ReactNode;
}) {
  const [activities, categories] = await Promise.all([
    listKindCards(kind),
    listKindCategories(kind),
  ]);
  const count = categorySlug
    ? activities.filter((activity) => activity.categorySlugs.includes(categorySlug)).length
    : activities.length;
  const seoColumns = (seo && seo.length > 0 ? seo : parseSeoSections(body)).map((column) => ({
    title: replaceCount(column.title, count),
    text: typeof column.text === "string" ? replaceCount(column.text, count) : column.text,
  }));

  return (
    <main>
      <div className="container section-space">
        <PageTitle title={replaceCount(title, count)} description={replaceCount(description, count)} />
        <KindBrowse
          activities={activities}
          categories={categories}
          activeSlug={categorySlug ?? null}
          emptyLabel={emptyLabel}
          showDates={showDates}
          showKinds={showKinds}
        />
        {children ? <div className="mt-section">{children}</div> : null}
      </div>
      {seoColumns.length > 0 ? <SeoText columns={seoColumns} /> : null}
      {showMap ? <ActivityMapSection activities={activities} /> : null}
    </main>
  );
}
