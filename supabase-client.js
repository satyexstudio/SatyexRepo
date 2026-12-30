import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { CONFIG } from './config.js';

const SUPABASE_URL = String(CONFIG.supabaseUrl || '').trim();
const SUPABASE_KEY = String(CONFIG.supabaseAnonKey || '').trim();

export const isSupabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_KEY) &&
  SUPABASE_URL.startsWith('https://') &&
  !SUPABASE_URL.includes('PASTE_YOUR_NEW') &&
  !SUPABASE_KEY.includes('PASTE_YOUR_NEW');

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

function notConfiguredError() {
  return {
    ok: false,
    error: 'Supabase is not configured yet. Add your new URL & Anon Key in config.js.'
  };
}

export async function signInWithFacebook() {
  if (!supabase) return notConfiguredError();
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'facebook',
    options: { redirectTo, scopes: 'email,public_profile' }
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function checkIsAdmin(session) {
  if (!supabase || !session?.user) return false;
  if (session.user.app_metadata?.role === 'admin') return true;
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error) return false;
    return Boolean(data?.user_id);
  } catch {
    return false;
  }
}

export async function createOrder({ session, name, phone, service, details }) {
  if (!supabase) return notConfiguredError();
  if (!session?.user) return { ok: false, error: 'Please sign in first to place an order.' };

  const { data, error } = await supabase
    .from('orders')
    .insert({
      user_id: session.user.id,
      user_email: session.user.email || '',
      name: String(name).trim(),
      phone: String(phone).trim(),
      service: String(service).trim(),
      details: String(details).trim(),
      status: 'Pending'
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, message: `Order #${data.id} placed! Track live status in My Orders.` };
}

export async function fetchMyOrders(session) {
  if (!supabase) return { ...notConfiguredError(), data: [] };
  if (!session?.user) return { ok: false, error: 'Sign in required.', data: [] };

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message, data: [] };
  return { ok: true, data: data || [] };
}

export async function fetchAllOrdersAdmin(session) {
  if (!supabase) return { ...notConfiguredError(), data: [] };
  if (!session?.user) return { ok: false, error: 'Admin login required.', data: [] };

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message, data: [] };
  return { ok: true, data: data || [] };
}

export async function updateOrderStatusAdmin(orderId, status) {
  if (!supabase) return notConfiguredError();
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, message: `Order #${orderId} updated to ${status}.` };
}

export async function deleteOrderAdmin(orderId) {
  if (!supabase) return notConfiguredError();
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Order #${orderId} deleted.` };
}

export function subscribeToOrders(onChange) {
  if (!supabase || typeof onChange !== 'function') return () => {};
  const channel = supabase
    .channel('satyex-v2-orders-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onChange)
    .subscribe();
  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {
      // ignore
    }
  };
}

export async function saveLogoToVault({ session, brandName, tagline, prompt, styleSummary }) {
  if (!supabase) return notConfiguredError();
  if (!session?.user) return { ok: false, error: 'Sign in to save logos.' };

  const { data, error } = await supabase
    .from('saved_logos')
    .insert({
      user_id: session.user.id,
      brand_name: (brandName || 'Satyex Brand').trim(),
      tagline: (tagline || '').trim(),
      prompt: (prompt || '').trim(),
      style_summary: styleSummary || 'Gemini AI • 512x512'
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, message: 'Logo saved to your Vault!' };
}

export async function fetchSavedLogos(session) {
  if (!supabase || !session?.user) return { ok: false, data: [] };
  const { data, error } = await supabase
    .from('saved_logos')
    .select('*')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message, data: [] };
  return { ok: true, data: data || [] };
}

export async function deleteSavedLogo(logoId) {
  if (!supabase) return notConfiguredError();
  const { error } = await supabase.from('saved_logos').delete().eq('id', logoId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: 'Logo deleted.' };
}

export async function saveChatbotLead({ session, userMessage, botReply, topic }) {
  if (!supabase) return;
  try {
    await supabase.from('chatbot_leads').insert({
      user_id: session?.user?.id || null,
      sender_email: session?.user?.email || null,
      topic: topic || 'General',
      user_message: String(userMessage).trim(),
      bot_reply: String(botReply).trim()
    });
  } catch {
    // non-blocking
  }
}
