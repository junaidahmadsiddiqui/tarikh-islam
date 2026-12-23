import { Link } from "@tanstack/react-router";
import { Sparkles, Mail } from "lucide-react";

const COLS: { title: string; links: { label: string; to?: string }[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Timeline", to: "/timeline" },
      { label: "Prophet ﷺ", to: "/prophet" },
      { label: "Khulafa", to: "/khulafa" },
      { label: "Empires", to: "/empires" },
      { label: "Palestine", to: "/palestine" },
      { label: "Heroes", to: "/heroes" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Quiz", to: "/quiz" },
      { label: "Videos", to: "/videos" },
      { label: "Library", to: "/library" },
      { label: "AI Assistant", to: "/assistant" },
      { label: "Daily History (Coming soon)" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "About Islam", to: "/about" },
      { label: "Scholars", to: "/scholars" },
      { label: "Contact", to: "/contact" },
      { label: "Editor dashboard", to: "/dashboard" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
      { label: "Donate (Future)" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-gradient shadow-gold">
                <Sparkles className="h-5 w-5 text-gold" />
              </div>
              <span className="font-display text-lg font-bold">
                Tarikh<span className="text-gradient-gold">-ul-Islam</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm text-muted-foreground leading-relaxed">
              An interactive, source-referenced platform for learning the complete history of Islam
              — from Arabia before the Prophet Muhammad ﷺ to the modern era.
            </p>
            <p className="mt-6 flex max-w-sm items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm text-muted-foreground">
              <Mail aria-hidden="true" className="h-4 w-4" />
              Newsletter coming soon
            </p>
          </div>

          {COLS.map((col) => (
            <div key={col.title}>
              <h4 className="font-display text-sm font-bold uppercase tracking-widest text-foreground">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link
                        to={l.to}
                        className="text-sm text-muted-foreground hover:text-gold transition-colors"
                      >
                        {l.label}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">{l.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col-reverse items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getUTCFullYear()} Tarikh-ul-Islam. Built for the ummah, with references.
          </p>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com/junaidahmadsiddiqui/tarikh-islam"
              className="text-sm text-muted-foreground hover:text-gold"
            >
              Source code
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
