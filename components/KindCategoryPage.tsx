import type { Metadata } from "next";
import { notFound } from "next/navigation";
import KindPage from "@/components/KindPage";
import { replaceCount } from "@/lib/public/category-copy";
import { KIND_HUBS } from "@/lib/public/hubs";
import { getKindCategory, listKindCards, listKindCategories } from "@/lib/public/queries";
import type { ActivityKind } from "@/lib/types";

type Props = {
  kind: ActivityKind;
  categorySlug: string;
  showDates?: boolean;
};

export async function generateKindCategoryStaticParams(kind: ActivityKind) {
  return (await listKindCategories(kind)).map((category) => ({ category: category.slug }));
}

function kindCategoryCopy(
  kind: ActivityKind,
  category: { name: string; title: string | null; description: string | null },
) {
  const hub = KIND_HUBS[kind];
  return {
    title: category.title?.trim() || `${category.name} i Aarhus`,
    description:
      category.description?.trim() ||
      `Find ${hub.label.toLowerCase()} inden for ${category.name.toLowerCase()} i Aarhus.`,
    emptyLabel: `Ingen ${hub.label.toLowerCase()} i ${category.name.toLowerCase()} endnu.`,
  };
}

export async function generateKindCategoryMetadata(
  kind: ActivityKind,
  slug: string,
): Promise<Metadata> {
  const category = await getKindCategory(kind, slug);
  if (!category) return { title: "Ikke fundet" };
  const copy = kindCategoryCopy(kind, category);
  const count = (await listKindCards(kind, slug)).length;
  return {
    title: replaceCount(category.seo_title?.trim() || copy.title, count),
    description: replaceCount(category.seo_description?.trim() || copy.description, count),
  };
}

export default async function KindCategoryPage({
  kind,
  categorySlug,
  showDates = true,
}: Props) {
  const category = await getKindCategory(kind, categorySlug);
  if (!category) notFound();

  const copy = kindCategoryCopy(kind, category);

  return (
    <KindPage
      kind={kind}
      categorySlug={category.slug}
      title={copy.title}
      description={copy.description}
      emptyLabel={copy.emptyLabel}
      body={category.body}
      showDates={showDates}
    />
  );
}
