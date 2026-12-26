// Variables de entorno del Worker de Cloudflare.
// Los secretos solo se leen en el servidor y nunca se devuelven completos al navegador.
export type ServerEnv = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  CENTRALONE_API_KEY?: string;
};
