import './style.css';

const NOMES_DOS_ESFORCOS = { low: 'Rápido', medium: 'Médio', high: 'Alto', xhigh: 'Muito alto', max: 'Máximo' };

/** Modelo, nível de raciocínio e aviso ao terminar, numa linha discreta abaixo do campo. */
const BarraAjustes = ({ modelos, modelo, esforco, esforcos, isAvisoLigado, onModelo, onEsforco, onAviso }) => {
    const descricao = modelos.find(({ valor }) => valor === modelo)?.descricao;
    return (
        <div className="barra-ajustes">
            {modelos.length > 0 && (
                <label title={descricao}>
                    <span>Modelo</span>
                    <select value={modelo} onChange={(event) => onModelo(event.target.value)}>
                        {modelos.map(({ valor, nome, descricao: sobre }) => <option key={valor} value={valor} title={sobre}>{nome}</option>)}
                    </select>
                </label>
            )}
            {esforcos.length > 0 && (
                <label title="Quanto ela pensa antes de responder. Mais raciocínio deixa a resposta mais cuidadosa e mais lenta.">
                    <span>Raciocínio</span>
                    <select value={esforco ?? ''} onChange={(event) => onEsforco(event.target.value)}>
                        <option value="">Padrão</option>
                        {esforcos.map((nivel) => <option key={nivel} value={nivel}>{NOMES_DOS_ESFORCOS[nivel] ?? nivel}</option>)}
                    </select>
                </label>
            )}
            <button
                type="button"
                className={`barra-ajustes__aviso ${isAvisoLigado ? 'barra-ajustes__aviso--ligado' : ''}`}
                onClick={onAviso}
                aria-pressed={isAvisoLigado}
                title="Toca um som e mostra uma notificação quando ela termina ou espera sua aprovação, se você estiver em outra janela."
            >
                Avisar ao terminar
            </button>
        </div>
    );
};

export default BarraAjustes;
