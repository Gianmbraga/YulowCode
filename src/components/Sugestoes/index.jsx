import './style.css';

const Sugestoes = ({ itens, onEscolher }) => (
    <ul className="sugestoes" aria-label="Sugestões">
        {itens.map((item, indice) => (
            <li key={item} style={{ animationDelay: `${indice * 80}ms` }}>
                <button type="button" onClick={() => onEscolher(item)}>{item}</button>
            </li>
        ))}
    </ul>
);

export default Sugestoes;
