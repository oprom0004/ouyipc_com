import { WORKER_DOMAINS } from '../config/worker-domains';

export interface GatewayConfig {
    web: { china: string; global: string };
    android: { china: string; global: string };
    updatedAt?: string;
}

let cachedConfig: GatewayConfig | null = null;
let inflight: Promise<GatewayConfig> | null = null;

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

export async function fetchGatewayConfig(force = false): Promise<GatewayConfig> {
    if (cachedConfig && !force) return cachedConfig;
    if (inflight && !force) return inflight;

    const list = (WORKER_DOMAINS || []).filter(Boolean);
    inflight = Promise.any(list.map((url) => fetchWithTimeout(url, 7000)))
        .then((data) => {
            cachedConfig = data;
            inflight = null;
            return data;
        })
        .catch((err) => {
            inflight = null;
            throw err;
        });

    return inflight;
}
