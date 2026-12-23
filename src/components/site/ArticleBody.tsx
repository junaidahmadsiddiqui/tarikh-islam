import type { Article } from "@/lib/articles";

export function ArticleBody({ article }: { article: Article }) {
  return (
    <article className="mx-auto max-w-3xl break-words [overflow-wrap:anywhere]">
      {article.cover && (
        <img
          src={article.cover}
          alt={article.alt}
          className="mb-9 max-h-[32rem] w-full rounded-2xl object-contain"
        />
      )}
      <div className="space-y-6 text-lg leading-8">
        {article.body.split(/\n\s*\n/).map((paragraph, i) => (
          <p key={i} dir="auto" className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>
      {article.notes && (
        <aside className="mt-8 rounded-r-xl border-l-4 border-gold bg-accent p-6">
          <h2 className="text-2xl font-bold">Historical context</h2>
          <p dir="auto" className="mt-2 whitespace-pre-line leading-7">
            {article.notes}
          </p>
        </aside>
      )}
      {article.references && (
        <section className="mt-10 border-t pt-6">
          <h2 className="text-2xl font-bold">Sources & references</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 text-muted-foreground">
            {article.references
              .split("\n")
              .filter((line) => line.trim())
              .map((line, i) => (
                <li key={i} dir="auto">
                  {line}
                </li>
              ))}
          </ol>
        </section>
      )}
    </article>
  );
}
