import { useState } from 'react';
import Janela from '../Janela';
import { baixarTexto } from '../../utils/baixar';
import { montarImagem, montarPagina, PREVIAS } from '../../utils/previa';
import { useDiagrama } from '../../utils/useDiagrama';
import './style.css';

const TITULOS = { pagina: 'Página', imagem: 'Imagem', diagrama: 'Diagrama' };

// Sem allow-same-origin o iframe não enxerga o app nem chama /api; sem allow-popups nem allow-top-navigation, não sai dele.
const Quadro = ({ documento, isComScripts, versao }) => (
    <iframe
        key={`${versao}-${isComScripts}`}
        className="previa__quadro"
        title="Pré-visualização"
        sandbox={isComScripts ? 'allow-scripts' : ''}
        srcDoc={documento}
    />
);

const Diagrama = ({ codigo, versao }) => {
    const { svg, erro } = useDiagrama(codigo);
    if (erro) return <p className="previa__aviso" role="alert">Não consegui desenhar o diagrama: {erro}</p>;
    if (!svg) return <p className="previa__aviso">Desenhando...</p>;
    return <Quadro documento={montarImagem(svg)} isComScripts={false} versao={versao} />;
};

const AvisoScripts = ({ isComScripts, isComInternet, onAlternar }) => (
    <div className={`previa__scripts ${isComScripts ? '' : 'previa__scripts--desligados'}`}>
        <span>
            {isComScripts
                ? 'Scripts ligados. A página não tem acesso à internet nem ao YulowCode.'
                : `Scripts desligados${isComInternet ? ', porque esta resposta consultou a internet' : ''}. A página aparece, mas botões e animações feitos em JavaScript não funcionam.`}
        </span>
        <button type="button" onClick={onAlternar}>{isComScripts ? 'Desligar scripts' : 'Ligar scripts'}</button>
    </div>
);

/**
 * Mostra uma página HTML, um SVG ou um diagrama Mermaid de uma resposta. Os scripts da página só rodam
 * sozinhos quando a resposta não consultou a internet, a mesma trava das alterações nos arquivos.
 */
const JanelaPrevia = ({ codigo, linguagem, isComInternet, onFechar }) => {
    const previa = PREVIAS[linguagem];
    const [isComScripts, setIsComScripts] = useState(!isComInternet);
    const [versao, setVersao] = useState(0);
    const baixar = () => baixarTexto({ nome: `yulow-${previa.tipo}.${previa.extensao}`, texto: codigo, tipo: previa.mime });

    return (
        <Janela titulo={TITULOS[previa.tipo]} className="previa" onFechar={onFechar}>
            <div className="previa__barra">
                {previa.tipo === 'pagina' && (
                    <AvisoScripts isComScripts={isComScripts} isComInternet={isComInternet} onAlternar={() => setIsComScripts((atual) => !atual)} />
                )}
                <span className="previa__acoes">
                    <button type="button" onClick={() => setVersao((atual) => atual + 1)}>Recarregar</button>
                    <button type="button" onClick={baixar}>Baixar .{previa.extensao}</button>
                </span>
            </div>
            {previa.tipo === 'pagina' && <Quadro documento={montarPagina(codigo)} isComScripts={isComScripts} versao={versao} />}
            {previa.tipo === 'imagem' && <Quadro documento={montarImagem(codigo)} isComScripts={false} versao={versao} />}
            {previa.tipo === 'diagrama' && <Diagrama codigo={codigo} versao={versao} />}
        </Janela>
    );
};

export default JanelaPrevia;
