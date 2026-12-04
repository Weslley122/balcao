import { useRef, useState } from 'react'
import { useLoja } from '../data/loja.jsx'
import { Campo, Contadores, Dialogo, Icone, Vazio } from '../components/ui.jsx'
import { dataCurta, plural, relativo } from '../lib/format.js'
import { irPara } from '../lib/rota.js'

const GRAVIDADES = ['crítica', 'alta', 'média', 'baixa']
const MODULOS = ['Sistema', 'Produtos', 'Estoque', 'Clientes', 'Financeiro', 'Vendas', 'Equipamentos']
const SITUACOES = ['aberta', 'em andamento', 'resolvida']
const pillGravidade = { crítica: 'pill neg', alta: 'pill warn', média: 'pill', baixa: 'pill' }

// A pergunta desta tela: "O que está quebrado no sistema, e quem está cuidando?"
export default function Ocorrencias() {
  const { dados, verificacoes, ocorrenciasAbertas, salvarOcorrencia, excluirOcorrencia } = useLoja()
  const [filtro, setFiltro] = useState('abertas')
  const [editando, setEditando] = useState(null)

  const grupos = {
    abertas: (o) => o.status === 'aberta',
    andamento: (o) => o.status === 'em andamento',
    resolvidas: (o) => o.status === 'resolvida',
    todas: () => true,
  }
  const conta = (g) => dados.ocorrencias.filter(grupos[g]).length
  const lista = dados.ocorrencias
    .filter(grupos[filtro])
    .sort((a, b) => GRAVIDADES.indexOf(a.gravidade) - GRAVIDADES.indexOf(b.gravidade) || (a.abertaEm < b.abertaEm ? 1 : -1))

  const pior = [...ocorrenciasAbertas].sort((a, b) => GRAVIDADES.indexOf(a.gravidade) - GRAVIDADES.indexOf(b.gravidade))[0]
  const problemasDados = verificacoes.filter((v) => v.itens.length > 0)

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Ocorrências</h1>
          <p className="sub">
            {pior ? (
              <>
                {plural(ocorrenciasAbertas.length, 'problema em aberto', 'problemas em aberto')}. O mais grave:{' '}
                <strong>{pior.titulo}</strong> ({pior.gravidade}, aberta {relativo(pior.abertaEm)}).
              </>
            ) : (
              'Nenhum problema em aberto.'
            )}{' '}
            {problemasDados.length > 0 ? `As verificações automáticas acharam ${plural(problemasDados.length, 'ponto', 'pontos')} para conferir.` : 'As verificações automáticas não acharam nada.'}
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="btn primary" onClick={() => setEditando({})}>
            <Icone nome="mais" /> Registrar ocorrência
          </button>
        </div>
      </div>

      <Contadores
        rotulo="Filtrar ocorrências"
        valor={filtro}
        onMudar={setFiltro}
        opcoes={[
          { id: 'abertas', rotulo: 'Abertas', qtd: conta('abertas'), alerta: true },
          { id: 'andamento', rotulo: 'Em andamento', qtd: conta('andamento') },
          { id: 'resolvidas', rotulo: 'Resolvidas', qtd: conta('resolvidas') },
          { id: 'todas', rotulo: 'Todas', qtd: conta('todas') },
        ]}
      />

      <div className="grid top">
        <section className="panel flush s8" aria-labelledby="t-oc">
          <header>
            <h2 id="t-oc">Problemas anotados pela equipe</h2>
            <span className="meta">mais graves primeiro</span>
          </header>
          {lista.length === 0 ? (
            <Vazio>{filtro === 'abertas' ? 'Nenhuma ocorrência aberta. Bom sinal.' : 'Nada por aqui.'}</Vazio>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ocorrência</th>
                    <th>Gravidade</th>
                    <th className="n d-only">Aberta</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((o) => (
                    <tr key={o.id} className="clicavel" onClick={() => setEditando(o)}>
                      <td>
                        <button type="button" className="nome" style={{ all: 'unset', cursor: 'pointer', fontWeight: 500 }} onClick={(e) => { e.stopPropagation(); setEditando(o) }}>
                          {o.titulo}
                        </button>
                        <span className="sub">
                          {o.modulo} · {o.status === 'resolvida' ? `resolvida em ${dataCurta(o.resolvidaEm)}` : o.status}
                          {' · '}
                          {o.responsavel || <span className="neg">sem responsável</span>}
                        </span>
                      </td>
                      <td><span className={pillGravidade[o.gravidade]}>{o.gravidade}</span></td>
                      <td className="n d-only">{relativo(o.abertaEm)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="coluna s4">
          <section className="panel" aria-labelledby="t-ver">
            <header>
              <h2 id="t-ver">Verificações automáticas</h2>
              <span className="meta">refeitas a cada mudança</span>
            </header>
            <ul className="rows">
              {verificacoes.map((v) => {
                const n = v.itens.length
                return (
                  <li className="row" key={v.id}>
                    <div className="ident">
                      <b style={{ fontWeight: 400 }}>{v.texto}</b>
                      {n > 0 && <span title={v.itens.join('\n')}>{v.itens.slice(0, 2).join(', ')}{n > 2 ? ` e mais ${n - 2}` : ''}</span>}
                    </div>
                    {n > 0 ? (
                      <button type="button" className="card-link neg" style={{ color: 'var(--negative)' }} onClick={() => irPara(v.rota)} aria-label={`${v.texto}: ${n}. Abrir ${v.rota}`}>
                        {v.id === 'backup' ? 'fazer' : n} <Icone nome="seta" />
                      </button>
                    ) : (
                      <span className="pill pos">ok</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
          <DadosDoSistema />
        </div>
      </div>

      <Dialogo aberto={!!editando} titulo={editando?.id ? 'Ocorrência' : 'Registrar ocorrência'} onFechar={() => setEditando(null)}>
        {editando && (
          <FormOcorrencia
            inicial={editando}
            onSalvar={(o) => { salvarOcorrencia(o); setEditando(null) }}
            onExcluir={editando.id ? () => { if (confirm(`Excluir a ocorrência “${editando.titulo}”?`)) { excluirOcorrencia(editando.id); setEditando(null) } } : null}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Dialogo>
    </>
  )
}

function DadosDoSistema() {
  const { dados, exportarBackup, importarBackup, restaurarExemplo, comecarDoZero, salvarEmpresa } = useLoja()
  const arquivo = useRef(null)
  const [msg, setMsg] = useState('')
  const [nome, setNome] = useState(dados.empresa.nome)

  const importar = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      importarBackup(await f.text())
      setMsg(`Cópia de ${f.name} restaurada.`)
    } catch (err) {
      setMsg(err.message || 'Não foi possível ler o arquivo.')
    }
    e.target.value = ''
  }

  return (
    <section className="panel" aria-labelledby="t-dados">
      <header>
        <h2 id="t-dados">Dados do sistema</h2>
      </header>
      <form className="form" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); salvarEmpresa({ nome: nome.trim() || dados.empresa.nome }); setMsg('Nome da empresa salvo.') }}>
        <Campo rotulo="Nome da empresa" id="e-nome">
          <div style={{ display: 'flex', gap: 8 }}>
            <input id="e-nome" className="input" value={nome} onChange={(e) => setNome(e.target.value)} />
            <button type="submit" className="btn">Salvar</button>
          </div>
        </Campo>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={exportarBackup}><Icone nome="baixar" tamanho={14} /> Baixar cópia</button>
          <button type="button" className="btn" onClick={() => arquivo.current?.click()}><Icone nome="subir" tamanho={14} /> Restaurar cópia</button>
          <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={importar} />
        </div>
        <p className="muted" style={{ fontSize: 12, lineHeight: '16px' }}>
          Os dados ficam só neste navegador. Baixe uma cópia toda semana; limpar o navegador apaga tudo.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
          <button type="button" className="btn pequeno" onClick={() => { if (confirm('Trocar tudo pelos dados de exemplo? O que você cadastrou será perdido.')) { restaurarExemplo(); setMsg('Dados de exemplo restaurados.') } }}>
            Voltar ao exemplo
          </button>
          <button type="button" className="btn pequeno perigo" onClick={() => { if (confirm('Apagar todos os produtos, clientes, vendas e lançamentos para começar a usar com a sua empresa?')) { comecarDoZero(); setMsg('Tudo apagado. Comece cadastrando seus produtos.') } }}>
            Começar do zero
          </button>
        </div>
        {msg && <p role="status" style={{ fontSize: 13 }}>{msg}</p>}
      </form>
    </section>
  )
}

function FormOcorrencia({ inicial, onSalvar, onExcluir, onCancelar }) {
  const [o, setO] = useState({ titulo: '', modulo: 'Sistema', gravidade: 'média', status: 'aberta', responsavel: '', descricao: '', ...inicial })
  const [erro, setErro] = useState('')
  const set = (campo) => (e) => setO((x) => ({ ...x, [campo]: e.target.value }))

  const enviar = (e) => {
    e.preventDefault()
    if (!o.titulo.trim()) return setErro('Descreva o problema em uma frase.')
    onSalvar({ ...o, titulo: o.titulo.trim(), responsavel: o.responsavel.trim() })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Campo rotulo="O que aconteceu" id="o-tit">
        <input id="o-tit" className="input" value={o.titulo} onChange={set('titulo')} placeholder="Ex.: Impressora não imprime o cupom" autoFocus={!inicial.id} />
      </Campo>
      <div className="tres">
        <Campo rotulo="Onde" id="o-mod">
          <select id="o-mod" className="input" value={o.modulo} onChange={set('modulo')}>
            {MODULOS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Gravidade" id="o-grav">
          <select id="o-grav" className="input" value={o.gravidade} onChange={set('gravidade')}>
            {GRAVIDADES.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Situação" id="o-sit">
          <select id="o-sit" className="input" value={o.status} onChange={set('status')}>
            {SITUACOES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Campo>
      </div>
      <Campo rotulo="Quem resolve" id="o-resp">
        <input id="o-resp" className="input" value={o.responsavel} onChange={set('responsavel')} placeholder="Nome de quem vai cuidar" />
      </Campo>
      <Campo rotulo="Detalhes" id="o-desc">
        <textarea id="o-desc" className="input" value={o.descricao} onChange={set('descricao')} placeholder="Quando começou, o que já foi tentado…" />
      </Campo>
      {inicial.id && <p className="muted" style={{ fontSize: 12 }}>Aberta em {dataCurta(inicial.abertaEm)}{inicial.resolvidaEm ? `, resolvida em ${dataCurta(inicial.resolvidaEm)}` : ''}.</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        {onExcluir && <button type="button" className="btn ghost perigo esquerda" onClick={onExcluir}>Excluir</button>}
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn primary">Salvar</button>
      </div>
    </form>
  )
}
