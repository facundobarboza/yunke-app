import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import * as ExpoLinking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../src/hooks/useAuth';
import { useFeatureFlag } from '../../src/hooks/useFeatureFlag';
import { usePermission } from '../../src/hooks/usePermission';
import { supabase } from '../../src/supabase';
import { showAlert } from '@/src/lib/ui/showAlert';
import { deleteOwnAccount } from '@/src/lib/auth/deleteAccount';

export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, profile, loading, isAuthenticated, isAdmin } = useAuth();
  const canManageRoles = usePermission('gestionar_roles');
  const canManagePermissions = usePermission('gestionar_permisos');
  const canTakeAttendance = usePermission('tomar_asistencia');
  const [formLoading, setFormLoading] = useState(false);
  const router = useRouter();
  const { isEnabled: showMembershipBanner } = useFeatureFlag('show_membership_banner');

  // Estados para el formulario de auth
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [telefono, setTelefono] = useState('');
  const [dni, setDni] = useState('');

  // Estados para modal de "Olvidé mi contraseña"
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [loadingForgot, setLoadingForgot] = useState(false);

  const [loadingPago, setLoadingPago] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleAuth = async () => {
    if (!email || !password) {
      showAlert('Error', 'Por favor ingresa email y contraseña');
      return;
    }
    setFormLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        if (!nombre || !apellido || !telefono || !dni) {
          showAlert('Error', 'Todos los campos son obligatorios');
          setFormLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          showAlert('Error', 'Las contraseñas no coinciden');
          setFormLoading(false);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { nombre, apellido } },
        });
        if (error) throw error;

        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert(
            {
              id: data.user.id,
              email,
              nombre,
              apellido,
              telefono,
              dni,
              is_socio: false,
            },
            { onConflict: 'id' },
          );

          if (profileError) {
            throw profileError;
          }
        }

        showAlert('Éxito', 'Revisa tu email para confirmar tu cuenta si es necesario.');
      }
    } catch (error: any) {
      showAlert('Error de autenticación', error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setEmail(''); setPassword(''); setConfirmPassword(''); setNombre(''); setApellido(''); setTelefono(''); setDni('');
  };

  const handleDeleteAccount = () => {
    if (!user) return;
    showAlert(
      'Eliminar cuenta',
      'Se borrarán tu cuenta y tus datos personales de forma permanente. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            try {
              await deleteOwnAccount(user.id);
              setEmail(''); setPassword(''); setConfirmPassword(''); setNombre(''); setApellido(''); setTelefono(''); setDni('');
              showAlert('Cuenta eliminada', 'Tu cuenta y tus datos fueron eliminados.');
            } catch (error: any) {
              showAlert('Error', 'No se pudo eliminar la cuenta: ' + error.message);
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ],
    );
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    
    const redirectTo = ExpoLinking.createURL('reset-password');
    
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo,
    });
    if (error) showAlert('Error', error.message);
    else showAlert('Email enviado', 'Revisa tu correo para restablecer la contraseña.');
  };

  const handleForgotPassword = async () => {
    if (!forgotEmail) {
      showAlert('Error', 'Por favor ingresa tu email');
      return;
    }

    setLoadingForgot(true);
    try {
      const redirectTo = ExpoLinking.createURL('reset-password');
      
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo,
      });

      if (error) throw error;

      showAlert(
        'Email enviado',
        'Revisa tu correo para restablecer la contraseña.',
        [{ text: 'OK', onPress: () => { setShowForgotModal(false); setForgotEmail(''); } }]
      );
    } catch (error: any) {
      showAlert('Error', error.message || 'No se pudo enviar el correo de recuperación.');
    } finally {
      setLoadingForgot(false);
    }
  };

  const handlePagarCuota = async () => {
    if (!user?.email) return;
    setLoadingPago(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: { 
          email: user.email, 
          nombre: profile?.nombre || '', 
          apellido: profile?.apellido || '' 
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.init_point) await Linking.openURL(data.init_point);
    } catch (error: any) {
      showAlert('Error', error.message);
    } finally {
      setLoadingPago(false);
    }
  };

  // =================================================================
  // LOADING — initial auth check
  // =================================================================
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface }}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
      </View>
    );
  }

  // =================================================================
  // UI: LOGIN / REGISTRO
  // =================================================================
  if (!isAuthenticated) {
    const authForm = (
      <>
            <View style={styles.inputGroup}>
              {!isLogin && (
                <>
                  <View style={styles.inputRow}>
                    <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
                    <TextInput style={styles.inputWithIcon} placeholder="Nombre" placeholderTextColor={colors.textSecondary} value={nombre} onChangeText={setNombre} />
                  </View>
                  <View style={styles.inputDivider} />
                  <View style={styles.inputRow}>
                    <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
                    <TextInput style={styles.inputWithIcon} placeholder="Apellido" placeholderTextColor={colors.textSecondary} value={apellido} onChangeText={setApellido} />
                  </View>
                  <View style={styles.inputDivider} />
                  <View style={styles.inputRow}>
                    <Ionicons name="call-outline" size={18} color={colors.textSecondary} />
                    <TextInput style={styles.inputWithIcon} placeholder="Teléfono" placeholderTextColor={colors.textSecondary} value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" />
                  </View>
                  <View style={styles.inputDivider} />
                  <View style={styles.inputRow}>
                    <Ionicons name="card-outline" size={18} color={colors.textSecondary} />
                    <TextInput style={styles.inputWithIcon} placeholder="DNI" placeholderTextColor={colors.textSecondary} value={dni} onChangeText={setDni} keyboardType="numeric" maxLength={8} />
                  </View>
                  <View style={styles.inputDivider} />
                </>
              )}
              <View style={styles.inputRow}>
                <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                <TextInput style={styles.inputWithIcon} placeholder="Email" placeholderTextColor={colors.textSecondary} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
              </View>
              <View style={styles.inputDivider} />
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
                <TextInput style={styles.inputWithIcon} placeholder="Contraseña" placeholderTextColor={colors.textSecondary} value={password} onChangeText={setPassword} secureTextEntry />
              </View>
              {!isLogin && (
                <>
                  <View style={styles.inputDivider} />
                  <View style={styles.inputRow}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
                    <TextInput style={styles.inputWithIcon} placeholder="Repetir contraseña" placeholderTextColor={colors.textSecondary} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
                  </View>
                </>
              )}
            </View>

            <Pressable style={styles.primaryButton} onPress={handleAuth} disabled={formLoading}>
              {formLoading ? <ActivityIndicator color={yunke.white} /> : <Text style={styles.primaryButtonText}>{isLogin ? 'Entrar' : 'Registrarme'}</Text>}
            </Pressable>

            {isLogin && (
              <Pressable style={styles.forgotButton} onPress={() => setShowForgotModal(true)}>
                <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
              </Pressable>
            )}

            <Pressable style={styles.switchButton} onPress={() => setIsLogin(!isLogin)}>
              <Text style={styles.switchText}>{isLogin ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}</Text>
            </Pressable>
      </>
    );

    // Modal de "Olvidé mi contraseña"
    const forgotModal = (
        <Modal
          visible={showForgotModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowForgotModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Recuperar Contraseña</Text>
              <Text style={styles.modalSubtitle}>Ingresa tu email y te enviaremos un enlace para restablecer tu contraseña</Text>
            
              <View style={styles.modalInputRow}>
                <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                <TextInput 
                  style={styles.modalInput} 
                  placeholder="Tu email" 
                  placeholderTextColor={colors.textSecondary} 
                  value={forgotEmail} 
                  onChangeText={setForgotEmail} 
                  autoCapitalize="none" 
                  keyboardType="email-address"
                  autoFocus
                />
              </View>

              <Pressable style={styles.modalButton} onPress={handleForgotPassword} disabled={loadingForgot}>
                {loadingForgot ? (
                  <ActivityIndicator color={yunke.white} />
                ) : (
                  <Text style={styles.modalButtonText}>Enviar enlace</Text>
                )}
              </Pressable>

              <Pressable style={styles.modalCancelButton} onPress={() => { setShowForgotModal(false); setForgotEmail(''); }}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
    );

    // Web: same form inside the site's page frame
    if (Platform.OS === 'web') {
      return (
        <>
          <WebPage
            narrow
            header={
              <WebPageHeader
                eyebrow="MI CUENTA"
                title={isLogin ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}
                subtitle="Accedé a tu carnet digital de socio y a tus datos personales."
              />
            }
          >
            <View style={styles.webAuthCard}>{authForm}</View>
          </WebPage>
          {forgotModal}
        </>
      );
    }

    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
      <ScrollView style={styles.authContainer} contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 + insets.bottom }}>
        {/* Header con gradiente */}
        <LinearGradient
          colors={yunke.gradientHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.authHeader, { paddingTop: insets.top }]}
        >
          <Image 
            source={require('../../assets/images/yunke-logo.png')} 
            style={styles.authLogo} 
            resizeMode="contain" 
          />
        </LinearGradient>

        <View style={styles.authContent}>
          <Text style={styles.title}>Bienvenido</Text>
          <Text style={styles.subtitle}>{isLogin ? 'Inicie sesión' : 'Cree su cuenta'}</Text>

          {authForm}
        </View>
      </ScrollView>

      {forgotModal}
      </KeyboardAvoidingView>
    );
  }

  // =================================================================
  // UI: PERFIL LOGUEADO
  // =================================================================
  const profileBody = (
    <>
      
        {/* BANNER: SOCIO O NO SOCIO */}
        {profile?.is_socio ? (
          // CARNET DIGITAL (SI ES SOCIO) - Siempre visible si es socio
          <View style={styles.card}>
            <LinearGradient
              colors={yunke.gradientHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardGradient}
            >
              {/* Franja dorada superior */}
              <View style={styles.cardGoldBar} />

              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.cardClubName}>CLUB YUNKE</Text>
                  <Text style={styles.cardClubSub}>Carnet digital de socio</Text>
                </View>
                <View style={styles.cardCrest}>
                  <Ionicons name="star" size={22} color={yunke.gold} />
                </View>
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.cardName}>{profile?.nombre || 'Sin nombre'} {profile?.apellido || ''}</Text>
                <Text style={styles.cardDni}>DNI {profile?.dni || 'No registrado'}</Text>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.cardStatusLabel}>ESTADO</Text>
                <View style={styles.statusBadge}>
                  <Ionicons name="checkmark-circle" size={13} color={yunke.dark} />
                  <Text style={styles.statusText}>SOCIO ACTIVO</Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        ) : showMembershipBanner ? (
          // BANNER HACERSE SOCIO (SI NO ES SOCIO Y FLAG ESTÁ HABILITADO)
          <View style={styles.bannerCard}>
            <LinearGradient
              colors={yunke.gradientRed}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.bannerGradient}
            >
              <Ionicons name="star" size={36} color={yunke.white} style={{ marginBottom: 12 }} />
              <Text style={styles.bannerTitle}>¡Aún no eres socio!</Text>
              <Text style={styles.bannerText}>Hazte socio del Club Yunke para disfrutar de beneficios, apoyar al club y obtener tu carnet digital.</Text>
              <Pressable style={styles.payButton} onPress={handlePagarCuota} disabled={loadingPago}>
                {loadingPago ? <ActivityIndicator color={yunke.white} /> : <Text style={styles.payButtonText}>Pagar Cuota Anual</Text>}
              </Pressable>
            </LinearGradient>
          </View>
        ) : null}

        {/* APARIENCIA: 3-state theme toggle (system -> light -> dark -> system) */}
        <Text style={styles.sectionTitle}>APARIENCIA</Text>
        <Pressable
          style={styles.menuRow}
          onPress={() => setMode(mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system')}
        >
          <View style={styles.menuIconContainer}>
            <Ionicons
              name={mode === 'system' ? 'contrast-outline' : mode === 'light' ? 'sunny-outline' : 'moon-outline'}
              size={18}
              color={colors.primaryLight}
            />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuText}>Tema</Text>
            <Text style={styles.menuSubtext}>
              {mode === 'system' ? 'Automático (sistema)' : mode === 'light' ? 'Claro' : 'Oscuro'}
            </Text>
          </View>
          <Ionicons name="sync-outline" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* DATOS PERSONALES */}
        <Text style={styles.sectionTitle}>CUENTA</Text>
        <Pressable style={styles.menuRow} onPress={() => router.push('/edit-profile')}>
          <View style={styles.menuIconContainer}>
            <Ionicons name="person-outline" size={18} color={colors.primaryLight} />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuText}>Datos Personales</Text>
            <Text style={styles.menuSubtext}>{profile?.nombre || 'Sin nombre'} {profile?.apellido || ''}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* SEGURIDAD */}
        <Text style={styles.sectionTitle}>SEGURIDAD</Text>
        <Pressable style={styles.menuRow} onPress={handleResetPassword}>
          <View style={styles.menuIconContainer}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.primaryLight} />
          </View>
          <Text style={styles.menuText}>Restablecer contraseña</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* Admin tools are mobile-only for now: on web, admins only see a note */}
        {isAdmin && Platform.OS === 'web' && (
          <View>
            <Text style={styles.sectionTitle}>ADMINISTRACIÓN</Text>
            <View style={styles.menuRow}>
              <View style={styles.menuIconContainer}>
                <Ionicons name="phone-portrait-outline" size={18} color={colors.primaryLight} />
              </View>
              <Text style={styles.menuText}>La administración está disponible en la app móvil.</Text>
            </View>
          </View>
        )}

        {/* MENÚ DE ADMINISTRACIÓN (Solo visible si tiene permiso ver_admin) */}
        {isAdmin && Platform.OS !== 'web' && (
          <View>
            <Text style={styles.sectionTitle}>ADMINISTRACIÓN</Text>
          
            <Pressable style={styles.menuRow} onPress={() => router.push('/admin/players')}>
              <View style={[styles.menuIconContainer, styles.menuIconRed]}>
                <Ionicons name="people-outline" size={18} color={yunke.red} />
              </View>
              <Text style={styles.menuText}>Gestionar Plantilla</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </Pressable>

            <Pressable style={styles.menuRow} onPress={() => router.push('/admin/matches')}>
              <View style={[styles.menuIconContainer, styles.menuIconRed]}>
                <Ionicons name="calendar-outline" size={18} color={yunke.red} />
              </View>
              <Text style={styles.menuText}>Gestionar Partidos</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </Pressable>

            <Pressable style={styles.menuRow} onPress={() => router.push('/admin/sponsors')}>
              <View style={[styles.menuIconContainer, styles.menuIconRed]}>
                <Ionicons name="business-outline" size={18} color={yunke.red} />
              </View>
              <Text style={styles.menuText}>Gestionar Sponsors</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </Pressable>

            <Pressable style={styles.menuRow} onPress={() => router.push('/admin/benefits')}>
              <View style={[styles.menuIconContainer, styles.menuIconGold]}>
                <Ionicons name="gift-outline" size={18} color={yunke.gold} />
              </View>
              <Text style={styles.menuText}>Gestionar Beneficios</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </Pressable>

            {canTakeAttendance && (
              <Pressable style={styles.menuRow} onPress={() => router.push('/attendance')}>
                <View style={[styles.menuIconContainer, styles.menuIconRed]}>
                  <Ionicons name="clipboard-outline" size={18} color={yunke.red} />
                </View>
                <Text style={styles.menuText}>Tomar Asistencia</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </Pressable>
            )}

            {canManageRoles && (
              <Pressable style={styles.menuRow} onPress={() => router.push('/admin/roles')}>
                <View style={[styles.menuIconContainer, { backgroundColor: yunke.primary + '20' }]}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={colors.primaryLight} />
                </View>
                <Text style={styles.menuText}>Gestionar Roles</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </Pressable>
            )}

            {canManagePermissions && (
              <Pressable style={styles.menuRow} onPress={() => router.push('/admin/permissions')}>
                <View style={[styles.menuIconContainer, { backgroundColor: yunke.primary + '20' }]}>
                  <Ionicons name="key-outline" size={18} color={colors.primaryLight} />
                </View>
                <Text style={styles.menuText}>Gestionar Permisos</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </Pressable>
            )}

            {canManageRoles && (
              <Pressable style={styles.menuRow} onPress={() => router.push('/admin/users')}>
                <View style={[styles.menuIconContainer, { backgroundColor: yunke.primary + '20' }]}>
                  <Ionicons name="people-circle-outline" size={18} color={colors.primaryLight} />
                </View>
                <Text style={styles.menuText}>Gestionar Usuarios</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>
        )}

        {/* CERRAR SESIÓN */}
        <Pressable style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={18} color={yunke.red} />
          <Text style={styles.signOutText}>Cerrar Sesión</Text>
        </Pressable>

        {/* ELIMINAR CUENTA (admin accounts are blocked, also enforced by the RPC) */}
        {isAdmin ? (
          <Text style={styles.deleteAccountNote}>
            Las cuentas de administrador no se pueden eliminar desde la app.
          </Text>
        ) : (
          <Pressable
            style={styles.deleteAccountButton}
            onPress={handleDeleteAccount}
            disabled={deletingAccount}
            accessibilityRole="button"
          >
            {deletingAccount ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <Text style={styles.deleteAccountText}>Eliminar cuenta</Text>
            )}
          </Pressable>
        )}
    </>
  );

  // Web: the site's page frame replaces the phone header
  if (Platform.OS === 'web') {
    return (
      <WebPage
        narrow
        header={
          <WebPageHeader
            eyebrow="MI CUENTA"
            title={`${profile?.nombre || 'Sin nombre'} ${profile?.apellido || ''}`.trim()}
            subtitle={user?.email ?? undefined}
          />
        }
      >
        {/* The cards carry their own 24 px side margins for phones; the web column already has a gutter */}
        <View style={styles.webBleed}>{profileBody}</View>
      </WebPage>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={{
        paddingBottom: Platform.OS === 'android' ? 200 : 120
      }}
    >
      {/* Header con gradiente */}
      <LinearGradient
        colors={yunke.gradientHeader}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top }]}
      >
        <View style={styles.headerContent}>
          <View style={styles.avatarContainer}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(profile?.nombre || 'U').charAt(0)}</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerTitle}>{profile?.nombre || 'Sin nombre'} {profile?.apellido || ''}</Text>
          <Text style={styles.headerSubtitle}>{user?.email}</Text>
        </View>
      </LinearGradient>
      {profileBody}
    </ScrollView>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
  // --- Login Premium ---
  authContainer: { flex: 1, backgroundColor: theme.surface },
  authHeader: {
    paddingTop: 80,
    paddingBottom: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  authLogo: {
    width: 100,
    height: 100,
  },
  webAuthCard: {
    backgroundColor: theme.card,
    borderRadius: 20,
    paddingVertical: 28,
  },
  webBleed: { marginHorizontal: -24, marginTop: -20 },
  authContent: {
    paddingHorizontal: 24,
    paddingTop: 30,
  },
  title: { 
    fontSize: 28, 
    fontFamily: 'Montserrat_900Black', 
    color: theme.text, 
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: { 
    fontSize: 15, 
    fontFamily: 'Montserrat_400Regular',
    color: theme.textSecondary, 
    textAlign: 'center', 
    marginBottom: 30, 
    marginTop: 4 
  },
  inputGroup: { 
    backgroundColor: theme.card, 
    borderRadius: 16, 
    paddingHorizontal: 16, 
    marginBottom: 20,
    marginHorizontal: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
  },
  input: { 
    height: 50, 
    fontSize: 16, 
    fontFamily: 'Montserrat_400Regular',
    color: theme.text 
  },
  inputWithIcon: {
    flex: 1,
    height: 50,
    fontSize: 16,
    fontFamily: 'Montserrat_400Regular',
    color: theme.text,
  },
  inputDivider: { height: 1, backgroundColor: theme.border },
  primaryButton: { 
    backgroundColor: yunke.primary, 
    height: 52, 
    borderRadius: 14, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 15,
    marginHorizontal: 24,
    shadowColor: yunke.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: { 
    color: yunke.white, 
    fontSize: 16, 
    fontFamily: 'Montserrat_600SemiBold' 
  },
  switchButton: { alignItems: 'center', marginTop: 10, marginBottom: 40 },
  switchText: { color: yunke.primary, fontSize: 15, fontFamily: 'Montserrat_500Medium' },
  forgotButton: { alignItems: 'center', marginTop: 5 },
  forgotText: { color: theme.textSecondary, fontSize: 14, fontFamily: 'Montserrat_400Regular', textDecorationLine: 'underline' },

  // --- Modal Recuperar Contraseña ---
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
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
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Montserrat_700Bold',
    color: theme.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  modalInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.border,
  },
  modalInput: {
    flex: 1,
    height: 50,
    fontSize: 16,
    fontFamily: 'Montserrat_400Regular',
    color: theme.text,
    marginLeft: 10,
  },
  modalButton: {
    backgroundColor: yunke.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  modalButtonText: {
    color: yunke.white,
    fontSize: 16,
    fontFamily: 'Montserrat_600SemiBold',
  },
  modalCancelButton: {
    alignItems: 'center',
    padding: 12,
  },
  modalCancelText: {
    color: theme.textSecondary,
    fontSize: 14,
    fontFamily: 'Montserrat_500Medium',
  },

  // --- Perfil Premium ---
  container: { flex: 1, backgroundColor: theme.surface },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  headerContent: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: {
    fontSize: 32,
    fontFamily: 'Montserrat_700Bold',
    color: yunke.white,
  },
  headerTitle: { 
    fontSize: 24, 
    fontFamily: 'Montserrat_700Bold', 
    color: yunke.white,
    letterSpacing: -0.5,
  },
  headerSubtitle: { 
    fontSize: 14, 
    fontFamily: 'Montserrat_400Regular',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  
  // Carnet Socio Premium
  card: { 
    borderRadius: 20, 
    marginHorizontal: 24,
    marginTop: 20,
    overflow: 'hidden',
    shadowColor: theme.dark, 
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.25, 
    shadowRadius: 20, 
    elevation: 10, 
  },
  cardGradient: {
    padding: 24,
    paddingTop: 0,
  },
  cardGoldBar: {
    height: 6,
    backgroundColor: yunke.gold,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    marginHorizontal: -24,
    marginBottom: 20,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardClubName: { color: yunke.gold, fontSize: 18, fontFamily: 'Montserrat_900Black', letterSpacing: 1.5 },
  cardClubSub: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontFamily: 'Montserrat_500Medium', marginTop: 3, letterSpacing: 0.5 },
  cardCrest: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { paddingBottom: 18, marginTop: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.15)' },
  cardName: { color: yunke.white, fontSize: 22, fontFamily: 'Montserrat_700Bold', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardDni: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontFamily: 'Montserrat_400Regular', marginTop: 6 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  cardStatusLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'Montserrat_600SemiBold', letterSpacing: 1, textTransform: 'uppercase' },
  statusBadge: { 
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 8, 
    backgroundColor: yunke.gold 
  },
  statusText: { color: yunke.dark, fontSize: 11, fontFamily: 'Montserrat_700Bold', letterSpacing: 0.5 },

  // Banner No Socio Premium
  bannerCard: { 
    marginHorizontal: 24,
    marginTop: 20,
    borderRadius: 20, 
    overflow: 'hidden',
    shadowColor: yunke.gold, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 12, 
    elevation: 8,
  },
  bannerGradient: {
    padding: 24,
    alignItems: 'center',
  },
  bannerTitle: { 
    fontSize: 20, 
    fontFamily: 'Montserrat_700Bold', 
    color: yunke.white, 
    marginBottom: 8 
  },
  bannerText: { 
    fontSize: 14, 
    fontFamily: 'Montserrat_400Regular',
    color: 'rgba(255,255,255,0.9)', 
    textAlign: 'center', 
    marginBottom: 20, 
    lineHeight: 20 
  },
  payButton: { 
    backgroundColor: yunke.white, 
    height: 50, 
    borderRadius: 14, 
    justifyContent: 'center', 
    alignItems: 'center', 
    width: '100%' 
  },
  payButtonText: { 
    color: yunke.gold, 
    fontSize: 16, 
    fontFamily: 'Montserrat_700Bold' 
  },

  // Edición de datos Premium
  sectionTitle: { 
    fontSize: 12, 
    fontFamily: 'Montserrat_600SemiBold', 
    color: theme.textSecondary, 
    textTransform: 'uppercase', 
    letterSpacing: 1,
    marginBottom: 12, 
    marginLeft: 28,
    marginTop: 24,
  },

  // Menú Premium
  menuRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.card, 
    borderRadius: 16, 
    paddingVertical: 16, 
    paddingHorizontal: 16, 
    gap: 12, 
    marginBottom: 12,
    marginHorizontal: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: yunke.primary + '12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIconRed: {
    backgroundColor: yunke.red + '12',
  },
  menuIconGold: {
    backgroundColor: yunke.gold + '20',
  },
  menuText: {
    fontSize: 15,
    fontFamily: 'Montserrat_500Medium',
    color: theme.text,
    flex: 1
  },
  menuTextContainer: {
    flex: 1,
  },
  menuSubtext: {
    fontSize: 13,
    fontFamily: 'Montserrat_400Regular',
    color: theme.textSecondary,
    marginTop: 2,
  },

  // Cerrar sesión Premium
  signOutButton: { 
    height: 52, 
    flexDirection: 'row',
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 8,
    backgroundColor: theme.card, 
    borderRadius: 16,
    marginHorizontal: 24,
    marginTop: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  signOutText: { 
    color: yunke.red, 
    fontSize: 15, 
    fontFamily: 'Montserrat_600SemiBold' 
  },
  deleteAccountButton: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 8,
  },
  deleteAccountText: {
    color: theme.textSecondary,
    fontSize: 13,
    fontFamily: 'Montserrat_500Medium',
    textDecorationLine: 'underline',
  },
  deleteAccountNote: {
    color: theme.textSecondary,
    fontSize: 12,
    fontFamily: 'Montserrat_500Medium',
    textAlign: 'center',
    marginHorizontal: 24,
    marginTop: 16,
  },
});
