// Comandos que conferem o trabalho: build, testes, lint e checagem de tipos.
const VERIFICACAO = /\b(build|test|tests|lint|tsc|typecheck|vitest|jest)\b/i;

/**
 * Se o resultado de um comando merece reação da personagem: true quando passou, false quando falhou,
 * null quando não é verificação ou foi interrompido pelo usuário.
 */
export const avaliarVerificacao = ({ comando = '', codigo, motivoDoFim }) => {
    if (!VERIFICACAO.test(comando) || motivoDoFim === 'interrompido') return null;
    return codigo === 0 && !motivoDoFim;
};
