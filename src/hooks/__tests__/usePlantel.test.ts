import { resolvePlantelCategoria } from '../usePlantel';

// jest.mock is hoisted above the import, so the real Supabase client never loads
jest.mock('../../supabase', () => ({ supabase: {} }));

const categorias = [{ id: 1 }, { id: 4 }, { id: 7 }];

describe('resolvePlantelCategoria', () => {
  it('returns null when there are no categories', () => {
    expect(resolvePlantelCategoria([], '4')).toBeNull();
  });

  it('uses the requested category when it exists', () => {
    expect(resolvePlantelCategoria(categorias, '4')).toBe(4);
  });

  it('falls back to the first category when none is requested', () => {
    expect(resolvePlantelCategoria(categorias, undefined)).toBe(1);
  });

  it('falls back to the first category for an unknown or invalid id', () => {
    expect(resolvePlantelCategoria(categorias, '99')).toBe(1);
    expect(resolvePlantelCategoria(categorias, 'abc')).toBe(1);
  });
});
