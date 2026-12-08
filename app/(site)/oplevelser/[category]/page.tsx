import type { Metadata } from "next";
import KindCategoryPage, {
  generateKindCategoryMetadata,
  generateKindCategoryStaticParams,
} from "@/components/KindCategoryPage";

type Props = {
  params: Promise<{ category: string }>;
};

export async function generateStaticParams() {
  return generateKindCategoryStaticParams("experience");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return generateKindCategoryMetadata("experience", category);
}

export default async function OplevelserCategoryPage({ params }: Props) {
  const { category } = await params;
  return <KindCategoryPage kind="experience" categorySlug={category} />;
}
