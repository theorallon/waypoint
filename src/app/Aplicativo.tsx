import estilos from './Aplicativo.module.css';

export function Aplicativo() {
  return (
    <div className={estilos.tela}>
      <header className={estilos.cabecalho}>
        <span className={estilos.marca}>WAYPOINT</span>
      </header>
      <main className={estilos.conteudo}>
        <section className={estilos.painel} aria-labelledby="titulo">
          <h1 id="titulo">Fundação do projeto</h1>
          <p>
            Missões, mapa, locais e calendário ainda não foram implementados. Nenhum dado é salvo ou
            sincronizado.
          </p>
        </section>
      </main>
    </div>
  );
}
