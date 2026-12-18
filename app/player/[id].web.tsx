// =============================================================================
// Player (web) — Profile hero with photo and stats, bio and photo gallery.
// Shares data with the native screen through useJugador / useJugadorFotos.
// =============================================================================

import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebContainer } from '@/src/components/web/WebContainer';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { columnWidth, useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useJugador, useJugadorFotos } from '@/src/hooks/useJugador';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { JugadorDetalle } from '@/src/lib/queries/jugadores';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

const GAP = 16;

// Back to the player's own roster when the category is known
const backTo = (j?: JugadorDetalle | null) => ({
  label: 'Plantel',
  href: j?.categoria_id != null ? (`/team?categoria=${j.categoria_id}` as const) : ('/team' as const),
});

export default function PlayerWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: jugador, isPending: jugadorPending } = useJugador(id);
  const { data: fotos = [] } = useJugadorFotos(id);

  if (jugadorPending) {
    return (
      <WebPage header={<WebPageHeader back={backTo()} title="Jugador" />}>
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      </WebPage>
    );
  }

  if (!jugador) {
    return (
      <WebPage header={<WebPageHeader back={backTo()} title="Jugador no encontrado" />}>
        <Text style={styles.body}>No se encontró al jugador.</Text>
      </WebPage>
    );
  }

  return (
    <WebPage header={<PlayerHero jugador={jugador} />}>
      {jugador.descripcion || jugador.nacionalidad ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} role="heading" aria-level={2}>
            Sobre el jugador
          </Text>
          {jugador.descripcion ? <Text style={styles.body}>{jugador.descripcion}</Text> : null}
          {jugador.nacionalidad ? (
            <View style={styles.infoLine}>
              <Ionicons name="globe-outline" size={18} color={webMutedText(colors)} />
              <Text style={styles.infoText}>Nacionalidad: {jugador.nacionalidad}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {fotos.length > 0 ? <Gallery urls={fotos.map((f) => f.url)} /> : null}
    </WebPage>
  );
}

function PlayerHero({ jugador: j }: { jugador: JugadorDetalle }) {
  const styles = useThemedStyles(createStyles);
  const { isCompact } = useBreakpoint();
  // Current time captured once so render stays pure
  const [now] = useState(() => Date.now());
  const edad = j.fecha_nacimiento
    ? String(new Date(now - new Date(j.fecha_nacimiento).getTime()).getUTCFullYear() - 1970)
    : null;

  const back = backTo(j);
  // Only the stats the player has
  const stats = [
    { label: 'Posición', value: j.posicion },
    { label: 'Edad', value: edad },
    { label: 'Dorsal', value: j.dorsal != null ? String(j.dorsal) : null },
  ].filter((s) => !!s.value);

  return (
    <View style={styles.hero}>
      <WebContainer style={[styles.heroContent, isCompact && styles.heroContentCompact]}>
        {/* On phones the back link leads the page, above the photo */}
        {isCompact ? (
          <Link href={back.href} style={styles.back}>
            ← {back.label}
          </Link>
        ) : null}
        <View style={[styles.photoBox, isCompact && styles.photoBoxCompact]}>
          {j.foto_url ? (
            <Image source={{ uri: j.foto_url }} style={styles.photo} resizeMode="cover" />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Text style={styles.initial}>{j.nombre.charAt(0)}</Text>
            </View>
          )}
        </View>

        <View style={styles.heroText}>
          {isCompact ? null : (
            <Link href={back.href} style={styles.back}>
              ← {back.label}
            </Link>
          )}
          <Text style={styles.eyebrow}>
            {[j.categoria?.nombre, j.is_capitan ? 'CAPITÁN' : null].filter(Boolean).join(' · ').toUpperCase()}
          </Text>
          <Text style={[styles.name, isCompact && styles.nameCompact]} role="heading" aria-level={1}>
            {j.nombre} {j.apellido ?? ''}
          </Text>

          {stats.length > 0 ? (
            <View style={styles.stats}>
              {stats.map((s) => (
                <View key={s.label} style={styles.stat}>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {j.instagram ? (
            <Link href={`https://instagram.com/${j.instagram}`} target="_blank" style={styles.instagram}>
              <Ionicons name="logo-instagram" size={16} color={yunke.white} /> @{j.instagram}
            </Link>
          ) : null}
        </View>
      </WebContainer>
    </View>
  );
}

function Gallery({ urls }: { urls: string[] }) {
  const styles = useThemedStyles(createStyles);
  const { width, contentWidth } = useBreakpoint();
  const columns = width >= 1100 ? 4 : width >= 768 ? 3 : 2;
  const size = columnWidth(contentWidth, columns, GAP);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} role="heading" aria-level={2}>
        Galería
      </Text>
      <View style={styles.gallery}>
        {urls.map((url) => (
          <Image key={url} source={{ uri: url }} style={[styles.galleryPhoto, { width: size, height: size }]} />
        ))}
      </View>
    </View>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },

    // Hero
    hero: { backgroundColor: WEB_NAVY },
    heroContent: { flexDirection: 'row', alignItems: 'center', gap: 48, paddingTop: 48, paddingBottom: 56 },
    heroContentCompact: { flexDirection: 'column', alignItems: 'flex-start', gap: 24, paddingTop: 24 },
    photoBox: {
      width: 280,
      aspectRatio: 4 / 5,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    photoBoxCompact: { width: 160 },
    photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
    photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    initial: { fontSize: 96, fontFamily: 'Montserrat_900Black', color: 'rgba(255,255,255,0.4)' },
    heroText: { flex: 1, gap: 14 },
    back: {
      alignSelf: 'flex-start',
      fontSize: 14,
      fontFamily: 'Montserrat_600SemiBold',
      color: 'rgba(255,255,255,0.75)',
      paddingVertical: 6,
    },
    eyebrow: { fontSize: 13, fontFamily: 'Montserrat_700Bold', letterSpacing: 2, color: yunke.gold },
    name: {
      fontSize: 56,
      lineHeight: 60,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      letterSpacing: -1.5,
    },
    nameCompact: { fontSize: 36, lineHeight: 40, letterSpacing: -1 },
    stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
    stat: {
      minWidth: 120,
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.12)',
      gap: 2,
    },
    statValue: { fontSize: 22, fontFamily: 'Montserrat_900Black', color: yunke.white },
    statLabel: { fontSize: 13, fontFamily: 'Montserrat_500Medium', color: 'rgba(255,255,255,0.7)' },
    instagram: {
      alignSelf: 'flex-start',
      marginTop: 6,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
      fontSize: 15,
      fontFamily: 'Montserrat_600SemiBold',
      color: yunke.white,
    },

    // Body
    section: { gap: 16 },
    sectionTitle: { fontSize: 28, fontFamily: 'Montserrat_900Black', color: theme.isDark ? theme.text : WEB_NAVY },
    body: { fontSize: 17, lineHeight: 28, fontFamily: 'Montserrat_400Regular', color: theme.text, maxWidth: 760 },
    infoLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    infoText: { fontSize: 15, fontFamily: 'Montserrat_500Medium', color: webMutedText(theme) },
    gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    galleryPhoto: { borderRadius: 16, backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3' },
  });
