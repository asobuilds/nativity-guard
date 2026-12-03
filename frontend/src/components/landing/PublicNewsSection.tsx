import { ExternalLink, Newspaper } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { usePublicNews } from '@/hooks/usePublicNews'
import { relativeTime } from '@/lib/format'

function safeArticleUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

function articleAge(value: string): { label: string; isOld: boolean } {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return { label: 'Publication date unavailable', isOld: true }
  return {
    label: relativeTime(value),
    isOld: Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000,
  }
}

export function PublicNewsSection() {
  const query = usePublicNews()
  const articles = (query.data ?? []).filter((article) => safeArticleUrl(article.url) !== null)

  return (
    <section id="public-news" className="border-t border-border py-14">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-hi px-3 py-1 text-[11px] font-medium text-ink-muted ring-1 ring-border-hi">
          <Newspaper className="size-3.5 text-signal" aria-hidden />
          Public news
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Latest Nigerian news</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Headlines from publisher feeds. Open the original source to read the full report.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Recent coverage"
          subtitle={query.dataUpdatedAt ? `Feed checked ${relativeTime(new Date(query.dataUpdatedAt).toISOString())}` : 'Publisher feed'}
          actions={<Button variant="secondary" size="sm" onClick={() => void query.refetch()} disabled={query.isFetching}>Refresh</Button>}
        />
        <CardBody>
          {query.isLoading ? (
            <div className="space-y-3" role="status" aria-label="Loading public news">
              {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-20 w-full" />)}
            </div>
          ) : query.isError ? (
            <ErrorState title="News is temporarily unavailable" description="The public publisher feed could not be reached. Try again shortly." onRetry={() => void query.refetch()} />
          ) : articles.length === 0 ? (
            <EmptyState icon={<Newspaper className="size-5" aria-hidden />} title="No publisher articles available" description="There are no current articles in the public feed. Please check again later." />
          ) : (
            <ul className="divide-y divide-border">
              {articles.slice(0, 20).map((article) => {
                const age = articleAge(article.publishedAt)
                const url = safeArticleUrl(article.url)
                if (!url) return null
                return (
                  <li key={article.id} className="py-4 first:pt-0 last:pb-0">
                    <a href={url} target="_blank" rel="noopener noreferrer" className="group flex items-start justify-between gap-4 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal">
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2 text-[11px] text-ink-faint">
                          <span className="font-semibold uppercase tracking-wide text-signal">{article.category || 'General'}</span>
                          <span>{article.sourceName || 'Publisher'}</span>
                          <span>·</span>
                          <time dateTime={article.publishedAt}>{age.label}</time>
                          {age.isOld ? <span className="rounded-full bg-surface-hi px-2 py-0.5 text-ink-muted">Older coverage</span> : null}
                        </span>
                        <span className="mt-1.5 block text-sm font-semibold text-ink group-hover:text-signal">{article.title}</span>
                        {article.description ? <span className="mt-1 block text-xs leading-relaxed text-ink-muted line-clamp-2">{article.description}</span> : null}
                      </span>
                      <ExternalLink className="mt-1 size-4 shrink-0 text-ink-faint" aria-hidden />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </CardBody>
      </Card>
    </section>
  )
}
