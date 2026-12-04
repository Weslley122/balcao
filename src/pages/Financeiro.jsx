import { useEffect, useRef, useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Campo, Dialogo, Icone, Vazio } from '../components/ui.jsx'
import { dinheiro, diaMes, plural, relativo, somar, somarDias } from '../lib/format.js'

const POR_PAGINA = 40
const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Boleto', 'Transferência']

// A pergunta desta tela: "Quanto entrou, quanto saiu, e o que ainda tenho para pagar e receber?"
export default function Financeiro({ params }) {
  const { dados, hj, aReceber, aPagar, vencido, salvarLancamento, darBaixa, excluirLancamento } = useLoja()
  const [periodo, setPeriodo] = useState('30')
  const [aba, setAba] = useState(params.aba || 'tudo')
  const [limite, setLimite] = useState(POR_PAGINA)
  const [editando, setEditando] = useState(null)

  const inicio = periodo === '30' ? somarDias(hj, -29) : `${hj.slice(0, 7)}-01`
  const noPeriodo = (data) => data && data >= inicio && data <= hj
  const pagosNoPeriodo = dados.lancamentos.filter((l) => noPeriodo(l.pagoEm))
  const entrou = somar(pagosNoPeriodo.filter((l) => l.tipo === 'entrada').map((l) => l.valor))
  const saiu = somar(pagosNoPeriodo.filter((l) => l.tipo === 'saida').map((l) => l.valor))
  const resultado = somar([entrou, -saiu])
  const totalReceber = somar(aReceber.map((l) => l.valor))
  const totalPagar = somar(aPagar.map((l) => l.valor))

  const abas = {
    tudo: { rotulo: 'Tudo', itens: dados.lancamentos.filter((l) => noPeriodo(l.pagoEm || l.vencimento)) },
    entradas: { rotulo: 'Entradas', itens: dados.lancamentos.filter((l) => l.tipo === 'entrada' && noPeriodo(l.pagoEm || l.vencimento)) },
    saidas: { rotulo: 'Saídas', itens: dados.lancamentos.filter((l) => l.tipo === 'saida' && noPeriodo(l.pagoEm || l.vencimento)) },
    receber: { rotulo: 'A receber', itens: aReceber, aberto: true },
    pagar: { rotulo: 'A pagar', itens: aPagar, aberto: true },
  }
  const atual = abas[aba] || abas.tudo
  const ordenada = [...atual.itens].sort((a, b) => {
    if (atual.aberto) return a.vencimento < b.vencimento ? -1 : 1
    const da = a.pagoEm || a.vencimento, db = b.pagoEm || b.vencimento
    return da < db ? 1 : da > db ? -1 : 0
  })
  const visiveis = ordenada.slice(0, limite)

  // para onde foi o dinheiro e como ele entrou, no período
  const porCategoria = agrupar(pagosNoPeriodo.filter((l) => l.tipo === 'saida'), (l) => l.categoria)
  const porForma = agrupar(pagosNoPeriodo.filter((l) => l.tipo === 'entrada'), (l) => l.forma || 'Outro')
  const vencidas = aPagar.filter(vencido)

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Financeiro</h1>
          <p className="sub">
            {periodo === '30' ? 'Nos últimos 30 dias' : 'Neste mês'} entraram {dinheiro(entrou)} e saíram {dinheiro(saiu)}.
            {vencidas.length > 0 && <> <strong className="neg">{plural(vencidas.length, 'conta vencida', 'contas vencidas')} sem pagamento.</strong></>}
          </p>
        </div>
        <div className="acoes">
          <div className="segmented" role="group" aria-label="Período">
            <button type="button" aria-pressed={periodo === '30'} onClick={() => setPeriodo('30')}>30 dias</button>
            <button type="button" aria-pressed={periodo === 'mes'} onClick={() => setPeriodo('mes')}>Este mês</button>
          </div>
          <button type="button" className="btn primary" onClick={() => setEditando({ tipo: 'saida' })}>
            <Icone nome="mais" /> Novo lançamento
          </button>
        </div>
      </div>

      <section className="kpis" aria-label="Resumo do período">
        <div className="kpi">
          <div className="kpi-label">Entrou</div>
          <div className={`kpi-value num${entrou ? '' : ' zero'}`}>{dinheiro(entrou)}</div>
          <div className="kpi-note">recebido desde {diaMes(inicio)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Saiu</div>
          <div className={`kpi-value num${saiu ? '' : ' zero'}`}>{dinheiro(saiu)}</div>
          <div className="kpi-note">pago desde {diaMes(inicio)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Sobrou</div>
          <div className={`kpi-value lead num${resultado < 0 ? ' neg' : resultado === 0 ? ' zero' : ''}`}>{resultado < 0 ? '−' : ''}{dinheiro(Math.abs(resultado))}</div>
          <div className="kpi-note">entrou menos saiu no período</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">A receber</div>
          <div className={`kpi-value num${totalReceber ? '' : ' zero'}`}>{dinheiro(totalReceber)}</div>
          <div className="kpi-note">{plural(aReceber.length, 'venda no fiado', 'vendas no fiado')}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">A pagar</div>
          <div className={`kpi-value num${totalPagar ? '' : ' zero'}`}>{dinheiro(totalPagar)}</div>
          <div className="kpi-note">{plural(aPagar.length, 'conta em aberto', 'contas em aberto')}</div>
        </div>
      </section>

      <div className="grid top">
        <section className="panel flush s8" aria-label="Lançamentos">
          <div className="tabs" role="tablist" aria-label="Tipo de lançamento">
            {Object.entries(abas).map(([id, a]) => (
              <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => { setAba(id); setLimite(POR_PAGINA) }}>
                {a.rotulo}<span>{a.itens.length}</span>
              </button>
            ))}
          </div>
          {visiveis.length === 0 ? (
            <div style={{ paddingTop: 'var(--card-pad)' }}><Vazio>Nenhum lançamento aqui.</Vazio></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{atual.aberto ? 'Vence' : 'Data'}</th>
                    <th>Descrição</th>
                    <th className="d-only">Situação</th>
                    <th className="n">Valor</th>
                    {atual.aberto && <th className="n"><span className="sr">Ação</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map((l) => {
                    const venc = vencido(l)
                    return (
                      <tr key={l.id} className="clicavel" onClick={() => setEditando(l)}>
                        <td className="num" style={{ whiteSpace: 'nowrap' }}>
                          {diaMes(l.pagoEm || l.vencimento)}
                          <span className={`sub${venc ? ' neg' : ''}`}>{atual.aberto ? relativo(l.vencimento) : l.pagoEm ? relativo(l.pagoEm) : 'em aberto'}</span>
                        </td>
                        <td style={{ minWidth: 0 }}>
                          <span className="nome">{l.descricao}</span>
                          <span className="sub">{l.categoria}{l.forma ? ` · ${l.forma}` : ''}</span>
                        </td>
                        <td className="d-only">
                          {l.pagoEm ? <span className="pill">{l.tipo === 'entrada' ? 'Recebido' : 'Pago'}</span> : venc ? <span className="pill neg">Vencido</span> : <span className="pill warn">Em aberto</span>}
                        </td>
                        <td className={`n${l.tipo === 'entrada' ? ' pos' : ''}`}>
                          {l.tipo === 'entrada' ? '+' : '−'}{dinheiro(l.valor)}
                        </td>
                        {atual.aberto && (
                          <td className="n">
                            <button type="button" className="btn pequeno" onClick={(e) => { e.stopPropagation(); darBaixa(l.id, l.tipo === 'entrada' ? 'Dinheiro' : 'Boleto') }}>
                              {l.tipo === 'entrada' ? 'Receber' : 'Pagar'}
                            </button>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {ordenada.length > 0 && (
            <div className="tabela-rodape">
              <span className="num">1–{visiveis.length} de {ordenada.length}</span>
              {visiveis.length < ordenada.length && (
                <button type="button" className="btn pequeno" onClick={() => setLimite((n) => n + POR_PAGINA)}>Mostrar mais</button>
              )}
            </div>
          )}
        </section>

        <div className="coluna s4">
          <section className="panel" aria-labelledby="t-cat">
            <header>
              <h2 id="t-cat">Para onde foi o dinheiro</h2>
            </header>
            {porCategoria.length ? <ListaBarras linhas={porCategoria} /> : <Vazio>Nenhum pagamento no período.</Vazio>}
          </section>
          <section className="panel" aria-labelledby="t-forma">
            <header>
              <h2 id="t-forma">Como os clientes pagaram</h2>
            </header>
            {porForma.length ? <ListaBarras linhas={porForma} /> : <Vazio>Nenhum recebimento no período.</Vazio>}
          </section>
        </div>
      </div>

      <Dialogo aberto={!!editando} titulo={editando?.id ? 'Lançamento' : 'Novo lançamento'} onFechar={() => setEditando(null)}>
        {editando && (
          <FormLancamento
            inicial={editando}
            onSalvar={(l) => { salvarLancamento(l); setEditando(null) }}
            onBaixa={editando.id && !editando.pagoEm ? (forma) => { darBaixa(editando.id, forma); setEditando(null) } : null}
            onExcluir={editando.id ? () => { if (confirm(`Excluir “${editando.descricao}”?${editando.vendaId ? ' A venda continua registrada, só o lançamento some.' : ''}`)) { excluirLancamento(editando.id); setEditando(null) } } : null}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Dialogo>
    </>
  )
}

function agrupar(lista, chave) {
  const m = {}
  for (const l of lista) m[chave(l)] = somar([m[chave(l)] || 0, l.valor])
  return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

function ListaBarras({ linhas }) {
  const ref = useRef(null)
  const chave = JSON.stringify(linhas)
  useEffect(() => {
    if (ref.current && window.Charts) window.Charts.barList(ref.current, linhas, { format: dinheiro, thin: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])
  return <div ref={ref} />
}

function FormLancamento({ inicial, onSalvar, onBaixa, onExcluir, onCancelar }) {
  const { hj, dados } = useLoja()
  const categorias = [...new Set(dados.lancamentos.map((l) => l.categoria))].sort()
  const [l, setL] = useState({ tipo: 'saida', descricao: '', categoria: '', valor: '', vencimento: hj, pagoEm: null, forma: '', ...inicial })
  const [pago, setPago] = useState(!!inicial.pagoEm)
  const [formaBaixa, setFormaBaixa] = useState(inicial.tipo === 'entrada' ? 'Dinheiro' : 'Boleto')
  const [erro, setErro] = useState('')
  const set = (campo) => (e) => setL((x) => ({ ...x, [campo]: e.target.value }))

  const enviar = (e) => {
    e.preventDefault()
    if (!l.descricao.trim()) return setErro('Descreva o lançamento.')
    if (!(Number(l.valor) > 0)) return setErro('Informe um valor maior que zero.')
    if (!l.vencimento) return setErro('Informe a data de vencimento.')
    onSalvar({
      ...l, descricao: l.descricao.trim(), categoria: l.categoria.trim() || 'Outros', valor: Math.round(Number(l.valor) * 100) / 100,
      pagoEm: pago ? l.pagoEm || hj : null, forma: pago ? l.forma || formaBaixa : '',
    })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      {!inicial.id && (
        <div className="segmented" role="group" aria-label="Tipo">
          <button type="button" aria-pressed={l.tipo === 'saida'} onClick={() => setL((x) => ({ ...x, tipo: 'saida' }))}>Conta a pagar</button>
          <button type="button" aria-pressed={l.tipo === 'entrada'} onClick={() => setL((x) => ({ ...x, tipo: 'entrada' }))}>Entrada</button>
        </div>
      )}
      <Campo rotulo="Descrição" id="l-desc">
        <input id="l-desc" className="input" value={l.descricao} onChange={set('descricao')} placeholder={l.tipo === 'saida' ? 'Ex.: Conta de luz de novembro' : 'Ex.: Serviço de entrega'} autoFocus={!inicial.id} />
      </Campo>
      <div className="tres">
        <Campo rotulo="Valor (R$)" id="l-valor">
          <input id="l-valor" className="input num" type="number" min="0" step="0.01" inputMode="decimal" value={l.valor} onChange={set('valor')} />
        </Campo>
        <Campo rotulo="Vencimento" id="l-venc">
          <input id="l-venc" className="input num" type="date" value={l.vencimento} onChange={set('vencimento')} />
        </Campo>
        <Campo rotulo="Categoria" id="l-cat">
          <input id="l-cat" className="input" list="l-cats" value={l.categoria} onChange={set('categoria')} />
          <datalist id="l-cats">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
        </Campo>
      </div>
      <div className="duas">
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 500, minHeight: 38 }}>
          <input type="checkbox" className="switch" checked={pago} onChange={(e) => setPago(e.target.checked)} />
          {l.tipo === 'entrada' ? 'Já recebido' : 'Já pago'}
        </label>
        {pago && (
          <Campo rotulo="Forma" id="l-forma">
            <select id="l-forma" className="input" value={l.forma || formaBaixa} onChange={(e) => setL((x) => ({ ...x, forma: e.target.value }))}>
              {[...new Set([...FORMAS, 'Fiado', l.forma].filter(Boolean))].map((f) => <option key={f}>{f}</option>)}
            </select>
          </Campo>
        )}
      </div>
      {onBaixa && (
        <div className="aviso" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ flex: 1 }}>Em aberto, vence {relativo(inicial.vencimento)}.</span>
          <select className="input" style={{ width: 'auto', height: 32 }} aria-label="Forma de pagamento" value={formaBaixa} onChange={(e) => setFormaBaixa(e.target.value)}>
            {FORMAS.map((f) => <option key={f}>{f}</option>)}
          </select>
          <button type="button" className="btn pequeno" onClick={() => onBaixa(formaBaixa)}>{inicial.tipo === 'entrada' ? 'Receber agora' : 'Pagar agora'}</button>
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        {onExcluir && <button type="button" className="btn ghost perigo esquerda" onClick={onExcluir}>Excluir</button>}
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn primary">Salvar</button>
      </div>
    </form>
  )
}
