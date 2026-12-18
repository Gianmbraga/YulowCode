import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Grava num temporário e troca de nome: se o computador desligar no meio, o arquivo antigo continua inteiro. */
export const gravarComSeguranca = async (arquivo, conteudo) => {
    await mkdir(path.dirname(arquivo), { recursive: true });
    const temporario = `${arquivo}.tmp`;
    await writeFile(temporario, conteudo, 'utf8');
    await rename(temporario, arquivo);
};
