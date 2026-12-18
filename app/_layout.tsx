import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_900Black,
  useFonts as useMontserrat,
} from '@expo-google-fonts/montserrat';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import 'react-native-reanimated';

import { WebNavbar } from '@/src/components/web/WebNavbar';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { AppThemeProvider, useThemeContext } from '@/src/contexts/ThemeContext';

const queryClient = new QueryClient();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [spaceMonoLoaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  const [montserratLoaded] = useMontserrat({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_900Black,
  });

  const loaded = spaceMonoLoaded && montserratLoaded;

  return (
    <AuthProvider>
      <AppThemeProvider>
        <RootLayoutNav fontsLoaded={loaded} />
      </AppThemeProvider>
    </AuthProvider>
  );
}

function RootLayoutNav({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { scheme, themeResolved } = useThemeContext();

  // Hold the splash screen until fonts AND the persisted theme are resolved
  // to avoid a flash of the wrong color scheme.
  useEffect(() => {
    if (fontsLoaded && themeResolved) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, themeResolved]);

  if (!fontsLoaded || !themeResolved) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <View style={{ flex: 1 }}>
          {/* Web: top navigation replaces the bottom tab bar */}
          {Platform.OS === 'web' && <WebNavbar />}
          <Stack
            screenOptions={{
              headerShown: false,
              // Screens open with the dark brand header in both themes, so default to light content.
              // With view controller-based status bar appearance, the native screen owns this style.
              statusBarStyle: 'light',
            }}
          >
            <Stack.Screen name="(tabs)" />
            {/* No brand header here: the top uses the theme surface, so follow the in-app theme. */}
            <Stack.Screen
              name="reset-password"
              options={{ statusBarStyle: scheme === 'dark' ? 'light' : 'dark' }}
            />
            <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          </Stack>
        </View>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
