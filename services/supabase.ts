import { createClient } from '@supabase/supabase-js';

// Configuration provided by user
// const SUPABASE_URL = 'https://najdtjscrwgiapcxzmls.supabase.co';
// const SUPABASE_KEY = 'sb_publishable_iLujbqQckLDxM3J-Ncy-Rw_PRwRLbLU';

const SUPABASE_URL = 'https://eftgwpgldhfgivbflulp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_hBFHZ9oPHMgvorfraR2P2Q_hN8163GE';



export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
  });
  if (error) throw error;
  return data;
};

export const signUpWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};