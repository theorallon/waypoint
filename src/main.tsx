import { StrictMode } from 'react';
import { BrowserRouter } from 'react-router';
import { createRoot } from 'react-dom/client';
import { Aplicativo } from './app/Aplicativo';
import './estilos/tokens.css';
import './estilos/global.css';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Elemento #raiz não encontrado em index.html.');

createRoot(raiz).render(
  <StrictMode>
    <BrowserRouter>
      <Aplicativo />
    </BrowserRouter>
  </StrictMode>,
);
