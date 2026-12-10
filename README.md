# Dália — Confeitaria & Café (site de teste)

Proposta de site para uma confeitaria boutique, feita pela Concept Agência como teste.
A marca, os produtos e os preços são fictícios; fotos e vídeos foram gerados por IA.

- Herói com o bolo sendo montado camada por camada conforme a rolagem, com a receita se completando ao lado
- Faixa com as camadas do bolo passando junto com a frase
- Sabores em tela cheia: a seção fica parada e cada trecho da rolagem mostra um sabor
- Bolo que gira ao arrastar
- Bolo por dentro: uma lente percorre o corte e destaca cada camada, com o ingrediente ao lado
- Vitrine em órbita (ou em grade) com detalhe de cada doce
- Formulário em 8 passos que faz a dália desabrochar e envia o pedido pelo WhatsApp; "Quero esse sabor" já abre com o doce marcado
- Vitrine 3D (`vitrine-3d/`): página de produto em que o bolo inteiro sobe girando com a rolagem, gira ao arrastar e voa do cartão até o topo ao trocar de doce. Cada bolo é um giro de 72 quadros recortados, com a sombra real do estúdio (`assets/giro3d/<bolo>/g` e `/p`). O botão "Quero este bolo" abre o formulário do site com o doce marcado (`?produto=`)

Site estático: HTML, CSS e JavaScript, sem dependências. Para trocar o número do WhatsApp, edite `js/dados.js`.
