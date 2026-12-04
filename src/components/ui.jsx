import { useEffect, useRef } from 'react'
import { iniciais, tomPessoa } from '../lib/format.js'
import '../lib/charts.js'

// ---- ícones de traço, 16px, um conjunto só ----
const PATHS = {
  inicio: 'M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  produtos: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  estoque: 'M4 20V9l8-5 8 5v11M8 20v-7h8v7M8 16h8',
  clientes: 'M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15 4.15a3.5 3.5 0 0 1 0 6.7',
  financeiro: 'M3 7h18v12H3zM3 11h18M7 15h3',
  ocorrencias: 'M12 4 2.5 20h19zM12 10v4.5M12 17.2v.3',
  mais: 'M12 5v14M5 12h14',
  busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  fechar: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  baixar: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  subir: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  seta: 'M9 6l6 6-6 6',
  // tema: a luminária pendurada sobre o balcão mostra o estado atual — acesa no tema claro, apagada no escuro
  luzAcesa: 'M12 2.5v4M5.5 13a6.5 6.5 0 0 1 13 0zM10 13a2 2 0 0 0 4 0M12 17v2M8.2 16.3l-1.4 1.4M15.8 16.3l1.4 1.4M4 21.5h16',
  luzApagada: 'M12 2.5v4M5.5 13a6.5 6.5 0 0 1 13 0zM10 13a2 2 0 0 0 4 0M4 21.5h16',
}
export function Icone({ nome, tamanho = 16 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[nome]} />
    </svg>
  )
}

// a marca do Balcão: o mesmo desenho do favicon (public/favicon.svg)
export function Marca({ tamanho = 24 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 1254 1254" aria-hidden="true">
      <path d="M133 42h987l94 91v987l-94 92H133l-93-92V133z" fill="#10141d" />
      <path d="M456 246h358v156H571L373 601l212 216H361L207 663V494zM653 457h243l151 151v161L787 1026H416V875h247l206-205z" fill="#dbe4ee" />
      <path d="M546 553h157v159H546z" fill="#00e5ff" />
    </svg>
  )
}

export function Avatar({ id, nome, tamanho = 28 }) {
  return (
    <span className="avatar" style={{ ...tomPessoa(id), width: tamanho, height: tamanho }} aria-hidden="true">
      {iniciais(nome)}
    </span>
  )
}

// ---- janela de diálogo nativa: Esc fecha, o foco fica dentro dela ----
export function Dialogo({ aberto, titulo, onFechar, children, largura = 520 }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (aberto && !el.open) el.showModal()
    if (!aberto && el.open) el.close()
  }, [aberto])
  return (
    <dialog
      ref={ref}
      className="dialogo"
      style={{ width: `min(${largura}px, calc(100vw - 24px))` }}
      onClose={onFechar}
      onMouseDown={(e) => { if (e.target === ref.current) onFechar() }}
      aria-labelledby="dialogo-titulo"
    >
      {aberto && (
        <div className="dialogo-corpo">
          <header>
            <h2 id="dialogo-titulo">{titulo}</h2>
            <button type="button" className="btn ghost icone" onClick={onFechar} aria-label="Fechar">
              <Icone nome="fechar" />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Campo({ rotulo, dica, children, id }) {
  return (
    <div className="field">
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {dica && <span className="hint" id={`${id}-dica`}>{dica}</span>}
    </div>
  )
}

// ---- cartões de contagem que filtram a lista ----
export function Contadores({ opcoes, valor, onMudar, rotulo }) {
  return (
    <div className="contadores" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={valor === o.id}
          className={`contador${o.alerta && o.qtd > 0 ? ' alerta' : ''}`}
          onClick={() => onMudar(o.id)}
        >
          <span className="contador-rotulo">{o.rotulo}</span>
          <span className="contador-valor num">{o.qtd}</span>
        </button>
      ))}
    </div>
  )
}

// ---- gráfico de barras (charts.js desenha o SVG a partir dos dados) ----
export function Barras({ rotulos, valores, formato, destaque, apagadas = [], altura = 200, anotacoes }) {
  const ref = useRef(null)
  const chave = JSON.stringify([rotulos, valores, destaque, apagadas, altura, anotacoes])
  useEffect(() => {
    if (!ref.current || !window.Charts) return
    // charts.js lê as cores do CSS na hora de desenhar: ao trocar o tema, desenha de novo
    const desenhar = () => window.Charts.bars(ref.current, {
      labels: rotulos, values: valores, format: formato, height: altura,
      highlight: destaque, dim: apagadas, annotations: anotacoes,
      tickFormat: (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR')} mil` : String(v)),
    })
    desenhar()
    window.addEventListener('balcao-tema', desenhar)
    return () => window.removeEventListener('balcao-tema', desenhar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])
  return <div className="chart" ref={ref} />
}

export function Vazio({ children }) {
  return <div className="empty">{children}</div>
}
