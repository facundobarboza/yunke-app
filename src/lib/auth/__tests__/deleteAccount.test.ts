import { supabase } from '../../../supabase';
import { deleteOwnAccount } from '../deleteAccount';

const calls: string[] = [];
const remove = jest.fn();
const rpc = jest.fn();
const signOut = jest.fn();

// jest.mock is hoisted above the import, so the real Supabase client never loads
jest.mock('../../../supabase', () => ({
  supabase: {
    storage: { from: jest.fn() },
    rpc: jest.fn(),
    auth: { signOut: jest.fn() },
  },
}));

const mocked = supabase as unknown as {
  storage: { from: jest.Mock };
  rpc: jest.Mock;
  auth: { signOut: jest.Mock };
};

beforeEach(() => {
  calls.length = 0;
  remove.mockReset().mockImplementation(async () => {
    calls.push('remove');
    return { data: [], error: null };
  });
  rpc.mockReset().mockImplementation(async () => {
    calls.push('rpc');
    return { data: null, error: null };
  });
  signOut.mockReset().mockImplementation(async () => {
    calls.push('signOut');
    return { error: null };
  });
  mocked.storage.from.mockReset().mockReturnValue({ remove });
  mocked.rpc.mockImplementation(rpc);
  mocked.auth.signOut.mockImplementation(signOut);
});

describe('deleteOwnAccount', () => {
  it('removes the avatar, deletes the account, then clears the local session', async () => {
    await deleteOwnAccount('user-1');

    expect(mocked.storage.from).toHaveBeenCalledWith('avatars');
    expect(remove).toHaveBeenCalledWith(['avatar-user-1.jpg']);
    expect(rpc).toHaveBeenCalledWith('delete_own_account');
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(calls).toEqual(['remove', 'rpc', 'signOut']);
  });

  it('keeps the account when the avatar cannot be removed', async () => {
    const storageError = new Error('storage down');
    remove.mockResolvedValueOnce({ data: null, error: storageError });

    await expect(deleteOwnAccount('user-1')).rejects.toBe(storageError);
    expect(rpc).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('keeps the session when the account deletion fails', async () => {
    const rpcError = new Error('fk violation');
    rpc.mockResolvedValueOnce({ data: null, error: rpcError });

    await expect(deleteOwnAccount('user-1')).rejects.toBe(rpcError);
    expect(signOut).not.toHaveBeenCalled();
  });
});
