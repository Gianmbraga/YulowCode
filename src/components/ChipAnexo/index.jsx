import { descreverAnexo } from '../../utils/anexos';
import './style.css';

const ChipAnexo = ({ anexo, onRemover }) => (
    <li className="chip-anexo" title={anexo.nome}>
        {anexo.previa && <img className="chip-anexo__previa" src={anexo.previa} alt="" />}
        <span className="chip-anexo__nome">{anexo.nome}</span>
        <span className="chip-anexo__detalhe">{descreverAnexo(anexo)}</span>
        <button type="button" onClick={onRemover} aria-label={`Remover ${anexo.nome}`}>×</button>
    </li>
);

export default ChipAnexo;
