import { notFound } from "next/navigation";
import { deleteArea } from "@/app/spisebordet/actions";
import AreaForm from "@/components/admin/AreaForm";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import { getArea } from "@/lib/admin/queries";

export default async function EditAreaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const area = await getArea(id);
  if (!area) notFound();

  return (
    <main>
      <PageHeader
        title={area.name}
        action={<DeleteButton action={deleteArea} id={area.id} />}
      />
      <AreaForm area={area} />
    </main>
  );
}
