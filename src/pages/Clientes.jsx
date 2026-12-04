import { useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Avatar, Campo, Contadores, Dialogo, Icone, Vazio } from '../components/ui.jsx'
import { dinheiro, dataCurta, plural, relativo, somar } from '../lib/format.js'

// A pergunta desta tela: "Quem compra comigo, e quem está me devendo?"
export default function Clientes({ params }) {
  const { dados, fiadoPorCliente, comprasCliente, salvarCliente, excluirCliente, aReceber, vencido } = useLoja()
  const [filtro, setFiltro] = useState(params.filtro || 'todos')
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState(null)

  const info = Object.fromEntries(dados.clientes.map((c) => [c.id, comprasCliente(c.id)]))
  const grupos = {
    todos: () => true,
    devendo: (c) => (fiadoPorCliente[c.id] || 0) > 0,
    parados: (c) => info[c.id].qtd === 0,
    pj: (c) => c.tipo === 'PJ',
  }
  const conta = (g) => dados.clientes.filter(grupos[g]).length
  const termo = busca.trim().toLowerCase()
  const lista = dados.clientes
    .filter(grupos[filtro])
    .filter((c) => !termo || `${c.nome} ${c.bairro} ${c.telefone}`.toLowerCase().includes(termo))
    .sort((a, b) => (fiadoPorCliente[b.id] || 0) - (fiadoPorCliente[a.id] || 0) || info[b.id].total - info[a.id].total)

  const totalFiado = somar(Object.values(fiadoPorCliente))
  const vencidos = aReceber.filter(vencido)
  const devedorVencido = vencidos.length ? dados.clientes.find((c) => c.id === vencidos[0].clienteId) : null

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Clientes</h1>
          <p className="sub">
            {plural(dados.clientes.length, 'cliente cadastrado', 'clientes cadastrados')}, {dinheiro(totalFiado)} em fiado para receber
            {vencidos.length > 0 && devedorVencido ? (
              <>; <strong className="neg">{devedorVencido.nome}</strong> tem fiado vencido desde {dataCurta(vencidos[0].vencimento)}.</>
            ) : '.'}
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="btn primary" onClick={() => setEditando({})}>
            <Icone nome="mais" /> Novo cliente
          </button>
        </div>
      </div>

      <Contadores
        rotulo="Filtrar clientes"
        valor={filtro}
        onMudar={setFiltro}
        opcoes={[
          { id: 'todos', rotulo: 'Todos', qtd: conta('todos') },
          { id: 'devendo', rotulo: 'Com fiado em aberto', qtd: conta('devendo') },
          { id: 'parados', rotulo: 'Sem compras em 30 dias', qtd: conta('parados') },
          { id: 'pj', rotulo: 'Empresas', qtd: conta('pj') },
        ]}
      />

      <section className="panel flush" aria-label="Lista de clientes">
        <div className="barra-ferramentas">
          <div className="busca">
            <Icone nome="busca" tamanho={14} />
            <input className="input" type="search" placeholder="Buscar por nome, bairro ou telefone" aria-label="Buscar cliente" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <span className="total">{plural(lista.length, 'cliente', 'clientes')}</span>
        </div>
        {lista.length === 0 ? (
          <Vazio>{dados.clientes.length ? 'Nenhum cliente com esse filtro.' : 'Nenhum cliente cadastrado. Comece por “Novo cliente”.'}</Vazio>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th className="d-only">Telefone</th>
                  <th className="n d-only">Comprou em 30 dias</th>
                  <th className="n">Fiado em aberto</th>
                  <th className="n d-only">Última compra</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => {
                  const i = info[c.id]
                  const fiado = fiadoPorCliente[c.id] || 0
                  const temVencido = vencidos.some((l) => l.clienteId === c.id)
                  return (
                    <tr key={c.id} className="clicavel" onClick={() => setEditando(c)}>
                      <td>
                        <div className="cel-pessoa">
                          <Avatar id={c.id} nome={c.nome} />
                          <div style={{ minWidth: 0 }}>
                            <button type="button" className="nome" style={{ all: 'unset', cursor: 'pointer', fontWeight: 500 }} onClick={(e) => { e.stopPropagation(); setEditando(c) }}>
                              {c.nome}
                            </button>
                            <span className="sub">
                              {c.bairro || 'sem bairro'}
                              {c.fiado ? ' · compra no fiado' : ''}
                              <span className="m-only">{c.telefone || 'sem telefone'}</span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="d-only">{c.telefone || <span className="muted">—</span>}</td>
                      <td className="n d-only">
                        {i.qtd ? dinheiro(i.total) : <span className="muted">{dinheiro(0)}</span>}
                        <span className="sub">{plural(i.qtd, 'compra', 'compras')}</span>
                      </td>
                      <td className={`n${temVencido ? ' neg' : ''}`}>
                        {fiado ? dinheiro(fiado) : <span className="muted">—</span>}
                        {temVencido && <span className="sub neg">vencido</span>}
                      </td>
                      <td className="n d-only">{i.ultima ? relativo(i.ultima) : <span className="muted">nunca</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialogo aberto={!!editando} titulo={editando?.id ? editando.nome : 'Novo cliente'} onFechar={() => setEditando(null)} largura={600}>
        {editando && (
          <FormCliente
            inicial={editando}
            onSalvar={(c) => { salvarCliente(c); setEditando(null) }}
            onExcluir={editando.id ? () => { if (confirm(`Excluir o cadastro de ${editando.nome}? As vendas antigas continuam no financeiro.`)) { excluirCliente(editando.id); setEditando(null) } } : null}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Dialogo>
    </>
  )
}

function FormCliente({ inicial, onSalvar, onExcluir, onCancelar }) {
  const { aReceber, vencido, darBaixa } = useLoja()
  const [c, setC] = useState({ nome: '', tipo: 'PF', documento: '', telefone: '', bairro: '', fiado: false, observacao: '', ...inicial })
  const [erro, setErro] = useState('')
  const set = (campo) => (e) => setC((x) => ({ ...x, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const pendentes = inicial.id ? aReceber.filter((l) => l.clienteId === inicial.id) : []

  const enviar = (e) => {
    e.preventDefault()
    if (!c.nome.trim()) return setErro('Informe o nome do cliente.')
    onSalvar({ ...c, nome: c.nome.trim() })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      {pendentes.length > 0 && (
        <div>
          <p style={{ fontWeight: 500, marginBottom: 4 }}>Fiado em aberto · {dinheiro(somar(pendentes.map((l) => l.valor)))}</p>
          <ul className="rows">
            {pendentes.map((l) => (
              <li className="row" key={l.id}>
                <div className="ident">
                  <b>{l.descricao.split(' · ')[0]}</b>
                  <span className={vencido(l) ? 'neg' : ''}>{vencido(l) ? `venceu ${relativo(l.vencimento)}` : `vence ${relativo(l.vencimento)}`}</span>
                </div>
                <div className="fig num">{dinheiro(l.valor)}</div>
                <button type="button" className="btn pequeno" onClick={() => darBaixa(l.id, 'Dinheiro')}>Receber</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Campo rotulo="Nome" id="c-nome">
        <input id="c-nome" className="input" value={c.nome} onChange={set('nome')} autoFocus={!inicial.id} />
      </Campo>
      <div className="tres">
        <Campo rotulo="Tipo" id="c-tipo">
          <select id="c-tipo" className="input" value={c.tipo} onChange={set('tipo')}>
            <option value="PF">Pessoa física</option>
            <option value="PJ">Empresa</option>
          </select>
        </Campo>
        <Campo rotulo={c.tipo === 'PJ' ? 'CNPJ' : 'CPF'} id="c-doc">
          <input id="c-doc" className="input num" inputMode="numeric" value={c.documento} onChange={set('documento')} />
        </Campo>
        <Campo rotulo="Telefone" id="c-tel">
          <input id="c-tel" className="input num" type="tel" value={c.telefone} onChange={set('telefone')} />
        </Campo>
      </div>
      <Campo rotulo="Bairro" id="c-bairro">
        <input id="c-bairro" className="input" value={c.bairro} onChange={set('bairro')} />
      </Campo>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 500 }}>
        <input type="checkbox" className="switch" checked={c.fiado} onChange={set('fiado')} />
        Pode comprar no fiado (paga em 15 dias)
      </label>
      <Campo rotulo="Observação" id="c-obs">
        <textarea id="c-obs" className="input" value={c.observacao} onChange={set('observacao')} placeholder="Ex.: entrega só depois das 14h" />
      </Campo>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        {onExcluir && <button type="button" className="btn ghost perigo esquerda" onClick={onExcluir}>Excluir cliente</button>}
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn primary">Salvar</button>
      </div>
    </form>
  )
}
