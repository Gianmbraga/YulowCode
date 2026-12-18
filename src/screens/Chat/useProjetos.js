import { useEffect, useState } from 'react';
import { projetosAPI } from '../../services/ProjetosAPI';

// O projeto ativo continua escolhido quando o app é aberto de novo.
const CHAVE_ATIVO = 'yulowcode:projetoAtivo';

const ordenarPorNome = (projetos) => [...projetos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

/** Projetos, o ativo no seletor e a janela de criar ou editar. onTrocar avisa quando a pessoa troca de projeto. */
export const useProjetos = ({ onTrocar }) => {
    const [projetos, setProjetos] = useState([]);
    const [ativoId, setAtivoId] = useState(() => localStorage.getItem(CHAVE_ATIVO));
    // null fechada; { projeto: null } para criar; { projeto } para editar.
    const [edicao, setEdicao] = useState(null);
    const [erro, setErro] = useState(null);
    const [isSalvando, setIsSalvando] = useState(false);

    useEffect(() => {
        projetosAPI.getProjetos().then((response) => (response.success ? setProjetos(ordenarPorNome(response.data)) : setErro(response.message)));
    }, []);

    useEffect(() => {
        if (ativoId) localStorage.setItem(CHAVE_ATIVO, ativoId);
        else localStorage.removeItem(CHAVE_ATIVO);
    }, [ativoId]);

    const escolher = (id) => {
        if (id === ativoId) return;
        setAtivoId(id);
        onTrocar();
    };

    const abrirNovo = () => {
        setErro(null);
        setEdicao({ projeto: null });
    };

    const abrirAtivo = async () => {
        setErro(null);
        const response = await projetosAPI.getProjeto(ativoId);
        if (!response.success) return setErro(response.message);
        setEdicao({ projeto: response.data });
    };

    const criar = async ({ nome, notas }) => {
        const response = await projetosAPI.postProjeto(nome);
        if (!response.success || !notas) return response;
        return projetosAPI.putProjeto(response.data.id, { notas });
    };

    const salvar = async ({ nome, notas }) => {
        setIsSalvando(true);
        setErro(null);
        const isNovo = !edicao.projeto;
        const response = isNovo ? await criar({ nome, notas }) : await projetosAPI.putProjeto(edicao.projeto.id, { nome, notas });
        setIsSalvando(false);
        if (!response.success) return setErro(response.message);

        setProjetos((atuais) => ordenarPorNome([...atuais.filter(({ id }) => id !== response.data.id), response.data]));
        setEdicao(null);
        if (isNovo) escolher(response.data.id);
    };

    const apagar = async () => {
        const { id } = edicao.projeto;
        setIsSalvando(true);
        const response = await projetosAPI.deleteProjeto(id);
        setIsSalvando(false);
        if (!response.success) return setErro(response.message);

        setProjetos((atuais) => atuais.filter((projeto) => projeto.id !== id));
        setEdicao(null);
        if (id === ativoId) escolher(null);
    };

    return {
        projetos,
        ativoId,
        ativo: projetos.find(({ id }) => id === ativoId) ?? null,
        edicao,
        erro,
        isSalvando,
        escolher,
        // Ao retomar uma conversa, o seletor acompanha o projeto dela sem começar outra.
        definirAtivo: setAtivoId,
        abrirNovo,
        abrirAtivo,
        salvar,
        apagar,
        fecharEdicao: () => setEdicao(null),
    };
};
