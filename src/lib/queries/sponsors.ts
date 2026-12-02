import { supabase } from '../../supabase';

export type Sponsor = {
  id: string;
  nombre: string;
  logo_url: string | null;
  portada_url: string | null;
  descripcion: string | null;
  horarios: string | null;
  direccion: string | null;
  telefono: string | null;
  telefono_whatsapp: boolean | null;
  telefono_llamada: boolean | null;
  web_url: string | null;
  instagram: string | null;
  facebook: string | null;
};

export type SponsorGalleryImage = {
  id: string;
  url: string;
  caption: string | null;
};

// Errors (including "no rows" from .single()) resolve to null so the screen
// shows its not-found state immediately.
export async function getSponsor(id: string): Promise<Sponsor | null> {
  const { data } = await supabase
    .from('sponsors')
    .select('*')
    .eq('id', id)
    .single();

  return data ?? null;
}

// Errors resolve to an empty gallery, matching the previous screen behavior.
export async function getSponsorGallery(id: string): Promise<SponsorGalleryImage[]> {
  const { data } = await supabase
    .from('sponsor_images')
    .select('id, url, caption')
    .eq('sponsor_id', id)
    .order('orden', { ascending: true });

  return data ?? [];
}

export type SponsorForm = {
  sponsor: Sponsor | null;
  gallery: SponsorGalleryImage[];
};

// Loads the sponsor and its gallery sequentially, like the admin form did
// before the migration. A missing sponsor still returns its gallery.
export async function getSponsorForm(id: string): Promise<SponsorForm> {
  const sponsor = await getSponsor(id);
  const gallery = await getSponsorGallery(id);
  return { sponsor, gallery };
}
