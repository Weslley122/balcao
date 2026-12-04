# Balcão

Sistema de gestão para loja de bairro: no caso, uma loja de materiais de construção. Cobre **produtos, estoque, clientes (com fiado), financeiro e ocorrências** em uma única aplicação React que roda inteira no navegador, sem backend.

![Visão geral do Balcão](docs/visao-geral.png)

## Por que existe

Loja pequena costuma ser gerida em caderno, planilha e memória do dono. As perguntas do dia a dia são sempre as mesmas: *o que está acabando? quem está me devendo? o que vence esta semana?* O Balcão foi desenhado para responder essas perguntas logo na abertura de cada tela, sem que o usuário precise montar relatório.

Cada tela parte de **uma pergunta**, registrada como comentário no topo do componente, e o subtítulo da página responde a ela em linguagem natural, calculada a partir dos dados:

| Tela | Pergunta que ela responde |
|---|---|
| Visão geral | Como está a loja hoje, e o que precisa de mim agora? |
| Produtos | O que eu vendo, por quanto, e com que margem? |
| Estoque | O que eu preciso repor, e com que urgência? |
| Clientes | Quem compra comigo, e quem está me devendo? |
| Financeiro | Quanto entrou, quanto saiu, e o que ainda tenho para pagar e receber? |
| Ocorrências | O que está quebrado no sistema, e quem está cuidando? |

Exemplo real do subtítulo da Visão geral: *"Joelho PVC 25 mm 90° dura mais 0 dias e o fornecedor leva 6 para entregar. Conta de água venceu há 2 dias e segue em aberto."*

## Funcionalidades

- **Vendas**: carrinho com vários itens, quatro formas de pagamento (Pix, dinheiro, cartão, fiado), validação de estoque disponível e de cliente liberado para fiado.
- **Estoque inteligente**: calcula o *giro* (média diária vendida nos últimos 30 dias) e a *cobertura* (quantos dias o saldo atual dura). Avisa quando um produto **acaba antes do prazo de entrega do fornecedor**, que é o alerta que importa de verdade, e não só "abaixo do mínimo".
- **Movimentações**: entrada, saída e ajuste por contagem física. No ajuste o usuário informa o que contou na prateleira e o sistema grava a *diferença*, preservando o histórico.
- **Produtos**: margem sobre o preço de venda, filtros para margem abaixo de 20% e preço abaixo do custo.
- **Clientes e fiado**: saldo devedor por cliente, fiado vencido, compras nos últimos 30 dias e última compra.
- **Financeiro**: entradas e saídas, contas a pagar e a receber, baixa de pagamento, resultado do período e distribuição por categoria e por forma de pagamento.
- **Ocorrências**: registro de problemas (gravidade, módulo, status) e uma lista de **verificações automáticas** que varre os dados atrás de inconsistências: preço abaixo do custo, produto sem preço, estoque negativo, contas vencidas, fiado sem acerto, cliente sem telefone, backup atrasado.
- **Backup**: exporta e importa os dados em JSON, com validação mínima do formato na importação.
- **Tema claro e escuro**, seguindo o sistema operacional por padrão e sem o "piscar" de tema claro ao abrir.
- **Responsivo**: menu lateral recolhível no celular.

## Telas

<table>
  <tr>
    <td width="50%"><img src="docs/estoque.png" alt="Tela de Estoque"></td>
    <td width="50%"><img src="docs/financeiro.png" alt="Tela de Financeiro"></td>
  </tr>
  <tr>
    <td><b>Estoque</b>: ordenado pelo que acaba primeiro, com giro diário e cobertura em dias comparada ao prazo do fornecedor.</td>
    <td><b>Financeiro</b>: resultado do período, contas a pagar e a receber, para onde foi o dinheiro e como os clientes pagaram.</td>
  </tr>
  <tr>
    <td><img src="docs/clientes.png" alt="Tela de Clientes"></td>
    <td><img src="docs/visao-geral-escuro.png" alt="Visão geral no tema escuro"></td>
  </tr>
  <tr>
    <td><b>Clientes</b>: compras nos últimos 30 dias, fiado em aberto e vencido, última compra.</td>
    <td><b>Tema escuro</b>: segue o sistema operacional; os gráficos leem as cores de variáveis CSS e acompanham a troca.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/celular.png" alt="Visão geral no celular" width="300"><br>
  <b>No celular</b>: menu recolhível e indicadores reorganizados para tela estreita.
</p>

## Decisões de arquitetura

### Uma fonte de verdade, mudanças só por ações
Todo o estado vive em um único `LojaProvider` ([src/data/loja.jsx](src/data/loja.jsx)). As telas **não alteram dados diretamente**: chamam ações como `registrarVenda`, `movimentarEstoque` e `darBaixa`.

Isso garante consistência entre módulos. Uma venda, numa única atualização de estado:
1. cria o registro da venda com numeração sequencial;
2. lança a entrada no financeiro (já paga, ou com vencimento em 15 dias se for fiado);
3. baixa o estoque de cada item;
4. registra o movimento de saída no histórico do estoque.

Como as ações trabalham sobre um `structuredClone` do estado e devolvem o novo objeto, não existe estado parcial: ou tudo acontece, ou nada.

### Dados derivados são calculados, nunca armazenados
Giro, cobertura, fiado por cliente, contas vencidas, vendas por dia e as verificações automáticas saem de uma única função pura, `calcular(dados)`. A regra é: **um número que aparece em duas telas vem sempre do mesmo lugar**. Assim, o total de fiado do card da Visão geral nunca diverge do saldo mostrado em Clientes.

### Dinheiro em centavos
Somas monetárias passam por `somar()` ([src/lib/format.js](src/lib/format.js)), que converte para centavos inteiros antes de somar. Isso evita o clássico `0.1 + 0.2 = 0.30000000000000004` em totais de venda e de fluxo de caixa. Quantidades de estoque, que podem ser fracionadas (m³ de areia, por exemplo), são arredondadas para 3 casas a cada movimentação.

### Zero dependências além do React
- **Roteamento**: hash routing em poucas linhas (`#/estoque?filtro=repor`). Permite links profundos entre telas, como o card "Acaba primeiro" levar ao Estoque já filtrado, sem adicionar uma biblioteca de rotas.
- **Gráficos**: desenhados em SVG puro ([src/lib/charts.js](src/lib/charts.js)), com cores lidas de variáveis CSS, de modo que reagem à troca de tema.
- **Componentes de UI**: diálogo, campo, contadores e ícones próprios ([src/components/ui.jsx](src/components/ui.jsx)).

Resultado: `react` e `react-dom` são as únicas dependências de runtime.

### Persistência local e versionada
Os dados ficam no `localStorage` sob a chave `balcao:dados:v1`. O sufixo de versão deixa espaço para uma migração de esquema no futuro. Se o dado salvo estiver corrompido, o sistema volta para o exemplo em vez de quebrar.

### Dados de exemplo determinísticos
[src/data/exemplo.js](src/data/exemplo.js) gera 30 dias de operação de uma loja fictícia usando um gerador pseudoaleatório com semente fixa (LCG). Na prática:
- o exemplo é **sempre igual**, o que facilita reproduzir bugs e tirar screenshots;
- as datas são **relativas a hoje**, então a demonstração nunca fica velha;
- a simulação respeita o calendário da loja (fechada no domingo, sábado só de manhã) e já inclui inconsistências propositais (produto sem preço, telha vendida abaixo do custo, cliente sem telefone) para as verificações automáticas terem o que mostrar.

Dá para trocar o exemplo por dados reais em **Ocorrências › Dados do sistema › Começar do zero**.

### Acessibilidade
Rótulos `aria` nos contadores e botões de ícone, `aria-current` na navegação, `role="alert"` nas mensagens de erro, labels associados a todos os campos e texto oculto (`.sr`) para leitores de tela nas linhas repetidas do carrinho.

## Stack

- [React 19](https://react.dev)
- [Vite 8](https://vite.dev) com `@vitejs/plugin-react`
- [Oxlint](https://oxc.rs) para lint
- CSS puro com variáveis (tema claro e escuro), fonte Geist

## Como rodar

Requer **Node.js 20.19+** ou **22.12+** (exigência do Vite 8).

```bash
npm install
npm run dev       # servidor de desenvolvimento em http://localhost:5173
npm run build     # build de produção em dist/
npm run preview   # serve o build localmente
npm run lint      # oxlint
```

## Estrutura

```
src/
├── main.jsx              # ponto de entrada: monta o LojaProvider
├── App.jsx               # layout, menu lateral, roteamento por hash, tema
├── index.css             # estilos e tokens de tema
├── data/
│   ├── loja.jsx          # estado global, ações e cálculos derivados
│   └── exemplo.js        # gerador determinístico dos dados de exemplo
├── pages/                # uma tela por arquivo, cada uma respondendo a uma pergunta
│   ├── VisaoGeral.jsx
│   ├── Produtos.jsx
│   ├── Estoque.jsx
│   ├── Clientes.jsx
│   ├── Financeiro.jsx
│   └── Ocorrencias.jsx
├── components/
│   ├── NovaVenda.jsx     # diálogo de venda (fluxo principal do caixa)
│   └── ui.jsx            # componentes de interface reutilizáveis
└── lib/
    ├── format.js         # moeda, datas, plural, aritmética em centavos
    ├── charts.js         # gráficos SVG sem dependências
    └── rota.js           # navegação por hash
```

## Limitações conhecidas e próximos passos

O projeto foi pensado como uma aplicação local de uma única máquina. Para uso em produção com mais de um caixa, os próximos passos seriam:

- **Backend e banco de dados**: hoje os dados ficam num único navegador. A camada de ações em `loja.jsx` já isola as mutações, o que facilita trocar o `localStorage` por chamadas a uma API.
- **Testes automatizados**: as regras de negócio (`calcular`, `registrarVenda`, `movimentarEstoque`) são funções sobre dados simples e são as primeiras candidatas a testes unitários com Vitest.
- **TypeScript**: tipar o modelo de dados (`Produto`, `Venda`, `Lancamento`...) para pegar erros de forma em tempo de build.
- **Migração de esquema**: usar a versão da chave de armazenamento para migrar backups antigos.
- **Estorno de venda**: hoje não existe cancelamento; ele precisaria reverter estoque e lançamento de forma atômica, no mesmo padrão de `registrarVenda`.
- **Performance**: `calcular` roda a cada mudança de estado. Com o volume de uma loja de bairro isso não é um problema, mas com milhares de vendas valeria memoizar por fatia de dados ou indexar vendas por data.
