import Link from "next/link";
import { createFromPrompt, createFromUrl, importActivities } from "@/app/spisebordet/actions";
import ActivityTable from "@/components/admin/ActivityTable";
import CreateMenu from "@/components/admin/CreateMenu";
import PageHeader from "@/components/admin/PageHeader";
import { ACTIVITY_JSON_EXAMPLE } from "@/lib/admin/activity-json";
import { listActivities, listVenues } from "@/lib/admin/queries";

const VIEWS = [
  { status: "published", label: "Udgivet", href: "/spisebordet/activities" },
  { status: "draft", label: "Kladder", href: "/spisebordet/activities?status=draft" },
  { status: "expired", label: "Udløbet", href: "/spisebordet/activities?status=expired" },
] as const;

export const maxDuration = 300;

export default async function AdminActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    scan?: string | string[];
    created?: string | string[];
    status?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const scanValue = Array.isArray(params.scan) ? params.scan[0] : params.scan;
  const createdValue = Array.isArray(params.created) ? params.created[0] : params.created;
  const statusValue = Array.isArray(params.status) ? params.status[0] : params.status;
  const view =
    statusValue === "draft" || statusValue === "expired" ? statusValue : "published";
  const scanCount = Number(scanValue);
  const createdCount = Number(createdValue);
  const [activities, venues] = await Promise.all([listActivities(view), listVenues()]);

  return (
    <main>
      <PageHeader
        title="Aktiviteter"
        action={
          <CreateMenu
            label="Ny aktivitet"
            manualHref="/spisebordet/activities/new"
            action={createFromUrl}
            submitLabel="Opret kladde"
            extraPrompt
            promptAction={createFromPrompt}
            venues={venues}
            jsonExample={ACTIVITY_JSON_EXAMPLE}
            jsonImportMany={importActivities}
            jsonRedirectTo="/spisebordet/activities"
            jsonDescription="Kopiér skabelonen til en LLM og bed den udfylde JSON. Indsæt ét objekt eller et array — posterne oprettes, så du kan gennemgå dem. Flere forestillinger = flere objekter i dates. Felter der starter med _ ignoreres."
          />
        }
      />
      <nav className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" aria-label="Status">
        {VIEWS.map((item, index) => {
          const selected = view === item.status;
          return (
            <span key={item.status} className="flex items-center gap-3">
              {index > 0 ? <span aria-hidden>·</span> : null}
              {selected ? (
                <span aria-current="page" className="font-medium">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="underline">
                  {item.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>
      {view === "draft" && Number.isFinite(createdCount) && createdCount > 0 ? (
        <p className="mb-6 rounded-2xl bg-white px-5 py-4">
          Oprettede {createdCount} {createdCount === 1 ? "kladde" : "kladder"} fra linket. Tilføj
          billede og gennemgå teksten før du udgiver.
        </p>
      ) : null}
      {view === "draft" && Number.isFinite(scanCount) && scanCount > 0 ? (
        <p className="mb-6 rounded-2xl bg-white px-5 py-4">
          Oprettede {scanCount} {scanCount === 1 ? "kladde" : "kladder"} fra kalender-tjekket. Tilføj
          billede og gennemgå teksten før du udgiver.
        </p>
      ) : null}
      {activities.length === 0 ? (
        <p>
          {view === "draft"
            ? "Ingen kladder."
            : view === "expired"
              ? "Ingen udløbne aktiviteter."
              : "Ingen udgivne aktiviteter."}
        </p>
      ) : (
        <ActivityTable activities={activities} view={view} />
      )}
    </main>
  );
}
