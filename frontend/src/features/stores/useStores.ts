import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/queryKeys'
import { listStores } from './api'

export function useStores(enabled = true) {
  return useQuery({
    queryKey: queryKeys.stores.all,
    queryFn: async ({ signal }) => (await listStores(signal)).data,
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}
