# Contador Hextech — máquina de Piltover

Direção aprovada pelo Hohnny e aplicada ao contador real: hextech
objeto físico (martelo do Jayce / luvas da Vi), imagens geradas como
decoração, lógica e números em código.

## Aplicação no app real (17/12/2026)

- A linguagem do protótipo aprovado foi integrada aos modos Duelo 1v1,
  Skirmish, War e 2v2, preservando regras, histórico/desfazer, sorteio,
  cronômetro, som/vibração, modo mesa e PWA offline.
- Nos modos com 3–4 jogadores, cada lado mantém moldura, placa, cristal,
  pips e controles; na vitória, o vencedor recebe VITÓRIA e todos os
  demais lados recebem DERROTA, com os cristais perdedores explodindo.
- Como o caminho de publicação pelo conector GitHub só aceita arquivos de
  texto, cada WebP decorativo otimizado foi embutido em um SVG em
  `assets/` (imagem dentro de SVG), e a Cinzel WOFF2 foi embutida em
  `assets/hextech.css`. O service worker cacheia todos os arquivos.
- Assets decorativos otimizados: 853 KB de WebP (1,15 MB já em SVG
  texto/base64), mais CSS com fonte embutida e o motor de efeitos.

## Efeitos (sensação LoL, arquivos autorais)

**Nenhum asset da Riot foi baixado ou usado** — nem áudio, nem sprite,
nem vídeo do jogo. Tudo é recriação em código a partir da referência
visual que o Hohnny descreveu:

- **VFX** (`visual_effects_web`): canvas 2D com partículas em camadas
  (fragmentos grandes de cristal girando, cacos, faíscas aditivas,
  poeira/brasas), 3 ondas de choque, flash radial, tremor de tela com
  decay, implosão antes da explosão, rachadura progressiva em SVG,
  anel de runas girando (acelera no match point), pop elástico do
  número, estalo do pip novo, pulso de energia ao pontuar.
- **SFX** (`sound_effects_web`): **100% sintetizado com WebAudio** —
  nenhum arquivo de áudio, nenhuma licença envolvida. Impacto em
  camadas (sub com pitch-drop + estalo de ruído filtrado + cacos de
  cristal em razões inarmônicas + cauda), carga de energia subindo com
  estalos de rachadura, fanfarra de vitória em acorde maior, derrota
  descendente, timbre distinto por chip (Conquistar/Manter/Efeito) e
  altura do ping subindo com o placar. Master gain 0.5 → compressor,
  botão de mute persistido, áudio só nasce no primeiro toque.

## Sequência do Nexus

Pontuar o ponto final → cristal do perdedor carrega e racha (~0,8s) →
implosão breve (0,15s) → explosão (flash, fragmentos, ondas, tremor,
som) → brasas sobem no lado vencedor → VITÓRIA entra com impacto e
fanfarra → DERROTA entra depois, cinza, com tom descendente → botão
Revanche. `prefers-reduced-motion` pula explosão/tremor e mostra só o
estado final com fade.

## Assets decorativos (gerados, já existentes)

`assets/` — moldura de placas, núcleo de cristal, viga central e
textura de fundo, gerados por imagem e recortados na rodada anterior
(~715 KB em WebP). Efeitos e som novos: 0 bytes de asset.

## Demonstração

`index.html?demo=seq` — pontua com Conquistar (match point), Manter do
outro lado, Efeito fecha e o Nexus explode. `?demo=base` fecha direto.

## Refinamento v3 (17/12/2026) — placa de nome + física

Feedback do Hohnny: nome estranho e animações com cara de CSS/JS.

- **Nome**: diagnóstico era Segoe UI com letter-spacing .35em solta
  sobre a moldura. Agora é placa de nome decorativa gerada
  (`assets/placa-nome.webp`, 82 KB, fundo removido por flood-fill)
  com nome e domínios em código por cima, em Cinzel (OFL, embutida
  local em `assets/fontes/`, ~92 KB, funciona offline) com gradiente
  dourado. Número e letreiros também em Cinzel.
- **Animações**: saiu todo keyframe/transition de CSS; um único
  motor rAF dirige DOM + canvas com springs subamortecidos
  (overshoot natural), antecipação (energia converge pro cristal e o
  número agacha antes do pop), squash & stretch, pips nascendo com
  spring e rotação, chips afundando com física, cristal flutuando e
  respirando, brasas ambiente, runas com velocidade perseguindo o
  alvo. Partículas com gravidade, arrasto exponencial, rotação e
  trilha esticada pela velocidade (motion blur). Explosão com
  hit-stop de 85ms, slow-motion a 0,32× rampando de volta e trauma
  de câmera (amplitude = trauma², ruído senoidal). Letreiros entram
  por spring com blur proporcional à velocidade.
- Performance: dt subdividido p/ springs estáveis, teto de 420
  partículas, `prefers-reduced-motion` sem shake/partículas e estado
  final direto. Marcação de pontos nunca bloqueia.

## Tela final do LoL reproduzida (17/12/2026)

Pedido do Hohnny: "reproduza a tela final do League of Legends".
Referência estudada (descrições públicas da sequência de fim de
partida; nenhum asset da Riot baixado/usado — composição, timing e
sensação recriados com código + imagens decorativas geradas):

Elementos da tela final do LoL a reproduzir:
- Nexus explode em luz; a câmera "sobe"/afasta sobre a base destruída
  enquanto a tela escurece com vinheta pesada e brasas sobem devagar.
- Emblema ornamental alado dourado surge no centro, com raios de luz
  atrás; o letreiro VICTORY em serifada dourada enorme entra LENTO e
  majestoso: fade longo + escala suave descendo pra 1 + glow crescendo
  + varredura de luz pelas letras; ornamento dourado sob o texto.
- DEFEAT com a mesma solenidade, luz fria/vermelha e cinza.
- Botão CONTINUE discreto abaixo, surgindo por último, com fade.
- Timing total pesado e cinematográfico (~6s da explosão ao botão):
  nada de pop elástico rápido de app.

Adaptação ao contador frente a frente: cada metade vira uma tela
final em miniatura na orientação do seu jogador — VITÓRIA dourada com
raios no vencedor, DERROTA fria no perdedor, vinheta e zoom lento de
"câmera" na tela inteira, brasas subindo, botão Revanche discreto no
centro como o CONTINUE. Som sintetizado: boom com cauda longa,
fanfarra contida com pad na vitória, tom descendente frio na derrota.

## Fragmentos de cristal em imagem (17/12/2026)
Estilhaços triangulares de canvas removidos a pedido do Hohnny (cara de efeito de CSS). Entraram 6 sprites de fragmentos de cristal hextech azul gerados como imagem decorativa (folha 3×2 em fundo preto), recortados com transparência por luminância sem halo, otimizados em WebP (assets/fragmento-cristal-1..6.webp, ~129 KB no total). Na explosão: 26 fragmentos grandes (24–58px) + 16 médios (12–28px), girando com física (gravidade/arrasto/rotação), glow azul, fantasma de motion blur e fade ao cair; desenhados em source-over (aditivo estourava o brilho). Faíscas/brasas/poeira seguem em canvas. Resto da sequência aprovada intacto.

## Correção 17/12/2026 — igual à imagem aprovada

A primeira integração no app real divergiu do protótipo aprovado: header/modos/footer comiam a altura, cada jogador tinha botão dourado "+1 PONTO", chips próprios e bolinhas de domínio, e no celular o cristal/número sumia atrás dos botões. Correção: composição idêntica à imagem — tela cheia, moldura em cada metade, placa de nome sobre a borda, cristal+numero no centro, pips de cristal azul abaixo, placa MATCH POINT, viga central pesada com os 3 chips de aço (Conquistar/Manter/Efeito) que armam o tipo do ponto, toque na metade direita pontua e na esquerda tira. Modos, cronômetro, histórico e demais controles vivem no painel do menu; desfazer e som ficam flutuantes nos cantos. Testado em 360×640, 360×700, 390×844 e desktop, nos 4 modos e em partida completa até a vitória.

## Cristal alado + animações dos dois lados (17/12/2026)
Feedback do Hohnny: animações do lado dele ainda antigas e pedido de
cristal com asas recortado com efeitos, bem parecido com o do LoL.
- Causa das animações fracas: `depois()`/`anima()` com token -1 nunca
  executavam (token só rodava se igual ao da tela final), então a
  segunda fase do pop (onda, faíscas, brilho, placa), o rebound dos
  chips, o "+1" flutuante e o som de match point nunca aconteciam —
  sobrava só o agachamento inicial. Corrigido: token -1 sempre roda.
  Chips também eram duplicados por jogador e o spring de um lado
  sobrescrevia o do outro; agora são únicos. Medido: pop ~0,19 de
  escala dos dois lados.
- Cristal alado: imagem decorativa gerada (cristal azul com asas
  douradas mecânicas, sem asset da Riot), fundo preto recortado por
  luminância sem halo, WebP 880×423 ~178 KB embutido em
  `assets/cristal-alado.svg`. É a peça central de cada metade, com
  raios dourados girando atrás, glow pulsante, brasas subindo e
  brilho reagindo ao pontuar/match point. Número em código por cima.
- Viga central agora esmaece de verdade na tela final (a variável
  --beam-opacity não era aplicada no elemento novo).
- Cache do PWA: v5-cristal-alado. Testado em 360×640, 360×700,
  390×844 e desktop, 4 modos, pontuando dos dois lados até a vitória.

## Correção A35 + fragmentos (17/12/2026)
- Galaxy A35 5G: viewport CSS ~360x780 (1080x2340); media queries <=430px com safe-areas, chips sem texto cortado e cristal maior na faixa de altura do aparelho; testado 360x780, 360x700 (barra do navegador), 360x640, 390x844 e desktop, 4 modos sem scroll/sobreposição.
- Bug dos estilhaços no lado vermelho (baixo): o canvas #fx não tinha tamanho CSS, então em DPR>1 ele virava 2-3x a tela e a explosão da metade inferior caía fora da área visível (a de cima aparecia deslocada). Correção: `#fx{width:100%;height:100%}`.
- Fragmentos: física refeita (gravidade 340/380 + arrasto alto, sobem e descem devagar), maiores, sprites com width/height corretos (não achatam), preload/decode e fallback em losango se o sprite não carregar. Cache PWA v6.
