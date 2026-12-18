import { tieneResultado } from '../calendario';

// jest.mock is hoisted above the import, so the real Supabase client never loads
jest.mock('../../../supabase', () => ({ supabase: {} }));

describe('tieneResultado', () => {
  it('is true when both scores are loaded', () => {
    expect(tieneResultado({ resultado_local: 2, resultado_visitante: 1 })).toBe(true);
  });

  it('treats a 0-0 draw as a result', () => {
    expect(tieneResultado({ resultado_local: 0, resultado_visitante: 0 })).toBe(true);
  });

  it('is false when either score is missing', () => {
    expect(tieneResultado({ resultado_local: null, resultado_visitante: 1 })).toBe(false);
    expect(tieneResultado({ resultado_local: 3, resultado_visitante: null })).toBe(false);
    expect(tieneResultado({ resultado_local: null, resultado_visitante: null })).toBe(false);
  });
});
