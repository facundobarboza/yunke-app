// =============================================================================
// Home (web) — Club website layout. Shares data with the native home through
// useHomeData; only the presentation differs (see app/(tabs)/index.tsx).
// =============================================================================

import { EmptyState } from '@/components/EmptyState';
import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { webMutedText } from '@/src/components/web/tokens';
import { WebContainer } from '@/src/components/web/WebContainer';
import { WebFooter } from '@/src/components/web/WebFooter';
import { columnWidth, useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useBeneficios } from '@/src/hooks/useBeneficios';
import { useFeatureFlag } from '@/src/hooks/useFeatureFlag';
import { useHomeData } from '@/src/hooks/useHomeData';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { Beneficio } from '@/src/lib/queries/beneficios';
import type { HomeCategoria, HomePartido, HomeSponsor } from '@/src/lib/queries/home';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const HEADER_IMAGE = require('../../assets/images/home-header.jpeg');
const NAVY = '#0D1530';
const TEAM_TINTS = ['#2A3A78', '#B0202B', '#B5651D', '#2E6B5A', '#5B3A8C', '#3C5A72'];

const formatFecha = (iso: string) =>
  new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
const formatHora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });

export default function HomeWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { data, isLoading } = useHomeData();
  const { data: beneficios } = useBeneficios();
  const { isEnabled: showMembership } = useFeatureFlag('show_membership_banner');

  return (
    <ScrollView style={styles.page}>
      <Hero />
      <NextMatch partido={data?.proximosPartidos[0]} loading={isLoading} />

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      ) : (
        <>
          <Teams categorias={data?.categorias ?? []} />
          {showMembership && <SociosBand beneficios={(beneficios ?? []).slice(0, 4)} />}
          <Sponsors sponsors={data?.sponsors ?? []} />
        </>
      )}

      <WebFooter />
    </ScrollView>
  );
}

function Hero() {
  const styles = useThemedStyles(createStyles);
  const { isCompact } = useBreakpoint();

  return (
    <View style={styles.hero}>
      <Image source={HEADER_IMAGE} style={styles.heroImage} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(13,21,48,0.94)', 'rgba(26,40,88,0.78)', 'rgba(26,40,88,0.25)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <WebContainer style={[styles.heroContent, isCompact && styles.heroContentCompact]}>
        <Text style={styles.eyebrowGold}>FÚTBOL CLUB</Text>
        <Text style={[styles.heroTitle, isCompact && styles.heroTitleCompact]} accessibilityRole="header">
          Somos Yunke.
        </Text>
        <Text style={styles.heroText}>
          Seguí a nuestros equipos, mirá el calendario y aprovechá los beneficios de ser socio del club.
        </Text>
        <View style={styles.buttonRow}>
          <Link href="/calendar" style={StyleSheet.flatten([styles.button, styles.buttonRed])}>
            Ver calendario
          </Link>
          <Link href="/team" style={StyleSheet.flatten([styles.button, styles.buttonOutline])}>
            Conocé los equipos
          </Link>
        </View>
      </WebContainer>
    </View>
  );
}

function NextMatch({ partido, loading }: { partido?: HomePartido; loading: boolean }) {
  const styles = useThemedStyles(createStyles);

  return (
    <WebContainer style={styles.matchWrapper}>
      <View style={styles.matchCard}>
        <View style={styles.matchInfo}>
          <Text style={styles.eyebrowRed}>PRÓXIMO PARTIDO</Text>
          {partido ? (
            <Text style={styles.mutedText}>
              {[partido.competicion, partido.categoria_nombre].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
        </View>

        {partido ? (
          <>
            <View style={styles.matchTeams}>
              <View style={styles.matchTeam}>
                <Image
                  source={require('../../assets/images/yunke-logo.png')}
                  style={styles.crest}
                  resizeMode="contain"
                />
                <Text style={styles.matchTeamName}>YUNKE FC</Text>
              </View>
              <Text style={styles.versus}>VS</Text>
              <View style={styles.matchTeam}>
                <Text style={styles.matchTeamName}>{partido.rival.toUpperCase()}</Text>
                {partido.escudo_url ? (
                  <Image source={{ uri: partido.escudo_url }} style={styles.crest} resizeMode="contain" />
                ) : null}
              </View>
            </View>
            <View style={styles.matchWhen}>
              <Text style={styles.matchDate}>{formatFecha(partido.fecha)}</Text>
              <Text style={styles.mutedText}>
                {[formatHora(partido.fecha), partido.ubicacion].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.matchEmpty}>{loading ? 'Cargando…' : 'No hay partidos programados.'}</Text>
        )}

        <Link href="/calendar" style={styles.secondaryButton}>
          Calendario completo
        </Link>
      </View>
    </WebContainer>
  );
}

function SectionTitle({ eyebrow, title, center }: { eyebrow: string; title: string; center?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.sectionTitle, center && styles.sectionTitleCenter]}>
      <Text style={styles.eyebrowRed}>{eyebrow}</Text>
      <Text style={styles.sectionHeading} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

function Teams({ categorias }: { categorias: HomeCategoria[] }) {
  const styles = useThemedStyles(createStyles);
  const { contentWidth, isCompact, isWide } = useBreakpoint();
  const columns = isWide ? 4 : isCompact ? 1 : 2;
  const cardWidth = columnWidth(contentWidth, columns, 20);

  return (
    <WebContainer style={styles.section}>
      <View style={styles.sectionHeader}>
        <SectionTitle eyebrow="EL CLUB" title="Nuestros equipos" />
        <Link href="/team" style={styles.textLink}>
          Ver todo el plantel →
        </Link>
      </View>
      {categorias.length === 0 ? (
        <EmptyState title="Todavía no hay equipos cargados" />
      ) : (
        <View style={styles.grid}>
          {categorias.map((cat, index) => (
            <Link key={cat.id} href={{ pathname: '/team', params: { categoria: cat.id } }} asChild>
              <Pressable
                style={StyleSheet.flatten([
                  styles.teamCard,
                  {
                    width: cardWidth,
                    backgroundColor: TEAM_TINTS[index % TEAM_TINTS.length],
                  },
                ])}
              >
                {cat.foto_url ? (
                  <Image source={{ uri: cat.foto_url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : null}
                <LinearGradient
                  colors={['rgba(13,21,48,0)', 'rgba(13,21,48,0.88)']}
                  start={{ x: 0, y: 0.3 }}
                  end={{ x: 0, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.teamCardText}>
                  <Text style={styles.teamName}>{cat.nombre}</Text>
                  <Text style={styles.teamCount}>
                    {cat.jugadores_count} {cat.jugadores_count === 1 ? 'jugador' : 'jugadores'}
                  </Text>
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      )}
    </WebContainer>
  );
}

function SociosBand({ beneficios }: { beneficios: Beneficio[] }) {
  const styles = useThemedStyles(createStyles);
  const { isCompact } = useBreakpoint();

  return (
    <WebContainer style={styles.section}>
      <View style={[styles.sociosBand, isCompact && styles.sociosBandCompact]}>
        <View style={styles.sociosIntro}>
          <Text style={styles.pill}>SOCIOS</Text>
          <Text style={styles.sociosTitle} accessibilityRole="header">
            Ser socio tiene beneficios.
          </Text>
          <Text style={styles.sociosText}>
            Descuentos exclusivos en comercios adheridos, tu carnet digital y la forma más directa de apoyar al club.
          </Text>
          <View style={styles.buttonRow}>
            <Link href="/profile" style={StyleSheet.flatten([styles.button, styles.buttonGold])}>
              Hacete socio
            </Link>
            <Link href="/benefits" style={StyleSheet.flatten([styles.button, styles.buttonOutline])}>
              Ver todos los beneficios
            </Link>
          </View>
        </View>
        <View style={styles.benefitGrid}>
          {beneficios.map((b) => (
            <Link key={b.id} href={`/benefit/${b.id}`} asChild>
              <Pressable style={styles.benefitCard}>
                <Text style={styles.benefitBadge}>{b.descuento}</Text>
                <Text style={styles.benefitName}>{b.tienda}</Text>
                <Text style={styles.benefitText}>{b.detalle}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      </View>
    </WebContainer>
  );
}

function Sponsors({ sponsors }: { sponsors: HomeSponsor[] }) {
  const styles = useThemedStyles(createStyles);
  const { contentWidth, isCompact, isWide } = useBreakpoint();
  if (sponsors.length === 0) return null;

  const columns = isWide ? 4 : isCompact ? 2 : 3;
  const tileWidth = columnWidth(contentWidth, columns, 16);

  return (
    <WebContainer style={[styles.section, styles.sponsorsSection]}>
      <SectionTitle eyebrow="GRACIAS POR ACOMPAÑARNOS" title="Nuestros sponsors" center />
      <View style={[styles.grid, styles.gridCenter]}>
        {sponsors.map((s) => (
          <Link key={s.id} href={`/sponsor/${s.id}`} asChild>
            <Pressable style={StyleSheet.flatten([styles.sponsorTile, { width: tileWidth }])}>
              {s.logo_url ? (
                <Image
                  source={{ uri: s.logo_url }}
                  style={styles.sponsorLogo}
                  resizeMode="contain"
                  accessibilityLabel={s.nombre}
                />
              ) : (
                <Text style={styles.sponsorName}>{s.nombre}</Text>
              )}
            </Pressable>
          </Link>
        ))}
      </View>
    </WebContainer>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.surface },
    loader: { marginVertical: 96 },

    // Hero
    hero: { backgroundColor: NAVY, overflow: 'hidden' },
    // A local require() asset sets its intrinsic size, which beats absoluteFill: force the box
    heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
    heroContent: { paddingTop: 120, paddingBottom: 140, gap: 24 },
    heroContentCompact: { paddingTop: 64, paddingBottom: 112 },
    heroTitle: {
      fontSize: 88,
      lineHeight: 88,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      letterSpacing: -3,
    },
    heroTitleCompact: { fontSize: 52, lineHeight: 56, letterSpacing: -1.5 },
    heroText: {
      fontSize: 20,
      lineHeight: 30,
      fontFamily: 'Montserrat_400Regular',
      color: 'rgba(255,255,255,0.85)',
      maxWidth: 560,
    },
    eyebrowGold: {
      fontSize: 14,
      fontFamily: 'Montserrat_700Bold',
      letterSpacing: 3,
      color: yunke.gold,
    },
    eyebrowRed: {
      fontSize: 13,
      fontFamily: 'Montserrat_700Bold',
      letterSpacing: 2,
      color: theme.red,
    },

    // Buttons
    buttonRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      marginTop: 8,
    },
    button: {
      fontSize: 16,
      fontFamily: 'Montserrat_700Bold',
      paddingVertical: 16,
      paddingHorizontal: 28,
      borderRadius: 12,
      color: yunke.white,
    },
    buttonRed: { backgroundColor: yunke.red },
    buttonGold: { backgroundColor: yunke.gold, color: NAVY },
    buttonOutline: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
    secondaryButton: {
      fontSize: 15,
      fontFamily: 'Montserrat_700Bold',
      color: theme.primaryLight,
      backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3',
      paddingVertical: 12,
      paddingHorizontal: 18,
      borderRadius: 10,
    },
    textLink: {
      fontSize: 15,
      fontFamily: 'Montserrat_700Bold',
      color: theme.primaryLight,
    },

    // Next match
    matchWrapper: { marginTop: -64 },
    matchCard: {
      backgroundColor: theme.card,
      borderRadius: 20,
      paddingVertical: 28,
      paddingHorizontal: 36,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 24,
      shadowColor: NAVY,
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.16,
      shadowRadius: 48,
    },
    matchInfo: { gap: 6, minWidth: 180 },
    mutedText: {
      fontSize: 14,
      fontFamily: 'Montserrat_500Medium',
      color: webMutedText(theme),
    },
    matchTeams: { flexDirection: 'row', alignItems: 'center', gap: 24 },
    matchTeam: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    matchTeamName: {
      fontSize: 20,
      fontFamily: 'Montserrat_900Black',
      color: theme.text,
    },
    crest: { width: 52, height: 52 },
    versus: {
      fontSize: 16,
      fontFamily: 'Montserrat_700Bold',
      color: webMutedText(theme),
    },
    matchWhen: { gap: 4 },
    matchDate: {
      fontSize: 18,
      fontFamily: 'Montserrat_700Bold',
      color: theme.text,
      textTransform: 'capitalize',
    },
    matchEmpty: {
      fontSize: 16,
      fontFamily: 'Montserrat_500Medium',
      color: webMutedText(theme),
    },

    // Sections
    section: { paddingTop: 72, gap: 32 },
    sponsorsSection: { paddingBottom: 96 },
    sectionHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 16,
    },
    sectionTitle: { gap: 8 },
    sectionTitleCenter: { alignItems: 'center' },
    sectionHeading: {
      fontSize: 40,
      fontFamily: 'Montserrat_900Black',
      color: theme.isDark ? theme.text : NAVY,
      letterSpacing: -1,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
    gridCenter: { justifyContent: 'center', gap: 16 },

    // Teams
    teamCard: { height: 300, borderRadius: 18, overflow: 'hidden' },
    teamCardText: {
      position: 'absolute',
      left: 24,
      right: 24,
      bottom: 22,
      gap: 6,
    },
    teamName: {
      fontSize: 24,
      lineHeight: 28,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
    },
    teamCount: {
      fontSize: 14,
      fontFamily: 'Montserrat_500Medium',
      color: 'rgba(255,255,255,0.85)',
    },

    // Socios
    sociosBand: {
      backgroundColor: NAVY,
      borderRadius: 28,
      padding: 56,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 48,
    },
    sociosBandCompact: { padding: 28, gap: 32 },
    sociosIntro: { flexGrow: 1, flexShrink: 1, flexBasis: 340, gap: 18 },
    pill: {
      alignSelf: 'flex-start',
      fontSize: 12,
      fontFamily: 'Montserrat_700Bold',
      letterSpacing: 2,
      color: NAVY,
      backgroundColor: yunke.gold,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
    },
    sociosTitle: {
      fontSize: 40,
      lineHeight: 44,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      letterSpacing: -1,
    },
    sociosText: {
      fontSize: 17,
      lineHeight: 27,
      fontFamily: 'Montserrat_400Regular',
      color: 'rgba(255,255,255,0.8)',
    },
    benefitGrid: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 420,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
    },
    benefitCard: {
      flexGrow: 1,
      flexBasis: 200,
      gap: 10,
      padding: 20,
      borderRadius: 16,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.12)',
    },
    benefitBadge: {
      alignSelf: 'flex-start',
      fontSize: 13,
      fontFamily: 'Montserrat_700Bold',
      color: yunke.white,
      backgroundColor: yunke.red,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: 8,
    },
    benefitName: {
      fontSize: 18,
      fontFamily: 'Montserrat_700Bold',
      color: yunke.white,
    },
    benefitText: {
      fontSize: 14,
      lineHeight: 20,
      fontFamily: 'Montserrat_400Regular',
      color: 'rgba(255,255,255,0.75)',
    },

    // Sponsors
    sponsorTile: {
      height: 120,
      borderRadius: 16,
      backgroundColor: theme.card,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    sponsorLogo: { width: '100%', height: '100%' },
    sponsorName: {
      fontSize: 18,
      fontFamily: 'Montserrat_900Black',
      color: theme.text,
    },
  });
