import { useEffect, useState } from 'react'
import { useLoja } from './data/loja.jsx'
import { Icone, Marca } from './components/ui.jsx'
import { dataCurta } from './lib/format.js'
import VisaoGeral from './pages/VisaoGeral.jsx'
import Produtos from './pages/Produtos.jsx'
import Estoque from './pages/Estoque.jsx'
import Clientes from './pages/Clientes.jsx'
import Financeiro from './pages/Financeiro.jsx'
import Ocorrencias from './pages/Ocorrencias.jsx'

const TELAS = {
  inicio: { titulo: 'Visão geral', icone: 'inicio', Componente: VisaoGeral },
  produtos: { titulo: 'Produtos', icone: 'produtos', Componente: Produtos },
  estoque: { titulo: 'Estoque', icone: 'estoque', Componente: Estoque },
  clientes: { titulo: 'Clientes', icone: 'clientes', Componente: Clientes },
  financeiro: { titulo: 'Financeiro', icone: 'financeiro', Componente: Financeiro },
  ocorrencias: { titulo: 'Ocorrências', icone: 'ocorrencias', Componente: Ocorrencias },
}

// rota simples por "#": #/estoque?filtro=repor
function lerRota() {
  const [caminho, busca = ''] = window.location.hash.replace(/^#\/?/, '').split('?')
  return { tela: TELAS[caminho] ? caminho : 'inicio', params: Object.fromEntries(new URLSearchParams(busca)) }
}

// tema claro/escuro: o index.html já aplica o tema antes de abrir; aqui só alternamos e salvamos
function useTema() {
  const [tema, setTema] = useState(() => document.documentElement.dataset.tema || 'claro')

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    window.dispatchEvent(new Event('balcao-tema'))
  }, [tema])

  // sem escolha salva, acompanha o tema do sistema
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const aoMudar = (e) => {
      let salvo = null
      try { salvo = localStorage.getItem('balcao-tema') } catch { /* sem localStorage */ }
      if (!salvo) setTema(e.matches ? 'escuro' : 'claro')
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [])

  const alternar = () => {
    const novo = tema === 'escuro' ? 'claro' : 'escuro'
    try { localStorage.setItem('balcao-tema', novo) } catch { /* sem localStorage */ }
    setTema(novo)
  }
  return [tema, alternar]
}

export default function App() {
  const [rota, setRota] = useState(lerRota)
  const [menuAberto, setMenuAberto] = useState(false)
  const [tema, alternarTema] = useTema()
  const escuro = tema === 'escuro'
  const rotuloTema = escuro ? 'Usar tema claro' : 'Usar tema escuro'
  const { dados, paraRepor, ocorrenciasAbertas, exportarBackup } = useLoja()

  useEffect(() => {
    const aoMudar = () => { setRota(lerRota()); setMenuAberto(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  const atual = TELAS[rota.tela]
  useEffect(() => { document.title = `${atual.titulo} · ${dados.empresa.nome}` }, [atual, dados.empresa.nome])

  const contagem = {
    estoque: paraRepor.length ? { n: paraRepor.length, calma: true, rotulo: 'produtos para repor' } : null,
    ocorrencias: ocorrenciasAbertas.length ? { n: ocorrenciasAbertas.length, rotulo: 'ocorrências abertas' } : null,
  }

  const item = (id) => {
    const t = TELAS[id]
    const c = contagem[id]
    return (
      <a key={id} href={`#/${id}`} className="nav-item" aria-current={rota.tela === id ? 'page' : undefined}>
        <Icone nome={t.icone} />
        {t.titulo}
        {c && <span className={`contagem${c.calma ? ' calma' : ''}`} aria-label={`${c.n} ${c.rotulo}`}>{c.n}</span>}
      </a>
    )
  }

  const Tela = atual.Componente
  return (
    <div className="app">
      <nav className={`sidebar${menuAberto ? ' open' : ''}`} aria-label="Menu principal">
        <div className="marca">
          <span className="marca-nome">
            <Marca />
            <strong>Balcão</strong>
          </span>
          <div className="marca-acoes">
            <button type="button" className="btn ghost icone tema-btn" onClick={alternarTema} aria-label={rotuloTema} title={rotuloTema}>
              <Icone nome={escuro ? 'luzApagada' : 'luzAcesa'} tamanho={18} />
            </button>
            <button type="button" className="btn ghost icone fechar-menu" onClick={() => setMenuAberto(false)} aria-label="Fechar menu">
              <Icone nome="fechar" />
            </button>
          </div>
        </div>
        <p className="loja"><b>{dados.empresa.nome}</b>{dados.empresa.cidade && `Loja de ${dados.empresa.cidade}`}</p>
        {item('inicio')}
        <p className="group-label">Cadastros</p>
        {item('produtos')}
        {item('clientes')}
        <p className="group-label">Controle</p>
        {item('estoque')}
        {item('financeiro')}
        <p className="group-label">Sistema</p>
        {item('ocorrencias')}
        <div className="rodape">
          Dados salvos neste navegador.
          <br />
          {dados.ultimoBackup ? `Última cópia em ${dataCurta(dados.ultimoBackup)}.` : 'Nenhuma cópia de segurança ainda.'}
          <div className="botoes">
            <button type="button" className="btn pequeno" onClick={exportarBackup}>
              <Icone nome="baixar" tamanho={14} /> Baixar cópia
            </button>          </div>
        </div>
      </nav>

      <div className="principal">
        <header className="topo-mobile">
          <Marca />
          <strong>{atual.titulo}</strong>
          <button type="button" className="btn ghost icone" onClick={alternarTema} aria-label={rotuloTema} title={rotuloTema}>
            <Icone nome={escuro ? 'luzApagada' : 'luzAcesa'} tamanho={20} />
          </button>
          <button type="button" className="btn ghost icone" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" aria-expanded={menuAberto}>
            <Icone nome="menu" tamanho={20} />
          </button>
        </header>
        <main className="canvas">
          <Tela params={rota.params} />
        </main>
      </div>
    </div>
  )
}
