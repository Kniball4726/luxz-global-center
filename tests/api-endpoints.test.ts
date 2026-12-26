import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { API_ENDPOINTS } from '../public/api-endpoints.ts';

describe('frontend API endpoints', () => {
  it('uses Cloudflare Worker API routes', () => {
    expect(API_ENDPOINTS).toEqual({
      publicConfig: '/api/public-config',
      exchangeRates: '/api/exchange-rates'
    });
  });

  it('uses the shared endpoint constants from browser modules', () => {
    const expectations: Array<[string, string]> = [
      ['public/account.ts', 'API_ENDPOINTS.publicConfig'],
      ['public/catalog.ts', 'API_ENDPOINTS.exchangeRates']
    ];

    for (const [file, expectedReference] of expectations) {
      const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
      expect(source).toContain("from './api-endpoints'");
      expect(source).toContain(expectedReference);
    }
  });
});
