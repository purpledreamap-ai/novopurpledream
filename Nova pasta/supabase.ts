
import { createClient } from '@supabase/supabase-js';

/**
 * CONFIGURAÇÃO DE CONEXÃO SUPABASE - PURPLEDREAM v2
 * 
 * Esta chave é a "Anon Key" necessária para que o front-end 
 * se comunique com o banco de dados.
 */

// A URL do seu projeto Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://brbqhbghvuhvmelmvoyx.supabase.co';

// A Chave Anon Completa (O "restante" que você pediu está aqui)
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJyYnFoYmdodnVodm1lbG12b3l4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4ODEyNDgsImV4cCI6MjA4MjQ1NzI0OH0.BqIuqdYUhsAvRWnf57Xro_TjpLikFG4Urcoj0NIFkOs';

// Inicialização do cliente
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Log para confirmar que o app está tentando se conectar (apenas em desenvolvimento)
if (process.env.NODE_ENV === 'development') {
  console.log('--- PurpleDream v2 Sync ---');
  console.log('Target URL:', supabaseUrl);
  console.log('Status: Conexão Inicializada');
}
