import { useEffect, useState } from 'react';

let contador = 0;

// O Mermaid é grande: só é baixado na primeira vez que um diagrama é aberto.
const carregarMermaid = async () => {
    const { default: mermaid } = await import('mermaid');
    // strict desliga HTML e cliques com script nos rótulos: o diagrama vem do Claude e pode ter sido induzido.
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default' });
    return mermaid;
};

/** Transforma o texto de um diagrama Mermaid em SVG. Devolve { svg, erro }, os dois nulos enquanto desenha. */
export const useDiagrama = (codigo) => {
    const [resultado, setResultado] = useState({ svg: null, erro: null });

    useEffect(() => {
        let isAtual = true;
        setResultado({ svg: null, erro: null });
        carregarMermaid()
            .then((mermaid) => mermaid.render(`diagrama-${(contador += 1)}`, codigo))
            .then(({ svg }) => isAtual && setResultado({ svg, erro: null }))
            .catch((erro) => isAtual && setResultado({ svg: null, erro: erro?.message || 'Não consegui desenhar esse diagrama.' }));
        return () => { isAtual = false; };
    }, [codigo]);

    return resultado;
};
