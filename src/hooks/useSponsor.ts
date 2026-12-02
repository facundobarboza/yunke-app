import { useQuery } from '@tanstack/react-query';
import { getSponsor, getSponsorGallery } from '../lib/queries/sponsors';

export function useSponsor(id: string | undefined) {
  return useQuery({
    queryKey: ['sponsors', id],
    queryFn: () => getSponsor(id as string),
    enabled: !!id,
  });
}

export function useSponsorGallery(id: string | undefined) {
  return useQuery({
    queryKey: ['sponsors', id, 'galeria'],
    queryFn: () => getSponsorGallery(id as string),
    enabled: !!id,
  });
}
