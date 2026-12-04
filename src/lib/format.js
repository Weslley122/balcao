// Formatação no padrão brasileiro. Toda tela usa estas funções, assim um valor
// aparece igual em qualquer lugar (R$ 1.234,56 · 3 dias · 02/12).

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const dec1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const qtdFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export const dinheiro = (v) => brl.format(v || 0)
export const inteiro = (v) => int.format(v || 0)
export const quantidade = (v) => qtdFmt.format(v || 0)
export const porcento = (v) => `${dec1.format(v * 100)}%`

// soma em centavos, para que o total seja exatamente a soma do que aparece na tela
export const somar = (valores) => Math.round(valores.reduce((t, v) => t + Math.round((v || 0) * 100), 0)) / 100

// ---- datas: guardadas como 'AAAA-MM-DD' ----
const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoje = () => iso(new Date())
export const somarDias = (dataIso, dias) => {
  const [a, m, d] = dataIso.split('-').map(Number)
  return iso(new Date(a, m - 1, d + dias))
}
export const diasEntre = (de, ate) => {
  const [a1, m1, d1] = de.split('-').map(Number)
  const [a2, m2, d2] = ate.split('-').map(Number)
  return Math.round((new Date(a2, m2 - 1, d2) - new Date(a1, m1 - 1, d1)) / 86400000)
}
export const diaMes = (dataIso) => {
  if (!dataIso) return '—'
  const [, m, d] = dataIso.split('-')
  return `${d}/${m}`
}
export const dataCurta = (dataIso) => {
  if (!dataIso) return '—'
  const [a, m, d] = dataIso.split('-')
  return `${d}/${m}/${a}`
}
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const diaSemana = (dataIso) => {
  const [a, m, d] = dataIso.split('-').map(Number)
  return SEMANA[new Date(a, m - 1, d).getDay()]
}

// "hoje", "ontem", "há 3 dias", "em 2 dias"
export const relativo = (dataIso, base = hoje()) => {
  if (!dataIso) return '—'
  const n = diasEntre(base, dataIso)
  if (n === 0) return 'hoje'
  if (n === -1) return 'ontem'
  if (n === 1) return 'amanhã'
  return n < 0 ? `há ${-n} dias` : `em ${n} dias`
}

export const plural = (n, um, varios) => `${inteiro(n)} ${n === 1 ? um : varios}`

export const iniciais = (nome) =>
  nome
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter((p) => p.length > 2 || /^[A-Z]/.test(p))
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')

// cada pessoa ganha um tom fixo e claro, para ser reconhecida de longe
export const tomPessoa = (id) => {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360
  const hue = (h * 137) % 360
  // só o matiz; a claridade vem do tema (index.css, .avatar)
  return { '--av-h': hue }
}
