// =============================================================================
// Sponsor (web) — Cover hero with logo, description and gallery, contact aside.
// Shares data with the native screen through useSponsor / useSponsorGallery.
// =============================================================================

import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebContainer } from '@/src/components/web/WebContainer';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { columnWidth, useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useSponsor, useSponsorGallery } from '@/src/hooks/useSponsor';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { Sponsor, SponsorGalleryImage } from '@/src/lib/queries/sponsors';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

const BACK = { label: 'Inicio', href: '/' as const };
const GAP = 16;

// Stored URLs are absolute (the native screen opens them with Linking.openURL)
const external = (url: string) => url as `${string}:${string}`;
// wa.me needs the international number with digits only
const whatsappUrl = (phone: string) => external(`https://wa.me/${phone.replace(/\D/g, '')}`);

export default function SponsorWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { isWide } = useBreakpoint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: sponsor, isPending } = useSponsor(id);
  const { data: gallery = [] } = useSponsorGallery(id);

  if (isPending) {
    return (
      <WebPage header={<WebPageHeader back={BACK} title="Sponsor" />}>
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      </WebPage>
    );
  }

  if (!sponsor) {
    return (
      <WebPage header={<WebPageHeader back={BACK} title="Sponsor no encontrado" />}>
        <Text style={styles.body}>No se encontró el sponsor.</Text>
      </WebPage>
    );
  }

  return (
    <WebPage header={<SponsorHero sponsor={sponsor} />}>
      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={styles.main}>
          {sponsor.descripcion ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle} role="heading" aria-level={2}>
                Sobre {sponsor.nombre}
              </Text>
              <Text style={styles.body}>{sponsor.descripcion}</Text>
            </View>
          ) : null}
          {gallery.length > 0 ? <Gallery images={gallery} wide={isWide} /> : null}
        </View>

        <ContactAside sponsor={sponsor} wide={isWide} />
      </View>
    </WebPage>
  );
}

function SponsorHero({ sponsor }: { sponsor: Sponsor }) {
  const styles = useThemedStyles(createStyles);
  const { isCompact } = useBreakpoint();

  return (
    <View style={styles.hero}>
      {sponsor.portada_url ? (
        <>
          <Image source={{ uri: sponsor.portada_url }} style={styles.heroImage} resizeMode="cover" />
          <LinearGradient colors={['rgba(13,21,48,0.35)', 'rgba(13,21,48,0.92)']} style={StyleSheet.absoluteFill} />
        </>
      ) : null}
      <WebContainer style={[styles.heroContent, isCompact && styles.heroContentCompact]}>
        <Link href={BACK.href} style={styles.back}>
          ← {BACK.label}
        </Link>
        <View style={styles.heroRow}>
          <View style={styles.logoTile}>
            {sponsor.logo_url ? (
              <Image source={{ uri: sponsor.logo_url }} style={styles.logo} resizeMode="contain" />
            ) : (
              <Ionicons name="business-outline" size={40} color={WEB_NAVY} />
            )}
          </View>
          <View style={styles.heroText}>
            <Text style={styles.eyebrow}>SPONSOR OFICIAL</Text>
            <Text style={[styles.title, isCompact && styles.titleCompact]} role="heading" aria-level={1}>
              {sponsor.nombre}
            </Text>
          </View>
        </View>
      </WebContainer>
    </View>
  );
}

function ContactAside({ sponsor: s, wide }: { sponsor: Sponsor; wide: boolean }) {
  const styles = useThemedStyles(createStyles);
  const social = [
    { url: s.instagram, label: 'Instagram', icon: 'logo-instagram' as const },
    { url: s.facebook, label: 'Facebook', icon: 'logo-facebook' as const },
    { url: s.web_url, label: 'Sitio web oficial', icon: 'globe-outline' as const },
  ].filter((l): l is { url: string; label: string; icon: typeof l.icon } => !!l.url);

  const hasInfo = !!(s.direccion || s.horarios || s.telefono) || social.length > 0;
  if (!hasInfo) return null;

  return (
    <View style={[styles.aside, wide && styles.asideWide]}>
      <Text style={styles.asideTitle}>Contacto</Text>
      {s.direccion ? (
        <InfoLine icon="location-outline">
          <Text style={styles.asideText}>{s.direccion}</Text>
        </InfoLine>
      ) : null}
      {s.horarios ? (
        <InfoLine icon="time-outline">
          <Text style={styles.asideText}>{s.horarios}</Text>
        </InfoLine>
      ) : null}
      {s.telefono ? (
        <InfoLine icon="call-outline">
          <Text style={styles.asideText}>{s.telefono}</Text>
        </InfoLine>
      ) : null}

      {s.telefono && (s.telefono_whatsapp !== false || s.telefono_llamada !== false) ? (
        <View style={styles.actions}>
          {s.telefono_whatsapp !== false ? (
            <Link
              href={whatsappUrl(s.telefono)}
              target="_blank"
              style={StyleSheet.flatten([styles.action, styles.actionWhatsapp])}
            >
              <Ionicons name="logo-whatsapp" size={16} color={yunke.white} /> WhatsApp
            </Link>
          ) : null}
          {s.telefono_llamada !== false ? (
            <Link href={`tel:${s.telefono}`} style={styles.action}>
              <Ionicons name="call" size={16} color={WEB_NAVY} /> Llamar
            </Link>
          ) : null}
        </View>
      ) : null}

      {social.length > 0 ? (
        <View
          style={StyleSheet.flatten([styles.social, (s.direccion || s.horarios || s.telefono) && styles.socialDivided])}
        >
          {social.map((l) => (
            <Link key={l.label} href={external(l.url)} target="_blank" style={styles.socialLink}>
              <Ionicons name={l.icon} size={18} color={yunke.gold} /> {l.label} ↗
            </Link>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function InfoLine({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.infoLine}>
      <Ionicons name={icon} size={18} color={yunke.gold} />
      {children}
    </View>
  );
}

function Gallery({ images, wide }: { images: SponsorGalleryImage[]; wide: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { contentWidth } = useBreakpoint();
  // The aside takes 340 px plus the gap when it sits beside the main column
  const available = wide ? contentWidth - 340 - 24 : contentWidth;
  const size = columnWidth(available, wide ? 3 : 2, GAP);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} role="heading" aria-level={2}>
        Galería
      </Text>
      <View style={styles.gallery}>
        {images.map((img) => (
          <View key={img.id} style={{ width: size, gap: 6 }}>
            <Image source={{ uri: img.url }} style={[styles.galleryPhoto, { width: size, height: size }]} />
            {img.caption ? <Text style={styles.caption}>{img.caption}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },

    // Hero
    hero: { backgroundColor: WEB_NAVY, overflow: 'hidden' },
    heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
    heroContent: { paddingTop: 48, paddingBottom: 56, gap: 24 },
    heroContentCompact: { paddingTop: 24, paddingBottom: 36 },
    back: {
      alignSelf: 'flex-start',
      fontSize: 14,
      fontFamily: 'Montserrat_600SemiBold',
      color: 'rgba(255,255,255,0.75)',
      paddingVertical: 6,
    },
    heroRow: { flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' },
    logoTile: {
      width: 120,
      height: 120,
      borderRadius: 24,
      backgroundColor: yunke.white,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    logo: { width: '100%', height: '100%' },
    heroText: { flexShrink: 1, gap: 8 },
    eyebrow: { fontSize: 13, fontFamily: 'Montserrat_700Bold', letterSpacing: 2, color: yunke.gold },
    title: {
      fontSize: 56,
      lineHeight: 60,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      letterSpacing: -1.5,
    },
    titleCompact: { fontSize: 36, lineHeight: 40, letterSpacing: -1 },

    // Body
    columns: { gap: 24 },
    columnsWide: { flexDirection: 'row', alignItems: 'flex-start' },
    main: { flex: 1, gap: 24 },
    card: { backgroundColor: theme.card, borderRadius: 20, padding: 28, gap: 12 },
    section: { gap: 16 },
    sectionTitle: { fontSize: 24, fontFamily: 'Montserrat_900Black', color: theme.isDark ? theme.text : WEB_NAVY },
    body: { fontSize: 17, lineHeight: 28, fontFamily: 'Montserrat_400Regular', color: theme.text },
    gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    galleryPhoto: { borderRadius: 16, backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3' },
    caption: { fontSize: 13, fontFamily: 'Montserrat_500Medium', color: webMutedText(theme) },

    // Contact aside
    aside: { backgroundColor: WEB_NAVY, borderRadius: 20, padding: 28, gap: 16 },
    asideWide: { width: 340 },
    asideTitle: { fontSize: 22, fontFamily: 'Montserrat_900Black', color: yunke.white },
    infoLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    asideText: {
      flex: 1,
      fontSize: 15,
      lineHeight: 22,
      fontFamily: 'Montserrat_400Regular',
      color: 'rgba(255,255,255,0.85)',
    },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    action: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: yunke.gold,
      fontSize: 15,
      fontFamily: 'Montserrat_700Bold',
      color: WEB_NAVY,
    },
    // #1E7E45 keeps white text above 4.5:1 (WhatsApp's own #25D366 does not)
    actionWhatsapp: { backgroundColor: '#1E7E45', color: yunke.white },
    social: { gap: 10 },
    // Separates the links from the contact lines above, when there are any
    socialDivided: { paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
    socialLink: { fontSize: 15, fontFamily: 'Montserrat_600SemiBold', color: yunke.white, paddingVertical: 4 },
  });
