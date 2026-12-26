import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleCentralOne, handleCentralOneCatalog } from '../src/server/central-one.ts';
import { handleCreatePayment } from '../src/server/create-payment.ts';
import { handleExchangeRates } from '../src/server/exchange-rates.ts';
import { handlePublicConfig } from '../src/server/public-config.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Cloudflare API handlers', () => {
  describe('public config', () => {
    it('returns only the public Supabase URL and publishable key', async () => {
      const response = handlePublicConfig('GET', {
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'publishable-key'
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('content-type')).toContain('application/json');
      await expect(response.json()).resolves.toEqual({
        url: 'https://example.supabase.co',
        key: 'publishable-key'
      });
    });

    it('never exposes a service role key present in the environment', async () => {
      const env = {
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret'
      };

      const response = handlePublicConfig('GET', env);
      const body = await response.text();

      expect(response.status).toBe(200);
      expect(body).not.toContain('service-role-secret');
      expect(JSON.parse(body)).toEqual({
        url: 'https://example.supabase.co',
        key: 'publishable-key'
      });
    });

    it('returns 503 with no-store when Supabase configuration is missing', async () => {
      const response = handlePublicConfig('GET', {});

      expect(response.status).toBe(503);
      expect(response.headers.get('cache-control')).toBe('no-store');
      await expect(response.json()).resolves.toEqual({
        error: 'Falta configurar Supabase en el servidor.'
      });
    });

    it('rejects non-GET methods with 405 and an Allow header', async () => {
      const response = handlePublicConfig('POST', {
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'publishable-key'
      });

      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('GET');
      expect(response.headers.get('cache-control')).toBe('no-store');
      await expect(response.json()).resolves.toEqual({ error: 'Método no permitido' });
    });
  });

  describe('exchange rates', () => {
    it('returns Binance P2P rates with public cache headers', async () => {
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
        const fiat = new URL(String(input)).searchParams.get('fiat');
        return new Response(
          JSON.stringify({ data: [{ price: fiat === 'VES' ? '3,650.50' : '4,050.25' }] }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      });

      const response = await handleExchangeRates('GET', {
        fetchImpl: fetchImpl as unknown as typeof fetch
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('public, max-age=60, s-maxage=60');
      expect(response.headers.get('access-control-allow-origin')).toBe('*');
      const body = (await response.json()) as {
        source: string;
        tradeType: string;
        updatedAt: string;
        rates: { VES: number | null; COP: number | null };
      };
      expect(body.source).toBe('Binance P2P');
      expect(body.tradeType).toBe('SELL');
      expect(body.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(body.rates).toEqual({ VES: 3650.5, COP: 4050.25 });

      const urls = fetchImpl.mock.calls.map(([input]) => new URL(String(input)));
      expect(urls.map((url) => url.searchParams.get('fiat')).sort()).toEqual(['COP', 'VES']);
      for (const url of urls) {
        expect(url.origin + url.pathname).toBe(
          'https://www.binance.com/bapi/c2c/v1/public/c2c/agent/quote-price'
        );
        expect(url.searchParams.get('asset')).toBe('USDT');
        expect(url.searchParams.get('tradeType')).toBe('SELL');
      }
    });

    it('keeps a successful rate when the other currency fails', async () => {
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
        const fiat = new URL(String(input)).searchParams.get('fiat');
        if (fiat === 'COP') return new Response('unavailable', { status: 503 });
        return new Response(JSON.stringify({ data: [{ price: '3650' }] }), { status: 200 });
      });

      const response = await handleExchangeRates('GET', {
        fetchImpl: fetchImpl as unknown as typeof fetch
      });

      expect(response.status).toBe(200);
      const body = (await response.json()) as { rates: { VES: number | null; COP: number | null } };
      expect(body.rates).toEqual({ VES: 3650, COP: null });
    });

    it('returns 502 with null rates when every quote fails', async () => {
      const fetchImpl = vi.fn(async () => {
        throw new Error('network down');
      });

      const response = await handleExchangeRates('GET', {
        fetchImpl: fetchImpl as unknown as typeof fetch
      });

      expect(response.status).toBe(502);
      const body = (await response.json()) as { rates: { VES: number | null; COP: number | null } };
      expect(body.rates).toEqual({ VES: null, COP: null });
    });

    it('rejects non-GET methods with 405', async () => {
      const response = await handleExchangeRates('POST');
      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('GET');
    });
  });

  describe('Central One endpoints', () => {
    it('returns 503 for both endpoints when CENTRALONE_API_KEY is missing', async () => {
      for (const handler of [handleCentralOne, handleCentralOneCatalog]) {
        const response = await handler('GET', {});
        expect(response.status).toBe(503);
        expect(response.headers.get('cache-control')).toBe('no-store');
        await expect(response.json()).resolves.toEqual({ error: 'Falta configurar la API' });
      }
    });

    it('forwards the bearer secret to the coverage endpoint', async () => {
      const fetchMock = vi.fn(async () =>
        new Response(JSON.stringify({ coverage: ['AR', 'VE', 'CO'] }), { status: 200 })
      );
      vi.stubGlobal('fetch', fetchMock);

      const response = await handleCentralOne('GET', { CENTRALONE_API_KEY: 'server-key' });

      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('public, max-age=60');
      await expect(response.json()).resolves.toEqual({ coverage: ['AR', 'VE', 'CO'] });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe('https://portal.centraloneglobal.com/api/v1/player/validate/coverage');
      expect(init.method).toBe('GET');
      expect(init.headers).toMatchObject({
        Authorization: 'Bearer server-key',
        Accept: 'application/json'
      });
    });

    it('forwards the bearer secret to the catalog endpoint', async () => {
      const fetchMock = vi.fn(async () =>
        new Response(JSON.stringify({ products: [] }), { status: 200 })
      );
      vi.stubGlobal('fetch', fetchMock);

      const response = await handleCentralOneCatalog('GET', { CENTRALONE_API_KEY: 'server-key' });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ products: [] });
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe('https://portal.centraloneglobal.com/api/v1/catalog');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer server-key' });
    });

    it('preserves rejected-upstream status for coverage and maps catalog rejection to 502', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 }))
      );

      const coverage = await handleCentralOne('GET', { CENTRALONE_API_KEY: 'bad-key' });
      expect(coverage.status).toBe(401);
      await expect(coverage.json()).resolves.toEqual({ error: 'unauthorized' });

      const catalog = await handleCentralOneCatalog('GET', { CENTRALONE_API_KEY: 'bad-key' });
      expect(catalog.status).toBe(502);
      await expect(catalog.json()).resolves.toEqual({
        error: 'Central One rechazó la consulta'
      });
    });

    it('returns 502 without leaking internals when upstream is unreachable', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => {
          throw new Error('socket hang up');
        })
      );

      const coverage = await handleCentralOne('GET', { CENTRALONE_API_KEY: 'server-key' });
      expect(coverage.status).toBe(502);
      const coverageBody = await coverage.text();
      expect(JSON.parse(coverageBody)).toEqual({ error: 'No se pudo consultar la cobertura' });
      expect(coverageBody).not.toContain('socket hang up');

      const catalog = await handleCentralOneCatalog('GET', { CENTRALONE_API_KEY: 'server-key' });
      expect(catalog.status).toBe(502);
      await expect(catalog.json()).resolves.toEqual({ error: 'No se pudo consultar Central One' });
    });

    it('rejects non-GET methods with 405', async () => {
      for (const handler of [handleCentralOne, handleCentralOneCatalog]) {
        const response = await handler('POST', { CENTRALONE_API_KEY: 'server-key' });
        expect(response.status).toBe(405);
        expect(response.headers.get('allow')).toBe('GET');
      }
    });
  });

  describe('create payment placeholder', () => {
    it('returns 503 for POST and never reports a charge', async () => {
      const response = handleCreatePayment('POST');
      expect(response.status).toBe(503);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const body = (await response.json()) as { error: string; message: string };
      expect(body.error).toBe('Checkout todavía no habilitado');
      expect(body.message).toContain('No se realizó ningún cobro');
    });

    it('rejects non-POST methods with 405', () => {
      const response = handleCreatePayment('GET');
      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('POST');
    });
  });
});
