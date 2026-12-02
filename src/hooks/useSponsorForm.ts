import { useQuery } from '@tanstack/react-query';
import { getSponsorForm } from '../lib/queries/sponsors';

// gcTime 0: the form copies the record into local state once on mount, so it
// must never start from a cached (possibly stale) copy.
export function useSponsorForm(id: string | undefined) {
  return useQuery({
    queryKey: ['sponsors', id, 'form'],
    queryFn: () => getSponsorForm(id as string),
    enabled: !!id,
    gcTime: 0,
  });
}
