import { useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Campo, Dialogo, Icone } from './ui.jsx'
import { dinheiro, quantidade, somar } from '../lib/format.js'

const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Fiado']

export default function NovaVenda({ aberto, onFechar, onVendida }) {
  return (
    <Dialogo aberto={aberto} titulo="Nova venda" onFechar={onFechar} largura={620}>
      <Formulario onFechar={onFechar} onVendida={onVendida} />
    </Dialogo>
  )
}

function Formulario({ onFechar, onVendida }) {
  const { dados, registrarVenda, produto } = useLoja()
  const vendaveis = dados.produtos.filter((p) => p.preco > 0).sort((a, b) => a.nome.localeCompare(b.nome))
  const [clienteId, setClienteId] = useState('')
  const [pagamento, setPagamento] = useState('Pix')
  const [itens, setItens] = useState([{ produtoId: vendaveis[0]?.id ?? '', qtd: 1 }])
  const [erro, setErro] = useState('')

  const cliente = dados.clientes.find((c) => c.id === clienteId)
  const linhas = itens.map((it) => ({ ...it, p: produto(it.produtoId) }))
  const total = somar(linhas.map((l) => (l.p ? l.p.preco * l.qtd : 0)))

  const mudarItem = (i, campo, valor) => setItens((xs) => xs.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)))

  const enviar = (e) => {
    e.preventDefault()
    if (pagamento === 'Fiado' && !cliente) return setErro('Venda no fiado precisa de um cliente.')
    if (pagamento === 'Fiado' && !cliente.fiado) return setErro(`${cliente.nome} não está liberado para comprar no fiado. Libere no cadastro do cliente.`)
    for (const l of linhas) {
      if (!l.p) return setErro('Escolha o produto de cada linha.')
      if (!(l.qtd > 0)) return setErro(`Informe a quantidade de ${l.p.nome}.`)
      if (l.qtd > l.p.estoque) return setErro(`Só há ${quantidade(Math.max(0, l.p.estoque))} ${l.p.unidade} de ${l.p.nome} em estoque.`)
    }
    const numero = registrarVenda({
      clienteId: clienteId || null,
      pagamento,
      itens: linhas.map((l) => ({ produtoId: l.produtoId, qtd: Number(l.qtd), preco: l.p.preco })),
    })
    onVendida?.(numero)
    onFechar()
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <div className="duas">
        <Campo rotulo="Cliente" id="v-cliente">
          <select id="v-cliente" className="input" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
            <option value="">Balcão (sem cadastro)</option>
            {dados.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Pagamento" id="v-pag">
          <select id="v-pag" className="input" value={pagamento} onChange={(e) => setPagamento(e.target.value)}>
            {FORMAS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </Campo>
      </div>

      {linhas.map((l, i) => (
        <div className="item-venda" key={i}>
          <Campo rotulo={i === 0 ? 'Produto' : <span className="sr">Produto {i + 1}</span>} id={`v-p${i}`}>
            <select id={`v-p${i}`} className="input" value={l.produtoId} onChange={(e) => mudarItem(i, 'produtoId', e.target.value)}>
              {vendaveis.map((p) => (
                <option key={p.id} value={p.id} disabled={p.estoque <= 0}>
                  {p.nome} {p.estoque <= 0 ? '(sem estoque)' : `(${quantidade(p.estoque)} ${p.unidade})`}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo={i === 0 ? 'Qtd.' : <span className="sr">Quantidade {i + 1}</span>} id={`v-q${i}`}>
            <input id={`v-q${i}`} className="input num" type="number" min="0" step="any" inputMode="decimal" value={l.qtd} onChange={(e) => mudarItem(i, 'qtd', e.target.value === '' ? '' : Number(e.target.value))} />
          </Campo>
          <div className="field preco-item">
            {i === 0 && <span style={{ fontWeight: 500 }}>Subtotal</span>}
            <span className="num" style={{ height: 38, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
              {l.p ? dinheiro(l.p.preco * (l.qtd || 0)) : '—'}
            </span>
          </div>
          <button type="button" className="btn ghost icone" aria-label={`Remover item ${i + 1}`} disabled={itens.length === 1} onClick={() => setItens((xs) => xs.filter((_, k) => k !== i))}>
            <Icone nome="lixo" />
          </button>
        </div>
      ))}
      <div>
        <button type="button" className="btn pequeno" onClick={() => setItens((xs) => [...xs, { produtoId: vendaveis[0]?.id ?? '', qtd: 1 }])}>
          <Icone nome="mais" tamanho={14} /> Outro produto
        </button>
      </div>

      <div className="total-venda">
        <span className="muted">{pagamento === 'Fiado' ? 'Total a receber em 15 dias' : 'Total'}</span>
        <strong>{dinheiro(total)}</strong>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="button" className="btn" onClick={onFechar}>Cancelar</button>
        <button type="submit" className="btn primary">Registrar venda</button>
      </div>
    </form>
  )
}
