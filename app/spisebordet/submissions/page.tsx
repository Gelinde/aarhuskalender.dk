import { updateSubmissionStatus } from "@/app/spisebordet/actions";
import PageHeader from "@/components/admin/PageHeader";
import { listSubmissions } from "@/lib/admin/queries";
import { SUBMISSION_STATUSES } from "@/lib/types";

export default async function AdminSubmissionsPage() {
  const submissions = await listSubmissions();

  return (
    <main>
      <PageHeader title="Forslag" />
      {submissions.length === 0 ? (
        <p>Ingen forslag endnu.</p>
      ) : (
        <ul className="flex flex-col gap-element">
          {submissions.map((submission) => (
            <li key={submission.id} className="rounded-2xl bg-white p-6">
              <p className="text-sm">{submission.email}</p>
              <p className="mt-2">{submission.message}</p>
              <form action={updateSubmissionStatus} className="mt-4 flex items-center gap-2">
                <input type="hidden" name="id" value={submission.id} />
                <select
                  name="status"
                  defaultValue={submission.status}
                  className="admin-input max-w-xs py-2 text-sm"
                >
                  {SUBMISSION_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn">
                  Gem
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
