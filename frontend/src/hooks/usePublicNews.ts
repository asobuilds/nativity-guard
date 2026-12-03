import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/apiClient'

export interface PublicNewsArticle {
  id: string
  title: string
  description: string
  url: string
  sourceName: string
  category: string
  publishedAt: string
}

interface PublicNewsResponse {
  articles: PublicNewsArticle[]
}

/** Public publisher feed; does not depend on a signed-in user's subscriptions. */
export function usePublicNews() {
  return useQuery({
    queryKey: ['public-local-news'],
    queryFn: async () => {
      const response = await api.get<PublicNewsResponse>('/news/local')
      return response.articles ?? []
    },
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  })
}
