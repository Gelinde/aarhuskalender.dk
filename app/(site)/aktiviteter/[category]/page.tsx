import type { Metadata } from "next";
import KindCategoryPage, {
  generateKindCategoryMetadata,
  generateKindCategoryStaticParams,
} from "@/components/KindCategoryPage";

type Props = {
  params: Promise<{ category: string }>;
};

export async function generateStaticParams() {
  return generateKindCategoryStaticParams("activity");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return generateKindCategoryMetadata("activity", category);
}

export default async function AktiviteterCategoryPage({ params }: Props) {
  const { category } = await params;
  return <KindCategoryPage kind="activity" categorySlug={category} />;
}
