// Permanently deletes the signed-in user's account (App Store 5.1.1(v),
// Google Play account deletion policy).
//
// Order matters: the avatar goes first because the storage file is not tied to
// the database and would be orphaned otherwise. If it fails, the account is
// left untouched so the user can retry. The `delete_own_account` RPC removes
// the auth user; `profiles` and `user_roles` rows cascade with it.
import { supabase } from '../../supabase';

export async function deleteOwnAccount(userId: string): Promise<void> {
  const { error: storageError } = await supabase.storage
    .from('avatars')
    .remove([`avatar-${userId}.jpg`]);
  if (storageError) throw storageError;

  const { error: rpcError } = await supabase.rpc('delete_own_account');
  if (rpcError) throw rpcError;

  // The user no longer exists on the server, so only clear the local session.
  await supabase.auth.signOut({ scope: 'local' });
}
