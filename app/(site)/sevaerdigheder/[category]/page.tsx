import type { Metadata } from "next";
import KindCategoryPage, {
  generateKindCategoryMetadata,
  generateKindCategoryStaticParams,
} from "@/components/KindCategoryPage";

type Props = {
  params: Promise<{ category: string }>;
};

export async function generateStaticParams() {
  return generateKindCategoryStaticParams("sight");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return generateKindCategoryMetadata("sight", category);
}

export default async function SevaerdighederCategoryPage({ params }: Props) {
  const { category } = await params;
  return <KindCategoryPage kind="sight" categorySlug={category} showDates={false} />;
}
