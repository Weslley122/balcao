import { useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Campo, Contadores, Dialogo, Icone, Vazio } from '../components/ui.jsx'
import { dinheiro, porcento, quantidade, plural } from '../lib/format.js'

const UNIDADES = ['un', 'sc', 'm³', 'm', 'kg', 'br', 'ct', 'rl', 'lt', 'bd', 'fl', 'cx', 'pc']
const margem = (p) => (p.preco > 0 ? (p.preco - p.custo) / p.preco : null)

// A pergunta desta tela: "O que eu vendo, por quanto, e com que margem?"
export default function Produtos({ params }) {
  const { dados, salvarProduto, excluirProduto } = useLoja()
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState('')
  const [filtro, setFiltro] = useState(params.filtro || 'todos')
  const [editando, setEditando] = useState(null)

  const categorias = [...new Set(dados.produtos.map((p) => p.categoria))].sort()
  const grupos = {
    todos: () => true,
    'margem-baixa': (p) => margem(p) !== null && margem(p) >= 0 && margem(p) < 0.2,
    'abaixo-custo': (p) => margem(p) !== null && margem(p) < 0,
    'sem-preco': (p) => !p.preco,
  }
  const conta = (g) => dados.produtos.filter(grupos[g]).length
  const termo = busca.trim().toLowerCase()
  const lista = dados.produtos
    .filter(grupos[filtro])
    .filter((p) => !categoria || p.categoria === categoria)
    .filter((p) => !termo || `${p.nome} ${p.sku} ${p.fornecedor}`.toLowerCase().includes(termo))
    .sort((a, b) => a.nome.localeCompare(b.nome))

  const comPreco = dados.produtos.filter((p) => p.preco > 0)
  const margemMedia = comPreco.length ? comPreco.reduce((t, p) => t + margem(p), 0) / comPreco.length : 0
  const abaixo = conta('abaixo-custo')

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Produtos</h1>
          <p className="sub">
            {plural(dados.produtos.length, 'produto', 'produtos')} em {plural(categorias.length, 'categoria', 'categorias')}, margem média de{' '}
            {porcento(margemMedia)} sobre o preço de venda.
            {abaixo > 0 && <> <strong className="neg">{plural(abaixo, 'produto está sendo vendido', 'produtos estão sendo vendidos')} abaixo do custo.</strong></>}
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="btn primary" onClick={() => setEditando({})}>
            <Icone nome="mais" /> Novo produto
          </button>
        </div>
      </div>

      <Contadores
        rotulo="Filtrar produtos"
        valor={filtro}
        onMudar={setFiltro}
        opcoes={[
          { id: 'todos', rotulo: 'Todos', qtd: conta('todos') },
          { id: 'margem-baixa', rotulo: 'Margem abaixo de 20%', qtd: conta('margem-baixa'), alerta: true },
          { id: 'abaixo-custo', rotulo: 'Abaixo do custo', qtd: abaixo, alerta: true },
          { id: 'sem-preco', rotulo: 'Sem preço de venda', qtd: conta('sem-preco'), alerta: true },
        ]}
      />

      <section className="panel flush" aria-label="Lista de produtos">
        <div className="barra-ferramentas">
          <div className="busca">
            <Icone nome="busca" tamanho={14} />
            <input className="input" type="search" placeholder="Buscar por nome, código ou fornecedor" aria-label="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <select className="input" aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categorias.map((c) => <option key={c}>{c}</option>)}
          </select>
          <span className="total">{plural(lista.length, 'produto', 'produtos')}</span>
        </div>
        {lista.length === 0 ? (
          <Vazio>{dados.produtos.length ? 'Nenhum produto com esse filtro.' : 'Nenhum produto cadastrado. Comece por “Novo produto”.'}</Vazio>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th className="d-only">Categoria</th>
                  <th className="n d-only">Custo</th>
                  <th className="n">Venda</th>
                  <th className="n d-only">Margem</th>
                  <th className="n d-only">Estoque</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const m = margem(p)
                  return (
                    <tr key={p.id} className="clicavel" onClick={() => setEditando(p)}>
                      <td>
                        <button type="button" className="nome" style={{ all: 'unset', cursor: 'pointer', fontWeight: 500 }} onClick={(e) => { e.stopPropagation(); setEditando(p) }}>
                          {p.nome}
                        </button>
                        <span className="sub d-only"><span className="mono">{p.sku}</span> · {p.fornecedor}</span>
                        <span className="sub m-only">
                          {m === null ? 'sem preço' : `margem ${porcento(m)}`} · {quantidade(p.estoque)} {p.unidade}
                        </span>
                      </td>
                      <td className="d-only muted">{p.categoria}</td>
                      <td className="n d-only muted">{dinheiro(p.custo)}</td>
                      <td className="n">{p.preco ? dinheiro(p.preco) : <span className="muted">—</span>}</td>
                      <td className={`n d-only${m !== null && m < 0 ? ' neg' : ''}`}>{m === null ? <span className="pill warn">sem preço</span> : porcento(m)}</td>
                      <td className="n d-only">
                        {quantidade(p.estoque)} <span className="muted">{p.unidade}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialogo aberto={!!editando} titulo={editando?.id ? 'Editar produto' : 'Novo produto'} onFechar={() => setEditando(null)} largura={600}>
        {editando && (
          <FormProduto
            inicial={editando}
            categorias={categorias}
            onSalvar={(p) => { salvarProduto(p); setEditando(null) }}
            onExcluir={editando.id ? () => { if (confirm(`Excluir “${editando.nome}”? As vendas antigas continuam no histórico.`)) { excluirProduto(editando.id); setEditando(null) } } : null}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Dialogo>
    </>
  )
}

function FormProduto({ inicial, categorias, onSalvar, onExcluir, onCancelar }) {
  const [p, setP] = useState({
    sku: '', nome: '', categoria: categorias[0] || '', unidade: 'un', custo: '', preco: '', estoque: 0, minimo: 0, fornecedor: '', prazoEntrega: 3,
    ...inicial,
  })
  const [erro, setErro] = useState('')
  const set = (campo) => (e) => setP((x) => ({ ...x, [campo]: e.target.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value }))
  const m = p.preco > 0 && p.custo !== '' ? (p.preco - p.custo) / p.preco : null

  const enviar = (e) => {
    e.preventDefault()
    if (!p.nome.trim()) return setErro('Dê um nome ao produto.')
    if (p.custo === '' || p.custo < 0) return setErro('Informe o custo (pode ser zero).')
    onSalvar({ ...p, nome: p.nome.trim(), custo: Number(p.custo) || 0, preco: Number(p.preco) || 0, estoque: Number(p.estoque) || 0, minimo: Number(p.minimo) || 0, prazoEntrega: Number(p.prazoEntrega) || 0 })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Campo rotulo="Nome" id="p-nome">
        <input id="p-nome" className="input" value={p.nome} onChange={set('nome')} autoFocus />
      </Campo>
      <div className="tres">
        <Campo rotulo="Código" id="p-sku">
          <input id="p-sku" className="input mono" value={p.sku} onChange={set('sku')} />
        </Campo>
        <Campo rotulo="Categoria" id="p-cat">
          <input id="p-cat" className="input" list="p-cats" value={p.categoria} onChange={set('categoria')} />
          <datalist id="p-cats">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
        </Campo>
        <Campo rotulo="Unidade" id="p-un">
          <select id="p-un" className="input" value={p.unidade} onChange={set('unidade')}>
            {UNIDADES.map((u) => <option key={u}>{u}</option>)}
          </select>
        </Campo>
      </div>
      <div className="tres">
        <Campo rotulo="Custo (R$)" id="p-custo">
          <input id="p-custo" className="input num" type="number" min="0" step="0.01" inputMode="decimal" value={p.custo} onChange={set('custo')} />
        </Campo>
        <Campo rotulo="Preço de venda (R$)" id="p-preco" dica={m === null ? 'Sem preço, o produto não aparece na venda.' : `Margem de ${porcento(m)}`}>
          <input id="p-preco" className="input num" type="number" min="0" step="0.01" inputMode="decimal" value={p.preco} onChange={set('preco')} aria-describedby="p-preco-dica" />
        </Campo>
        <Campo rotulo="Estoque mínimo" id="p-min">
          <input id="p-min" className="input num" type="number" min="0" step="any" value={p.minimo} onChange={set('minimo')} />
        </Campo>
      </div>
      <div className="duas">
        <Campo rotulo="Fornecedor" id="p-forn">
          <input id="p-forn" className="input" value={p.fornecedor} onChange={set('fornecedor')} />
        </Campo>
        <Campo rotulo="Prazo de entrega (dias)" id="p-prazo">
          <input id="p-prazo" className="input num" type="number" min="0" step="1" value={p.prazoEntrega} onChange={set('prazoEntrega')} />
        </Campo>
      </div>
      {!inicial.id && (
        <Campo rotulo="Estoque inicial" id="p-est" dica="Depois, entradas e saídas são feitas na tela de Estoque.">
          <input id="p-est" className="input num" type="number" min="0" step="any" value={p.estoque} onChange={set('estoque')} aria-describedby="p-est-dica" />
        </Campo>
      )}
      {m !== null && m < 0 && <p className="aviso">Com esse preço, cada venda dá prejuízo de {dinheiro(p.custo - p.preco)} por {p.unidade}.</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        {onExcluir && <button type="button" className="btn ghost perigo esquerda" onClick={onExcluir}>Excluir produto</button>}
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn primary">Salvar</button>
      </div>
    </form>
  )
}
