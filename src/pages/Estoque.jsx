import { useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Campo, Contadores, Dialogo, Icone, Vazio } from '../components/ui.jsx'
import { plural, quantidade, relativo } from '../lib/format.js'

const fmtGiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

// A pergunta desta tela: "O que eu preciso repor, e com que urgência?"
export default function Estoque({ params }) {
  const { dados, giro, cobertura, situacaoEstoque, produto, movimentarEstoque } = useLoja()
  const [filtro, setFiltro] = useState(params.filtro || 'todos')
  const [busca, setBusca] = useState('')
  const [movendo, setMovendo] = useState(null)

  const grupos = {
    todos: () => true,
    repor: (p) => situacaoEstoque(p) !== 'ok',
    zerado: (p) => p.estoque <= 0,
  }
  const conta = (g) => dados.produtos.filter(grupos[g]).length
  const termo = busca.trim().toLowerCase()
  const lista = dados.produtos
    .filter(grupos[filtro])
    .filter((p) => !termo || `${p.nome} ${p.sku} ${p.fornecedor}`.toLowerCase().includes(termo))
    .sort((a, b) => cobertura(a) - cobertura(b) || a.nome.localeCompare(b.nome))

  const atrasados = dados.produtos.filter((p) => giro(p.id) > 0 && cobertura(p) < p.prazoEntrega)
  const movimentos = dados.movimentos.slice(0, Math.max(6, Math.min(lista.length, 14)))

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Estoque</h1>
          <p className="sub">
            {atrasados.length > 0 ? (
              <>
                <strong>{plural(atrasados.length, 'produto acaba', 'produtos acabam')} antes da próxima entrega</strong> se o pedido sair hoje:{' '}
                {atrasados.map((p) => p.nome).join(', ')}.
              </>
            ) : (
              'Tudo o que vende tem estoque para cobrir o prazo do fornecedor.'
            )}
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="btn" onClick={() => setMovendo({ tipo: 'ajuste' })}>Ajustar contagem</button>
          <button type="button" className="btn primary" onClick={() => setMovendo({ tipo: 'entrada' })}>
            <Icone nome="mais" /> Dar entrada
          </button>
        </div>
      </div>

      <Contadores
        rotulo="Filtrar estoque"
        valor={filtro}
        onMudar={setFiltro}
        opcoes={[
          { id: 'todos', rotulo: 'Todos os produtos', qtd: conta('todos') },
          { id: 'repor', rotulo: 'Abaixo do mínimo', qtd: conta('repor'), alerta: true },
          { id: 'zerado', rotulo: 'Zerados', qtd: conta('zerado'), alerta: true },
        ]}
      />

      <div className="grid top">
        <section className="panel flush s8" aria-label="Saldo por produto">
          <div className="barra-ferramentas">
            <div className="busca">
              <Icone nome="busca" tamanho={14} />
              <input className="input" type="search" placeholder="Buscar produto ou fornecedor" aria-label="Buscar no estoque" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <span className="total">ordenado pelo que acaba primeiro</span>
          </div>
          {lista.length === 0 ? (
            <Vazio>{filtro === 'todos' ? 'Nenhum produto cadastrado.' : 'Nenhum produto nesta situação.'}</Vazio>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th className="n">Em estoque</th>
                    <th className="n d-only">Mínimo</th>
                    <th className="n d-only">Sai por dia</th>
                    <th className="n">Dura</th>
                    <th className="d-only"><span className="sr">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((p) => {
                    const dias = cobertura(p)
                    const g = giro(p.id)
                    const curto = g > 0 && dias < p.prazoEntrega
                    const s = situacaoEstoque(p)
                    return (
                      <tr key={p.id}>
                        <td>
                          <span className="nome">{p.nome}</span>
                          <span className="sub">{p.fornecedor || 'sem fornecedor'} · entrega em {plural(p.prazoEntrega, 'dia', 'dias')}</span>
                        </td>
                        <td className={`n${s === 'ok' ? '' : ' neg'}`}>
                          {quantidade(p.estoque)} <span className="muted">{p.unidade}</span>
                        </td>
                        <td className="n d-only muted">{quantidade(p.minimo)}</td>
                        <td className="n d-only">{g > 0 ? fmtGiro.format(g) : <span className="muted">—</span>}</td>
                        <td className={`n${curto || dias === 0 ? ' neg' : ''}`}>
                          {dias === 0 ? 'zerado' : dias === Infinity ? <span className="muted">sem giro</span> : plural(Math.floor(dias), 'dia', 'dias')}
                        </td>
                        <td className="d-only n">
                          <button type="button" className="btn pequeno" onClick={() => setMovendo({ tipo: 'entrada', produtoId: p.id })}>Entrada</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel s4" aria-labelledby="t-mov">
          <header>
            <h2 id="t-mov">Movimentações</h2>
            <span className="meta">mais recentes</span>
          </header>
          {movimentos.length === 0 ? (
            <Vazio>Nenhuma movimentação ainda.</Vazio>
          ) : (
            <ul className="rows">
              {movimentos.map((m) => {
                const p = produto(m.produtoId)
                const sinal = m.qtd === 0 ? '' : m.tipo === 'saida' || m.qtd < 0 ? '−' : '+'
                return (
                  <li className="row" key={m.id}>
                    <div className="ident">
                      <b>{p ? p.nome : 'Produto excluído'}</b>
                      <span>{m.motivo} · {relativo(m.data)}</span>
                    </div>
                    <div className="fig num">
                      {sinal}{quantidade(Math.abs(m.qtd))} <span style={{ display: 'inline', color: 'var(--muted)' }}>{p?.unidade}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <Dialogo aberto={!!movendo} titulo={movendo?.tipo === 'ajuste' ? 'Ajustar pela contagem' : movendo?.tipo === 'saida' ? 'Saída de estoque' : 'Entrada de estoque'} onFechar={() => setMovendo(null)}>
        {movendo && (
          <FormMovimento
            inicial={movendo}
            onSalvar={(m) => { movimentarEstoque(m); setMovendo(null) }}
            onCancelar={() => setMovendo(null)}
          />
        )}
      </Dialogo>
    </>
  )
}

function FormMovimento({ inicial, onSalvar, onCancelar }) {
  const { dados, produto } = useLoja()
  const ordenados = [...dados.produtos].sort((a, b) => a.nome.localeCompare(b.nome))
  const [tipo, setTipo] = useState(inicial.tipo)
  const [produtoId, setProdutoId] = useState(inicial.produtoId || ordenados[0]?.id || '')
  const [qtd, setQtd] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const p = produto(produtoId)

  const enviar = (e) => {
    e.preventDefault()
    const n = Number(qtd)
    if (!p) return setErro('Escolha o produto.')
    if (qtd === '' || n < 0 || (tipo !== 'ajuste' && n === 0)) return setErro('Informe a quantidade.')
    onSalvar({ produtoId, tipo, qtd: n, motivo: motivo.trim() })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <div className="segmented" role="group" aria-label="Tipo de movimentação">
        {[['entrada', 'Entrada'], ['saida', 'Saída'], ['ajuste', 'Contagem']].map(([id, r]) => (
          <button key={id} type="button" aria-pressed={tipo === id} onClick={() => setTipo(id)}>{r}</button>
        ))}
      </div>
      <Campo rotulo="Produto" id="m-prod">
        <select id="m-prod" className="input" value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
          {ordenados.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
        </select>
      </Campo>
      <div className="duas">
        <Campo
          rotulo={tipo === 'ajuste' ? `Quantidade contada${p ? ` (${p.unidade})` : ''}` : `Quantidade${p ? ` (${p.unidade})` : ''}`}
          id="m-qtd"
          dica={p ? `No sistema: ${quantidade(p.estoque)} ${p.unidade}` : ''}
        >
          <input id="m-qtd" className="input num" type="number" min="0" step="any" inputMode="decimal" value={qtd} onChange={(e) => setQtd(e.target.value)} aria-describedby="m-qtd-dica" autoFocus />
        </Campo>
        <Campo rotulo="Motivo" id="m-mot">
          <input id="m-mot" className="input" placeholder={tipo === 'entrada' ? 'NF 1234 · fornecedor' : tipo === 'saida' ? 'Quebra, uso interno…' : 'Contagem de sexta'} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
      </div>
      {tipo === 'ajuste' && p && qtd !== '' && Number(qtd) !== p.estoque && (
        <p className="aviso">O saldo vai de {quantidade(p.estoque)} para {quantidade(Number(qtd))} {p.unidade} (diferença de {Number(qtd) - p.estoque > 0 ? '+' : '−'}{quantidade(Math.abs(Number(qtd) - p.estoque))}).</p>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn primary">Salvar</button>
      </div>
    </form>
  )
}
