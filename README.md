# ALL STREET ROCK | PAINEL DE CHAVEAMENTO VERMELHO VS AZUL (COM BANCO DE DADOS SQLITE)

Sistema profissional de chaveamento para batalhas de Hip-Hop / Breaking / All Style, desenvolvido **100% em Português**, com **Banco de Dados SQLite local (`banco/torneio.db`)**, **upload real de fotos para pasta (`uploads/`)**, **CSS de renderização separado (`render_chaveamento.css`)**, e cenário 3D WebGL alinhado para telões.

---

## 📁 Estrutura do Projeto

- **`servidor.py`**: Servidor HTTP local em Python + API REST CRUD completa conectada ao SQLite.
- **`iniciar_painel.bat`**: Atalho de 1 clique no Windows para iniciar o servidor com banco de dados e abrir o painel no navegador (`http://localhost:8099`).
- **`banco/torneio.db`**: Banco de dados SQLite criado automaticamente com as tabelas `competidores`, `confrontos`, `patrocinadores` e `configuracoes`.
- **`uploads/competidores/` e `uploads/patrocinadores/`**: Pastas onde as fotos de perfil e logos enviadas por upload são salvas fisicamente.
- **`index.html`**: Estrutura do painel em Português.
- **`estilos_base.css`**: Estilos base, modais CRUD, formulários e scrollbars.
- **`render_chaveamento.css`**: Todo o CSS de renderização do telão dividido **Vermelho (Esquerda)** vs **Azul (Direita)**, linhas vermelhas e azuis, arena de duelo e vinhetas FIFA.
- **`cenario3d.js`**: Palco 3D WebGL (Three.js + UnrealBloom) dividido em iluminação vermelha e azul, troféu 3D e projeção de patrocinador no piso.
- **`painel.js`**: Lógica completa em Português e comentada (`Competidor`, `Confronto`, `Patrocinador`, `Tempo`, `BancoDadosAPI`, `ChaveamentoPainel`, `SintetizadorSom`).

---

## 🔥 Como Funciona o Chaveamento Vermelho vs Azul

1. **Lado Esquerdo (Vermelho)**: 8 competidores disputam as **Oitavas Vermelhas**, avançando pelas **linhas vermelhas** para as **Quartas Vermelhas** e **Semifinal Vermelha** (*vermelho vs vermelho*).
2. **Lado Direito (Azul)**: 8 competidores disputam as **Oitavas Azuis**, avançando pelas **linhas azuis** para as **Quartas Azuis** e **Semifinal Azul** (*azul vs azul*).
3. **Grande Final**: O campeão do lado Vermelho enfrenta o campeão do lado Azul no centro (**Vermelho vs Azul**).
4. **Avanço com 1 Clique**: Ao clicar em um competidor, ele chama `competidorVencedor.venceu()` (soma `pontos`), o adversário chama `competidorPerdedor.perdeu()`, o clone holográfico desliza pela linha até a próxima fase e tudo é gravado no banco SQLite.

---

## 🎮 Atalhos de Teclado para o Operador / Telão

| Tecla | Função |
| :---: | :--- |
| **`Espaço`** | Iniciar / Pausar o cronômetro da batalha |
| **`B`** | Choque de Fotos (*Clash*) com faíscas e tremor |
| **`P`** | Disparar Vinheta de Patrocinador em Tela Cheia (FIFA) |
| **`T`** | Ativar / Desativar Modo Telão Limpo (*Clean Feed*) |
| **`L`** | Travar / Destravar alinhamento 3D fixo para telão |
| **`M`** | Ligar / Desligar som |
| **`F` / `F11`** | Alternar Tela Cheia |
| **`ESC`** | Fechar Duelo, Modais ou Vinhetas |
