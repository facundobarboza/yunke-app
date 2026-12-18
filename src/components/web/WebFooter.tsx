import { yunke } from '@/constants/Colors';
import { Link, type Href } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { WebContainer } from './WebContainer';

const COLUMNS: { title: string; links: { label: string; href: Href }[] }[] = [
  {
    title: 'CLUB',
    links: [
      { label: 'Equipos', href: '/team' },
      { label: 'Calendario', href: '/calendar' },
    ],
  },
  {
    title: 'SOCIOS',
    links: [
      { label: 'Beneficios', href: '/benefits' },
      { label: 'Mi perfil', href: '/profile' },
    ],
  },
];

export function WebFooter() {
  return (
    <View style={styles.footer}>
      <WebContainer style={styles.row}>
        <View style={styles.brand}>
          <Image
            source={require('../../../assets/images/yunke-logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Escudo de Yunke FC"
          />
          <Text style={styles.brandText}>YUNKE FC</Text>
        </View>
        <View style={styles.columns}>
          {COLUMNS.map((column) => (
            <View key={column.title} style={styles.column}>
              <Text style={styles.columnTitle}>{column.title}</Text>
              {column.links.map((link) => (
                <Link key={link.label} href={link.href} style={styles.link}>
                  {link.label}
                </Link>
              ))}
            </View>
          ))}
        </View>
      </WebContainer>
      <WebContainer>
        <Text style={styles.copy}>© {new Date().getFullYear()} Yunke Fútbol Club</Text>
      </WebContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: '#0D1530',
    paddingTop: 48,
    paddingBottom: 32,
    gap: 32,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 32,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 44 },
  brandText: { fontSize: 20, fontFamily: 'Montserrat_900Black', color: yunke.white },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 56 },
  column: { gap: 10 },
  columnTitle: {
    fontSize: 12,
    fontFamily: 'Montserrat_700Bold',
    letterSpacing: 2,
    color: yunke.gold,
  },
  link: { fontSize: 14, fontFamily: 'Montserrat_500Medium', color: 'rgba(255,255,255,0.8)' },
  copy: { fontSize: 13, fontFamily: 'Montserrat_400Regular', color: 'rgba(255,255,255,0.6)' },
});
