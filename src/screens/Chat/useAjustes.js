import { useEffect, useState } from 'react';
import { modelosAPI } from '../../services/ModelosAPI';
import { pedirPermissao } from '../../utils/avisos';

const CHAVE = 'yulowcode:ajustes';
const PADRAO = { modelo: 'default', esforco: null, isAvisoLigado: true };

const lerGuardados = () => {
    try {
        return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
    } catch {
        return PADRAO;
    }
};

/**
 * Modelo, nível de raciocínio e o aviso ao terminar, guardados neste navegador.
 * esforco null deixa o nível padrão do modelo.
 */
export const useAjustes = () => {
    const [ajustes, setAjustes] = useState(lerGuardados);
    const [modelos, setModelos] = useState([]);

    useEffect(() => {
        modelosAPI.getModelos().then((response) => {
            if (response.success) setModelos(response.data);
        });
    }, []);

    const guardar = (mudanca) => setAjustes((atuais) => {
        const novos = { ...atuais, ...mudanca };
        localStorage.setItem(CHAVE, JSON.stringify(novos));
        return novos;
    });

    const modeloAtual = modelos.find(({ valor }) => valor === ajustes.modelo) ?? modelos[0] ?? null;
    const esforcos = modeloAtual?.esforcos ?? [];

    // Um modelo novo pode não ter o nível escolhido antes: aí volta ao padrão dele.
    const escolherModelo = (valor) => {
        const novo = modelos.find((modelo) => modelo.valor === valor);
        guardar({ modelo: valor, esforco: novo?.esforcos.includes(ajustes.esforco) ? ajustes.esforco : null });
    };

    return {
        modelos,
        modelo: modeloAtual?.valor ?? ajustes.modelo,
        esforco: esforcos.includes(ajustes.esforco) ? ajustes.esforco : null,
        esforcos,
        isAvisoLigado: ajustes.isAvisoLigado,
        escolherModelo,
        escolherEsforco: (esforco) => guardar({ esforco: esforco || null }),
        alternarAviso: () => {
            if (!ajustes.isAvisoLigado) pedirPermissao();
            guardar({ isAvisoLigado: !ajustes.isAvisoLigado });
        },
    };
};
