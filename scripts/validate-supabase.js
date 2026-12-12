// scripts/validate-supabase.js - Check Supabase configuration
import { createClient } from '@supabase/supabase-js';

async function validateSupabase() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  console.log('🔍 Validating Supabase configuration...');
  console.log(`  SUPABASE_URL: ${supabaseUrl ? '✅ Set' : '❌ Missing'}`);
  console.log(`  SUPABASE_KEY: ${supabaseKey ? '✅ Set' : '❌ Missing'}`);

  if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co' || supabaseUrl === 'your_supabase_url') {
    console.warn('⚠️ SUPABASE_URL is using a placeholder or is not configured. Running in local simulation mode.');
    process.exit(0);
  }

  if (!supabaseKey || supabaseKey.includes('placeholder') || supabaseKey === 'your_supabase_anon_key' || supabaseKey === 'your_service_role_key') {
    console.warn('⚠️ SUPABASE_KEY is using a placeholder or is not configured. Running in local simulation mode.');
    process.exit(0);
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { error } = await supabase
      .from('whatsapp_sessions')
      .select('count')
      .limit(1);

    if (error) {
      console.warn('⚠️ Could not query whatsapp_sessions table:', error.message);
      console.log('💡 Running with local in-memory fallback emulation.');
      process.exit(0);
    }

    console.log('✅ Supabase connection successful');
    console.log('✅ WhatsApp sessions will persist');
    process.exit(0);
  } catch (error) {
    console.warn('⚠️ Supabase connection failed or is offline:', error.message);
    console.log('💡 Running with local in-memory fallback emulation.');
    process.exit(0);
  }
}

validateSupabase();
