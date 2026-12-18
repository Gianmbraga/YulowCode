import { useState } from 'react';
import { conversasAPI } from '../../services/ConversasAPI';

/** Lista de conversas salvas. Abrir, mover e apagar avisam a tela por onRetomar, onMoverAtual e onApagarAtual. */
export const useConversas = ({ conversaAtualId, onRetomar, onMoverAtual, onApagarAtual }) => {
    const [conversas, setConversas] = useState([]);
    const [isAberta, setIsAberta] = useState(false);
    const [isCarregando, setIsCarregando] = useState(false);
    const [erro, setErro] = useState(null);

    const abrirLista = async () => {
        setIsAberta(true);
        setIsCarregando(true);
        setErro(null);
        const response = await conversasAPI.getConversas();
        setIsCarregando(false);
        if (!response.success) return setErro(response.message);
        setConversas(response.data);
    };

    const fecharLista = () => setIsAberta(false);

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
        setConversas((atuais) => atuais.map((conversa) => (conversa.id === id ? { ...conversa, projetoId } : conversa)));
        if (id === conversaAtualId) onMoverAtual(projetoId);
    };

    const apagar = async (id) => {
        setErro(null);
        const response = await conversasAPI.deleteConversa(id);
        if (!response.success) return setErro(response.message);
        setConversas((atuais) => atuais.filter((conversa) => conversa.id !== id));
        if (id === conversaAtualId) onApagarAtual();
    };

    return { conversas, isAberta, isCarregando, erro, abrirLista, fecharLista, escolher, mover, apagar };
};
