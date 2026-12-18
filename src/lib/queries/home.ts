import { supabase } from '../../supabase';

export type HomePartido = {
  id: string;
  fecha: string;
  rival: string;
  es_local: boolean;
  competicion: string | null;
  ubicacion: string | null;
  categoria_id: number | null;
  escudo_url: string | null;
  categoria_nombre: string | null;
};

export type HomeSponsor = {
  id: string;
  nombre: string;
  logo_url: string | null;
  portada_url: string | null;
};

export type HomeCategoria = {
  id: number;
  nombre: string;
  foto_url: string | null;
  jugadores_count: number;
};

export type HomeData = {
  categorias: HomeCategoria[];
  proximosPartidos: HomePartido[];
  sponsors: HomeSponsor[];
};

// Everything the home screen shows, shared by the native and web homes.
// Errors resolve to empty lists, matching the previous screen behavior.
export async function getHomeData(): Promise<HomeData> {
  const [categoriasRes, partidosRes, sponsorsRes] = await Promise.all([
    supabase.from('categorias').select('id, nombre, foto_url'),
    supabase
      .from('partidos')
      .select('id, fecha, rival, es_local, competicion, escudo_url, categoria_id, ubicacion')
      .gte('fecha', new Date().toISOString())
      .order('fecha', { ascending: true })
      .limit(5),
    supabase
      .from('sponsors')
      .select('id, nombre, logo_url, portada_url')
      .eq('is_active', true)
      .order('orden', { ascending: true }),
  ]);

  const categoriasData = categoriasRes.data ?? [];
  const nombrePorCategoria = new Map<number, string>(categoriasData.map((c) => [c.id, c.nombre]));

  const categorias = await Promise.all(
    categoriasData.map(async (cat) => {
      const { count } = await supabase
        .from('jugadores')
        .select('*', { count: 'exact', head: true })
        .eq('categoria_id', cat.id)
        .eq('is_active', true);
      return { ...cat, jugadores_count: count ?? 0 };
    })
  );

  const proximosPartidos = (partidosRes.data ?? []).map((p) => ({
    ...p,
    categoria_nombre: p.categoria_id ? nombrePorCategoria.get(p.categoria_id) ?? null : null,
  }));

  return { categorias, proximosPartidos, sponsors: sponsorsRes.data ?? [] };
}
