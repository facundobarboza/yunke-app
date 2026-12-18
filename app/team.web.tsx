// =============================================================================
// Team (web) — Roster of one category as a grid of player cards.
// Shares data with the native roster through usePlantel.
// =============================================================================

import { EmptyState } from '@/components/EmptyState';
import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { columnWidth, useBreakpoint } from '@/src/hooks/useBreakpoint';
import { resolvePlantelCategoria, usePlantel, usePlantelCategorias } from '@/src/hooks/usePlantel';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { PlantelJugador } from '@/src/lib/queries/plantel';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

const GAP = 20;

export default function TeamWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const { width, contentWidth } = useBreakpoint();

  const categoriasQuery = usePlantelCategorias();
  const categorias = categoriasQuery.data ?? [];
  const selected = resolvePlantelCategoria(categorias, categoria);
  const plantelQuery = usePlantel(selected);
  const jugadores = plantelQuery.data ?? [];
  const nombre = categorias.find((c) => c.id === selected)?.nombre;

  const columns = width >= 1100 ? 4 : width >= 768 ? 3 : 2;
  const cardWidth = columnWidth(contentWidth, columns, GAP);

  return (
    <WebPage
      header={
        <WebPageHeader
          eyebrow="EL CLUB"
          title={nombre ?? 'Plantel'}
          subtitle="Conocé a los jugadores que defienden los colores de Yunke."
        >
          <View style={styles.chips}>
            {categorias.map((c) => {
              const active = c.id === selected;
              return (
                <Pressable
                  key={c.id}
                  // The category lives in the URL so a roster can be linked and survives reloads
                  onPress={() => router.setParams({ categoria: String(c.id) })}
                  style={StyleSheet.flatten([styles.chip, active && styles.chipActive])}
                  role="button"
                  aria-pressed={active}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.nombre}</Text>
                </Pressable>
              );
            })}
          </View>
        </WebPageHeader>
      }
    >
      {categoriasQuery.isLoading || plantelQuery.isLoading ? (
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      ) : jugadores.length === 0 ? (
        <EmptyState title="No hay jugadores en esta categoría" />
      ) : (
        <View style={styles.grid}>
          {jugadores.map((j) => (
            <PlayerCard key={j.id} jugador={j} width={cardWidth} />
          ))}
        </View>
      )}
    </WebPage>
  );
}

function PlayerCard({ jugador: j, width }: { jugador: PlantelJugador; width: number }) {
  const styles = useThemedStyles(createStyles);

  return (
    <Link href={`/player/${j.id}`} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { width }])}>
        <View style={styles.photoBox}>
          {j.foto_url ? (
            <Image source={{ uri: j.foto_url }} style={styles.photo} resizeMode="cover" />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Text style={styles.initial}>{j.nombre.charAt(0)}</Text>
            </View>
          )}
          {/* The shade keeps the dorsal readable over a photo; a placeholder needs none */}
          {j.foto_url ? (
            <LinearGradient colors={['transparent', 'rgba(13,21,48,0.85)']} style={styles.photoShade} />
          ) : null}
          {j.dorsal != null ? (
            <Text style={[styles.dorsal, !j.foto_url && styles.dorsalOnPlaceholder]}>{j.dorsal}</Text>
          ) : null}
          {j.is_capitan === true ? (
            <View style={styles.captain} aria-label="Capitán">
              <Text style={styles.captainText}>C</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.name} numberOfLines={1}>
            {j.nombre} {j.apellido ?? ''}
          </Text>
          <Text style={styles.position}>{j.posicion || 'Jugador'}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },

    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
    chip: {
      paddingVertical: 9,
      paddingHorizontal: 16,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
    },
    chipActive: { backgroundColor: yunke.gold, borderColor: yunke.gold },
    chipText: { fontSize: 14, fontFamily: 'Montserrat_600SemiBold', color: yunke.white },
    chipTextActive: { color: WEB_NAVY, fontFamily: 'Montserrat_700Bold' },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    card: { backgroundColor: theme.card, borderRadius: 18, overflow: 'hidden' },
    photoBox: { aspectRatio: 4 / 5, backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3' },
    photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
    photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    initial: { fontSize: 64, fontFamily: 'Montserrat_900Black', color: theme.textTertiary },
    photoShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
    dorsal: {
      position: 'absolute',
      left: 16,
      bottom: 10,
      fontSize: 44,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
    },
    dorsalOnPlaceholder: { color: theme.isDark ? theme.text : WEB_NAVY },
    captain: {
      position: 'absolute',
      top: 12,
      right: 12,
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: yunke.gold,
    },
    captainText: { fontSize: 14, fontFamily: 'Montserrat_900Black', color: WEB_NAVY },
    cardBody: { padding: 16, gap: 4 },
    name: { fontSize: 17, fontFamily: 'Montserrat_700Bold', color: theme.text },
    position: { fontSize: 14, fontFamily: 'Montserrat_500Medium', color: webMutedText(theme) },
  });
