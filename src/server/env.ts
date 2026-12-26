// Variables de entorno del Worker de Cloudflare.
// Los secretos solo se leen en el servidor y nunca se devuelven completos al navegador.
export type ServerEnv = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  CENTRALONE_API_KEY?: string;
  CENTRALONE_MARGIN_PERCENT?: string;
  BINANCE_API_KEY?: string;
  BINANCE_API_SECRET?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  URL?: string;
  DEPLOY_PRIME_URL?: string;
  SITE_URL?: string;
  ALLOWED_ORIGINS?: string;
};
