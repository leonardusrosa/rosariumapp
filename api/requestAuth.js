import { createClient } from '@supabase/supabase-js';
function authClient() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase authentication unavailable');
  return createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
}
export async function authenticate(headers) {
  const token = /^Bearer\s+(\S+)$/i.exec(headers.authorization || '')?.[1];
  if (!token) return null;
  const {data,error} = await authClient().auth.getUser(token);
  return error ? null : data.user;
}
export function owns(user, claimed) { return !!user && user.id === claimed; }
export async function signInByUsername(storage, username, password) {
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > 254 || password.length > 1024) return null;
  const profile = await storage.getUserProfileByUsername(username);
  if (!profile?.email) return null;
  const { data, error } = await authClient().auth.signInWithPassword({ email:profile.email, password });
  if (error || !data.session) return null;
  return { access_token:data.session.access_token, refresh_token:data.session.refresh_token };
}
