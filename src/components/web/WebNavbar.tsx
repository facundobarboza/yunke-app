// =============================================================================
// WebNavbar — Top navigation for the web version (replaces the bottom tab bar)
// =============================================================================

import { yunke } from '@/constants/Colors';
import { useAuth } from '@/src/hooks/useAuth';
import { useBreakpoint } from '@/src/hooks/useBreakpoint';
import { Ionicons } from '@expo/vector-icons';
import { Link, usePathname, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebContainer } from './WebContainer';

const LINKS: { label: string; href: Href; match: (path: string) => boolean }[] = [
  { label: 'Inicio', href: '/', match: (p) => p === '/' },
  { label: 'Equipos', href: '/team', match: (p) => p.startsWith('/team') || p.startsWith('/player') },
  { label: 'Calendario', href: '/calendar', match: (p) => p.startsWith('/calendar') },
  { label: 'Beneficios', href: '/benefits', match: (p) => p.startsWith('/benefit') },
];

export function WebNavbar() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { isCompact } = useBreakpoint();
  const [menuOpen, setMenuOpen] = useState(false);

  const accountLabel = isAuthenticated ? 'Mi perfil' : 'Ingresar';

  return (
    <View style={styles.bar} role="navigation" aria-label="Principal">
      <WebContainer style={styles.row}>
        <Link href="/" asChild>
          <Pressable style={styles.brand} accessibilityLabel="Yunke FC, inicio">
            <Image source={require('../../../assets/images/yunke-logo.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.brandText}>
              YUNKE <Text style={styles.brandAccent}>FC</Text>
            </Text>
          </Pressable>
        </Link>

        {isCompact ? (
          <Pressable
            onPress={() => setMenuOpen((open) => !open)}
            style={styles.menuButton}
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            <Ionicons name={menuOpen ? 'close' : 'menu'} size={26} color={yunke.white} />
          </Pressable>
        ) : (
          <>
            <View style={styles.links}>
              {LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  style={StyleSheet.flatten([styles.link, link.match(pathname) && styles.linkActive])}
                >
                  {link.label}
                </Link>
              ))}
            </View>
            <Link href="/profile" style={styles.account}>
              {accountLabel}
            </Link>
          </>
        )}
      </WebContainer>

      {isCompact && menuOpen ? (
        <WebContainer style={styles.mobileMenu}>
          {[...LINKS, { label: accountLabel, href: '/profile' as Href, match: (p: string) => p === '/profile' }].map(
            (link) => (
              <Link
                key={link.label}
                href={link.href}
                onPress={() => setMenuOpen(false)}
                style={StyleSheet.flatten([styles.mobileLink, link.match(pathname) && styles.linkActive])}
              >
                {link.label}
              </Link>
            )
          )}
        </WebContainer>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#0D1530',
    zIndex: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: { width: 40, height: 40 },
  brandText: {
    fontSize: 20,
    fontFamily: 'Montserrat_900Black',
    color: yunke.white,
    letterSpacing: -0.5,
  },
  brandAccent: { color: yunke.gold },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  link: {
    fontSize: 15,
    fontFamily: 'Montserrat_600SemiBold',
    color: 'rgba(255,255,255,0.8)',
    paddingVertical: 10,
  },
  linkActive: { color: yunke.gold },
  account: {
    fontSize: 15,
    fontFamily: 'Montserrat_700Bold',
    color: '#0D1530',
    backgroundColor: yunke.gold,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileMenu: {
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  mobileLink: {
    fontSize: 16,
    fontFamily: 'Montserrat_600SemiBold',
    color: yunke.white,
    paddingVertical: 14,
  },
});
