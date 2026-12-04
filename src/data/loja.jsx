// Estado do sistema: fica salvo neste navegador (localStorage).
// Todas as telas leem daqui e todas as mudanças passam pelas ações abaixo,
// para que uma venda, por exemplo, baixe o estoque e lance no financeiro de uma vez só.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { criarExemplo, criarVazio } from './exemplo.js'
import { hoje, somarDias, diasEntre, somar } from '../lib/format.js'

const CHAVE = 'balcao:dados:v1'
const LojaContext = createContext(null)

function carregar() {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo) return JSON.parse(salvo)
  } catch {
    /* dado corrompido: volta ao exemplo */
  }
  return criarExemplo()
}

const novoId = (prefixo) => `${prefixo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function LojaProvider({ children }) {
  const [dados, setDados] = useState(carregar)

  const atual = useRef(dados)
  useEffect(() => {
    atual.current = dados
    localStorage.setItem(CHAVE, JSON.stringify(dados))
  }, [dados])

  const mudar = useCallback((fn) => setDados((d) => fn(structuredClone(d)) || d), [])

  const acoes = useMemo(() => ({
    salvarProduto(p) {
      mudar((d) => {
        if (p.id) d.produtos = d.produtos.map((x) => (x.id === p.id ? { ...x, ...p } : x))
        else d.produtos.push({ ...p, id: novoId('p') })
        return d
      })
    },
    excluirProduto(id) {
      mudar((d) => { d.produtos = d.produtos.filter((x) => x.id !== id); return d })
    },
    salvarCliente(c) {
      mudar((d) => {
        if (c.id) d.clientes = d.clientes.map((x) => (x.id === c.id ? { ...x, ...c } : x))
        else d.clientes.push({ ...c, id: novoId('c'), desde: hoje() })
        return d
      })
    },
    excluirCliente(id) {
      mudar((d) => { d.clientes = d.clientes.filter((x) => x.id !== id); return d })
    },
    registrarVenda({ clienteId, pagamento, itens }) {
      let numero = 0
      mudar((d) => {
        numero = Math.max(1000, ...d.vendas.map((v) => v.numero)) + 1
        const data = hoje()
        const venda = { id: novoId('v'), numero, data, clienteId: clienteId || null, pagamento, itens }
        d.vendas.push(venda)
        const cliente = d.clientes.find((c) => c.id === clienteId)
        const fiado = pagamento === 'Fiado'
        d.lancamentos.push({
          id: novoId('l'), tipo: 'entrada', categoria: 'Vendas',
          descricao: `Venda nº ${numero}${cliente ? ` · ${cliente.nome}` : ' · balcão'}`,
          valor: somar(itens.map((it) => it.qtd * it.preco)),
          vencimento: fiado ? somarDias(data, 15) : data, pagoEm: fiado ? null : data,
          forma: pagamento, vendaId: venda.id, clienteId: clienteId || null,
        })
        for (const it of itens) {
          const p = d.produtos.find((x) => x.id === it.produtoId)
          if (p) p.estoque = +(p.estoque - it.qtd).toFixed(3)
          d.movimentos.unshift({ id: novoId('m'), data, produtoId: it.produtoId, tipo: 'saida', qtd: it.qtd, motivo: `Venda nº ${numero}` })
        }
        return d
      })
      return numero
    },
    movimentarEstoque({ produtoId, tipo, qtd, motivo }) {
      mudar((d) => {
        const p = d.produtos.find((x) => x.id === produtoId)
        if (!p) return d
        // ajuste: qtd é a contagem física; o movimento guarda a diferença
        const diferenca = tipo === 'ajuste' ? qtd - p.estoque : tipo === 'entrada' ? qtd : -qtd
        p.estoque = +(p.estoque + diferenca).toFixed(3)
        d.movimentos.unshift({
          id: novoId('m'), data: hoje(), produtoId, tipo,
          qtd: tipo === 'ajuste' ? diferenca : qtd,
          motivo: motivo || (tipo === 'ajuste' ? 'Contagem física' : tipo === 'entrada' ? 'Entrada manual' : 'Saída manual'),
        })
        return d
      })
    },
    salvarLancamento(l) {
      mudar((d) => {
        if (l.id) d.lancamentos = d.lancamentos.map((x) => (x.id === l.id ? { ...x, ...l } : x))
        else d.lancamentos.push({ vendaId: null, clienteId: null, forma: '', ...l, id: novoId('l') })
        return d
      })
    },
    darBaixa(id, forma) {
      mudar((d) => {
        const l = d.lancamentos.find((x) => x.id === id)
        if (l) { l.pagoEm = hoje(); if (forma) l.forma = forma }
        return d
      })
    },
    excluirLancamento(id) {
      mudar((d) => { d.lancamentos = d.lancamentos.filter((x) => x.id !== id); return d })
    },
    salvarOcorrencia(o) {
      mudar((d) => {
        const resolvidaEm = o.status === 'resolvida' ? o.resolvidaEm || hoje() : null
        if (o.id) d.ocorrencias = d.ocorrencias.map((x) => (x.id === o.id ? { ...x, ...o, resolvidaEm } : x))
        else d.ocorrencias.unshift({ ...o, id: novoId('o'), abertaEm: hoje(), resolvidaEm })
        return d
      })
    },
    excluirOcorrencia(id) {
      mudar((d) => { d.ocorrencias = d.ocorrencias.filter((x) => x.id !== id); return d })
    },
    salvarEmpresa(empresa) {
      mudar((d) => { d.empresa = { ...d.empresa, ...empresa }; return d })
    },
    exportarBackup() {
      const comData = { ...atual.current, ultimoBackup: hoje() }
      const blob = new Blob([JSON.stringify(comData, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `balcao-backup-${hoje()}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      setDados((d) => ({ ...d, ultimoBackup: hoje() }))
    },
    importarBackup(texto) {
      const d = JSON.parse(texto)
      if (!Array.isArray(d.produtos) || !Array.isArray(d.lancamentos)) throw new Error('Arquivo não parece um backup do Balcão.')
      setDados(d)
    },
    restaurarExemplo() { setDados(criarExemplo()) },
    comecarDoZero() { setDados(criarVazio()) },
  }), [mudar])

  const valor = useMemo(() => ({ dados, ...acoes, ...calcular(dados) }), [dados, acoes])
  return <LojaContext.Provider value={valor}>{children}</LojaContext.Provider>
}

export const useLoja = () => useContext(LojaContext)


// Cálculos. Um número que aparece em duas telas vem sempre daqui.

function calcular(d) {
  const hj = hoje()
  const ha30 = somarDias(hj, -29)

  const totalVenda = (v) => somar(v.itens.map((it) => it.qtd * it.preco))

  // giro: quanto sai por dia, pelos últimos 30 dias de vendas
  const vendidoPorProduto = {}
  for (const v of d.vendas) {
    if (v.data < ha30) continue
    for (const it of v.itens) vendidoPorProduto[it.produtoId] = (vendidoPorProduto[it.produtoId] || 0) + it.qtd
  }
  const giro = (id) => (vendidoPorProduto[id] || 0) / 30
  const cobertura = (p) => {
    const g = giro(p.id)
    if (p.estoque <= 0) return 0
    return g > 0 ? p.estoque / g : Infinity
  }
  const situacaoEstoque = (p) => (p.estoque <= 0 ? 'zerado' : p.estoque < p.minimo ? 'repor' : 'ok')

  // o que acaba primeiro: dias de estoque contra o prazo do fornecedor
  const acabaPrimeiro = d.produtos
    .map((p) => ({ produto: p, dias: cobertura(p), giro: giro(p.id) }))
    .filter((x) => x.giro > 0 || x.produto.estoque <= 0)
    .sort((a, b) => a.dias - b.dias)

  // vendas por dia (30 dias, domingo incluído com zero: a loja fecha)
  const vendasPorDia = []
  for (let i = 29; i >= 0; i--) {
    const data = somarDias(hj, -i)
    const doDia = d.vendas.filter((v) => v.data === data)
    vendasPorDia.push({ data, total: somar(doDia.map(totalVenda)), qtd: doDia.length })
  }

  const emAberto = (l) => !l.pagoEm
  const vencido = (l) => emAberto(l) && l.vencimento < hj
  const aReceber = d.lancamentos.filter((l) => l.tipo === 'entrada' && emAberto(l))
  const aPagar = d.lancamentos.filter((l) => l.tipo === 'saida' && emAberto(l))
  const aPagar7 = aPagar.filter((l) => diasEntre(hj, l.vencimento) <= 7)

  const fiadoPorCliente = {}
  for (const l of aReceber) if (l.clienteId) fiadoPorCliente[l.clienteId] = somar([fiadoPorCliente[l.clienteId] || 0, l.valor])

  const comprasCliente = (id) => {
    const vs = d.vendas.filter((v) => v.clienteId === id && v.data >= ha30)
    const todas = d.vendas.filter((v) => v.clienteId === id)
    return {
      qtd: vs.length,
      total: somar(vs.map(totalVenda)),
      ultima: todas.reduce((m, v) => (v.data > m ? v.data : m), ''),
    }
  }

  // verificações automáticas: problemas nos dados que o sistema consegue achar sozinho
  const verificacoes = [
    { id: 'abaixo-custo', texto: 'Produtos com preço de venda abaixo do custo', rota: 'produtos', itens: d.produtos.filter((p) => p.preco > 0 && p.preco < p.custo).map((p) => p.nome) },
    { id: 'sem-preco', texto: 'Produtos sem preço de venda', rota: 'produtos', itens: d.produtos.filter((p) => !p.preco).map((p) => p.nome) },
    { id: 'negativo', texto: 'Estoque negativo', rota: 'estoque', itens: d.produtos.filter((p) => p.estoque < 0).map((p) => p.nome) },
    { id: 'zerado', texto: 'Produtos zerados que ainda vendem', rota: 'estoque', itens: d.produtos.filter((p) => p.estoque === 0 && p.minimo > 0).map((p) => p.nome) },
    { id: 'contas-vencidas', texto: 'Contas a pagar vencidas', rota: 'financeiro', itens: aPagar.filter(vencido).map((l) => l.descricao) },
    { id: 'fiado-vencido', texto: 'Fiado vencido sem acerto', rota: 'clientes', itens: aReceber.filter(vencido).map((l) => l.descricao) },
    { id: 'sem-telefone', texto: 'Clientes sem telefone', rota: 'clientes', itens: d.clientes.filter((c) => !c.telefone).map((c) => c.nome) },
    {
      id: 'backup', texto: 'Cópia de segurança dos dados', rota: 'ocorrencias',
      itens: !d.ultimoBackup ? ['Nenhuma cópia feita ainda'] : diasEntre(d.ultimoBackup, hj) > 7 ? [`Última cópia há ${diasEntre(d.ultimoBackup, hj)} dias`] : [],
    },
  ]

  const ocorrenciasAbertas = d.ocorrencias.filter((o) => o.status !== 'resolvida')

  return {
    hj, totalVenda, giro, cobertura, situacaoEstoque, acabaPrimeiro, vendasPorDia,
    aReceber, aPagar, aPagar7, vencido, fiadoPorCliente, comprasCliente, verificacoes, ocorrenciasAbertas,
    paraRepor: d.produtos.filter((p) => situacaoEstoque(p) !== 'ok'),
    produto: (id) => d.produtos.find((p) => p.id === id),
    cliente: (id) => d.clientes.find((c) => c.id === id),
  }
}
