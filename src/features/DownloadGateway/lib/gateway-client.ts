import { GATEWAY_CONFIG } from '../config/gateway.config';
import type { GatewayConfig } from '../config/fallback-data';

export type { GatewayConfig };

async function fetchWithTimeout(url: string, ms: number): Promise<GatewayConfig> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: ctrl.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data || !data.android?.china || !data.web?.china) {
            throw new Error('Invalid gateway config');
        }
        return data;
    } finally {
        clearTimeout(timer);
    }
}

export async function fetchGatewayConfig(): Promise<GatewayConfig> {
    const { endpoints } = GATEWAY_CONFIG.gateway;
    const list = (endpoints || []).filter(Boolean);

    for (const url of list) {
        try {
            return await fetchWithTimeout(url, 5500);
        } catch (error) {
            console.warn(`Gateway fetch failed for ${url}:`, error);
        }
    }

    throw new Error('All gateway endpoints failed');
}
