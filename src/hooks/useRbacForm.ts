import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAllPermissions,
  getPermissionById,
  getRoleById,
  getRolePermissionIds,
  savePermission,
  saveRole,
} from '../lib/queries/roles';

// The admin forms copy this data into local state once, when they mount.
// gcTime 0 drops the cache when the screen closes, so every visit loads fresh
// data (as the screens did before) instead of initializing from a stale cache.
// retry false keeps the single error Alert as immediate as before.
const formQueryOptions = { gcTime: 0, retry: false } as const;

export function useAllPermissions() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: getAllPermissions,
    ...formQueryOptions,
  });
}

export function usePermissionById(id: string | undefined) {
  return useQuery({
    queryKey: ['permissions', id],
    queryFn: () => getPermissionById(id as string),
    enabled: !!id,
    ...formQueryOptions,
  });
}

export function useRoleById(id: string | undefined) {
  return useQuery({
    queryKey: ['roles', id],
    queryFn: () => getRoleById(id as string),
    enabled: !!id,
    ...formQueryOptions,
  });
}

export function useRolePermissionIds(id: string | undefined) {
  return useQuery({
    queryKey: ['roles', id, 'permissions'],
    queryFn: () => getRolePermissionIds(id as string),
    enabled: !!id,
    ...formQueryOptions,
  });
}

export function useSavePermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePermission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
  });
}

export function useSaveRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}
