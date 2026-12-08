import Link from "next/link";

const explore = [
  { href: "/udforsk", label: "Udforsk" },
  { href: "/aktiviteter", label: "Aktiviteter" },
  { href: "/events", label: "Events" },
  { href: "/mad-og-drikke", label: "Mad & Drikke" },
  { href: "/oplevelser", label: "Oplevelser" },
  { href: "/sevaerdigheder", label: "Seværdigheder" },
];

export default function Footer() {
  return (
    <footer className="overflow-hidden bg-black text-white">
      <div className="container pt-20 pb-12">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-sm text-white/50">Udforsk Aarhus</p>
            <ul className="mt-4 flex flex-col gap-1">
              {explore.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-heading text-2xl font-bold tracking-wide text-white md:text-3xl"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm text-white/50">Kontakt</p>
            <a
              href="mailto:hej@aarhuskalender.dk"
              className="font-heading mt-4 underline inline-block text-2xl font-bold tracking-wide text-white md:text-3xl"
            >
              hej@aarhuskalender.dk
            </a>
          </div>

          <div>
            <p className="text-sm text-white/50">Send et forslag</p>
            <form className="mt-4 flex flex-col gap-3">
              <input
                type="email"
                name="email"
                required
                placeholder="Din e-mail"
                className="rounded-xl bg-white/10 px-4 py-3 text-base outline-none placeholder:text-white/40"
              />
              <textarea
                name="forslag"
                required
                rows={4}
                placeholder="Hvilken aktivitet mangler i kalenderen?"
                className="resize-none rounded-xl bg-white/10 px-4 py-3 text-base outline-none placeholder:text-white/40"
              />
              <button type="submit" className="btn self-start">
                Send forslag
              </button>
            </form>
          </div>
        </div>
      </div>

      <div aria-hidden className="w-full overflow-hidden">
        <img src="/footer_updated_logo.svg" alt="" className="h-auto w-full" />
      </div>
    </footer>
  );
}
