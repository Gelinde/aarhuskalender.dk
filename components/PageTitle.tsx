export default function PageTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto mb-16 max-w-3xl pt-section text-center">
      <h1>{title}</h1>
      {description ? <p className="mt-4">{description}</p> : null}
    </div>
  );
}
