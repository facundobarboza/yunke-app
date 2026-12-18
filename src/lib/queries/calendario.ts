import { supabase } from '../../supabase';

export type CalendarioPartido = {
  id: string;
  fecha: string;
  rival: string;
  es_local: boolean;
  competicion: string | null;
  resultado_local: number | null;
  resultado_visitante: number | null;
  penales_local: number | null;
  penales_visitante: number | null;
  jugado: boolean;
  escudo_url: string | null;
  ubicacion: string | null;
  categoria_id: number | null;
  categoria_nombre: string | null;
};

export type Calendario = {
  /** Upcoming matches, soonest first */
  proximos: CalendarioPartido[];
  /** Past matches, most recent first */
  resultados: CalendarioPartido[];
};

// Shared by the native and web calendars. Errors resolve to empty lists,
// matching the previous screen behavior.
export async function getCalendario(): Promise<Calendario> {
  const ahora = new Date().toISOString();

  const [categoriasRes, proximosRes, resultadosRes] = await Promise.all([
    supabase.from('categorias').select('id, nombre'),
    supabase.from('partidos').select('*').gte('fecha', ahora).order('fecha', { ascending: true }),
    supabase.from('partidos').select('*').lt('fecha', ahora).order('fecha', { ascending: false }),
  ]);

  const nombrePorCategoria = new Map<number, string>((categoriasRes.data ?? []).map((c) => [c.id, c.nombre]));
  const conCategoria = (partidos: Omit<CalendarioPartido, 'categoria_nombre'>[]): CalendarioPartido[] =>
    partidos.map((p) => ({
      ...p,
      categoria_nombre: p.categoria_id ? nombrePorCategoria.get(p.categoria_id) ?? null : null,
    }));

  return {
    proximos: conCategoria(proximosRes.data ?? []),
    resultados: conCategoria(resultadosRes.data ?? []),
  };
}

// A past match shows its score only when both sides were loaded; otherwise the
// calendars show "Sin resultado". Shared so native and web follow one rule.
export const tieneResultado = (p: Pick<CalendarioPartido, 'resultado_local' | 'resultado_visitante'>) =>
  p.resultado_local != null && p.resultado_visitante != null;
