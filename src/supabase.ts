// src/supabase.ts
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';
// Platform-specific: SecureStore on native, localStorage on web (see sessionStorage.web.ts)
import { authSessionStorage, isServerRender } from './lib/auth/sessionStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authSessionStorage,
    // No refresh timers while statically rendering web pages in Node
    autoRefreshToken: !isServerRender,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});