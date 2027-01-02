# Paciência — Klondike Clássico

Jogo clássico de baralho **Paciência (Klondike Solitaire)** desenvolvido em HTML5, CSS3 e JavaScript puro, sem dependências externas.

🔗 **Jogar online:** https://sidnei131.github.io/paciencia/

## Recursos

- **Regras completas do Klondike:** 52 cartas, 7 colunas no tabuleiro, 4 fundações e monte de compra.
- **Partidas 100% solucionáveis:** cada distribuição é verificada por um solucionador de Klondike (nos modos 1 Carta e 3 Cartas) para garantir que sempre exista solução.
- **Modos Virar 1 e Virar 3:** alterne facilmente entre comprar 1 ou 3 cartas por vez.
- **Controles fluidos:** clique simples para executar automaticamente a jogada válida (priorizando a coluna com mais cartas em caso de empate) e arrastar e soltar livremente (mouse e toque).
- **Desfazer com linha do tempo (slider) e Refazer ilimitados (`Ctrl+Z` / `Z` e `Ctrl+Y` / `Y`):** deslize livremente do início do jogo até o momento atual para retroceder ou avançar jogadas em tempo real, além de **reiniciar partida (`R`)** com o mesmo baralho e **dicas inteligentes (`H`)**.
- **Autocompletar:** finalize a partida automaticamente assim que todas as cartas do tabuleiro estiverem reveladas, mesmo com cartas restantes no monte de compra.
- **Modo Destro e Modo Canhoto:** espelhe a posição do monte de compra/descarte e das fundações (Ases) com um clique, com preferência salva no navegador.
- **Estatísticas locais, salvamento automático e Agenda Diária:** retome automaticamente partidas em andamento (com todo o histórico de desfazer/refazer) ao reabrir o app, acompanhe recordes com **listas Top 10 clicáveis** (pontuação, tempo e movimentos, destacando **Agenda** ou **Jogo Livre**), **gráfico de vitórias por faixa de tempo** e taxa de vitória precisa, e jogue o desafio único e fixo de hoje ou de qualquer data passada (calendário infinito para o passado, com dias futuros bloqueados e dias já concluídos travados contra repetição), com medalhas de **Ouro** (vencido na data), **Prata** (concluído após a data no mês atual) e **Bronze** (meses/anos anteriores).
- **Instalável como App (Android e iOS):** suporte completo a PWA (`manifest.webmanifest`, ícones PNG e Service Worker) para jogar em tela cheia e offline.
- **Temas de mesa e áudio:** Esmeralda, Azul Real e Bordô, com efeitos sonoros e **4 opções de música de fundo** (Bossa Lounge, Electro Groove acelerada, Ritmo Retrô e Piano Clássico, via Web Audio API 100% offline).
- **Animação clássica de vitória** em cascata no `<canvas>` com destaque imediato de **novos recordes** (clicáveis para ver o Top 10) e **gráfico de vitórias por faixa de tempo**.
