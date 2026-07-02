import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import plugin from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import child_process from 'child_process';
import { env } from 'process';

const baseFolder =
    env.APPDATA !== undefined && env.APPDATA !== ''
        ? `${env.APPDATA}/ASP.NET/https`
        : `${env.HOME}/.aspnet/https`;

const certificateName = "phmloans.intranet.client";
const certFilePath = path.join(baseFolder, `${certificateName}.pem`);
const keyFilePath = path.join(baseFolder, `${certificateName}.key`);

if (!fs.existsSync(baseFolder)) {
    fs.mkdirSync(baseFolder, { recursive: true });
}

if (!fs.existsSync(certFilePath) || !fs.existsSync(keyFilePath)) {
    if (0 !== child_process.spawnSync('dotnet', [
        'dev-certs',
        'https',
        '--export-path',
        certFilePath,
        '--format',
        'Pem',
        '--no-password',
    ], { stdio: 'inherit', }).status) {
        throw new Error("Could not create certificate.");
    }
}

// Determine the backend target with better fallback logic
let target;
if (env.ASPNETCORE_HTTPS_PORT) {
    target = `https://localhost:${env.ASPNETCORE_HTTPS_PORT}`;
} else if (env.ASPNETCORE_URLS) {
    target = env.ASPNETCORE_URLS.split(';')[0];
} else if (env.BACKEND_URL) {
    // Add support for custom backend URL
    target = env.BACKEND_URL;
} else {
    // Default fallback - updated to match actual Docker port
    target = 'https://localhost:32781';
}

console.log('🔧 Vite proxy configuration:');
console.log('   Target:', target);
console.log('   Frontend:', `https://localhost:${env.DEV_SERVER_PORT || '65311'}`);

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [plugin()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        proxy: {
            '/weatherforecast': {
                target: target,
                secure: false,
                changeOrigin: true
            },
            '/api': {
                target: target,
                secure: false,
                changeOrigin: true,
                // Add logging to help debug proxy issues
                configure: (proxy, options) => {
                    proxy.on('error', (err, req, res) => {
                        console.log('❌ Proxy error:', err.message);
                    });
                    proxy.on('proxyReq', (proxyReq, req, res) => {
                        console.log('📤 Proxying request:', req.method, req.url, '→', options.target + req.url);
                    });
                    proxy.on('proxyRes', (proxyRes, req, res) => {
                        console.log('📥 Proxy response:', proxyRes.statusCode, req.url);
                    });
                }
            }
        },
        port: parseInt(env.DEV_SERVER_PORT || '65311'),
        https: {
            key: fs.readFileSync(keyFilePath),
            cert: fs.readFileSync(certFilePath),
        }
    }
});