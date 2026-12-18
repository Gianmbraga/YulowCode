import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, rename, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const existe = (caminho) => stat(caminho).then(() => true, () => false);

// Raiz de disco e pastas de cima do usuário: apagar ou mover uma delas nunca é o que ele quis.
const isPastaProtegida = (caminho) => {
    const resolvido = path.resolve(caminho).toLowerCase();
    const casa = os.homedir().toLowerCase();
    return resolvido === path.parse(resolvido).root || resolvido === casa || path.dirname(casa).toLowerCase() === resolvido;
};

const contarItens = async (pasta) => (await readdir(pasta, { recursive: true }).catch(() => [])).length;

/** Monta o pedido de mandar para a Lixeira, sem apagar: { operacao } ou { erro }. */
export const prepararApagar = async (caminho) => {
    if (isPastaProtegida(caminho)) return { erro: 'Essa pasta é grande demais para apagar daqui.' };
    const info = await stat(caminho).catch(() => null);
    if (!info) return { erro: 'Esse caminho não existe.' };
    const isPasta = info.isDirectory();
    return { operacao: { acao: 'apagar', caminho, isPasta, itens: isPasta ? await contarItens(caminho) : null } };
};

// O Node não sabe mandar para a Lixeira; o PowerShell sabe, pela biblioteca do Visual Basic que vem no Windows.
// O caminho vai por variável de ambiente para nenhum caractere dele virar parte do script.
const SCRIPT_LIXEIRA = `
Add-Type -AssemblyName Microsoft.VisualBasic
$alvo = $env:YULOW_ALVO
$modo = [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin
$aviso = [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs
if (Test-Path -LiteralPath $alvo -PathType Container) {
    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($alvo, $aviso, $modo)
} else {
    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($alvo, $aviso, $modo)
}`;

/** Manda o arquivo ou a pasta para a Lixeira do Windows, de onde dá para restaurar. */
export const mandarParaLixeira = (caminho) => new Promise((resolver, rejeitar) => {
    const processo = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SCRIPT_LIXEIRA], {
        env: { ...process.env, YULOW_ALVO: caminho },
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
    });
    let erro = '';
    processo.stderr.on('data', (pedaco) => { erro += pedaco; });
    processo.on('error', rejeitar);
    processo.on('close', (codigo) => (codigo === 0 ? resolver() : rejeitar(new Error(erro.trim() || 'O Windows não deixou mandar para a Lixeira.'))));
});

/** Monta o pedido de mover ou renomear, sem mexer: { operacao } ou { erro }. */
export const prepararMover = async ({ origem, destino }) => {
    if (isPastaProtegida(origem)) return { erro: 'Essa pasta é grande demais para mover daqui.' };
    const info = await stat(origem).catch(() => null);
    if (!info) return { erro: 'A origem não existe.' };
    if (await existe(destino)) return { erro: 'Já existe algo no destino. Escolha outro nome ou apague o que está lá antes.' };
    if (path.resolve(destino).toLowerCase().startsWith(`${path.resolve(origem).toLowerCase()}${path.sep}`)) return { erro: 'Não dá para mover uma pasta para dentro dela mesma.' };
    return { operacao: { acao: 'mover', caminho: origem, destino, isPasta: info.isDirectory() } };
};

export const mover = async ({ caminho, destino }) => {
    await mkdir(path.dirname(destino), { recursive: true });
    try {
        await rename(caminho, destino);
    } catch (falha) {
        if (falha.code === 'EXDEV') throw new Error('Mover entre discos diferentes não dá por aqui. Mova dentro do mesmo disco.');
        throw falha;
    }
};

const TIPOS_DE_IMAGEM = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
// O Claude aceita até uns 5 MB por imagem depois do base64.
const TAMANHO_MAXIMO_IMAGEM = 3.7 * 1024 * 1024;

/** Lê uma imagem do disco para o Claude ver: { imagem: { data, mimeType } } ou { erro }. */
export const lerImagem = async (caminho) => {
    const mimeType = TIPOS_DE_IMAGEM[path.extname(caminho).toLowerCase()];
    if (!mimeType) return { erro: 'Só abro imagens PNG, JPG, GIF e WebP.' };
    const info = await stat(caminho);
    if (info.size > TAMANHO_MAXIMO_IMAGEM) return { erro: 'A imagem é grande demais (mais de 3,7 MB). Peça para o usuário anexar pelo clipe, que reduz o tamanho.' };
    return { imagem: { data: (await readFile(caminho)).toString('base64'), mimeType } };
};
