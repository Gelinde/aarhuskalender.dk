import Link from "next/link";
import { deleteArea } from "@/app/spisebordet/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import { listAreas } from "@/lib/admin/queries";

export default async function AdminAreasPage() {
  const areas = await listAreas();

  return (
    <main>
      <PageHeader title="Områder" action={{ href: "/spisebordet/areas/new", label: "Nyt område" }} />
      {areas.length === 0 ? (
        <p>Ingen områder endnu.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10">
                <th className="px-5 py-3 font-medium">Navn</th>
                <th className="px-5 py-3 font-medium">Slug</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {areas.map((area) => (
                <tr key={area.id} className="border-b border-black/5 last:border-0">
                  <td className="px-5 py-3">
                    <Link href={`/spisebordet/areas/${area.id}`} className="underline">
                      {area.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{area.slug}</td>
                  <td className="px-5 py-3 text-right">
                    <DeleteButton action={deleteArea} id={area.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
