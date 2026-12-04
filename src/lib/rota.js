// navegação por "#": irPara('estoque', { filtro: 'repor' }) → #/estoque?filtro=repor
export const irPara = (tela, params) => {
  const q = params ? `?${new URLSearchParams(params)}` : ''
  window.location.hash = `/${tela}${q}`
}
