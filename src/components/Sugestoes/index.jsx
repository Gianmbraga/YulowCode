import './style.css';

/** Compactas, ficam numa linha só e menores, para não tirar espaço da resposta. */
const Sugestoes = ({ itens, isCompactas = false, onEscolher }) => (
    <ul className={`sugestoes ${isCompactas ? 'sugestoes--compactas' : ''}`} aria-label="Sugestões">
        {itens.map((item, indice) => (
            <li key={item} style={{ animationDelay: `${indice * 80}ms` }}>
                <button type="button" onClick={() => onEscolher(item)}>{item}</button>
            </li>
        ))}
    </ul>
);

export default Sugestoes;
