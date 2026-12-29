import { useEffect, useRef, useState } from 'react';
import ChipAnexo from '../ChipAnexo';
import { isTextoGrande } from '../../utils/anexos';
import './style.css';

const Icone = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const ICONE_CLIPE = 'M16.5 6.5l-7.8 7.8a2 2 0 002.8 2.8l8-8a4 4 0 00-5.6-5.6l-8 8a6 6 0 008.5 8.5l7.1-7.1';
const ICONE_ENVIAR = 'M12 19V5M5 12l7-7 7 7';
const ICONE_PARAR = 'M7 7h10v10H7z';

/** O campo de mensagem. Com isAnexoDesligado (ao editar uma pergunta), não aceita anexos e o texto colado entra inteiro. */
const PromptInput = ({ valor, placeholder, onChange, onEnviar, onParar, isCarregando, envios, anexos, aviso, onColarTexto, onAnexarArquivos, onRemoverAnexo, isAnexoDesligado = false }) => {
    const campoRef = useRef(null);
    const arquivoRef = useRef(null);
    const [isArrastando, setIsArrastando] = useState(false);
    const hasConteudo = Boolean(valor.trim()) || anexos.length > 0;

    useEffect(() => {
        const campo = campoRef.current;
        campo.style.height = 'auto';
        campo.style.height = `${campo.scrollHeight}px`;
    }, [valor]);

    const onKeyDown = (event) => {
        const isEnviar = event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing;
        if (!isEnviar) return;
        event.preventDefault();
        onEnviar();
    };

    // Texto grande vira anexo para o campo continuar livre para a pergunta.
    const onPaste = (event) => {
        if (isAnexoDesligado) return undefined;
        const { files } = event.clipboardData;
        if (files.length) {
            event.preventDefault();
            return onAnexarArquivos(files);
        }
        const texto = event.clipboardData.getData('text');
        if (!isTextoGrande(texto)) return;
        event.preventDefault();
        onColarTexto(texto);
    };

    const onEscolherArquivos = (event) => {
        onAnexarArquivos(event.target.files);
        event.target.value = '';
    };

    const onDragOver = (event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        // Mesmo sem aceitar anexos, segura o arquivo: senão o navegador sai da página para abri-lo.
        event.preventDefault();
        if (!isAnexoDesligado) setIsArrastando(true);
    };

    const onDragLeave = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsArrastando(false);
    };

    const onDrop = (event) => {
        event.preventDefault();
        setIsArrastando(false);
        if (!isAnexoDesligado) onAnexarArquivos(event.dataTransfer.files);
    };

    return (
        <form
            className={`prompt ${valor ? 'prompt--digitando' : ''} ${isArrastando ? 'prompt--arrastando' : ''}`}
            onSubmit={(event) => { event.preventDefault(); onEnviar(); }}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
        >
            {envios > 0 && <span key={envios} className="prompt__pulso" aria-hidden="true" />}
            {anexos.length > 0 && (
                <ul className="prompt__anexos">
                    {anexos.map((anexo) => <ChipAnexo key={anexo.id} anexo={anexo} onRemover={() => onRemoverAnexo(anexo.id)} />)}
                </ul>
            )}
            {aviso && <p className="prompt__aviso" role="alert">{aviso}</p>}
            <div className="prompt__linha">
                <button type="button" className="prompt__clipe" onClick={() => arquivoRef.current.click()} disabled={isAnexoDesligado} aria-label="Anexar arquivo" title={isAnexoDesligado ? 'A pergunta editada mantém os anexos dela' : 'Anexar código, texto, imagem ou PDF'}>
                    <Icone d={ICONE_CLIPE} />
                </button>
                <input ref={arquivoRef} type="file" multiple hidden onChange={onEscolherArquivos} />
                <textarea
                    ref={campoRef}
                    rows={2}
                    autoFocus
                    value={valor}
                    aria-label="Mensagem para a Yulow"
                    placeholder={placeholder}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={onKeyDown}
                    onPaste={onPaste}
                />
                {isCarregando
                    ? <button type="button" className="prompt__acao prompt__acao--parar" onClick={onParar} aria-label="Parar"><Icone d={ICONE_PARAR} /></button>
                    : <button type="submit" className="prompt__acao" disabled={!hasConteudo} aria-label="Enviar"><Icone d={ICONE_ENVIAR} /></button>}
            </div>
        </form>
    );
};

export default PromptInput;
