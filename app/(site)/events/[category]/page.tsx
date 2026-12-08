import type { Metadata } from "next";
import KindCategoryPage, {
  generateKindCategoryMetadata,
  generateKindCategoryStaticParams,
} from "@/components/KindCategoryPage";

type Props = {
  params: Promise<{ category: string }>;
};

export async function generateStaticParams() {
  return generateKindCategoryStaticParams("event");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return generateKindCategoryMetadata("event", category);
}

export default async function EventsCategoryPage({ params }: Props) {
  const { category } = await params;
  return <KindCategoryPage kind="event" categorySlug={category} />;
}
