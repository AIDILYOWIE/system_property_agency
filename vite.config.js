import os from "node:os";
import { defineConfig, loadEnv, defaultAllowedOrigins } from "vite";
import laravel from "laravel-vite-plugin";
import react from "@vitejs/plugin-react";

const PRIVATE_IPV4_RE =
    /^(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;

const PRIVATE_LAN_ORIGIN_RE =
    /^https?:\/\/(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::\d+)?$/;

const VIRTUAL_INTERFACE_RE =
    /vethernet|wsl|hyper-v|virtualbox|vmware|docker|vboxnet|tailscale|zerotier|hamachi|loopback|tun|tap/i;

const PHYSICAL_INTERFACE_RE = /wi-?fi|wlan|ethernet|eth\d*|en\d*/i;

/**
 * Resolve the active private LAN IPv4 address for Vite dev/HMR URLs,
 * falling back to 127.0.0.1 when offline or on loopback-only setups.
 */
function resolveDevHost(env) {
    const explicitHost = env.VITE_DEV_HOST?.trim();
    if (explicitHost) {
        return explicitHost;
    }

    const candidates = [];
    for (const [name, entries] of Object.entries(os.networkInterfaces())) {
        for (const entry of entries ?? []) {
            if (entry.family !== "IPv4" || entry.internal) {
                continue;
            }
            if (!PRIVATE_IPV4_RE.test(entry.address)) {
                continue;
            }

            let score = 0;
            if (!VIRTUAL_INTERFACE_RE.test(name)) score += 4;
            if (PHYSICAL_INTERFACE_RE.test(name)) score += 2;
            if (entry.address.startsWith("192.168.")) score += 1;

            candidates.push({ address: entry.address, score });
        }
    }

    candidates.sort((a, b) => b.score - a.score);

    return candidates[0]?.address ?? "127.0.0.1";
}

export default defineConfig(({ command, mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    const appUrl = env.APP_URL?.trim();
    const devHost = command === "serve" ? resolveDevHost(env) : undefined;

    return {
        server:
            command === "serve"
                ? {
                      host: "0.0.0.0",
                      ws: {
                          host: devHost,
                      },
                      cors: {
                          origin: [
                              defaultAllowedOrigins,
                              PRIVATE_LAN_ORIGIN_RE,
                              /^https?:\/\/.*\.test(:\d+)?$/,
                              ...(appUrl ? [appUrl] : []),
                          ],
                      },
                  }
                : undefined,
        plugins: [
            laravel({
                input: "resources/js/app.tsx",
                refresh: true,
            }),
            react(),
        ],
    };
});
