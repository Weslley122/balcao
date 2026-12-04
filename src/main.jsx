import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { LojaProvider } from './data/loja.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LojaProvider>
      <App />
    </LojaProvider>
  </StrictMode>,
)
