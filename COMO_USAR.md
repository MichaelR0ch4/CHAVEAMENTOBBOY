# Guia Completo de Uso — All Street Rock 2026 (Painel de Chaveamento)

Este painel foi desenvolvido para telões de eventos e batalhas Hip-Hop / All Style 1x1, com **Lado Vermelho** à esquerda, **Lado Azul** à direita, **cenário 3D WebGL** ao fundo, **sons animados em `.wav`**, **sistema de patrocinadores entre batalhas e no rodapé** e **banco de dados SQLite local** (`banco/torneio.db`).

---

## 1. Como Iniciar o Painel

### Opção A — Atalho Automático (Windows)
1. Dê um duplo clique no arquivo `iniciar_painel.bat` dentro da pasta do projeto.
2. O servidor local Python (`servidor.py`) será iniciado na porta **8099** e o navegador abrirá automaticamente em `http://localhost:8099/`.

### Opção B — Via Terminal
1. Abra o PowerShell ou Prompt de Comando na pasta do projeto.
2. Execute:
   ```bash
   python servidor.py
   ```
3. Acesse no navegador:
   ```
   http://localhost:8099/
   ```

> **Dica de Telão:** Pressione **`F`** (ou **`F11`**) ou clique no botão de **Tela Cheia** na barra superior para expandir o painel em tela inteira com recálculo automático das linhas e da câmera 3D.

---

## 2. Escolher o Modelo do Chaveamento para Começar

No canto superior direito, use o seletor ao lado dos controles:
- **`16 Competidores`**: Oitavas de Final -> Quartas -> Semifinais -> Grande Final.
- **`8 Competidores`**: Começa direto nas Quartas -> Semifinais -> Grande Final.
- **`4 Competidores`**: Começa direto nas Semifinais (Vermelho x Vermelho e Azul x Azul) -> Grande Final.

A escolha fica salva automaticamente no banco de dados SQLite.

---

## 3. Cadastrar Participantes e Fazer Upload das Fotos

O upload das fotos dos competidores fica centralizado nas **Configurações de Participantes**:

1. Clique no ícone de **Competidores** (ícone de usuários com engrenagem no topo).
2. Para cada posição (`#1` a `#8` no **Lado Vermelho**, `#9` a `#16` no **Lado Azul**):
   - Clique em **Upload Foto** para enviar a imagem do participante (salva na pasta `uploads/competidores/` e vinculada no banco `banco/torneio.db`).
   - Preencha **Nome Artístico**, **Crew / Cidade**, **Estilo de Dança** e **Breve Descrição / Biografia**.
3. Você também pode usar a aba **Colagem Rápida em Lote** para colar até 16 nomes (um por linha), clicar em **Sortear Chaves** ou **Exportar / Restaurar Backup JSON**.
4. Clique em **Salvar Tudo no Banco e Atualizar Telão**.

---

## 4. Como Conduzir as Batalhas e o Chaveamento

### Avançando Vencedores Direto na Chave
- Você pode decidir qualquer confronto em qualquer ordem.
- Clique no cartão do competidor vencedor (ou no botão verde de confirmação ao passar o mouse):
  - No código (`painel.js`), o método `competidorVencedor.venceu()` soma pontos ao vencedor e `competidorPerdedor.perdeu()` marca a derrota do adversário.
  - Um **som animado** toca, o adversário recebe o efeito de eliminação e o vencedor **viaja seguindo a linha Vermelha ou Azul** até o próximo confronto.
  - Se a chave vizinha ainda estiver em disputa, o competidor avançado fica **ESPERANDO** no próximo slot até que o outro confronto também seja definido.

### Tela de Duelo 1x1 (Com Tempo, Choque e Fotos de Perto)
1. Clique no **`X`** entre dois competidores de qualquer confronto (ou em **ABRIR DUELO DA FINAL**).
2. **Definir Tempo da Batalha**:
   - Escolha `30s`, `45s`, `60s`, `90s`, `120s`, `LIVRE` ou digite os segundos personalizados.
   - Use **`-5s`** e **`+5s`** para ajustes rápidos e clique em **Iniciar / Pausar** (ou tecla **`Espaço`**).
   - Quando o tempo chega a **0**, toca o som de fim de tempo e aparece o aviso para clicar no vencedor e avançar.
3. **Choque de Fotos (Atalho `B`)**:
   - Faz as duas fotos avançarem, colidirem no centro com faíscas, tremor e impacto sonoro.
4. **Fotos de Perto (Botão `FOTOS DE PERTO` ou Atalho `Z`)**:
   - Aproxima e amplia lado a lado as fotos de ambos os competidores para o público ver os detalhes em tela cheia.
5. **Declarar Vencedor**:
   - Clique em **DECLARAR VENCEDOR** no Canto Vermelho ou Canto Azul. O painel grava no banco, toca a fanfarra, avança o vencedor no chaveamento e exibe automaticamente a **Passagem Entre Batalhas** com os patrocinadores (nas fases anteriores à Grande Final).

---

## 5. Patrocinadores: Entre Batalhas, Rodapé, FIFA e Piso 3D

1. Clique no ícone de **Patrocinadores** na barra superior.
2. Cadastre uma marca enviando a logo (**Upload Logo PNG/JPG**, salva em `uploads/patrocinadores/`) ou informando uma URL.
3. Marque onde e quando cada patrocinador aparece:
   - **Entre Batalhas (Passagem / Fim de Tempo)**: aparece na tela de transição `#telaPassagemEntreBatalhas` exibida após definir o vencedor de um duelo (ou pelo atalho **`P`** / botão de megafone no topo).
   - **Rodapé (Rola embaixo)**: aparece continuamente na faixa inferior do painel (modos *Carrossel contínuo*, *Destaque alternado* ou *Grade fixa*).
   - **Vinheta FIFA**: tarja animada no canto inferior durante o evento ou no início da luta.
   - **Tela Cheia**: vinheta individual em tela cheia.
   - **Piso 3D da Arena**: projeta a logo no disco holográfico central do palco 3D.
4. Você pode ativar/desativar cada marca individualmente ou testar pelo botão **Testar Passagem Entre Batalhas**.

---

## 6. Atalhos de Teclado e Telão

| Tecla / Botão | Função |
| :--- | :--- |
| **`F`** ou **`F11`** | Entra/sai do **Modo Tela Cheia** |
| **`T`** | Ativa/desativa o **Modo Telão Limpo** (oculta botões do topo) |
| **`L`** | Trava/destrava o alinhamento 3D 100% fixo para telão LED |
| **`P`** | Abre manualmente a **Passagem Entre Batalhas (Patrocinadores)** |
| **`M`** | Liga/desliga os efeitos sonoros |
| **`Espaço`** *(no Duelo)* | Inicia / pausa o cronômetro da batalha |
| **`B`** *(no Duelo)* | Dispara o **Choque de Fotos** com faíscas |
| **`Z`** *(no Duelo)* | Alterna **Fotos de Perto** dos dois competidores |
| **`ESC`** | Fecha duelos, modais ou telas de passagem abertas |

---

## 7. Estrutura de Arquivos Principais

- `servidor.py` — Servidor HTTP local e API REST em Python conectada ao SQLite.
- `banco/torneio.db` — Banco de dados SQLite com competidores, confrontos, patrocinadores e configurações.
- `uploads/` — Imagens enviadas (`uploads/competidores/` e `uploads/patrocinadores/`).
- `index.html` — Estrutura HTML completa do painel, duelo, modais e passagem entre batalhas.
- `estilos_base.css` e `render_chaveamento.css` — Estilos visuais separados para renderização do chaveamento Vermelho vs Azul, duelo, fotos de perto e tela cheia.
- `painel.js` — Lógica principal em Português (`Competidor`, `Confronto`, `Patrocinador`, `Tempo`, `BancoDadosAPI`, `ChaveamentoPainel`, `SintetizadorSom`).
- `cenario3d.js` — Palco 3D WebGL (Three.js) com iluminação Vermelha vs Azul e troféu central.
- `assets/sons/` — Efeitos sonoros `.wav` para cliques de controle, avanço na linha, eliminação, choque, fim de tempo, passagem e vitória.
