import { exec } from 'node:child_process';
import http from 'node:http';
import { createServer as createVite } from 'vite';
import { HOST, PORTA } from './http.js';
import { atenderApi } from './rotas.js';

// Pastas pessoais: nunca saem pelo endereço da página nem recarregam a tela quando mudam.
const PASTAS_PESSOAIS = ['**/conhecimento/**', '**/dados/**'];

const servidor = http.createServer();
const vite = await createVite({
    appType: 'spa',
    server: {
        middlewareMode: true,
        hmr: { server: servidor },
        watch: { ignored: PASTAS_PESSOAIS },
        // Os outros itens são o padrão do Vite.
        fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', ...PASTAS_PESSOAIS] },
    },
});

servidor.on('request', (req, res) => {
    if (req.url.startsWith('/api/')) return atenderApi(req, res);
    vite.middlewares(req, res);
});

servidor.listen(PORTA, HOST, () => {
    const url = `http://${HOST}:${PORTA}`;
    console.log(`YulowCode em ${url}`);
    if (process.env.YULOWCODE_ABRIR) exec(`start "" ${url}`);
});
