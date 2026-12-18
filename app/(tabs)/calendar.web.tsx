// =============================================================================
// Calendar (web) — Matches grouped by month, with tab and category filters.
// Shares data with the native calendar through useCalendario.
// =============================================================================

import { EmptyState } from '@/components/EmptyState';
import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useCalendario } from '@/src/hooks/useCalendario';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { CalendarioPartido } from '@/src/lib/queries/calendario';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

const YUNKE_CREST = require('../../assets/images/yunke-logo.png');

type Tab = 'proximos' | 'resultados';
const ALL = 'all';

// "agosto de 2026" -> "Agosto de 2026" (textTransform: capitalize would also capitalize "de")
const monthLabel = (iso: string) => {
  const label = new Date(iso).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
};
const dayNumber = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric' });
const weekday = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
const time = (iso: string) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

// Consecutive matches of the same month, in the list's order
function groupByMonth(partidos: CalendarioPartido[]) {
  const groups: { month: string; partidos: CalendarioPartido[] }[] = [];
  for (const p of partidos) {
    const month = monthLabel(p.fecha);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.partidos.push(p);
    else groups.push({ month, partidos: [p] });
  }
  return groups;
}

export default function CalendarWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { data, isLoading } = useCalendario();
  const [tab, setTab] = useState<Tab>('proximos');
  const [categoria, setCategoria] = useState<string>(ALL);

  const partidos = useMemo(() => (tab === 'proximos' ? data?.proximos : data?.resultados) ?? [], [data, tab]);
  const categorias = useMemo(
    () => [...new Set([...(data?.proximos ?? []), ...(data?.resultados ?? [])].map((p) => p.categoria_nombre ?? 'General'))],
    [data]
  );
  const visibles = categoria === ALL ? partidos : partidos.filter((p) => (p.categoria_nombre ?? 'General') === categoria);
  const grupos = groupByMonth(visibles);

  return (
    <WebPage
      header={
        <WebPageHeader eyebrow="TEMPORADA" title="Calendario" subtitle="Próximos partidos y resultados de todas las categorías.">
          <View style={styles.tabs} role="tablist">
            <TabButton label="Próximos" icon="calendar-outline" active={tab === 'proximos'} onPress={() => setTab('proximos')} />
            <TabButton label="Resultados" icon="trophy-outline" active={tab === 'resultados'} onPress={() => setTab('resultados')} />
          </View>
        </WebPageHeader>
      }
    >
      {categorias.length > 1 ? (
        <View style={styles.chips}>
          {[ALL, ...categorias].map((c) => (
            <Pressable
              key={c}
              onPress={() => setCategoria(c)}
              style={StyleSheet.flatten([styles.chip, categoria === c && styles.chipActive])}
              role="button"
              aria-pressed={categoria === c}
            >
              <Text style={[styles.chipText, categoria === c && styles.chipTextActive]}>{c === ALL ? 'Todas' : c}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      ) : grupos.length === 0 ? (
        <EmptyState title={tab === 'proximos' ? 'No hay partidos programados' : 'No hay resultados'} />
      ) : (
        grupos.map((grupo) => (
          <View key={grupo.month} style={styles.group}>
            <Text style={styles.month} role="heading" aria-level={2}>
              {grupo.month}
            </Text>
            <View style={styles.list}>
              {grupo.partidos.map((p) => (
                <MatchRow key={p.id} partido={p} esResultado={tab === 'resultados'} />
              ))}
            </View>
          </View>
        ))
      )}
    </WebPage>
  );
}

function TabButton({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      style={StyleSheet.flatten([styles.tab, active && styles.tabActive])}
      role="tab"
      aria-selected={active}
    >
      <Ionicons name={icon} size={16} color={active ? WEB_NAVY : yunke.white} />
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Crest({ source }: { source: number | { uri: string } | null }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return source ? (
    <Image source={source} style={styles.crest} resizeMode="contain" />
  ) : (
    <View style={[styles.crest, styles.crestPlaceholder]}>
      <Ionicons name="shield-outline" size={20} color={colors.textTertiary} />
    </View>
  );
}

function MatchRow({ partido: p, esResultado }: { partido: CalendarioPartido; esResultado: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { isCompact } = useBreakpoint();

  const rivalCrest = p.escudo_url ? { uri: p.escudo_url } : null;
  const local = p.es_local ? { name: 'Yunke FC', crest: YUNKE_CREST } : { name: p.rival, crest: rivalCrest };
  const visitante = p.es_local ? { name: p.rival, crest: rivalCrest } : { name: 'Yunke FC', crest: YUNKE_CREST };
  const tienePenales = p.penales_local != null && p.penales_visitante != null;
  const tieneResultado = p.resultado_local != null && p.resultado_visitante != null;

  return (
    <View style={[styles.row, isCompact && styles.rowCompact]}>
      <View style={styles.date}>
        <Text style={styles.dateWeekday}>{weekday(p.fecha)}</Text>
        <Text style={styles.dateDay}>{dayNumber(p.fecha)}</Text>
      </View>

      <View style={styles.match}>
        <View style={[styles.side, styles.sideLocal]}>
          <Text style={[styles.teamName, styles.textRight]} numberOfLines={1}>
            {local.name}
          </Text>
          <Crest source={local.crest} />
        </View>
        <View style={styles.score}>
          {esResultado && tieneResultado ? (
            <>
              <Text style={styles.scoreText}>
                {p.resultado_local} : {p.resultado_visitante}
              </Text>
              {tienePenales ? (
                <Text style={styles.penales}>
                  Penales {p.penales_local} - {p.penales_visitante}
                </Text>
              ) : null}
            </>
          ) : (
            <>
              <Text style={styles.versus}>VS</Text>
              {esResultado ? <Text style={styles.penales}>Sin resultado</Text> : null}
            </>
          )}
        </View>
        <View style={styles.side}>
          <Crest source={visitante.crest} />
          <Text style={styles.teamName} numberOfLines={1}>
            {visitante.name}
          </Text>
        </View>
      </View>

      <View style={[styles.meta, isCompact && styles.metaCompact]}>
        <Text style={styles.metaCategory}>
          {[p.categoria_nombre ?? 'General', p.competicion].filter(Boolean).join(' · ')}
        </Text>
        <View style={styles.metaLine}>
          <Ionicons name="time-outline" size={14} color={webMutedText(colors)} />
          <Text style={styles.metaText}>{time(p.fecha)}</Text>
        </View>
        {p.ubicacion ? (
          <View style={styles.metaLine}>
            <Ionicons name="location-outline" size={14} color={webMutedText(colors)} />
            <Text style={styles.metaText} numberOfLines={1}>
              {p.ubicacion}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },

    // Header tabs
    tabs: { flexDirection: 'row', gap: 10, marginTop: 10 },
    tab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
    },
    tabActive: { backgroundColor: yunke.gold, borderColor: yunke.gold },
    tabText: { fontSize: 15, fontFamily: 'Montserrat_700Bold', color: yunke.white },
    tabTextActive: { color: WEB_NAVY },

    // Category chips
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: {
      paddingVertical: 9,
      paddingHorizontal: 16,
      borderRadius: 999,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    chipText: { fontSize: 14, fontFamily: 'Montserrat_600SemiBold', color: webMutedText(theme) },
    chipTextActive: { color: yunke.white },

    // Month groups
    group: { gap: 14 },
    month: {
      fontSize: 22,
      fontFamily: 'Montserrat_900Black',
      color: theme.isDark ? theme.text : WEB_NAVY,
    },
    list: { gap: 12 },

    // Match row
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 24,
      backgroundColor: theme.card,
      borderRadius: 18,
      paddingVertical: 20,
      paddingHorizontal: 24,
    },
    rowCompact: { flexWrap: 'wrap', gap: 16 },
    date: {
      width: 64,
      alignItems: 'center',
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3',
    },
    dateWeekday: {
      fontSize: 12,
      fontFamily: 'Montserrat_700Bold',
      color: theme.red,
      textTransform: 'uppercase',
    },
    dateDay: { fontSize: 26, fontFamily: 'Montserrat_900Black', color: theme.text },
    match: { flexGrow: 1, flexShrink: 1, flexBasis: 360, flexDirection: 'row', alignItems: 'center', gap: 16 },
    side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minWidth: 0 },
    sideLocal: { justifyContent: 'flex-end' },
    teamName: { flexShrink: 1, fontSize: 17, fontFamily: 'Montserrat_700Bold', color: theme.text },
    textRight: { textAlign: 'right' },
    crest: { width: 40, height: 40 },
    crestPlaceholder: {
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3',
    },
    score: { minWidth: 88, alignItems: 'center', gap: 2 },
    scoreText: { fontSize: 26, fontFamily: 'Montserrat_900Black', color: theme.text },
    penales: { fontSize: 12, fontFamily: 'Montserrat_500Medium', color: webMutedText(theme) },
    versus: {
      fontSize: 14,
      fontFamily: 'Montserrat_700Bold',
      color: webMutedText(theme),
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
      backgroundColor: theme.isDark ? theme.darkSoft : '#ECEDF3',
    },
    meta: { width: 240, gap: 6 },
    metaCompact: { width: '100%' },
    metaCategory: { fontSize: 13, fontFamily: 'Montserrat_700Bold', color: theme.red },
    metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { flexShrink: 1, fontSize: 14, fontFamily: 'Montserrat_500Medium', color: webMutedText(theme) },
  });
