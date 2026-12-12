import { GATEWAY_CONFIG } from '../config/gateway.config';
import { FALLBACK_DATA, GatewayConfig } from '../config/fallback-data';

export type { GatewayConfig };

async function fetchWithTimeout(url: string, timeoutMs: number = 3000): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Fetch download links configuration from the Gateway API.
 * 多个节点并发竞速（Promise.any），并在 3 秒内超时截断，绝不卡顿。
 */
export async function fetchGatewayConfig(): Promise<GatewayConfig> {
    const { endpoints } = GATEWAY_CONFIG.gateway;
    const validEndpoints = (endpoints || []).filter(Boolean);

    if (validEndpoints.length === 0) {
        return FALLBACK_DATA;
    }

    try {
        const rawData = await Promise.any(
            validEndpoints.map(url => fetchWithTimeout(url, 3000))
        );
        const siteConfig = (typeof window !== 'undefined' && window.location.hostname.includes('oyweb')) ? (rawData.oyweb || rawData) : rawData;
        return siteConfig;
    } catch (err) {
        console.warn('All gateway endpoints failed or timed out. Using fallback data.');
        return FALLBACK_DATA;
    }
}
