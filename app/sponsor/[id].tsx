import { ImageGallery } from '@/components/ImageGallery';
import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../src/supabase';

type Sponsor = {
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

type GalleryImage = {
  id: string;
  url: string;
  caption: string | null;
};

export default function SponsorDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSponsor = useCallback(async () => {
    const { data } = await supabase
      .from('sponsors')
      .select('*')
      .eq('id', id)
      .single();

    if (data) setSponsor(data);
    setLoading(false);
  }, [id]);

  const fetchGallery = useCallback(async () => {
    const { data } = await supabase
      .from('sponsor_images')
      .select('id, url, caption')
      .eq('sponsor_id', id)
      .order('orden', { ascending: true });

    if (data) setGalleryImages(data);
  }, [id]);

  useEffect(() => {
    fetchSponsor();
    fetchGallery();
  }, [fetchSponsor, fetchGallery]);

  const openLink = (url: string) => {
    if (url) Linking.openURL(url);
  };

  // Strips everything except digits for wa.me (needs international format without symbols)
  const normalizePhone = (raw: string) => raw.replace(/\D/g, '');

  const openWhatsApp = (phone: string) => {
    openLink(`https://wa.me/${normalizePhone(phone)}`);
  };

  const openPhoneCall = (phone: string) => {
    openLink(`tel:${phone}`);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primaryLight} /></View>;
  }

  if (!sponsor) {
    return <View style={styles.center}><Text>No se encontró el sponsor.</Text></View>;
  }

  const hasCover = !!sponsor.portada_url;

  return (
    <>
      <Stack.Screen />
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        
        {/* COVER + LOGO */}
        <View style={styles.heroSection}>
          {hasCover ? (
            <Image source={{ uri: sponsor.portada_url! }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={[yunke.primary, yunke.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.coverGradient}
            />
          )}

          {/* Back button overlaid */}
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <View style={styles.backButtonBg}>
              <Ionicons name="chevron-back" size={24} color={yunke.white} />
            </View>
          </Pressable>

          {/* Logo overlapping */}
          <View style={styles.logoOuterContainer}>
            {sponsor.logo_url ? (
              <Image source={{ uri: sponsor.logo_url }} style={styles.logo} resizeMode="cover" />
            ) : (
              <View style={[styles.logo, styles.logoPlaceholder]}>
                <Text style={styles.logoPlaceholderText}>{sponsor.nombre.charAt(0)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* NOMBRE */}
        <View style={styles.nameSection}>
          <Text style={styles.name}>{sponsor.nombre}</Text>
        </View>

        {/* DESCRIPCIÓN */}
        {sponsor.descripcion && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sobre nosotros</Text>
            <Text style={styles.descriptionText}>{sponsor.descripcion}</Text>
          </View>
        )}

        {/* GALERÍA DE IMÁGENES */}
        <ImageGallery images={galleryImages} />

        {/* INFORMACIÓN DE CONTACTO */}
        <View style={styles.infoGroup}>
          {sponsor.direccion && (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color={yunke.red} />
              <Text style={styles.infoText}>{sponsor.direccion}</Text>
            </View>
          )}
          {sponsor.horarios && (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={20} color={yunke.red} />
              <Text style={styles.infoText}>{sponsor.horarios}</Text>
            </View>
          )}
          {sponsor.telefono && (
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={20} color={yunke.red} />
              <Text style={styles.infoText}>{sponsor.telefono}</Text>
              <View style={styles.phoneActions}>
                {sponsor.telefono_whatsapp !== false && (
                  <Pressable
                    style={[styles.phoneActionButton, styles.whatsappButton]}
                    onPress={() => openWhatsApp(sponsor.telefono!)}
                    accessibilityLabel="Abrir WhatsApp"
                  >
                    <Ionicons name="logo-whatsapp" size={18} color={yunke.white} />
                  </Pressable>
                )}
                {sponsor.telefono_llamada !== false && (
                  <Pressable
                    style={[styles.phoneActionButton, styles.callButton]}
                    onPress={() => openPhoneCall(sponsor.telefono!)}
                    accessibilityLabel="Llamar"
                  >
                    <Ionicons name="call" size={18} color={yunke.white} />
                  </Pressable>
                )}
              </View>
            </View>
          )}
        </View>

        {/* REDES Y WEB */}
        <View style={styles.infoGroup}>
          {sponsor.instagram && (
            <Pressable style={styles.infoRow} onPress={() => openLink(sponsor.instagram!)}>
              <Ionicons name="logo-instagram" size={20} color={colors.primaryLight} />
              <Text style={[styles.infoText, styles.linkText]}>Instagram</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} style={{ marginLeft: 'auto' }} />
            </Pressable>
          )}
          {sponsor.facebook && (
            <Pressable style={styles.infoRow} onPress={() => openLink(sponsor.facebook!)}>
              <Ionicons name="logo-facebook" size={20} color={colors.primaryLight} />
              <Text style={[styles.infoText, styles.linkText]}>Facebook</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} style={{ marginLeft: 'auto' }} />
            </Pressable>
          )}
          {sponsor.web_url && (
            <Pressable style={styles.infoRow} onPress={() => openLink(sponsor.web_url!)}>
              <Ionicons name="globe-outline" size={20} color={colors.primaryLight} />
              <Text style={[styles.infoText, styles.linkText]}>Sitio Web Oficial</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} style={{ marginLeft: 'auto' }} />
            </Pressable>
          )}
        </View>

      </ScrollView>
    </>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.surface },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.surface },

  // HERO: Cover + Logo
  heroSection: {
    height: 260,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverGradient: {
    width: '100%',
    height: '100%',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backButton: {
    position: 'absolute',
    top: 56,
    left: 16,
    zIndex: 10,
  },
  backButtonBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoOuterContainer: {
    position: 'absolute',
    bottom: -50,
    alignSelf: 'center',
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: theme.card,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 16,
  },
  logoPlaceholder: {
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoPlaceholderText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: theme.textSecondary,
  },

  // Name
  nameSection: {
    marginTop: 66,
    alignItems: 'center',
    marginBottom: 24,
  },
  name: {
    fontSize: 28,
    fontFamily: 'Montserrat_900Black',
    color: theme.text,
    textAlign: 'center',
    paddingHorizontal: 24,
  },

  // Cards
  card: {
    backgroundColor: theme.card,
    marginHorizontal: 24,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 16,
    color: theme.text,
    lineHeight: 24,
  },

  // Info rows (iOS-style grouped)
  infoGroup: {
    backgroundColor: theme.card,
    marginHorizontal: 24,
    borderRadius: 14,
    marginBottom: 20,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  infoText: {
    fontSize: 16,
    color: theme.text,
    flexShrink: 1,
  },
  linkText: {
    color: theme.primaryLight,
  },
  phoneActions: {
    marginLeft: 'auto',
    flexDirection: 'row',
    gap: 8,
  },
  phoneActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  whatsappButton: {
    backgroundColor: '#25D366', // WhatsApp brand green
  },
  callButton: {
    backgroundColor: yunke.primary,
  },
});
