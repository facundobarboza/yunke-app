import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { yunke } from '../constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { supabase } from '../src/supabase';
import * as QueryParams from 'expo-auth-session/build/QueryParams';

/**
 * Parse query params and fragment from a deep link URL natively.
 * Handles both:
 *   - yunkeapp://reset-password?code=xxx  (PKCE)
 *   - yunkeapp://reset-password#access_token=xxx&refresh_token=xxx  (implicit)
 *
 * Falls back to the official expo-auth-session QueryParams parser first,
 * then merges manual parsing as a safety net for URLs that QueryParams
 * does not normalize (e.g. custom schemes).
 */
const parseUrlParams = (url: string): Record<string, string> => {
  const params: Record<string, string> = {};

  // Official parser from expo-auth-session (handles query + fragment + errorCode).
  try {
    const { params: officialParams } = QueryParams.getQueryParams(url);
    if (officialParams) {
      Object.entries(officialParams).forEach(([key, value]) => {
        if (key) params[key] = value ?? '';
      });
    }
  } catch {
    // Fall through to the manual parsing below.
  }

  // Parse query params (?key=value&key2=value2)
  const queryIndex = url.indexOf('?');
  if (queryIndex !== -1) {
    const queryPart = url.substring(queryIndex + 1);
    // Stop at fragment if present
    const fragmentIndex = queryPart.indexOf('#');
    const queryString = fragmentIndex !== -1 ? queryPart.substring(0, fragmentIndex) : queryPart;
    queryString.split('&').forEach((pair) => {
      const [key, ...rest] = pair.split('=');
      const value = rest.join('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    });
  }

  // Parse fragment (#key=value&key2=value2)
  const fragmentIndex = url.indexOf('#');
  if (fragmentIndex !== -1) {
    const fragmentString = url.substring(fragmentIndex + 1);
    fragmentString.split('&').forEach((pair) => {
      const [key, ...rest] = pair.split('=');
      const value = rest.join('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    });
  }

  return params;
};

/**
 * Create a session from a deep link URL.
 * Handles both PKCE flow (code in query params) and implicit flow (tokens in fragment).
 */
const unwrapExpoDevClientUrl = (url: string) => {
  let current = url;
  for (let i = 0; i < 5; i += 1) {
    try {
      const parsed = new URL(current);
      const nested = parsed.searchParams.get('url');
      if (!nested || nested === current) break;
      const decoded = decodeURIComponent(nested);
      current = decoded;
      continue;
    } catch {
      break;
    }
  }
  return current;
};

const isPasswordRecoveryDeepLink = (url: string) => {
  const effectiveUrl = unwrapExpoDevClientUrl(url);
  const params = parseUrlParams(effectiveUrl);
  return Boolean(params['code'] || params['token'] || params['access_token'] || params['error']);
};

const createSessionFromParams = async (params: Record<string, string>) => {

  // If Supabase returned an error (e.g. otp_expired), surface it to caller
  if (params['error']) {
    const errMsg = params['error_description'] || params['error'];
    throw new Error(errMsg || 'Recovery link invalid or expired');
  }

  // PKCE flow: exchange code or token for session
  // Supabase password recovery links may provide the PKCE token under the
  // `token` query param (e.g. token=pkce_...), so accept either `code` or
  // `token` here.
  const code = params['code'] || params['token'];
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      throw error;
    }
    return data.session;
  }

  // Implicit flow: use access_token from fragment
  const { access_token, refresh_token } = params;

  if (!access_token) {
    throw new Error('No code or access_token found in URL');
  }

  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) {
    throw error;
  }

  return data.session;
};

/**
 * Normalize expo-router search params (string | string[]) into plain strings.
 */
const extractParamsFromSearchParams = (
  searchParams: Record<string, string | string[]>
): Record<string, string> => {
  const params: Record<string, string> = {};
  Object.entries(searchParams).forEach(([key, value]) => {
    if (key) params[key] = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
  });
  return params;
};

const isRecoveryParams = (params: Record<string, string>) =>
  Boolean(params['code'] || params['token'] || params['access_token'] || params['error']);

/**
 * Supabase devuelve los errores de updateUser en inglés; traducimos los
 * mensajes conocidos al español del resto de la app.
 */
const translateAuthError = (message: string): string => {
  const map: Record<string, string> = {
    'New password should be different from the old password.': 'La nueva contraseña debe ser diferente a la vieja.',
    'Password should be at least 6 characters.': 'La contraseña debe tener al menos 6 caracteres.',
    'Password should be at least 12 characters.': 'La contraseña debe tener al menos 12 caracteres.',
    'Password cannot be the same as the old password.': 'La nueva contraseña no puede ser igual a la vieja.',
  };
  return map[message] || message;
};

export default function ResetPasswordScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  // Params of the deep link that navigated to this screen (works on cold AND
  // warm start: expo-router already routed the URL here, so code/token/error
  // are available without depending on the timing of Linking events).
  const searchParams = useLocalSearchParams<Record<string, string | string[]>>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [validToken, setValidToken] = useState(false);
  const [checking, setChecking] = useState(true);
  const handledRef = useRef(false);
  const recoveryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleParams = useCallback(async (params: Record<string, string>) => {
    if (handledRef.current) return;
    handledRef.current = true;

    try {
      await createSessionFromParams(params);
      setValidToken(true);
    } catch {
        // Fallback: check for existing session (user might already be logged in)
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setValidToken(true);
        } else {
          // Supabase link errors are technical English messages (otp_expired,
          // invalid flow state, ...); the user only needs to request a new link.
          Alert.alert('Error', 'El enlace de recuperación no es válido o ha expirado. Por favor solicitá uno nuevo.');
        }
    } finally {
      setChecking(false);
    }
  }, []);

  const handleUrl = useCallback(async (url: string) => {
    const effectiveUrl = unwrapExpoDevClientUrl(url);
    const params = parseUrlParams(effectiveUrl);
    await handleParams(params);
  }, [handleParams]);

  useEffect(() => {
    // PRIORITY 1: expo-router route params. The deep link navigated to this
    // screen, so its query params (code/token/error) are already here — both
    // on cold start and on warm start, where Linking.getInitialURL() returns
    // null and the url event can fire before this screen mounts.
    const routeParams = extractParamsFromSearchParams(searchParams);
    if (isRecoveryParams(routeParams)) {
      // Documented exception: this effect syncs with external systems (deep
      // link + Supabase session exchange); handleParams only sets state after
      // awaiting the exchange, and the exchange is one-shot, not cacheable data.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleParams(routeParams);
    } else {
      // PRIORITY 2: check initial URL (deep link on cold start)
      Linking.getInitialURL().then((url) => {
        if (url && isPasswordRecoveryDeepLink(url)) {
          handleUrl(url);
        } else {
          // No initial recovery link — check for existing session.
          // Do not lock out later URL events by setting handledRef when no URL is present.
          supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
              handledRef.current = true;
              setValidToken(true);
              setChecking(false);
            } else {
              // Keep checking open for a later deep link event.
              // On Android the deep link intent can arrive shortly after
              // getInitialURL resolves to null — give the URL event a window
              // before declaring the link invalid.
              const timeout = setTimeout(() => {
                if (!handledRef.current) {
                  setChecking(false);
                }
              }, 4000);
              // @ts-ignore stored so the timeout can be cancelled on unmount
              recoveryTimeoutRef.current = timeout;
            }
          });
        }
      });
    }

    // PRIORITY 3: listen for URL events (deep link on warm start / already running)
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (isPasswordRecoveryDeepLink(url)) {
        handleUrl(url);
      }
    });

    // 3. Also listen for auth state changes (PASSWORD_RECOVERY event)
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!handledRef.current && event === 'PASSWORD_RECOVERY' && session) {
          handledRef.current = true;
          setValidToken(true);
          setChecking(false);
        }
      }
    );

    return () => {
      subscription.remove();
      authSub.unsubscribe();
      // @ts-ignore clear pending timeout
      if (recoveryTimeoutRef.current) clearTimeout(recoveryTimeoutRef.current);
    };
  }, [handleParams, handleUrl, searchParams]);

  const handleResetPassword = async () => {
    if (!password || !confirmPassword) {
      Alert.alert('Error', 'Por favor completa ambos campos.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      Alert.alert(
        'Éxito',
        'Tu contraseña ha sido actualizada correctamente.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)'),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', translateAuthError(error.message || 'No se pudo actualizar la contraseña.'));
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
        <Text style={styles.loadingText}>Verificando enlace...</Text>
      </View>
    );
  }

  if (!validToken) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.errorText}>El enlace de recuperación no es válido o ha expirado.</Text>
          <View style={styles.button} onTouchEnd={() => router.replace('/(tabs)')}>
            <Text style={styles.buttonText}>Volver al inicio</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Restablecer Contraseña</Text>
        <Text style={styles.subtitle}>Ingresa tu nueva contraseña</Text>

        <TextInput
          style={styles.input}
          placeholder="Nueva contraseña"
          placeholderTextColor={colors.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Confirmar contraseña"
          placeholderTextColor={colors.textSecondary}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        <View style={styles.button} onTouchEnd={handleResetPassword}>
          {loading ? (
            <ActivityIndicator color={yunke.white} />
          ) : (
            <Text style={styles.buttonText}>Actualizar Contraseña</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.surface,
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: theme.card,
    borderRadius: 20,
    padding: 32,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Montserrat_700Bold',
    color: theme.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.border,
  },
  button: {
    backgroundColor: yunke.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: yunke.white,
    fontSize: 16,
    fontFamily: 'Montserrat_600SemiBold',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: theme.textSecondary,
  },
  errorText: {
    fontSize: 16,
    color: theme.error,
    textAlign: 'center',
    marginBottom: 16,
  },
});
