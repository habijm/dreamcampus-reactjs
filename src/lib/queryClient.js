import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 menit
      gcTime: 10 * 60 * 1000,   // 10 menit
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

export function invalidateCampusAndMajorQueries() {
  queryClient.invalidateQueries({ queryKey: ['campuses'] })
  queryClient.invalidateQueries({ queryKey: ['featured-campuses'] })
  queryClient.invalidateQueries({ queryKey: ['campus'] })
  queryClient.invalidateQueries({ queryKey: ['majors'] })
  queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
}
