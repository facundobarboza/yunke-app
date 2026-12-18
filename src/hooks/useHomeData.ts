import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '../lib/queries/home';

export function useHomeData() {
  return useQuery({
    queryKey: ['home'],
    queryFn: getHomeData,
  });
}
