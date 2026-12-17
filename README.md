# Riftbound · Placar de Pontos

Tracker de pontuação pra jogar Riftbound na mesa, sem dado rolando pra debaixo do sofá.

Visual de **máquina hextech** — placas douradas, cristal azul, runas e
destruição do Nexus no fim da partida, com VITÓRIA de um lado e DERROTA
do outro. As imagens são decoração gerada para o projeto; placar, nomes
e regras são código. Nenhum asset da Riot é usado.

**Usar agora:** https://profhohnny.github.io/riftbound-score-tracker/

## Modos

| Modo | Jogadores | Meta |
|---|---|---|
| Duelo 1v1 | 2 | 8 pontos |
| Skirmish | 3 (free-for-all) | 8 pontos |
| War | 4 (free-for-all) | 8 pontos |
| 2v2 | 2 times, placar compartilhado | 11 pontos |

## O que ele faz

- Botão grande de **+1 ponto** e chips de **Conquistar / Manter / Efeito**, que vão pro histórico
- **Regra do ponto final** embutida: conquistar a 1 ponto da vitória pergunta se você pontuou em todos os campos de batalha naquele turno — se não, registra a compra de 1 carta em vez do ponto
- Faixa de **match point** pulsando quando alguém chega a 1 ponto da vitória
- Empate no topo não encerra: continua até alguém passar na frente, igual à regra
- Nome editável e cor por **domínio** (Fury, Calm, Mind, Body, Chaos, Order) pra cada jogador ou time
- **Modo mesa**: no 1v1 e no 2v2, o placar de cima gira 180° pra ficar de frente pro oponente
- Coroas de partidas vencidas, histórico com **desfazer**, sorteio de quem começa e cronômetro
- Efeitos com física (springs, partículas e fragmentos de cristal em imagem), som sintetizado, vibração no celular, tela cheia e tela sempre acordada durante a partida
- Salva tudo no aparelho e funciona **offline** depois da primeira abertura (dá pra instalar como app)

## Atalhos de teclado

`1`–`4` somam ponto · `Shift+1`–`4` tiram · `U` desfaz

## Rodando local

É um site estático, sem build: abra o `index.html` ou sirva a pasta com qualquer servidor.

```bash
python3 -m http.server 8000
```

---

Projeto de fã, sem afiliação com a Riot Games. Riftbound e League of Legends são marcas da Riot Games, Inc.
