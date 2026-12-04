// Dados de exemplo de uma loja de materiais de construção de bairro.
// TUDO AQUI É FICTÍCIO: troque pela sua empresa em "Ocorrências > Dados do sistema > Começar do zero"
// ou edite as listas abaixo. As datas são geradas a partir de hoje, então o exemplo nunca fica velho.
//
// As vendas são a fonte: delas saem as entradas do financeiro, as saídas do estoque e o giro de
// cada produto. O estoque atual é calculado para durar um número de dias definido aqui (cobertura).

import { hoje, somarDias, diaSemana, somar } from '../lib/format.js'

export const EMPRESA = {
  nome: 'Ribeiro Materiais',
  razao: 'Ribeiro Materiais de Construção Ltda',
  cidade: 'Vila Nova',
}

const PRODUTOS = [
  // sku, nome, categoria, unidade, custo, preço, mínimo, fornecedor, prazo (dias), peso na venda, qtd por venda, cobertura (dias)
  ['CIM-0050', 'Cimento CP-II 50 kg', 'Cimento e agregados', 'sc', 32.9, 41.9, 40, 'Distribuidora Pedra Branca', 3, 10, [2, 10], 2],
  ['ARE-0001', 'Areia média lavada', 'Cimento e agregados', 'm³', 118, 165, 4, 'Areal São Bento', 2, 5, [1, 3], 6],
  ['BRI-0001', 'Brita 1', 'Cimento e agregados', 'm³', 112, 158, 4, 'Areal São Bento', 2, 3, [1, 2], 9],
  ['ARG-0020', 'Argamassa AC-II 20 kg', 'Cimento e agregados', 'sc', 18.5, 26.9, 30, 'Distribuidora Pedra Branca', 3, 6, [2, 8], 11],
  ['TIJ-0100', 'Tijolo cerâmico 8 furos (cento)', 'Cimento e agregados', 'ct', 78, 105, 20, 'Olaria Boa Vista', 5, 4, [1, 5], 4],
  ['VER-1012', 'Vergalhão CA-50 10 mm × 12 m', 'Ferragens', 'br', 39.9, 54.9, 30, 'Ferragens Bom Prumo', 4, 4, [2, 12], 18],
  ['PAR-0610', 'Parafuso 6 mm com bucha (cento)', 'Ferragens', 'ct', 9.8, 16.9, 20, 'Ferragens Bom Prumo', 4, 3, [1, 3], 25],
  ['PVC-2506', 'Cano PVC soldável 25 mm × 6 m', 'Hidráulica', 'br', 14.2, 21.9, 40, 'Hidrotubos Paulista', 6, 5, [2, 8], 14],
  ['PVC-2590', 'Joelho PVC 25 mm 90°', 'Hidráulica', 'un', 0.85, 1.9, 100, 'Hidrotubos Paulista', 6, 4, [4, 20], 0],
  ['FIO-2510', 'Cabo flexível 2,5 mm (rolo 100 m)', 'Elétrica', 'rl', 189, 259, 5, 'Eletro Fios Centro', 3, 2, [1, 2], 12],
  ['DIS-0020', 'Disjuntor bipolar 20 A', 'Elétrica', 'un', 14.9, 24.9, 15, 'Eletro Fios Centro', 3, 3, [1, 4], 16],
  ['TIN-1800', 'Tinta acrílica fosca branca 18 L', 'Tintas e acabamento', 'lt', 219, 309, 6, 'Tintas Serra Azul', 7, 3, [1, 2], 5],
  ['MAS-0025', 'Massa corrida PVA 25 kg', 'Tintas e acabamento', 'bd', 49, 72, 8, 'Tintas Serra Azul', 7, 2, [1, 3], 13],
  ['LIX-0220', 'Lixa d’água grão 220', 'Tintas e acabamento', 'fl', 1.1, 0, 50, 'Tintas Serra Azul', 7, 0, [1, 1], 30],
  ['TEL-0244', 'Telha fibrocimento 2,44 m × 1,10 m', 'Coberturas', 'un', 39, 38.5, 20, 'Distribuidora Pedra Branca', 3, 2, [2, 10], 21],
]

const CLIENTES = [
  // nome, tipo, telefone, bairro, compra fiado?, cliente desde (dias atrás)
  ['Construtora Alicerce Ltda', 'PJ', '(11) 3456-2210', 'Centro', true, 900],
  ['Marcos Antônio Pereira', 'PF', '(11) 98431-5520', 'Vila Nova', true, 1400],
  ['Raimundo Nonato Costa', 'PF', '(11) 97702-1184', 'Jardim das Flores', true, 2100],
  ['Edificar Reformas ME', 'PJ', '(11) 3321-8890', 'São José', true, 640],
  ['Cláudia Regina Souza', 'PF', '(11) 99120-4471', 'Vila Nova', false, 210],
  ['Paulo Henrique Alves', 'PF', '(11) 98877-3302', 'Santa Luzia', false, 380],
  ['Condomínio Residencial Ipê', 'PJ', '(11) 3245-7781', 'Centro', false, 520],
  ['Luciana Barbosa Lima', 'PF', '', 'Jardim das Flores', false, 95],
  ['Antônio Carlos Mendes', 'PF', '(11) 99654-0912', 'São José', false, 1750],
  ['Thiago Martins (eletricista)', 'PF', '(11) 98210-6643', 'Vila Nova', false, 300],
  ['Fernanda Rocha Dias', 'PF', '(11) 97345-2208', 'Santa Luzia', false, 60],
  ['José Aparecido da Silva', 'PF', '(11) 99002-7735', 'Centro', false, 3000],
]

// gerador fixo: o exemplo sai igual toda vez
function sorteador(semente) {
  let s = semente
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function criarExemplo() {
  const r = sorteador(20261203)
  const entre = (a, b) => a + Math.floor(r() * (b - a + 1))
  const hj = hoje()

  const produtos = PRODUTOS.map((p, i) => ({
    id: `p${i + 1}`,
    sku: p[0], nome: p[1], categoria: p[2], unidade: p[3], custo: p[4], preco: p[5],
    minimo: p[6], fornecedor: p[7], prazoEntrega: p[8], estoque: 0,
  }))
  const clientes = CLIENTES.map((c, i) => ({
    id: `c${i + 1}`, nome: c[0], tipo: c[1], telefone: c[2], bairro: c[3], fiado: c[4],
    desde: somarDias(hj, -c[5]), documento: '', observacao: '',
  }))

  // ---- 30 dias de vendas (domingo a loja fecha; sábado só de manhã) ----
  const pesoTotal = PRODUTOS.reduce((t, p) => t + p[9], 0)
  const sortearProduto = () => {
    let x = r() * pesoTotal
    for (let i = 0; i < PRODUTOS.length; i++) { x -= PRODUTOS[i][9]; if (x <= 0) return i }
    return 0
  }
  const vendas = []
  let numero = 1041
  for (let d = 29; d >= 0; d--) {
    const data = somarDias(hj, -d)
    const dia = diaSemana(data)
    if (dia === 'dom') continue
    const qtdVendas = d === 0 ? 3 : dia === 'sáb' ? entre(2, 4) : entre(4, 8)
    for (let v = 0; v < qtdVendas; v++) {
      const temCliente = r() < 0.5
      const cliente = temCliente ? clientes[entre(0, clientes.length - 1)] : null
      const sorteio = r()
      let pagamento = sorteio < 0.4 ? 'Pix' : sorteio < 0.6 ? 'Dinheiro' : 'Cartão'
      if (cliente?.fiado && r() < 0.35) pagamento = 'Fiado'
      const itens = []
      const nItens = entre(1, 3)
      for (let k = 0; k < nItens; k++) {
        const pi = sortearProduto()
        if (itens.some((it) => it.produtoId === produtos[pi].id)) continue
        const [qMin, qMax] = PRODUTOS[pi][10]
        itens.push({ produtoId: produtos[pi].id, qtd: entre(qMin, qMax), preco: produtos[pi].preco })
      }
      vendas.push({ id: `v${numero}`, numero: numero++, data, clienteId: cliente?.id ?? null, pagamento, itens })
    }
  }

  // estoque atual = o suficiente para a cobertura definida, pelo giro dos últimos 30 dias
  const vendido = {}
  for (const v of vendas) for (const it of v.itens) vendido[it.produtoId] = (vendido[it.produtoId] || 0) + it.qtd
  produtos.forEach((p, i) => {
    const porDia = (vendido[p.id] || 0) / 30
    const cobertura = PRODUTOS[i][11]
    p.estoque = porDia > 0 ? Math.round(porDia * cobertura) : cobertura === 0 ? 0 : 120
  })

  // ---- financeiro: cada venda vira uma entrada ----
  const lancamentos = []
  let nl = 1
  for (const v of vendas) {
    const total = somar(v.itens.map((it) => it.qtd * it.preco))
    const cliente = clientes.find((c) => c.id === v.clienteId)
    const fiado = v.pagamento === 'Fiado'
    const vencimento = fiado ? somarDias(v.data, 15) : v.data
    // fiado vencido há mais de uma semana costuma já ter sido acertado
    const acertado = fiado && vencimento < somarDias(hj, -6)
    lancamentos.push({
      id: `l${nl++}`, tipo: 'entrada', categoria: 'Vendas',
      descricao: `Venda nº ${v.numero}${cliente ? ` · ${cliente.nome}` : ' · balcão'}`,
      valor: total, vencimento, pagoEm: fiado ? (acertado ? vencimento : null) : v.data,
      forma: v.pagamento, vendaId: v.id, clienteId: v.clienteId,
    })
  }

  // contas da loja (dias em relação a hoje; pago = null quer dizer em aberto)
  const CONTAS = [
    ['Folha de pagamento (2 funcionários)', 'Pessoal', 5640.0, -28, -28],
    ['Aluguel do galpão', 'Aluguel', 3800.0, -23, -24],
    ['Honorários do contador', 'Serviços', 650.0, -18, -18],
    ['DAS Simples Nacional', 'Impostos', 4210.55, -13, -14],
    ['Energia elétrica', 'Contas da loja', 642.37, -12, -13],
    ['Manutenção do caminhão de entrega', 'Veículo', 1180.0, -9, -9],
    ['Internet e telefone', 'Contas da loja', 129.9, -8, -8],
    ['Distribuidora Pedra Branca · NF 88213', 'Compra de mercadoria', 8420.0, -5, -5],
    ['Frete de areia e brita', 'Compra de mercadoria', 920.0, -4, -4],
    ['Conta de água', 'Contas da loja', 96.4, -2, null],
    ['Ferragens Bom Prumo · NF 4471', 'Compra de mercadoria', 3185.6, 2, null],
    ['Distribuidora Pedra Branca · NF 88960', 'Compra de mercadoria', 7960.0, 6, null],
    ['Aluguel do galpão', 'Aluguel', 3800.0, 7, null],
    ['Tintas Serra Azul · NF 1290', 'Compra de mercadoria', 2450.0, 12, null],
  ]
  for (const [descricao, categoria, valor, venc, pago] of CONTAS) {
    lancamentos.push({
      id: `l${nl++}`, tipo: 'saida', categoria, descricao, valor,
      vencimento: somarDias(hj, venc), pagoEm: pago == null ? null : somarDias(hj, pago),
      forma: pago == null ? '' : 'Boleto', vendaId: null, clienteId: null,
    })
  }

  // ---- estoque: as vendas viram saídas; algumas notas de compra viram entradas ----
  const movimentos = []
  let nm = 1
  for (const v of vendas) {
    for (const it of v.itens) {
      movimentos.push({ id: `m${nm++}`, data: v.data, produtoId: it.produtoId, tipo: 'saida', qtd: it.qtd, motivo: `Venda nº ${v.numero}` })
    }
  }
  const ENTRADAS = [
    [-5, 'p1', 150, 'NF 88213 · Pedra Branca'],
    [-5, 'p4', 120, 'NF 88213 · Pedra Branca'],
    [-4, 'p2', 12, 'Frete areal São Bento'],
    [-4, 'p3', 8, 'Frete areal São Bento'],
    [-11, 'p6', 80, 'NF 4398 · Bom Prumo'],
    [-2, 'p9', 2, 'Devolução de cliente'],
  ]
  for (const [d, produtoId, qtd, motivo] of ENTRADAS) {
    movimentos.push({ id: `m${nm++}`, data: somarDias(hj, d), produtoId, tipo: 'entrada', qtd, motivo })
  }
  movimentos.sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))

  // ---- ocorrências: problemas do sistema e do balcão anotados pela equipe ----
  const ocorrencias = [
    { id: 'o1', titulo: 'Impressora de cupom está cortando o rodapé', modulo: 'Equipamentos', gravidade: 'alta', status: 'aberta', abertaEm: somarDias(hj, -1), responsavel: 'Rafael (suporte)', descricao: 'Desde ontem à tarde o cupom sai sem o total. Troquei a bobina e continuou.', resolvidaEm: null },
    { id: 'o2', titulo: 'Joelho PVC 25 mm ficou com saldo errado após devolução', modulo: 'Estoque', gravidade: 'crítica', status: 'aberta', abertaEm: somarDias(hj, -2), responsavel: 'Sandra (estoque)', descricao: 'O cliente devolveu 2 peças, mas o sistema mostra zero. Conferir a contagem física.', resolvidaEm: null },
    { id: 'o3', titulo: 'Leitor de código de barras do caixa 2 não lê etiquetas novas', modulo: 'Equipamentos', gravidade: 'média', status: 'em andamento', abertaEm: somarDias(hj, -3), responsavel: 'Rafael (suporte)', descricao: 'Só as etiquetas da Tintas Serra Azul. As outras leem normal.', resolvidaEm: null },
    { id: 'o4', titulo: 'Lista de clientes demora para abrir no computador do escritório', modulo: 'Sistema', gravidade: 'baixa', status: 'aberta', abertaEm: somarDias(hj, -10), responsavel: '', descricao: '', resolvidaEm: null },
    { id: 'o5', titulo: 'Boleto da Pedra Branca lançado duas vezes', modulo: 'Financeiro', gravidade: 'alta', status: 'resolvida', abertaEm: somarDias(hj, -7), responsavel: 'Sandra (estoque)', descricao: 'Excluído o lançamento repetido da NF 88213.', resolvidaEm: somarDias(hj, -6) },
  ]

  return { versao: 1, empresa: EMPRESA, produtos, clientes, vendas, lancamentos, movimentos, ocorrencias, ultimoBackup: null }
}

export function criarVazio() {
  return {
    versao: 1,
    empresa: { nome: 'Minha empresa', razao: '', cidade: '' },
    produtos: [], clientes: [], vendas: [], lancamentos: [], movimentos: [], ocorrencias: [], ultimoBackup: null,
  }
}
