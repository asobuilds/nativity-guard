import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/apiClient'
import type { CommunityAlert } from '@/types/community'

interface PublicAlertRecord {
  id: string
  title: string
  description: string
  severity: string
  location: string
  createdAt: string
}

interface PublicAlertsResponse {
  alerts: PublicAlertRecord[]
}

/** Public feed contains only active advisories confirmed by an authorised reviewer. */
export function usePublicCommunityAlerts() {
  return useQuery({
    queryKey: ['public-community-alerts'],
    queryFn: async (): Promise<CommunityAlert[]> => {
      const response = await api.get<PublicAlertsResponse>('/public/alerts')
      return (response.alerts ?? []).map((alert) => ({
        id: alert.id,
        title: alert.title,
        description: alert.description,
        severity:
          alert.severity === 'critical' || alert.severity === 'high'
            ? 'urgent'
            : alert.severity === 'medium'
              ? 'caution'
              : 'info',
        location: alert.location,
        createdAt: alert.createdAt,
        confirmations: 1,
      }))
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  })
}
