import { useState } from 'react';
import { conversasAPI } from '../../services/ConversasAPI';
import { filtrarPorTitulo } from '../../utils/conversas';
import { getNomeDoArquivo, montarMarkdown } from '../../utils/exportarConversa';

const baixarTexto = ({ nome, texto }) => {
    const endereco = URL.createObjectURL(new Blob([texto], { type: 'text/markdown;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: endereco, download: nome });
    link.click();
    URL.revokeObjectURL(endereco);
};

/**
 * Lista de conversas salvas. Abrir, mover e apagar avisam a tela por onRetomar, onMoverAtual e onApagarAtual.
 * A busca filtra pelo título enquanto digita; buscarNasMensagens procura também dentro delas, no servidor.
 */
export const useConversas = ({ conversaAtualId, projetos, onRetomar, onMoverAtual, onApagarAtual }) => {
    const [conversas, setConversas] = useState([]);
    const [isAberta, setIsAberta] = useState(false);
    const [isCarregando, setIsCarregando] = useState(false);
    const [erro, setErro] = useState(null);
    const [busca, setBusca] = useState('');
    // O que veio da busca nas mensagens, com um trecho de cada; null enquanto ela não foi feita.
    const [achadas, setAchadas] = useState(null);

    const abrirLista = async () => {
        setIsAberta(true);
        setIsCarregando(true);
        setErro(null);
        setBusca('');
        setAchadas(null);
        const response = await conversasAPI.getConversas();
        setIsCarregando(false);
        if (!response.success) return setErro(response.message);
        setConversas(response.data);
    };

    const fecharLista = () => setIsAberta(false);

    const digitarBusca = (texto) => {
        setBusca(texto);
        setAchadas(null);
    };

    const buscarNasMensagens = async () => {
        if (!busca.trim()) return;
        setErro(null);
        setIsCarregando(true);
        const response = await conversasAPI.getConversas(busca.trim());
        setIsCarregando(false);
        if (!response.success) return setErro(response.message);
        setAchadas(response.data);
    };

    const atualizarNaLista = (id, mudanca) => {
        const atualizar = (lista) => lista?.map((conversa) => (conversa.id === id ? { ...conversa, ...mudanca } : conversa));
        setConversas(atualizar);
        setAchadas(atualizar);
    };

    const tirarDaLista = (id) => {
        const tirar = (lista) => lista?.filter((conversa) => conversa.id !== id);
        setConversas(tirar);
        setAchadas(tirar);
    };

    const escolher = async (id) => {
        if (id === conversaAtualId) return fecharLista();
        setErro(null);
        const response = await conversasAPI.getConversa(id);
        if (!response.success) return setErro(response.message);
        onRetomar(response.data);
        fecharLista();
    };

    const mover = async (id, projetoId) => {
        setErro(null);
        const response = await conversasAPI.putConversa(id, { projetoId });
        if (!response.success) return setErro(response.message);
        atualizarNaLista(id, { projetoId });
        if (id === conversaAtualId) onMoverAtual(projetoId);
    };

    /** Devolve true quando deu certo, para o item sair do modo de edição. */
    const renomear = async (id, titulo) => {
        setErro(null);
        const response = await conversasAPI.putTitulo(id, titulo);
        if (!response.success) {
            setErro(response.message);
            return false;
        }
        atualizarNaLista(id, { titulo: response.data.titulo });
        return true;
    };

    const exportar = async (id) => {
        setErro(null);
        const response = await conversasAPI.getConversa(id);
        if (!response.success) return setErro(response.message);
        const projeto = projetos.find(({ id: projetoId }) => projetoId === response.data.projetoId);
        baixarTexto({ nome: getNomeDoArquivo(response.data.titulo), texto: montarMarkdown(response.data, projeto?.nome) });
    };

    const apagar = async (id) => {
        setErro(null);
        const response = await conversasAPI.deleteConversa(id);
        if (!response.success) return setErro(response.message);
        tirarDaLista(id);
        if (id === conversaAtualId) onApagarAtual();
    };

    return {
        conversas: achadas ?? filtrarPorTitulo(conversas, busca),
        total: conversas.length,
        busca,
        isBuscaNasMensagens: achadas !== null,
        isAberta,
        isCarregando,
        erro,
        abrirLista,
        fecharLista,
        digitarBusca,
        buscarNasMensagens,
        escolher,
        mover,
        renomear,
        exportar,
        apagar,
    };
};
