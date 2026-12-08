import { notFound } from "next/navigation";
import { deleteCategory } from "@/app/spisebordet/actions";
import CategoryForm from "@/components/admin/CategoryForm";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import { getCategory } from "@/lib/admin/queries";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const category = await getCategory(id);
  if (!category) notFound();

  return (
    <main>
      <PageHeader
        title={category.name}
        action={<DeleteButton action={deleteCategory} id={category.id} />}
      />
      <CategoryForm category={category} pages={category.pages} />
    </main>
  );
}
