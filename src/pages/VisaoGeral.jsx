import { useMemo, useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Barras, Icone, Vazio } from '../components/ui.jsx'
import NovaVenda from '../components/NovaVenda.jsx'
import { dinheiro, diaMes, diaSemana, plural, quantidade, relativo, somar, diasEntre } from '../lib/format.js'
import { irPara } from '../lib/rota.js'

// A pergunta desta tela: "Como está a loja hoje, e o que precisa de mim agora?"
export default function VisaoGeral() {
  const loja = useLoja()
  const { dados, hj, vendasPorDia, acabaPrimeiro, aReceber, aPagar, vencido, totalVenda, cliente, darBaixa } = loja
  const [vendendo, setVendendo] = useState(false)
  const [aviso, setAviso] = useState('')

  const hojeV = vendasPorDia.at(-1)
  const abertos = vendasPorDia.slice(0, -1).filter((d) => diaSemana(d.data) !== 'dom')
  const media = abertos.length ? somar(abertos.map((d) => d.total)) / abertos.length : 0
  const total30 = somar(vendasPorDia.map((d) => d.total))
  const qtd30 = vendasPorDia.reduce((t, d) => t + d.qtd, 0)
  const melhor = abertos.reduce((m, d) => (d.total > (m?.total ?? -1) ? d : m), null)

  const fiadoAberto = somar(aReceber.map((l) => l.valor))
  const fiadoVencido = aReceber.filter(vencido)
  const contas = aPagar
    .filter((l) => diasEntre(hj, l.vencimento) <= 7)
    .sort((a, b) => (a.vencimento < b.vencimento ? -1 : 1))
  const total7 = somar(contas.map((l) => l.valor))
  const contasVencidas = contas.filter(vencido)

  // a constatação do dia: o que mais pede atenção
  const urgente = acabaPrimeiro.find((x) => x.giro > 0 && x.dias < x.produto.prazoEntrega)
  const ultimas = [...dados.vendas].sort((a, b) => b.numero - a.numero).slice(0, 5)

  const rotulos = useMemo(() => vendasPorDia.map((d) => diaMes(d.data)), [vendasPorDia])
  const valores = useMemo(() => vendasPorDia.map((d) => d.total), [vendasPorDia])

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Visão geral</h1>
          <p className="sub">
            {urgente ? (
              <>
                <strong>{urgente.produto.nome}</strong> dura mais {plural(Math.floor(urgente.dias), 'dia', 'dias')} e o fornecedor leva{' '}
                {urgente.produto.prazoEntrega} para entregar.{' '}
              </>
            ) : (
              'Nenhum produto acaba antes de o fornecedor conseguir entregar. '
            )}
            {contasVencidas.length > 0 && (
              <>
                {contasVencidas.length === 1
                  ? `${contasVencidas[0].descricao} venceu ${relativo(contasVencidas[0].vencimento)} e segue em aberto.`
                  : `${contasVencidas.length} contas vencidas seguem em aberto.`}
              </>
            )}
            {aviso && <> {aviso}</>}
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="btn primary" onClick={() => setVendendo(true)}>
            <Icone nome="mais" /> Nova venda
          </button>
        </div>
      </div>

      <section className="kpis" aria-label="Resumo">
        <div className="kpi">
          <div className="kpi-label">Vendido hoje</div>
          <div className={`kpi-value lead num${hojeV.total ? '' : ' zero'}`}>{dinheiro(hojeV.total)}</div>
          <div className="kpi-note">{plural(hojeV.qtd, 'venda', 'vendas')} até agora · média do dia aberto {dinheiro(media)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Vendido em 30 dias</div>
          <div className="kpi-value num">{dinheiro(total30)}</div>
          <div className="kpi-note">{plural(qtd30, 'venda', 'vendas')} em {abertos.length + 1} dias abertos</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Fiado a receber</div>
          <div className={`kpi-value num${fiadoAberto ? '' : ' zero'}`}>{dinheiro(fiadoAberto)}</div>
          <div className="kpi-note">
            {fiadoVencido.length ? <span className="neg">{plural(fiadoVencido.length, 'venda vencida', 'vendas vencidas')}</span> : 'nada vencido'}
            {' · '}{plural(aReceber.length, 'venda', 'vendas')} no total
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">A pagar em 7 dias</div>
          <div className={`kpi-value num${total7 ? '' : ' zero'}`}>{dinheiro(total7)}</div>
          <div className="kpi-note">
            {contasVencidas.length ? <span className="neg">{plural(contasVencidas.length, 'conta vencida', 'contas vencidas')}</span> : 'nada vencido'}
            {' · '}{plural(contas.length, 'conta', 'contas')} nos próximos 7 dias
          </div>
        </div>
      </section>

      <div className="grid">
        <section className="panel s8" aria-labelledby="t-vendas">
          <header>
            <h2 id="t-vendas">Vendas por dia</h2>
            <span className="meta">últimos 30 dias · domingo a loja fecha</span>
          </header>
          <Barras
            rotulos={rotulos}
            valores={valores}
            formato={dinheiro}
            apagadas={[29]}
            altura={210}
            anotacoes={[{ at: 29, label: 'Hoje, até agora', short: 'Hoje' }]}
          />
          {melhor && (
            <p className="nota">
              Melhor dia: {diaSemana(melhor.data)} {diaMes(melhor.data)}, com {dinheiro(melhor.total)} em {plural(melhor.qtd, 'venda', 'vendas')}.
            </p>
          )}
        </section>

        <section className="panel s4" aria-labelledby="t-acaba">
          <header>
            <h2 id="t-acaba">Acaba primeiro</h2>
            <button type="button" className="card-link" onClick={() => irPara('estoque', { filtro: 'repor' })}>
              Estoque <Icone nome="seta" />
            </button>
          </header>
          {acabaPrimeiro.length === 0 ? (
            <Vazio>Nenhum produto vendido nos últimos 30 dias.</Vazio>
          ) : (
            <ul className="rows">
              {acabaPrimeiro.slice(0, 5).map(({ produto: p, dias }) => {
                const atrasa = dias < p.prazoEntrega
                const escala = 21
                return (
                  <li className="row" key={p.id}>
                    <div className="ident">
                      <b>{p.nome}</b>
                      <span>
                        {quantidade(p.estoque)} {p.unidade} · entrega em {plural(p.prazoEntrega, 'dia', 'dias')}
                      </span>
                      <div className="trilho" aria-hidden="true">
                        <i className={atrasa ? 'neg' : ''} style={{ width: `${Math.min(100, (dias / escala) * 100)}%` }} />
                        <b style={{ left: `${(p.prazoEntrega / escala) * 100}%` }} />
                      </div>
                    </div>
                    <div className="fig">
                      <strong className={atrasa ? 'neg' : ''} style={{ fontWeight: 500 }}>
                        {dias === 0 ? 'zerado' : dias === Infinity ? '—' : plural(Math.floor(dias), 'dia', 'dias')}
                      </strong>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="panel s6" aria-labelledby="t-contas">
          <header>
            <h2 id="t-contas">Contas para pagar</h2>
            <button type="button" className="card-link" onClick={() => irPara('financeiro', { aba: 'pagar' })}>
              Financeiro <Icone nome="seta" />
            </button>
          </header>
          {contas.length === 0 ? (
            <Vazio>Nenhuma conta vence nos próximos 7 dias.</Vazio>
          ) : (
            <ul className="rows">
              {contas.slice(0, 5).map((l) => (
                <li className="row" key={l.id}>
                  <div className="ident">
                    <b>{l.descricao}</b>
                    <span className={vencido(l) ? 'neg' : ''}>
                      {vencido(l) ? `venceu ${relativo(l.vencimento)}` : `vence ${relativo(l.vencimento)}`} · {l.categoria}
                    </span>
                  </div>
                  <div className="fig num">{dinheiro(l.valor)}</div>
                  <button type="button" className="btn pequeno" onClick={() => darBaixa(l.id, 'Boleto')}>Pagar</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel s6" aria-labelledby="t-ultimas">
          <header>
            <h2 id="t-ultimas">Últimas vendas</h2>
            <span className="meta">{plural(dados.vendas.length, 'venda', 'vendas')} registradas</span>
          </header>
          {ultimas.length === 0 ? (
            <Vazio>Nenhuma venda ainda. Use “Nova venda” para registrar a primeira.</Vazio>
          ) : (
            <ul className="rows">
              {ultimas.map((v) => {
                const c = cliente(v.clienteId)
                return (
                  <li className="row" key={v.id}>
                    <div className="ident">
                      <b>{c ? c.nome : 'Balcão'}</b>
                      <span>
                        Nº {v.numero} · {relativo(v.data)} · {plural(v.itens.length, 'item', 'itens')}
                      </span>
                    </div>
                    <div className="fig">
                      <span className="num" style={{ fontSize: 14, color: 'var(--text)', marginTop: 0 }}>{dinheiro(totalVenda(v))}</span>
                      <span>{v.pagamento}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <NovaVenda aberto={vendendo} onFechar={() => setVendendo(false)} onVendida={(n) => setAviso(`Venda nº ${n} registrada.`)} />
    </>
  )
}

