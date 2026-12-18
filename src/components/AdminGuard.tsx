// =============================================================================
// AdminGuard — Wrapper for admin screens that redirects if no permission
// =============================================================================
// Usage: wrap the screen export with AdminGuard(permission, router)
// =============================================================================

import { type ReactNode } from 'react';
import { MobileOnly } from './MobileOnly';
import { RequirePermission } from './RequirePermission';

interface AdminGuardProps {
  permission: string;
  children: ReactNode;
}

export function AdminGuard({ permission, children }: AdminGuardProps) {
  // Admin tools are mobile-only for now: web shows a notice instead
  return (
    <MobileOnly>
      <RequirePermission permission={permission}>{children}</RequirePermission>
    </MobileOnly>
  );
}
