import { useQuery } from '@tanstack/react-query'
import {
  getCampuses,
  getFeaturedCampuses,
  getCampusById,
  getMajors,
} from '@/lib/services'

export function useCampusesQuery(params = {}, options = {}) {
  return useQuery({
    queryKey: ['campuses', params],
    queryFn: async () => {
      const res = await getCampuses(params)
      if (res.error) throw res.error
      return { data: res.data || [], count: res.count ?? (res.data || []).length }
    },
    ...options,
  })
}

export function useFeaturedCampusesQuery(options = {}) {
  return useQuery({
    queryKey: ['featured-campuses'],
    queryFn: async () => {
      const { data, error } = await getFeaturedCampuses()
      if (error) throw error
      return data || []
    },
    ...options,
  })
}

export function useCampusDetailQuery(id, options = {}) {
  return useQuery({
    queryKey: ['campus', id],
    queryFn: async () => {
      const { data, error } = await getCampusById(id)
      if (error) throw error
      return data
    },
    enabled: Boolean(id),
    ...options,
  })
}

export function useMajorsQuery(campusId = null, params = {}, options = {}) {
  return useQuery({
    queryKey: ['majors', campusId, params],
    queryFn: async () => {
      const res = await getMajors(campusId, params)
      if (res.error) throw res.error
      return { data: res.data || [], count: res.count ?? (res.data || []).length }
    },
    ...options,
  })
}
