/**
 * =============================================================================
 * ALL STREET ROCK | PAINEL DE CHAVEAMENTO EM PORTUGUÊS COM BANCO DE DADOS
 * =============================================================================
 */

class Competidor {
  constructor(dados) {
    this.id = dados.id;
    this.posicao = dados.posicao;
    this.nome = dados.nome || "Sem Nome";
    this.crew = dados.crew || "Independente";
    this.estilo = dados.estilo || "All Style";
    this.biografia = dados.biografia || "";
    this.fotoperfil = dados.fotoperfil || "";
    this.pontos = Number(dados.pontos || 0);
    this.derrotas = Number(dados.derrotas || 0);
    this.lado = dados.lado || "vermelho";
  }

  venceu() {
    this.pontos += 1;
  }

  perdeu() {
    this.derrotas += 1;
  }
}

class Confronto {
  constructor(dados) {
    this.id = dados.id;
    this.fase = dados.fase;
    this.indice = Number(dados.indice);
    this.lado = dados.lado;
    this.competidor1_id = dados.competidor1_id ?? null;
    this.competidor2_id = dados.competidor2_id ?? null;
    this.vencedor_id = dados.vencedor_id ?? null;
  }
}

class Patrocinador {
  constructor(dados) {
    this.id = dados.id;
    this.nome = dados.nome || "Marca";
    this.categoria = dados.categoria || "PATROCÍNIO";
    this.slogan = dados.slogan || "";
    this.logo = dados.logo || "";
    this.ativo = Boolean(dados.ativo);
    this.exibir_rodape = dados.exibir_rodape !== 0 && dados.exibir_rodape !== false;
    this.exibir_entre_batalhas = dados.exibir_entre_batalhas !== 0 && dados.exibir_entre_batalhas !== false;
    this.exibir_fifa = dados.exibir_fifa !== 0 && dados.exibir_fifa !== false;
    this.exibir_telacheia = dados.exibir_telacheia !== 0 && dados.exibir_telacheia !== false;
    this.exibir_piso3d = Boolean(dados.exibir_piso3d);
    this.regra_fase = dados.regra_fase || "todas";
  }

  obterLogoSegura() {
    if (this.logo) return this.logo;
    const nomeSeguro = String(this.nome)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80" width="240" height="80">
    <rect width="240" height="80" rx="10" fill="#090b14" stroke="#ffffff" stroke-width="2"/>
    <text x="120" y="48" font-family="Impact, sans-serif" font-size="22" fill="#ffffff" text-anchor="middle">${nomeSeguro}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
}

// =============================================================================
// SISTEMA DE ÁUDIO (.WAV COM CACHE + FALLBACK WEB AUDIO)
// =============================================================================

const SintetizadorSom = {
  contextoAudio: null,
  somAtivo: true,
  arquivosAudio: {
    clique: "assets/sons/clique_controle.wav",
    avancar: "assets/sons/avancar_linha.wav",
    eliminado: "assets/sons/eliminado.wav",
    choque: "assets/sons/choque_batalha.wav",
    passagem: "assets/sons/passagem_patrocinador.wav",
    vitoria: "assets/sons/vitoria_campeao.wav",
    fimTempo: "assets/sons/fim_tempo.wav"
  },
  cacheAudio: {},

  preCarregar() {
    Object.entries(this.arquivosAudio).forEach(([chave, caminho]) => {
      try {
        const audio = new Audio(caminho);
        audio.preload = "auto";
        this.cacheAudio[chave] = audio;
      } catch (e) {}
    });
  },

  iniciarAudio() {
    if (!this.contextoAudio) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.contextoAudio = new AudioCtx();
    }
    if (this.contextoAudio && this.contextoAudio.state === "suspended") {
      this.contextoAudio.resume();
    }
  },

  tocarArquivo(chave, volume = 0.85, callbackFallback = null) {
    if (!this.somAtivo) return;
    try {
      const base = this.cacheAudio[chave];
      const caminho = this.arquivosAudio[chave];
      if (!base && !caminho) {
        if (callbackFallback) callbackFallback();
        return;
      }
      const som = base ? base.cloneNode(true) : new Audio(caminho);
      som.volume = volume;
      som.play().catch(() => {
        if (callbackFallback) callbackFallback();
      });
    } catch (e) {
      if (callbackFallback) callbackFallback();
    }
  },

  tocarNota(tipo, freqInicio, freqFim, duracao, volume = 0.3) {
    if (!this.somAtivo) return;
    this.iniciarAudio();
    if (!this.contextoAudio) return;
    try {
      const agora = this.contextoAudio.currentTime;
      const osc = this.contextoAudio.createOscillator();
      const ganho = this.contextoAudio.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freqInicio, agora);
      if (freqFim !== freqInicio) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqFim), agora + duracao);
      }
      ganho.gain.setValueAtTime(0.01, agora);
      ganho.gain.linearRampToValueAtTime(volume, agora + 0.04);
      ganho.gain.exponentialRampToValueAtTime(0.001, agora + duracao);
      osc.connect(ganho);
      ganho.connect(this.contextoAudio.destination);
      osc.start(agora);
      osc.stop(agora + duracao + 0.05);
    } catch (e) {}
  },

  tocarCliqueControle() { this.tocarArquivo("clique", 0.65, () => this.tocarNota("sine", 1200, 750, 0.1, 0.25)); },
  tocarWhoosh() { this.tocarNota("sawtooth", 180, 35, 0.45, 0.25); },
  tocarImpacto() { this.tocarNota("sine", 150, 28, 0.65, 0.75); },
  tocarChoque() { this.tocarArquivo("choque", 0.9, () => this.tocarNota("triangle", 220, 26, 0.55, 0.8)); },
  tocarPulsoLinha() { this.tocarArquivo("avancar", 0.85, () => this.tocarNota("sawtooth", 340, 1100, 0.35, 0.22)); },
  tocarEliminacao() { this.tocarArquivo("eliminado", 0.85, () => this.tocarNota("sawtooth", 260, 42, 0.55, 0.35)); },
  tocarBip(freq = 920) { this.tocarNota("sine", freq, freq, 0.14, 0.22); },
  tocarBuzina() { this.tocarArquivo("fimTempo", 0.9, () => this.tocarNota("square", 175, 175, 0.85, 0.4)); },
  tocarFanfarra() { this.tocarArquivo("vitoria", 0.9, () => this.tocarNota("sawtooth", 523.25, 523.25, 0.9, 0.25)); },
  tocarVinhetaFifa() { this.tocarArquivo("passagem", 0.85, () => this.tocarNota("triangle", 523.25, 783.99, 0.8, 0.2)); }
};

// =============================================================================
// CAMADA CRUD COM BANCO SQLITE
// =============================================================================

const BancoDadosAPI = {
  async requisitar(url, metodo = "GET", corpo = null) {
    const opcoes = {
      method: metodo,
      headers: { "Content-Type": "application/json" }
    };
    if (corpo !== null) {
      opcoes.body = JSON.stringify(corpo);
    }
    const resposta = await fetch(url, opcoes);
    if (!resposta.ok) {
      throw new Error(`Erro HTTP ${resposta.status} em ${url}`);
    }
    return await resposta.json();
  },

  carregarEstado() {
    return this.requisitar("/api/estado", "GET");
  },

  obterVersao() {
    return this.requisitar("/api/versao", "GET");
  },

  destacarCompetidorNoTelao(competidorId) {
    return this.requisitar("/api/destaque-competidor", "POST", {
      competidor_id: competidorId
    });
  },

  alterarModeloChaveamento(modelo) {
    return this.requisitar("/api/modelo-chaveamento", "POST", { modelo });
  },

  registrarVencedor(confrontoId, vencedorId) {
    return this.requisitar("/api/confrontos/vencer", "POST", {
      confronto_id: confrontoId,
      vencedor_id: vencedorId
    });
  },

  reiniciarConfrontos() {
    return this.requisitar("/api/confrontos/reiniciar", "POST", {});
  },

  salvarTodosCompetidores(listaCompetidores) {
    return this.requisitar("/api/competidores/salvar-todos", "PUT", {
      competidores: listaCompetidores
    });
  },

  salvarLoteCompetidores(linhas) {
    return this.requisitar("/api/competidores/lote", "POST", { linhas });
  },

  sortearChaves() {
    return this.requisitar("/api/competidores/sortear", "POST", {});
  },

  excluirCompetidor(id) {
    return this.requisitar(`/api/competidores/${id}`, "DELETE");
  },

  criarCompetidor(dados) {
    return this.requisitar("/api/competidores", "POST", dados);
  },

  enviarUploadImagem(tipo, referenciaId, nomeArquivo, dadosBase64) {
    return this.requisitar("/api/upload", "POST", {
      tipo,
      referencia_id: referenciaId,
      nome_arquivo: nomeArquivo,
      dados_base64: dadosBase64
    });
  },

  criarPatrocinador(dados) {
    return this.requisitar("/api/patrocinadores", "POST", dados);
  },

  atualizarPatrocinador(id, dados) {
    return this.requisitar(`/api/patrocinadores/${id}`, "PUT", dados);
  },

  excluirPatrocinador(id) {
    return this.requisitar(`/api/patrocinadores/${id}`, "DELETE");
  },

  salvarConfiguracoes(configuracoes) {
    return this.requisitar("/api/configuracoes", "PUT", configuracoes);
  },

  restaurarBackup(dadosBackup) {
    return this.requisitar("/api/restaurar", "POST", dadosBackup);
  }
};

// =============================================================================
// CONTROLE DE TEMPO DA BATALHA
// =============================================================================

class Tempo {
  constructor() {
    this.duracaoPadrao = 45;
    this.segundosRestantes = 45;
    this.intervalo = null;
  }

  definirDuracao(segundos) {
    const valor = Math.max(5, parseInt(segundos, 10) || 45);
    this.duracaoPadrao = valor;
    this.reiniciar();

    document.querySelectorAll(".botao-tempo-preset").forEach(btn => {
      const seg = parseInt(btn.getAttribute("data-segundos"), 10);
      btn.classList.toggle("ativo", seg === valor);
    });
  }

  ajustar(delta) {
    if (this.segundosRestantes >= 999) {
      this.duracaoPadrao = 45;
      this.segundosRestantes = 45;
    }
    this.segundosRestantes = Math.max(5, this.segundosRestantes + delta);
    if (this.segundosRestantes > this.duracaoPadrao) {
      this.duracaoPadrao = this.segundosRestantes;
    }
    this.atualizarVisor();
  }

  atualizarVisor() {
    const visor = document.getElementById("visorTempo");
    const barra = document.getElementById("progressoTempo");
    if (!visor) return;

    if (this.segundosRestantes >= 999) {
      visor.textContent = "∞";
      visor.classList.remove("tempo-critico");
      if (barra) barra.style.width = "100%";
      return;
    }

    visor.textContent = this.segundosRestantes;
    if (barra) {
      const percentual = Math.max(0, Math.min(100, (this.segundosRestantes / Math.max(1, this.duracaoPadrao)) * 100));
      barra.style.width = `${percentual}%`;
    }

    visor.classList.toggle("tempo-critico", this.segundosRestantes <= 10 && this.segundosRestantes > 0);
  }

  iniciarOuPausar(aoIniciarCallback, aoTickCriticoCallback, aoEncerrarCallback) {
    SintetizadorSom.iniciarAudio();
    const botaoPlay = document.getElementById("botaoIniciarPausarTempo");

    if (this.intervalo) {
      this.parar();
      if (botaoPlay) botaoPlay.innerHTML = `<i class="fa-solid fa-play"></i>`;
      return false;
    }

    if (botaoPlay) botaoPlay.innerHTML = `<i class="fa-solid fa-pause"></i>`;
    if (aoIniciarCallback) aoIniciarCallback();

    this.intervalo = setInterval(() => {
      if (this.segundosRestantes < 999) {
        this.segundosRestantes--;
        this.atualizarVisor();

        if (this.segundosRestantes <= 10 && this.segundosRestantes > 0) {
          SintetizadorSom.tocarBip(920);
          if (aoTickCriticoCallback) aoTickCriticoCallback();
        }

        if (this.segundosRestantes <= 0) {
          this.parar();
          if (botaoPlay) botaoPlay.innerHTML = `<i class="fa-solid fa-play"></i>`;
          SintetizadorSom.tocarBuzina();
          if (aoEncerrarCallback) aoEncerrarCallback();
        }
      }
    }, 1000);

    return true;
  }

  reiniciar() {
    this.parar();
    this.segundosRestantes = this.duracaoPadrao;
    this.atualizarVisor();
    const botaoPlay = document.getElementById("botaoIniciarPausarTempo");
    if (botaoPlay) botaoPlay.innerHTML = `<i class="fa-solid fa-play"></i>`;
  }

  parar() {
    if (this.intervalo) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
    const botaoPlay = document.getElementById("botaoIniciarPausarTempo");
    if (botaoPlay) botaoPlay.innerHTML = `<i class="fa-solid fa-play"></i>`;
  }
}

// =============================================================================
// CLASSE PRINCIPAL: CHAVEAMENTOPAINEL
// =============================================================================

class ChaveamentoPainel {
  constructor() {
    this.competidores = [];
    this.confrontos = [];
    this.patrocinadores = [];
    this.configuracoes = {};
    this.tempo = new Tempo();

    this.confrontoAtivoDuelo = null;
    this.finalizandoDuelo = false;
    this.temporizadorFifa = null;
    this.temporizadorFadeRodape = null;
    this.indiceFadeRodape = 0;
    this.temporizadorVinhetaTelaCheia = null;
    this.indiceVinhetaTelaCheia = 0;
    this.temporizadorPassagemBatalha = null;
    this.idAnimacaoVelocidade = null;
    this.logoTemporariaPatrocinador = "";

    this.indiceJanelaPatrocinador = 0;
    this.janelaPatrocinadorPausada = false;
    this.temporizadorJanelaPatrocinador = null;
    this.inicioCicloJanelaPat = Date.now();
    this.competidorIdFichaAtual = null;
    this.versaoEstadoLocal = null;
    this.ultimoDestaqueVisto = Date.now();
  }

  escaparHtml(texto) {
    return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  }

  async iniciar() {
    SintetizadorSom.preCarregar();
    if (window.Cenario3D) {
      window.Cenario3D.iniciar("tela3D");
    }

    await this.sincronizarDoBanco();
    this.vincularEventos();
    this.reiniciarTemporizadorFifa();
    this.iniciarRotacaoJanelaPatrocinadores();
    this.iniciarSincronizacaoTempoReal();
  }

  async sincronizarDoBanco() {
    const estado = await BancoDadosAPI.carregarEstado();
    this.aplicarEstadoRecebido(estado);
  }

  aplicarEstadoRecebido(respostaOuEstado) {
    const estado = (respostaOuEstado && respostaOuEstado.estado) ? respostaOuEstado.estado : respostaOuEstado;
    if (!estado) return;

    this.competidores = (estado.competidores || []).map(c => new Competidor(c));
    this.confrontos = (estado.confrontos || []).map(m => new Confronto(m));
    this.patrocinadores = (estado.patrocinadores || []).map(p => new Patrocinador(p));
    this.configuracoes = estado.configuracoes || {};

    const titCat = document.getElementById("tituloCategoria");
    if (titCat && this.configuracoes.titulo_categoria) {
      titCat.textContent = this.configuracoes.titulo_categoria;
    }

    this.renderizarChaveamento();
    this.renderizarRodapePatrocinadores();
    this.renderizarJanelaRotativaPatrocinadores();
    this.atualizarPatrocinadorNoPiso3D();

    const tsDestaque = Number(this.configuracoes.destaque_timestamp || 0);
    const idDestaque = this.configuracoes.destaque_competidor_id;
    if (idDestaque && tsDestaque > this.ultimoDestaqueVisto) {
      this.ultimoDestaqueVisto = tsDestaque;
      this.exibirOverlayApresentacaoCompetidor(idDestaque);
    }
  }

  obterCompetidorPorId(id) {
    if (id === null || id === undefined || id === "") return null;
    return this.competidores.find(c => Number(c.id) === Number(id)) || null;
  }

  obterConfronto(id) {
    return this.confrontos.find(m => m.id === id) || null;
  }

  // ===========================================================================
  // AVANÇO DO CHAVEAMENTO
  // ===========================================================================

  async aoClicarCompetidor(confrontoId, competidorClicadoId, opcoes = {}) {
    if (!competidorClicadoId) return;
    const confronto = this.obterConfronto(confrontoId);
    if (!confronto) return;

    if (confronto.vencedor_id !== null && Number(confronto.vencedor_id) === Number(competidorClicadoId)) {
      return;
    }

    const silenciarEfeitos = Boolean(opcoes.doDuelo);
    if (!silenciarEfeitos) {
      SintetizadorSom.tocarCliqueControle();
    }

    const competidorVencedor = this.obterCompetidorPorId(competidorClicadoId);
    const idAdversario = (Number(confronto.competidor1_id) === Number(competidorClicadoId))
    ? confronto.competidor2_id
    : confronto.competidor1_id;
    const competidorPerdedor = this.obterCompetidorPorId(idAdversario);

    if (competidorVencedor) competidorVencedor.venceu();
    if (competidorPerdedor) competidorPerdedor.perdeu();

    await this.animarAvancoPelaLinhaEGravar(confronto, competidorVencedor, competidorPerdedor, silenciarEfeitos);
  }

  async animarAvancoPelaLinhaEGravar(confronto, competidorVencedor, competidorPerdedor, silenciarEfeitos = false) {
    if (!competidorVencedor) return;

    const cardVencedor = document.querySelector(`[data-confronto="${confronto.id}"][data-competidor="${competidorVencedor.id}"]`);
    const cardPerdedor = competidorPerdedor
    ? document.querySelector(`[data-confronto="${confronto.id}"][data-competidor="${competidorPerdedor.id}"]`)
    : null;

    if (cardPerdedor) {
      cardPerdedor.classList.add("animacao-eliminado");
      if (!silenciarEfeitos) SintetizadorSom.tocarEliminacao();
    }

    let destinoId = null;
    let destinoPosicao = null;
    if (confronto.fase === "oitavas") {
      destinoId = `q${Math.floor(confronto.indice / 2)}`;
      destinoPosicao = confronto.indice % 2 === 0 ? 1 : 2;
    } else if (confronto.fase === "quartas") {
      destinoId = `s${Math.floor(confronto.indice / 2)}`;
      destinoPosicao = confronto.indice % 2 === 0 ? 1 : 2;
    } else if (confronto.fase === "semifinais") {
      destinoId = "final";
      destinoPosicao = confronto.indice === 0 ? 1 : 2;
    }

    const promessaBanco = BancoDadosAPI.registrarVencedor(confronto.id, competidorVencedor.id);

    if (confronto.fase === "final" || !destinoId) {
      if (!silenciarEfeitos) SintetizadorSom.tocarFanfarra();
      if (window.Cenario3D) window.Cenario3D.dispararConfetesVitoria();
      const estado = await promessaBanco;
      setTimeout(() => this.aplicarEstadoRecebido(estado), 600);
      return;
    }

    let seletorDestino = `[data-confronto="${destinoId}"][data-posicao="${destinoPosicao}"]`;
    if (destinoId === "final") {
      seletorDestino = destinoPosicao === 1 ? "#finalistaVermelho" : "#finalistaAzul";
    }
    const cardDestino = document.querySelector(seletorDestino);

    if (!cardVencedor || !cardDestino) {
      const estado = await promessaBanco;
      this.aplicarEstadoRecebido(estado);
      return;
    }

    if (!silenciarEfeitos) SintetizadorSom.tocarPulsoLinha();

    const rOrigem = cardVencedor.getBoundingClientRect();
    const rDestino = cardDestino.getBoundingClientRect();
    const ehVerticalFinal = (confronto.fase === "semifinais");
    const ehLadoVermelho = (confronto.lado === "vermelho");

    let inicioX, inicioY, fimX, fimY, meioX, meioY;
    if (ehVerticalFinal) {
      const caixaSemi = document.getElementById(confronto.indice === 0 ? "caixaSemiVermelho" : "caixaSemiAzul");
      const rSemi = caixaSemi ? caixaSemi.getBoundingClientRect() : rOrigem;
      inicioX = rOrigem.left + rOrigem.width / 2;
      inicioY = rSemi.top;
      fimX = rDestino.left + rDestino.width / 2;
      fimY = rDestino.bottom;
      meioY = inicioY + (fimY - inicioY) * 0.5;
    } else {
      inicioX = ehLadoVermelho ? rOrigem.right : rOrigem.left;
      inicioY = rOrigem.top + rOrigem.height / 2;
      fimX = ehLadoVermelho ? rDestino.left : rDestino.right;
      fimY = rDestino.top + rDestino.height / 2;
      meioX = inicioX + (fimX - inicioX) * 0.55;
    }

    const corClasse = ehLadoVermelho ? "vermelho" : "azul";
    const clone = document.createElement("div");
    clone.className = `clone-vencedor-viajante ${corClasse}`;
    clone.innerHTML = `
    <div class="clone-avatar">
    ${competidorVencedor.fotoperfil ? `<img src="${this.escaparHtml(competidorVencedor.fotoperfil)}" alt="${this.escaparHtml(competidorVencedor.nome)}">` : `<i class="fa-solid fa-bolt"></i>`}
    </div>
    <span>${this.escaparHtml(competidorVencedor.nome)}</span>
    `;
    document.body.appendChild(clone);
    clone.style.left = `${inicioX}px`;
    clone.style.top = `${inicioY}px`;

    const finalizarViagem = async () => {
      if (!silenciarEfeitos) SintetizadorSom.tocarImpacto();
      if (window.Cenario3D) {
        window.Cenario3D.dispararImpacto3D(ehLadoVermelho ? 0xff2e44 : 0x1e90ff);
      }
      if (clone.parentNode) clone.parentNode.removeChild(clone);

      const estado = await promessaBanco;
      this.aplicarEstadoRecebido(estado);

      const novoDestino = document.querySelector(seletorDestino);
      if (novoDestino) {
        const onda = document.createElement("div");
        onda.className = "onda-impacto-slot";
        novoDestino.appendChild(onda);
        setTimeout(() => onda.remove(), 650);
      }
    };

    if (window.gsap) {
      const tl = gsap.timeline({ onComplete: finalizarViagem });
      if (ehVerticalFinal) {
        tl.to(clone, { top: meioY, duration: 0.34, ease: "power2.inOut" })
        .to(clone, { left: fimX, duration: 0.34, ease: "power2.inOut" })
        .to(clone, { top: fimY, duration: 0.34, ease: "power2.out" });
      } else {
        tl.to(clone, { left: meioX, duration: 0.34, ease: "power2.inOut" })
        .to(clone, { top: fimY, duration: 0.36, ease: "power2.inOut" })
        .to(clone, { left: fimX, duration: 0.34, ease: "power2.out" });
      }
    } else {
      setTimeout(finalizarViagem, 800);
    }
  }

  coroarCampeao(indiceLado) {
    const confFinal = this.obterConfronto("final");
    if (!confFinal) return;
    const compId = indiceLado === 0 ? confFinal.competidor1_id : confFinal.competidor2_id;
    if (compId) this.aoClicarCompetidor("final", compId);
  }

  // ===========================================================================
  // RENDERIZAÇÃO DO CHAVEAMENTO
  // ===========================================================================

  criarHtmlSlotCompetidor(confronto, competidorId, posicaoNoConfronto) {
    const comp = this.obterCompetidorPorId(competidorId);
    const nome = comp ? this.escaparHtml(comp.nome) : "EM DISPUTA";
    const crew = comp ? this.escaparHtml(comp.crew) : "ESPERANDO";
    const avatar = (comp && comp.fotoperfil)
    ? `<img src="${this.escaparHtml(comp.fotoperfil)}" alt="${nome}">`
    : `<i class="fa-solid fa-person-running" style="font-size:0.75rem; color:${confronto.lado === 'vermelho' ? '#ff2e44' : '#00d4ff'};"></i>`;

    const ehVencedor = confronto.vencedor_id !== null && Number(confronto.vencedor_id) === Number(competidorId);
    const ehEliminado = confronto.vencedor_id !== null && competidorId !== null && Number(confronto.vencedor_id) !== Number(competidorId);

    const classeEstado = ehVencedor ? "competidor-vencedor" : (ehEliminado ? "competidor-eliminado" : "");

    return `
    <div class="cartao-competidor ${classeEstado}"
    data-confronto="${confronto.id}"
    data-posicao="${posicaoNoConfronto}"
    data-competidor="${competidorId || ''}"
    onclick="painel.aoClicarCompetidor('${confronto.id}', ${competidorId || 'null'})"
    title="${comp ? 'Clique para classificar como vencedor' : ''}">
    <div class="foto-perfil-slot">${avatar}</div>
    <div class="textos-slot">
    <span class="nome-competidor">${nome}</span>
    <span class="crew-competidor">${crew}</span>
    </div>
    ${comp ? `
      <div class="acoes-flutuantes-slot">
      <button class="botao-ficha-slot" title="Ver ficha completa" onclick="event.stopPropagation(); painel.abrirModalFicha(${comp.id})">
      <i class="fa-solid fa-info"></i>
      </button>
      ${!ehVencedor ? `
        <button class="botao-vencer-slot" title="Venceu!" onclick="event.stopPropagation(); painel.aoClicarCompetidor('${confronto.id}', ${comp.id})">
        <i class="fa-solid fa-check"></i>
        </button>
        ` : ''}
        </div>
        ` : ''}
        </div>
        `;
  }

  criarHtmlUnidadeConfronto(confrontoId) {
    const conf = this.obterConfronto(confrontoId);
    if (!conf) return "";
    return `
    <div class="unidade-confronto" id="caixa_${conf.id}">
    ${this.criarHtmlSlotCompetidor(conf, conf.competidor1_id, 1)}
    <div class="selo-versus-confronto" onclick="painel.abrirTelaDuelo('${conf.id}')" title="Abrir Duelo 1x1!">X</div>
    ${this.criarHtmlSlotCompetidor(conf, conf.competidor2_id, 2)}
    </div>
    `;
  }

  renderizarChaveamento() {
    const modelo = String(this.configuracoes.modelo_chaveamento || "16");
    const palco = document.getElementById("palcoChaveamento");
    if (palco) {
      palco.classList.remove("modelo-16", "modelo-8", "modelo-4");
      palco.classList.add(`modelo-${modelo}`);
    }
    const seletorModelo = document.getElementById("seletorModeloChaveamentoTopo");
    if (seletorModelo) {
      seletorModelo.value = modelo;
    }

    const gOitVerm = document.getElementById("grupoOitavasVermelho");
    if (gOitVerm) gOitVerm.innerHTML = ["o0", "o1", "o2", "o3"].map(id => this.criarHtmlUnidadeConfronto(id)).join("");

    const gQuaVerm = document.getElementById("grupoQuartasVermelho");
    if (gQuaVerm) gQuaVerm.innerHTML = ["q0", "q1"].map(id => this.criarHtmlUnidadeConfronto(id)).join("");

    const lSemVerm = document.getElementById("listaSemiVermelho");
    if (lSemVerm) {
      const s0 = this.obterConfronto("s0");
      if (s0) {
        lSemVerm.innerHTML = `
        ${this.criarHtmlSlotCompetidor(s0, s0.competidor1_id, 1)}
        <div class="selo-versus-confronto" onclick="painel.abrirTelaDuelo('s0')" title="Duelo Semifinal Vermelha!">X</div>
        ${this.criarHtmlSlotCompetidor(s0, s0.competidor2_id, 2)}
        `;
      }
    }

    const lSemAzul = document.getElementById("listaSemiAzul");
    if (lSemAzul) {
      const s1 = this.obterConfronto("s1");
      if (s1) {
        lSemAzul.innerHTML = `
        ${this.criarHtmlSlotCompetidor(s1, s1.competidor1_id, 1)}
        <div class="selo-versus-confronto" onclick="painel.abrirTelaDuelo('s1')" title="Duelo Semifinal Azul!">X</div>
        ${this.criarHtmlSlotCompetidor(s1, s1.competidor2_id, 2)}
        `;
      }
    }

    const gQuaAzul = document.getElementById("grupoQuartasAzul");
    if (gQuaAzul) gQuaAzul.innerHTML = ["q2", "q3"].map(id => this.criarHtmlUnidadeConfronto(id)).join("");

    const gOitAzul = document.getElementById("grupoOitavasAzul");
    if (gOitAzul) gOitAzul.innerHTML = ["o4", "o5", "o6", "o7"].map(id => this.criarHtmlUnidadeConfronto(id)).join("");

    const confFinal = this.obterConfronto("final");
    if (confFinal) {
      const fVerm = this.obterCompetidorPorId(confFinal.competidor1_id);
      const fAzul = this.obterCompetidorPorId(confFinal.competidor2_id);

      document.getElementById("nomeFinalistaVermelho").textContent = fVerm ? fVerm.nome : "FINALISTA VERMELHO";
      document.getElementById("crewFinalistaVermelho").textContent = fVerm ? fVerm.crew : "LADO VERMELHO";
      document.getElementById("fotoFinalistaVermelho").innerHTML = (fVerm && fVerm.fotoperfil)
      ? `<img src="${this.escaparHtml(fVerm.fotoperfil)}" alt="${this.escaparHtml(fVerm.nome)}">`
      : `<i class="fa-solid fa-crown" style="color:#ff2e44;"></i>`;

      document.getElementById("nomeFinalistaAzul").textContent = fAzul ? fAzul.nome : "FINALISTA AZUL";
      document.getElementById("crewFinalistaAzul").textContent = fAzul ? fAzul.crew : "LADO AZUL";
      document.getElementById("fotoFinalistaAzul").innerHTML = (fAzul && fAzul.fotoperfil)
      ? `<img src="${this.escaparHtml(fAzul.fotoperfil)}" alt="${this.escaparHtml(fAzul.nome)}">`
      : `<i class="fa-solid fa-crown" style="color:#00d4ff;"></i>`;

      const slotV = document.getElementById("finalistaVermelho");
      const slotA = document.getElementById("finalistaAzul");
      slotV.classList.remove("competidor-vencedor", "competidor-eliminado");
      slotA.classList.remove("competidor-vencedor", "competidor-eliminado");

      if (confFinal.vencedor_id !== null) {
        if (Number(confFinal.vencedor_id) === Number(confFinal.competidor1_id)) {
          slotV.classList.add("competidor-vencedor");
          slotA.classList.add("competidor-eliminado");
        } else {
          slotA.classList.add("competidor-vencedor");
          slotV.classList.add("competidor-eliminado");
        }
      }
    }

    const caixaCamp = document.getElementById("caixaCampeao");
    const campeaoId = this.configuracoes.campeao_id;
    const campeao = this.obterCompetidorPorId(campeaoId);
    if (caixaCamp) {
      if (campeao) {
        document.getElementById("nomeCampeaoFinal").textContent = campeao.nome;
        document.getElementById("crewCampeaoFinal").textContent = `${campeao.crew} • LADO ${campeao.lado.toUpperCase()}`;
        caixaCamp.classList.remove("oculto");
      } else {
        caixaCamp.classList.add("oculto");
      }
    }

    requestAnimationFrame(() => this.desenharLinhasChaveamento());
  }

  desenharLinhasChaveamento() {
    const svg = document.getElementById("camadaLinhasSvg");
    const palco = document.getElementById("palcoChaveamento");
    const grupoBase = document.getElementById("grupoLinhasBase");
    const grupoAtivo = document.getElementById("grupoLinhasAtivas");

    if (!svg || !palco || !grupoBase || !grupoAtivo) return;

    const rPalco = palco.getBoundingClientRect();
    svg.setAttribute("width", rPalco.width);
    svg.setAttribute("height", rPalco.height);
    svg.setAttribute("viewBox", `0 0 ${rPalco.width} ${rPalco.height}`);

    grupoBase.innerHTML = "";
    grupoAtivo.innerHTML = "";

    const medir = (seletor) => {
      const el = document.querySelector(seletor);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - rPalco.left + r.width / 2,
        y: r.top - rPalco.top + r.height / 2,
        esquerda: r.left - rPalco.left,
        direita: r.right - rPalco.left,
        topo: r.top - rPalco.top,
        base: r.bottom - rPalco.top
      };
    };

    const conectarHorizontal = (confrontoId, destinoId, destinoPos, cor) => {
      const conf = this.obterConfronto(confrontoId);
      if (!conf) return;
      const p1 = medir(`[data-confronto="${confrontoId}"][data-posicao="1"]`);
      const p2 = medir(`[data-confronto="${confrontoId}"][data-posicao="2"]`);
      const dest = medir(`[data-confronto="${destinoId}"][data-posicao="${destinoPos}"]`);
      if (!p1 || !p2 || !dest) return;

      const ehVermelho = cor === "vermelho";
      const sX1 = ehVermelho ? p1.direita : p1.esquerda;
      const sX2 = ehVermelho ? p2.direita : p2.esquerda;
      const tX = ehVermelho ? dest.esquerda : dest.direita;
      const midX = sX1 + (tX - sX1) * 0.55;

      const caminho1 = `M ${sX1} ${p1.y} H ${midX} V ${dest.y} H ${tX}`;
      const caminho2 = `M ${sX2} ${p2.y} H ${midX} V ${dest.y} H ${tX}`;

      const clsBase = ehVermelho ? "linha-base-vermelha" : "linha-base-azul";
      const clsAtiva = ehVermelho ? "linha-ativa-vermelha" : "linha-ativa-azul";
      const clsPulso = ehVermelho ? "pulso-energia-vermelho" : "pulso-energia-azul";

      grupoBase.innerHTML += `<path d="${caminho1}" class="${clsBase}" /><path d="${caminho2}" class="${clsBase}" />`;

      if (conf.vencedor_id !== null && Number(conf.vencedor_id) === Number(conf.competidor1_id)) {
        grupoAtivo.innerHTML += `<path d="${caminho1}" class="${clsAtiva}" /><path d="${caminho1}" class="${clsPulso}" />`;
      } else if (conf.vencedor_id !== null && Number(conf.vencedor_id) === Number(conf.competidor2_id)) {
        grupoAtivo.innerHTML += `<path d="${caminho2}" class="${clsAtiva}" /><path d="${caminho2}" class="${clsPulso}" />`;
      }
    };

    const modelo = String(this.configuracoes.modelo_chaveamento || "16");

    if (modelo === "16") {
      conectarHorizontal("o0", "q0", 1, "vermelho");
      conectarHorizontal("o1", "q0", 2, "vermelho");
      conectarHorizontal("o2", "q1", 1, "vermelho");
      conectarHorizontal("o3", "q1", 2, "vermelho");
    }
    if (modelo === "16" || modelo === "8") {
      conectarHorizontal("q0", "s0", 1, "vermelho");
      conectarHorizontal("q1", "s0", 2, "vermelho");
    }

    if (modelo === "16") {
      conectarHorizontal("o4", "q2", 1, "azul");
      conectarHorizontal("o5", "q2", 2, "azul");
      conectarHorizontal("o6", "q3", 1, "azul");
      conectarHorizontal("o7", "q3", 2, "azul");
    }
    if (modelo === "16" || modelo === "8") {
      conectarHorizontal("q2", "s1", 1, "azul");
      conectarHorizontal("q3", "s1", 2, "azul");
    }

    const conectarSemiFinal = (caixaSel, finalSel, confrontoId, cor) => {
      const conf = this.obterConfronto(confrontoId);
      const caixa = medir(caixaSel);
      const alvo = medir(finalSel);
      if (!conf || !caixa || !alvo) return;

      const meioY = caixa.topo + (alvo.base - caixa.topo) * 0.5;
      const caminho = `M ${caixa.x} ${caixa.topo} V ${meioY} H ${alvo.x} V ${alvo.base}`;
      const ehVermelho = cor === "vermelho";

      grupoBase.innerHTML += `<path d="${caminho}" class="${ehVermelho ? 'linha-base-vermelha' : 'linha-base-azul'}" />`;
      if (conf.vencedor_id !== null) {
        grupoAtivo.innerHTML += `
        <path d="${caminho}" class="${ehVermelho ? 'linha-ativa-vermelha' : 'linha-ativa-azul'}" />
        <path d="${caminho}" class="${ehVermelho ? 'pulso-energia-vermelho' : 'pulso-energia-azul'}" />
        `;
      }
    };

    conectarSemiFinal("#caixaSemiVermelho", "#finalistaVermelho", "s0", "vermelho");
    conectarSemiFinal("#caixaSemiAzul", "#finalistaAzul", "s1", "azul");
  }

  // ===========================================================================
  // TELA DE DUELO 1X1 RESPEITANDO A COR DA FASE
  // ===========================================================================

  aplicarTemaDuelo(ladoConfronto) {
    const tela = document.getElementById("telaDuelo");
    const l1 = document.getElementById("ladoLutador1");
    const l2 = document.getElementById("ladoLutador2");
    const aura1 = document.getElementById("auraHeroi1");
    const aura2 = document.getElementById("auraHeroi2");
    const est1 = document.getElementById("estiloHeroi1");
    const est2 = document.getElementById("estiloHeroi2");
    const btn1 = document.getElementById("botaoVence1");
    const btn2 = document.getElementById("botaoVence2");
    const etq1 = document.getElementById("etiquetaCanto1");
    const etq2 = document.getElementById("etiquetaCanto2");
    if (!tela || !l1 || !l2) return { cor1: "vermelho", cor2: "azul" };

    tela.classList.remove("duelo-vermelho", "duelo-azul", "duelo-final");

    const aplicarCorNoLado = (ladoEl, auraEl, estEl, btnEl, cor) => {
      const ehVerm = cor === "vermelho";
      ladoEl.classList.toggle("canto-vermelho", ehVerm);
      ladoEl.classList.toggle("canto-azul", !ehVerm);
      if (auraEl) {
        auraEl.classList.toggle("aura-vermelha", ehVerm);
        auraEl.classList.toggle("aura-azul", !ehVerm);
      }
      if (estEl) {
        estEl.classList.toggle("tag-estilo-vermelho", ehVerm);
        estEl.classList.toggle("tag-estilo-azul", !ehVerm);
      }
      if (btnEl) {
        btnEl.classList.toggle("botao-vence-vermelho", ehVerm);
        btnEl.classList.toggle("botao-vence-azul", !ehVerm);
      }
    };

    if (ladoConfronto === "vermelho") {
      tela.classList.add("duelo-vermelho");
      aplicarCorNoLado(l1, aura1, est1, btn1, "vermelho");
      aplicarCorNoLado(l2, aura2, est2, btn2, "vermelho");
      if (etq1) etq1.innerHTML = `<i class="fa-solid fa-bolt"></i> CHAVE VERMELHA • LUTADOR 1`;
      if (etq2) etq2.innerHTML = `<i class="fa-solid fa-bolt"></i> CHAVE VERMELHA • LUTADOR 2`;
      return { cor1: "vermelho", cor2: "vermelho" };
    }

    if (ladoConfronto === "azul") {
      tela.classList.add("duelo-azul");
      aplicarCorNoLado(l1, aura1, est1, btn1, "azul");
      aplicarCorNoLado(l2, aura2, est2, btn2, "azul");
      if (etq1) etq1.innerHTML = `<i class="fa-solid fa-bolt"></i> CHAVE AZUL • LUTADOR 1`;
      if (etq2) etq2.innerHTML = `<i class="fa-solid fa-bolt"></i> CHAVE AZUL • LUTADOR 2`;
      return { cor1: "azul", cor2: "azul" };
    }

    tela.classList.add("duelo-final");
    aplicarCorNoLado(l1, aura1, est1, btn1, "vermelho");
    aplicarCorNoLado(l2, aura2, est2, btn2, "azul");
    if (etq1) etq1.innerHTML = `<i class="fa-solid fa-crown"></i> FINALISTA • CANTO VERMELHO`;
    if (etq2) etq2.innerHTML = `<i class="fa-solid fa-crown"></i> FINALISTA • CANTO AZUL`;
    return { cor1: "vermelho", cor2: "azul" };
  }

  abrirTelaDuelo(confrontoId) {
    const conf = this.obterConfronto(confrontoId);
    if (!conf) return;

    SintetizadorSom.tocarWhoosh();
    if (window.Cenario3D) window.Cenario3D.mudarParaModoDuelo();

    this.confrontoAtivoDuelo = conf;
    this.finalizandoDuelo = false;

    const p1 = this.obterCompetidorPorId(conf.competidor1_id);
    const p2 = this.obterCompetidorPorId(conf.competidor2_id);
    const cores = this.aplicarTemaDuelo(conf.lado);

    const titulos = {
      oitavas: `OITAVAS • CHAVE ${conf.lado.toUpperCase()} • CONFRONTO ${(conf.indice % 4) + 1}`,
      quartas: `QUARTAS • CHAVE ${conf.lado.toUpperCase()} • CONFRONTO ${(conf.indice % 2) + 1}`,
      semifinais: `SEMIFINAL ${conf.lado.toUpperCase()}`,
      final: `GRANDE FINAL • VERMELHO VS AZUL`
    };
    document.getElementById("tituloFaseDuelo").textContent = titulos[conf.fase] || "BATALHA 1X1";

    document.getElementById("fotoHeroi1").src = (p1 && p1.fotoperfil) ? p1.fotoperfil : this.gerarSilhuetaPadrao(cores.cor1);
    document.getElementById("nomeHeroi1").textContent = p1 ? p1.nome : "COMPETIDOR 1";
    document.getElementById("crewHeroi1").textContent = p1 ? p1.crew : `LADO ${cores.cor1.toUpperCase()}`;
    document.getElementById("estiloHeroi1").textContent = p1 ? p1.estilo : "ALL STYLE";
    document.getElementById("bioHeroi1").textContent = p1 ? (p1.biografia || "Sem descrição cadastrada.") : "";

    document.getElementById("fotoHeroi2").src = (p2 && p2.fotoperfil) ? p2.fotoperfil : this.gerarSilhuetaPadrao(cores.cor2);
    document.getElementById("nomeHeroi2").textContent = p2 ? p2.nome : "COMPETIDOR 2";
    document.getElementById("crewHeroi2").textContent = p2 ? p2.crew : `LADO ${cores.cor2.toUpperCase()}`;
    document.getElementById("estiloHeroi2").textContent = p2 ? p2.estilo : "ALL STYLE";
    document.getElementById("bioHeroi2").textContent = p2 ? (p2.biografia || "Sem descrição cadastrada.") : "";

    this.tempo.reiniciar();
    this.pararTremorFotos();

    document.getElementById("palcoDuelo")?.classList.remove("modo-fotos-perto");
    const btnPerto = document.getElementById("botaoVerFotosPerto");
    if (btnPerto) btnPerto.classList.remove("ativo", "ferramenta-ativa");

    const avisoTempo = document.getElementById("avisoTempoEsgotadoDuelo");
    if (avisoTempo) {
      const textoLado = conf.lado === "final" ? "GRANDE FINAL • VERMELHO VS AZUL" : `BATALHA CHAVE ${conf.lado.toUpperCase()}`;
      avisoTempo.innerHTML = `<i class="fa-solid fa-fire"></i> ${textoLado}`;
      avisoTempo.classList.remove("tempo-esgotado");
    }

    document.getElementById("telaDuelo").classList.remove("oculto");
    this.iniciarLinhasVelocidade(conf.lado);

    if (this.configuracoes.modo_fifa === "inicio_luta") {
      setTimeout(() => this.dispararTarjaFifaAleatoria(false), 600);
    }
  }

  fecharTelaDuelo() {
    document.getElementById("telaDuelo").classList.add("oculto");
    document.getElementById("splashVitoriaDuelo").classList.add("oculto");
    document.getElementById("palcoDuelo")?.classList.remove("modo-fotos-perto");
    const btnPerto = document.getElementById("botaoVerFotosPerto");
    if (btnPerto) btnPerto.classList.remove("ativo", "ferramenta-ativa");

    this.tempo.parar();
    this.pararTremorFotos();
    this.pararLinhasVelocidade();
    this.confrontoAtivoDuelo = null;
    this.finalizandoDuelo = false;

    if (window.Cenario3D) window.Cenario3D.mudarParaModoChaveamento();
  }

  alternarFotosDePerto() {
    SintetizadorSom.tocarCliqueControle();
    const palcoDuelo = document.getElementById("palcoDuelo");
    const btnPerto = document.getElementById("botaoVerFotosPerto");
    if (!palcoDuelo) return;

    const ativo = palcoDuelo.classList.toggle("modo-fotos-perto");
    if (btnPerto) {
      btnPerto.classList.toggle("ativo", ativo);
      btnPerto.classList.toggle("ferramenta-ativa", ativo);
    }
    this.mostrarAvisoFlutuante(ativo ? "FOTOS DE PERTO ATIVADO (Z para voltar)" : "VISÃO NORMAL DE DUELO");
  }

  dispararChoqueFotos() {
    const mold1 = document.getElementById("molduraFoto1");
    const mold2 = document.getElementById("molduraFoto2");
    const centro = document.getElementById("centroVsDuelo");
    const onda = document.getElementById("ondaChoqueVs");
    const tela = document.getElementById("telaDuelo");
    if (!mold1 || !mold2) return;

    const ladoDuelo = this.confrontoAtivoDuelo ? this.confrontoAtivoDuelo.lado : "final";
    const corImpacto = ladoDuelo === "vermelho" ? 0xff2e44 : (ladoDuelo === "azul" ? 0x00d4ff : 0xffffff);

    if (window.gsap) {
      gsap.killTweensOf([mold1, mold2]);
      gsap.set([mold1, mold2], { x: 0, rotation: 0, scale: 1 });
    }
    this.pararTremorFotos();
    SintetizadorSom.tocarWhoosh();

    if (window.gsap && centro) {
      const r1 = mold1.getBoundingClientRect();
      const r2 = mold2.getBoundingClientRect();
      const rC = centro.getBoundingClientRect();
      const cx = rC.left + rC.width / 2;

      const dist1 = Math.max(80, cx - (r1.left + r1.width * 0.62));
      const dist2 = Math.max(80, (r2.left + r2.width * 0.38) - cx);

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set([mold1, mold2], { clearProps: "transform" });
          this.iniciarTremorFotos(false);
        }
      });

      tl.to(mold1, { x: -28, rotation: -4, duration: 0.2, ease: "power2.in" }, 0)
      .to(mold2, { x: 28, rotation: 4, duration: 0.2, ease: "power2.in" }, 0)
      .to(mold1, { x: dist1, rotation: 8, scale: 1.14, duration: 0.2, ease: "power4.in" }, 0.2)
      .to(mold2, { x: -dist2, rotation: -8, scale: 1.14, duration: 0.2, ease: "power4.in" }, 0.2)
      .call(() => {
        SintetizadorSom.tocarChoque();
        if (window.Cenario3D) window.Cenario3D.dispararImpacto3D(corImpacto);
        if (tela) {
          tela.classList.add("efeito-tremor-tela");
          setTimeout(() => tela.classList.remove("efeito-tremor-tela"), 450);
        }
        if (onda) {
          onda.classList.remove("ativa");
          void onda.offsetWidth;
          onda.classList.add("ativa");
        }
        this.gerarFaiscasChoque(32, ladoDuelo);
      }, null, 0.4)
      .to([mold1, mold2], { x: 0, rotation: 0, scale: 1, duration: 0.55, ease: "elastic.out(1, 0.6)" }, 0.48);
    }
  }

  iniciarTremorFotos(intenso = false) {
    const m1 = document.getElementById("molduraFoto1");
    const m2 = document.getElementById("molduraFoto2");
    const classe = intenso ? "tremor-combate-intenso" : "tremor-combate-leve";
    [m1, m2].forEach(m => {
      if (!m) return;
      m.classList.remove("tremor-combate-leve", "tremor-combate-intenso");
      m.classList.add(classe);
    });
  }

  pararTremorFotos() {
    const m1 = document.getElementById("molduraFoto1");
    const m2 = document.getElementById("molduraFoto2");
    [m1, m2].forEach(m => {
      if (m) m.classList.remove("tremor-combate-leve", "tremor-combate-intenso");
    });
  }

  gerarFaiscasChoque(qtd = 28, lado = "final") {
    const container = document.getElementById("containerFaiscasChoque");
    if (!container) return;
    container.innerHTML = "";
    const corBrilho = lado === "vermelho" ? "#ff2e44" : (lado === "azul" ? "#00d4ff" : "#ffd700");

    for (let i = 0; i < qtd; i++) {
      const f = document.createElement("div");
      f.className = "particula-faisca";
      const ang = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 210;
      f.style.setProperty("--tx", `${Math.cos(ang) * dist}px`);
      f.style.setProperty("--ty", `${Math.sin(ang) * dist}px`);
      f.style.setProperty("--rot", `${Math.random() * 360}deg`);
      f.style.boxShadow = `0 0 12px ${corBrilho}, 0 0 25px ${corBrilho}`;
      container.appendChild(f);
    }
    setTimeout(() => { container.innerHTML = ""; }, 800);
  }

  async declararVencedorDuelo(indiceLado) {
    if (!this.confrontoAtivoDuelo || this.finalizandoDuelo) return;
    const conf = this.confrontoAtivoDuelo;
    const vencedorId = indiceLado === 0 ? conf.competidor1_id : conf.competidor2_id;
    const vencedor = this.obterCompetidorPorId(vencedorId);
    if (!vencedor) return;

    this.finalizandoDuelo = true;
    this.tempo.parar();
    this.pararTremorFotos();

    SintetizadorSom.tocarFanfarra();
    if (window.Cenario3D) window.Cenario3D.dispararConfetesVitoria();

    document.getElementById("tituloVencedorSplash").textContent = `${vencedor.nome} VENCEU!`;
    document.getElementById("splashVitoriaDuelo").classList.remove("oculto");

    await this.aoClicarCompetidor(conf.id, vencedor.id, { doDuelo: true });
    setTimeout(() => {
      this.fecharTelaDuelo();
      if (conf.fase !== "final") {
        this.exibirPassagemEntreBatalhas("PASSAGEM ENTRE BATALHAS • APOIO OFICIAL", false);
      }
    }, 1600);
  }

  abrirFichaDoDuelo(indiceLado) {
    if (!this.confrontoAtivoDuelo) return;
    const compId = indiceLado === 0 ? this.confrontoAtivoDuelo.competidor1_id : this.confrontoAtivoDuelo.competidor2_id;
    if (compId) this.abrirModalFicha(compId);
  }

  gerarSilhuetaPadrao(lado) {
    const cor = lado === "vermelho" ? "#ff2e44" : "#00d4ff";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" width="400" height="560">
    <rect width="400" height="560" fill="#090a12" rx="16" stroke="${cor}" stroke-width="3"/>
    <circle cx="200" cy="150" r="46" fill="${cor}"/>
    <path d="M140 215 L260 215 L295 360 L240 400 L200 310 L160 400 L105 360 Z" fill="${cor}"/>
    <text x="200" y="510" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff" text-anchor="middle">ALL STREET ROCK</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  iniciarLinhasVelocidade(lado = "final") {
    this.pararLinhasVelocidade();
    const canvas = document.getElementById("canvasLinhasVelocidade");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const escolherCor = () => {
      if (lado === "vermelho") return Math.random() < 0.7 ? "rgba(255,46,68,0.32)" : "rgba(255,140,80,0.22)";
      if (lado === "azul") return Math.random() < 0.7 ? "rgba(0,212,255,0.32)" : "rgba(30,144,255,0.22)";
      return Math.random() < 0.5 ? "rgba(255,46,68,0.28)" : "rgba(0,212,255,0.28)";
    };

    const linhas = Array.from({ length: 40 }, () => ({
      angulo: Math.random() * Math.PI * 2,
                                                     comp: 160 + Math.random() * 280,
                                                     vel: 18 + Math.random() * 24,
                                                     dist: Math.random() * 800,
                                                     cor: escolherCor()
    }));

    const desenhar = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      linhas.forEach(l => {
        l.dist -= l.vel;
        if (l.dist < 100) l.dist = Math.max(canvas.width, canvas.height) * 0.75;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(l.angulo) * l.dist, cy + Math.sin(l.angulo) * l.dist);
        ctx.lineTo(cx + Math.cos(l.angulo) * (l.dist + l.comp), cy + Math.sin(l.angulo) * (l.dist + l.comp));
        ctx.strokeStyle = l.cor;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });
      this.idAnimacaoVelocidade = requestAnimationFrame(desenhar);
    };
    desenhar();
  }

  pararLinhasVelocidade() {
    if (this.idAnimacaoVelocidade) {
      cancelAnimationFrame(this.idAnimacaoVelocidade);
      this.idAnimacaoVelocidade = null;
    }
  }

  // ===========================================================================
  // MODAL CRUD DE COMPETIDORES, UPLOAD E EXIBIÇÃO NA HORA
  // ===========================================================================

  abrirModalCadastroCompetidores() {
    this.renderizarEditorCompetidores();
    document.getElementById("modalCadastroCompetidores").classList.remove("oculto");
  }

  fecharModalCadastroCompetidores() {
    document.getElementById("modalCadastroCompetidores").classList.add("oculto");
  }

  posEstaAtivaNoModelo(pos, modelo) {
    if (modelo === "4") return (pos >= 0 && pos <= 1) || (pos >= 8 && pos <= 9);
    if (modelo === "8") return (pos >= 0 && pos <= 3) || (pos >= 8 && pos <= 11);
    return true;
  }

  renderizarEditorCompetidores() {
    const grade = document.getElementById("gradeEditorCompetidores");
    if (!grade) return;
    grade.innerHTML = "";
    const modelo = String(this.configuracoes.modelo_chaveamento || "16");

    this.competidores.forEach((comp, idx) => {
      const classeLado = comp.lado === "vermelho" ? "lado-vermelho" : "lado-azul";
      const ativa = this.posEstaAtivaNoModelo(comp.posicao ?? idx, modelo);
      const previa = comp.fotoperfil
      ? `<img src="${this.escaparHtml(comp.fotoperfil)}" alt="${this.escaparHtml(comp.nome)}">`
      : `<i class="fa-solid fa-user-ninja" style="color:#fff;"></i>`;

      grade.innerHTML += `
      <div class="cartao-edicao-competidor ${classeLado} ${ativa ? "" : "vaga-fora-modelo"}">
      <div class="topo-edicao-competidor">
      <div class="previa-foto-edicao" id="previaFoto_${comp.id}">${previa}</div>
      <div>
      <span class="etiqueta-posicao ${comp.lado}">#${idx + 1} • LADO ${comp.lado.toUpperCase()}</span>
      ${!ativa ? `<span class="selo-fora-modelo">Fora do modelo ${modelo}</span>` : ""}
      <div class="acoes-foto-edicao">
      <label class="botao-foto-edicao">
      <i class="fa-solid fa-camera"></i> Upload Foto
      <input type="file" accept="image/*" class="oculto" onchange="painel.uploadFotoCompetidor(event, ${comp.id})">
      </label>
      <button type="button" class="botao-foto-edicao botao-destaque-foto" onclick="painel.mostrarCompetidorNaHora(${comp.id})" title="Mostrar foto no telão agora">
      <i class="fa-solid fa-tv"></i> Mostrar Agora
      </button>
      </div>
      </div>
      </div>
      <input type="text" id="campoNome_${comp.id}" value="${this.escaparHtml(comp.nome)}" placeholder="Nome Artístico">
      <input type="text" id="campoCrew_${comp.id}" value="${this.escaparHtml(comp.crew)}" placeholder="Crew / Cidade">
      <input type="text" id="campoEstilo_${comp.id}" value="${this.escaparHtml(comp.estilo)}" placeholder="Estilo de Dança">
      <textarea id="campoBio_${comp.id}" placeholder="Breve descrição do competidor...">${this.escaparHtml(comp.biografia)}</textarea>
      </div>
      `;
    });
  }

  async uploadFotoCompetidor(evento, compId) {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    const base64 = await this.lerArquivoBase64(arquivo);
    const resp = await BancoDadosAPI.enviarUploadImagem("competidor", compId, arquivo.name, base64);
    if (resp && resp.sucesso) {
      this.aplicarEstadoRecebido(resp.estado);
      this.renderizarEditorCompetidores();
      SintetizadorSom.tocarPulsoLinha();

      if (document.getElementById("marcarMostrarAoEnviarFoto")?.checked) {
        await this.mostrarCompetidorNaHora(compId);
      }
    }
  }

  async uploadFotoNoDuelo(evento, indiceLado) {
    if (!this.confrontoAtivoDuelo) return;
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    const compId = indiceLado === 0 ? this.confrontoAtivoDuelo.competidor1_id : this.confrontoAtivoDuelo.competidor2_id;
    if (!compId) return;

    const base64 = await this.lerArquivoBase64(arquivo);
    const resp = await BancoDadosAPI.enviarUploadImagem("competidor", compId, arquivo.name, base64);
    if (resp && resp.sucesso) {
      this.aplicarEstadoRecebido(resp.estado);
      const compAtualizado = this.obterCompetidorPorId(compId);
      const imgEl = document.getElementById(indiceLado === 0 ? "fotoHeroi1" : "fotoHeroi2");
      if (imgEl && compAtualizado && compAtualizado.fotoperfil) {
        imgEl.src = compAtualizado.fotoperfil;
      }
      SintetizadorSom.tocarPulsoLinha();
      this.mostrarAvisoFlutuante("FOTO SALVA NO BANCO E ATUALIZADA NA HORA!");
    }
  }

  async uploadFotoDaFicha(evento) {
    if (!this.competidorIdFichaAtual) return;
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    const base64 = await this.lerArquivoBase64(arquivo);
    const resp = await BancoDadosAPI.enviarUploadImagem("competidor", this.competidorIdFichaAtual, arquivo.name, base64);
    if (resp && resp.sucesso) {
      this.aplicarEstadoRecebido(resp.estado);
      this.abrirModalFicha(this.competidorIdFichaAtual);
      SintetizadorSom.tocarPulsoLinha();
    }
  }

  async mostrarCompetidorNaHora(compId) {
    if (!compId) return;
    this.ultimoDestaqueVisto = Date.now() + 5000;
    this.exibirOverlayApresentacaoCompetidor(compId);
    try {
      await BancoDadosAPI.destacarCompetidorNoTelao(compId);
    } catch (e) {}
  }

  exibirOverlayApresentacaoCompetidor(compId) {
    const comp = this.obterCompetidorPorId(compId);
    if (!comp) return;
    const tela = document.getElementById("telaApresentacaoCompetidor");
    const cartao = document.getElementById("cartaoApresentacaoCompetidor");
    const fotoBox = document.getElementById("apresentacaoFotoBox");
    const etq = document.getElementById("apresentacaoEtiqueta");
    const estiloEl = document.getElementById("apresentacaoEstilo");
    if (!tela || !cartao || !fotoBox) return;

    const ehVermelho = comp.lado === "vermelho";
    cartao.classList.toggle("lado-vermelho", ehVermelho);
    cartao.classList.toggle("lado-azul", !ehVermelho);
    if (etq) etq.textContent = `LADO ${comp.lado.toUpperCase()} • POSIÇÃO #${(comp.posicao ?? 0) + 1}`;
    document.getElementById("apresentacaoNome").textContent = comp.nome;
    document.getElementById("apresentacaoCrew").textContent = comp.crew || "INDEPENDENTE";
    if (estiloEl) {
      estiloEl.textContent = comp.estilo || "ALL STYLE";
      estiloEl.className = `tag-meta ${ehVermelho ? "tag-estilo-vermelho" : "tag-estilo-azul"}`;
    }
    document.getElementById("apresentacaoBio").textContent = comp.biografia || "";

    const srcFoto = comp.fotoperfil ? comp.fotoperfil : this.gerarSilhuetaPadrao(comp.lado);
    fotoBox.innerHTML = `<img src="${this.escaparHtml(srcFoto)}" alt="${this.escaparHtml(comp.nome)}">`;

    SintetizadorSom.tocarPulsoLinha();
    tela.classList.remove("oculto");
  }

  fecharApresentacaoCompetidor() {
    document.getElementById("telaApresentacaoCompetidor")?.classList.add("oculto");
  }

  iniciarSincronizacaoTempoReal() {
    setInterval(async () => {
      try {
        const editandoModal = ["modalCadastroCompetidores", "modalPatrocinadores"]
        .some(id => !document.getElementById(id)?.classList.contains("oculto"));
        if (editandoModal) return;

        const info = await BancoDadosAPI.obterVersao();
        if (this.versaoEstadoLocal === null) {
          this.versaoEstadoLocal = info.versao;
          return;
        }
        if (info.versao !== this.versaoEstadoLocal) {
          this.versaoEstadoLocal = info.versao;
          await this.sincronizarDoBanco();
        }
      } catch (e) {}
    }, 2000);
  }

  async salvarTodosCompetidoresNoBanco() {
    const listaAtualizada = this.competidores.map(comp => ({
      id: comp.id,
      nome: document.getElementById(`campoNome_${comp.id}`)?.value.trim() || comp.nome,
                                                           crew: document.getElementById(`campoCrew_${comp.id}`)?.value.trim() || comp.crew,
                                                           estilo: document.getElementById(`campoEstilo_${comp.id}`)?.value.trim() || comp.estilo,
                                                           biografia: document.getElementById(`campoBio_${comp.id}`)?.value.trim() || ""
    }));

    const resp = await BancoDadosAPI.salvarTodosCompetidores(listaAtualizada);
    this.aplicarEstadoRecebido(resp.estado);
    this.fecharModalCadastroCompetidores();
    SintetizadorSom.tocarFanfarra();
  }

  async aplicarListaEmLoteNoBanco() {
    const texto = document.getElementById("entradaListaLote").value.trim();
    if (!texto) return;
    const linhas = texto.split("\n").map(l => l.trim()).filter(Boolean);
    const resp = await BancoDadosAPI.salvarLoteCompetidores(linhas);
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarEditorCompetidores();
    SintetizadorSom.tocarPulsoLinha();
  }

  async sortearChavesNoBanco() {
    if (!confirm("Sortear os competidores entre os lados Vermelho e Azul e reiniciar confrontos?")) return;
    const resp = await BancoDadosAPI.sortearChaves();
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarEditorCompetidores();
    SintetizadorSom.tocarWhoosh();
  }

  async exportarBackupJson() {
    const dados = await BancoDadosAPI.requisitar("/api/backup", "GET");
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_all_street_rock_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async importarBackupJson(evento) {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    const texto = await arquivo.text();
    try {
      const json = JSON.parse(texto);
      const resp = await BancoDadosAPI.restaurarBackup(json);
      this.aplicarEstadoRecebido(resp.estado);
      this.renderizarEditorCompetidores();
      this.renderizarListaPatrocinadoresAdmin();
      alert("Backup restaurado no banco de dados com sucesso!");
    } catch (e) {
      alert("Arquivo JSON inválido.");
    }
  }

  async alterarModeloChaveamento(modelo) {
    SintetizadorSom.tocarCliqueControle();
    const resp = await BancoDadosAPI.alterarModeloChaveamento(modelo);
    if (resp && resp.estado) {
      this.aplicarEstadoRecebido(resp.estado);
      this.mostrarAvisoFlutuante(`CHAVEAMENTO PARA ${modelo} COMPETIDORES ATIVADO`);
    }
  }

  async reiniciarChaveamentoNoBanco() {
    SintetizadorSom.tocarCliqueControle();
    if (!confirm("Reiniciar todas as disputas mantendo os competidores cadastrados?")) return;
    const resp = await BancoDadosAPI.reiniciarConfrontos();
    this.aplicarEstadoRecebido(resp.estado);
    SintetizadorSom.tocarWhoosh();
  }

  // ===========================================================================
  // MODAL: FICHA TÉCNICA COMPLETA DO COMPETIDOR
  // ===========================================================================

  abrirModalFicha(compId) {
    const comp = this.obterCompetidorPorId(compId);
    if (!comp) return;
    this.competidorIdFichaAtual = comp.id;

    document.getElementById("fichaNome").textContent = comp.nome;
    document.getElementById("fichaCrew").textContent = comp.crew;
    document.getElementById("fichaEstilo").textContent = comp.estilo;
    document.getElementById("fichaBiografia").textContent = comp.biografia || "Sem descrição cadastrada.";
    document.getElementById("fichaPontos").textContent = comp.pontos;
    document.getElementById("fichaDerrotas").textContent = comp.derrotas;

    const elLado = document.getElementById("fichaLado");
    elLado.textContent = comp.lado.toUpperCase();
    elLado.style.color = comp.lado === "vermelho" ? "#ff2e44" : "#00d4ff";

    const avatar = document.getElementById("fichaAvatar");
    avatar.innerHTML = comp.fotoperfil
    ? `<img src="${this.escaparHtml(comp.fotoperfil)}" alt="${this.escaparHtml(comp.nome)}">`
    : `<i class="fa-solid fa-person-running" style="font-size:4rem; color:#fff;"></i>`;
    avatar.style.borderColor = comp.lado === "vermelho" ? "#ff2e44" : "#00d4ff";

    document.getElementById("modalFichaCompetidor").classList.remove("oculto");
  }

  fecharModalFicha() {
    document.getElementById("modalFichaCompetidor").classList.add("oculto");
  }

  // ===========================================================================
  // PATROCINADORES CRUD + JANELA ROTATIVA + PASSAGEM + SISTEMA FIFA
  // ===========================================================================

  abrirModalPatrocinadores() {
    this.renderizarListaPatrocinadoresAdmin();
    document.getElementById("modalPatrocinadores").classList.remove("oculto");
  }

  fecharModalPatrocinadores() {
    document.getElementById("modalPatrocinadores").classList.add("oculto");
  }

  async selecionarLogoNovoPatrocinador(evento) {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    this.logoTemporariaPatrocinador = await this.lerArquivoBase64(arquivo);
    const prev = document.getElementById("previaLogoPatrocinador");
    const img = document.getElementById("imgPreviaLogoPatrocinador");
    if (img) img.src = this.logoTemporariaPatrocinador;
    if (prev) prev.classList.remove("oculto");
  }

  async cadastrarPatrocinadorNoBanco() {
    const nome = document.getElementById("novoPatrocinadorNome").value.trim();
    if (!nome) {
      alert("Digite o nome da marca.");
      return;
    }

    const dados = {
      nome,
      slogan: document.getElementById("novoPatrocinadorSlogan").value.trim(),
      categoria: document.getElementById("novoPatrocinadorCategoria").value,
      logo: this.logoTemporariaPatrocinador || document.getElementById("novoPatrocinadorUrl").value.trim(),
      exibir_rodape: document.getElementById("marcarRodape").checked,
      exibir_fifa: document.getElementById("marcarFifa").checked,
      exibir_telacheia: document.getElementById("marcarTelaCheia").checked,
      exibir_piso3d: document.getElementById("marcarPiso3D").checked,
      exibir_entre_batalhas: document.getElementById("marcarEntreBatalhas")?.checked ?? true,
      regra_fase: document.getElementById("novoPatrocinadorFase").value
    };

    const resp = await BancoDadosAPI.criarPatrocinador(dados);
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarListaPatrocinadoresAdmin();

    document.getElementById("novoPatrocinadorNome").value = "";
    document.getElementById("novoPatrocinadorSlogan").value = "";
    document.getElementById("novoPatrocinadorUrl").value = "";
    this.logoTemporariaPatrocinador = "";
    document.getElementById("previaLogoPatrocinador").classList.add("oculto");
    SintetizadorSom.tocarPulsoLinha();
  }

  async alternarAtivoPatrocinador(id, valorAtual) {
    SintetizadorSom.tocarCliqueControle();
    const resp = await BancoDadosAPI.atualizarPatrocinador(id, { ativo: valorAtual ? 0 : 1 });
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarListaPatrocinadoresAdmin();
  }

  async alternarPiso3DPatrocinador(id, valorAtual) {
    SintetizadorSom.tocarCliqueControle();
    const resp = await BancoDadosAPI.atualizarPatrocinador(id, { exibir_piso3d: valorAtual ? 0 : 1 });
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarListaPatrocinadoresAdmin();
  }

  async alternarEntreBatalhasPatrocinador(id, valorAtual) {
    SintetizadorSom.tocarCliqueControle();
    const resp = await BancoDadosAPI.atualizarPatrocinador(id, { exibir_entre_batalhas: valorAtual ? 0 : 1 });
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarListaPatrocinadoresAdmin();
  }

  async removerPatrocinadorDoBanco(id) {
    if (!confirm("Remover este patrocinador do banco de dados?")) return;
    const resp = await BancoDadosAPI.excluirPatrocinador(id);
    this.aplicarEstadoRecebido(resp.estado);
    this.renderizarListaPatrocinadoresAdmin();
  }

  renderizarListaPatrocinadoresAdmin() {
    const lista = document.getElementById("listaPatrocinadoresAdmin");
    if (!lista) return;
    lista.innerHTML = "";

    this.patrocinadores.forEach(pat => {
      lista.innerHTML += `
      <div class="cartao-patrocinador-admin" style="opacity:${pat.ativo ? 1 : 0.5};">
      <img class="miniatura-logo-patrocinador" src="${this.escaparHtml(pat.obterLogoSegura())}" alt="${this.escaparHtml(pat.nome)}">
      <div class="info-patrocinador-admin">
      <span class="nome-patrocinador-admin">${this.escaparHtml(pat.nome)}</span>
      <span class="categoria-patrocinador-admin">${this.escaparHtml(pat.categoria)}</span>
      <div class="regras-patrocinador-admin">
      ${pat.exibir_entre_batalhas ? `<span class="selo-regra" style="background:rgba(255,215,0,0.22); color:#ffd700;">Entre Batalhas</span>` : ''}
      ${pat.exibir_rodape ? `<span class="selo-regra">Rodapé</span>` : ''}
      ${pat.exibir_fifa ? `<span class="selo-regra">FIFA</span>` : ''}
      ${pat.exibir_telacheia ? `<span class="selo-regra">Tela Cheia</span>` : ''}
      ${pat.exibir_piso3d ? `<span class="selo-regra piso3d">Piso 3D</span>` : ''}
      </div>
      </div>
      <div class="acoes-patrocinador-admin">
      <button class="botao-icone-patrocinador" title="Exibir Entre Batalhas" onclick="painel.alternarEntreBatalhasPatrocinador(${pat.id}, ${pat.exibir_entre_batalhas ? 1 : 0})"><i class="fa-solid fa-forward-step"></i></button>
      <button class="botao-icone-patrocinador" title="Piso 3D" onclick="painel.alternarPiso3DPatrocinador(${pat.id}, ${pat.exibir_piso3d ? 1 : 0})"><i class="fa-solid fa-cube"></i></button>
      <button class="botao-icone-patrocinador" title="Ativar/Desativar" onclick="painel.alternarAtivoPatrocinador(${pat.id}, ${pat.ativo ? 1 : 0})"><i class="fa-solid ${pat.ativo ? 'fa-eye' : 'fa-eye-slash'}"></i></button>
      <button class="botao-icone-patrocinador" title="Testar FIFA" onclick="painel.exibirTarjaFifa(painel.patrocinadores.find(p => p.id === ${pat.id}))"><i class="fa-solid fa-play"></i></button>
      <button class="botao-icone-patrocinador" title="Excluir" onclick="painel.removerPatrocinadorDoBanco(${pat.id})"><i class="fa-solid fa-trash"></i></button>
      </div>
      </div>
      `;
    });

    document.getElementById("selecaoModoFifa").value = this.configuracoes.modo_fifa || "auto";
    document.getElementById("entradaIntervaloFifa").value = this.configuracoes.intervalo_fifa || "45";
    document.getElementById("selecaoModoRodape").value = this.configuracoes.modo_rodape || "scroll";
  }

  async salvarConfiguracoesPatrocinio() {
    const configs = {
      modo_fifa: document.getElementById("selecaoModoFifa").value,
      intervalo_fifa: document.getElementById("entradaIntervaloFifa").value,
      modo_rodape: document.getElementById("selecaoModoRodape").value
    };
    const resp = await BancoDadosAPI.salvarConfiguracoes(configs);
    this.aplicarEstadoRecebido(resp.estado);
    this.fecharModalPatrocinadores();
    this.reiniciarTemporizadorFifa();
  }

  obterFaseAtualTorneio() {
    const f = this.obterConfronto("final");
    if (f && (f.competidor1_id || f.competidor2_id)) return "final";
    const s0 = this.obterConfronto("s0");
    const s1 = this.obterConfronto("s1");
    if ((s0 && (s0.competidor1_id || s0.competidor2_id)) || (s1 && (s1.competidor1_id || s1.competidor2_id))) {
      return "semis_final";
    }
    return "todas";
  }

  patrocinadorElegivelNaFase(pat) {
    if (!pat || !pat.ativo) return false;
    if (pat.regra_fase === "todas") return true;
    const atual = this.obterFaseAtualTorneio();
    if (pat.regra_fase === "semis_final") return atual === "semis_final" || atual === "final";
    if (pat.regra_fase === "final") return atual === "final";
    return true;
  }

  atualizarPatrocinadorNoPiso3D() {
    if (!window.Cenario3D) return;
    const patPiso = this.patrocinadores.find(p => this.patrocinadorElegivelNaFase(p) && p.exibir_piso3d);
    if (patPiso) {
      window.Cenario3D.atualizarPatrocinadorPiso(patPiso.obterLogoSegura(), patPiso.nome);
    } else {
      window.Cenario3D.atualizarPatrocinadorPiso(null, null);
    }
  }

  renderizarRodapePatrocinadores() {
    const esteira = document.getElementById("esteiraPatrocinadores");
    if (!esteira) return;
    esteira.innerHTML = "";
    esteira.classList.remove("modo-scroll", "modo-fade", "modo-static");
    if (this.temporizadorFadeRodape) clearInterval(this.temporizadorFadeRodape);

    const ativos = this.patrocinadores.filter(p => this.patrocinadorElegivelNaFase(p) && p.exibir_rodape);
    if (ativos.length === 0) return;

    const criarPilula = (p) => `
    <div class="pilula-patrocinador" onclick="painel.exibirTarjaFifa(painel.patrocinadores.find(x => x.id === ${p.id}))">
    <img src="${this.escaparHtml(p.obterLogoSegura())}" alt="${this.escaparHtml(p.nome)}">
    <div>
    <span class="pilula-cat">${this.escaparHtml(p.categoria)}</span>
    <span class="pilula-nome">${this.escaparHtml(p.nome)}</span>
    </div>
    </div>
    `;

    const modo = this.configuracoes.modo_rodape || "scroll";
    esteira.classList.add(`modo-${modo}`);

    if (modo === "scroll") {
      const html = ativos.map(criarPilula).join("");
      esteira.innerHTML = html + html;
    } else if (modo === "fade") {
      esteira.innerHTML = ativos.map(criarPilula).join("");
      const pilulas = esteira.querySelectorAll(".pilula-patrocinador");
      const proximo = () => {
        pilulas.forEach(el => el.classList.remove("ativo-fade"));
        this.indiceFadeRodape = (this.indiceFadeRodape + 1) % pilulas.length;
        pilulas[this.indiceFadeRodape]?.classList.add("ativo-fade");
      };
      pilulas[0]?.classList.add("ativo-fade");
      if (pilulas.length > 1) this.temporizadorFadeRodape = setInterval(proximo, 4000);
    } else {
      esteira.innerHTML = ativos.map(criarPilula).join("");
    }
  }

  obterPatrocinadoresJanelaCentral() {
    return this.patrocinadores.filter(p => p.ativo);
  }

  renderizarJanelaRotativaPatrocinadores(comTransicao = false) {
    const janela = document.getElementById("janelaRotativaPatrocinadores");
    if (!janela) return;
    const lista = this.obterPatrocinadoresJanelaCentral();
    if (lista.length === 0) {
      janela.classList.add("oculto");
      return;
    }
    janela.classList.remove("oculto");
    if (this.indiceJanelaPatrocinador >= lista.length) this.indiceJanelaPatrocinador = 0;

    const pat = lista[this.indiceJanelaPatrocinador];
    const corpo = document.getElementById("corpoJanelaPatrocinador");

    const preencher = () => {
      document.getElementById("rotativoPatrocinadorCategoria").textContent = pat.categoria || "PATROCÍNIO";
      document.getElementById("rotativoPatrocinadorNome").textContent = pat.nome;
      document.getElementById("rotativoPatrocinadorSlogan").textContent = pat.slogan || "All Street Rock 2026";
      document.getElementById("rotativoPatrocinadorLogo").innerHTML =
      `<img src="${this.escaparHtml(pat.obterLogoSegura())}" alt="${this.escaparHtml(pat.nome)}">`;

      const pontosEl = document.getElementById("rotativoPatrocinadorPontos");
      if (pontosEl) {
        pontosEl.innerHTML = lista.map((item, idx) =>
        `<span class="ponto-janela ${idx === this.indiceJanelaPatrocinador ? "ativo" : ""}" onclick="painel.irParaPatrocinadorJanela(${idx})" title="${this.escaparHtml(item.nome)}"></span>`
        ).join("");
      }
    };

    if (comTransicao && corpo) {
      corpo.classList.add("trocando");
      setTimeout(() => {
        preencher();
        corpo.classList.remove("trocando");
      }, 220);
    } else {
      preencher();
    }
  }

  irParaPatrocinadorJanela(indice) {
    const lista = this.obterPatrocinadoresJanelaCentral();
    if (lista.length === 0) return;
    this.indiceJanelaPatrocinador = ((indice % lista.length) + lista.length) % lista.length;
    this.inicioCicloJanelaPat = Date.now();
    this.renderizarJanelaRotativaPatrocinadores(true);
  }

  iniciarRotacaoJanelaPatrocinadores() {
    if (this.temporizadorJanelaPatrocinador) clearInterval(this.temporizadorJanelaPatrocinador);
    this.inicioCicloJanelaPat = Date.now();
    const duracaoMs = 5000;
    this.temporizadorJanelaPatrocinador = setInterval(() => {
      const lista = this.obterPatrocinadoresJanelaCentral();
      const barra = document.getElementById("rotativoPatrocinadorProgresso");
      if (this.janelaPatrocinadorPausada || lista.length <= 1) {
        if (barra && lista.length <= 1) barra.style.width = "100%";
        return;
      }
      const decorrido = Date.now() - this.inicioCicloJanelaPat;
      if (barra) barra.style.width = `${Math.min(100, (decorrido / duracaoMs) * 100)}%`;
      if (decorrido >= duracaoMs) {
        this.indiceJanelaPatrocinador = (this.indiceJanelaPatrocinador + 1) % lista.length;
        this.inicioCicloJanelaPat = Date.now();
        this.renderizarJanelaRotativaPatrocinadores(true);
      }
    }, 100);
  }

  alternarPausaJanelaPatrocinadores() {
    this.janelaPatrocinadorPausada = !this.janelaPatrocinadorPausada;
    const btn = document.getElementById("btnRotativoPausar");
    if (btn) {
      btn.innerHTML = this.janelaPatrocinadorPausada
      ? `<i class="fa-solid fa-play"></i>`
      : `<i class="fa-solid fa-pause"></i>`;
    }
    this.inicioCicloJanelaPat = Date.now();
  }

  reiniciarTemporizadorFifa() {
    if (this.temporizadorFifa) clearInterval(this.temporizadorFifa);
    // timer automático desativado — tarja só dispara manualmente (tecla P / botão)
  }

  dispararTarjaFifaAleatoria(manual = false) {
    if (!manual) {
      const abertos = ["modalCadastroCompetidores", "modalPatrocinadores", "modalFichaCompetidor", "vinhetaTelaCheia"]
      .some(id => !document.getElementById(id)?.classList.contains("oculto"));
      if (abertos) return;
    }
    const elegiveis = this.patrocinadores.filter(p => this.patrocinadorElegivelNaFase(p) && p.exibir_fifa);
    if (elegiveis.length === 0) return;
    const escolhido = elegiveis[Math.floor(Math.random() * elegiveis.length)];
    this.exibirTarjaFifa(escolhido);
  }

  exibirTarjaFifa(patrocinador) {
    if (!patrocinador) return;
    SintetizadorSom.tocarVinhetaFifa();
    const tarja = document.getElementById("tarjaFifaPatrocinador");
    document.getElementById("tarjaCategoria").textContent = patrocinador.categoria;
    document.getElementById("tarjaMarcaNome").textContent = patrocinador.nome;
    document.getElementById("tarjaMarcaSlogan").textContent = patrocinador.slogan || "ALL STREET ROCK 2026";
    document.getElementById("tarjaLogoContainer").innerHTML = `<img src="${this.escaparHtml(patrocinador.obterLogoSegura())}" alt="${this.escaparHtml(patrocinador.nome)}">`;

    tarja.classList.remove("oculto", "saida-tarja");
    setTimeout(() => {
      tarja.classList.add("saida-tarja");
      setTimeout(() => tarja.classList.add("oculto"), 500);
    }, 5500);
  }

  exibirVinhetaTelaCheia() {
    const elegiveis = this.patrocinadores.filter(p => this.patrocinadorElegivelNaFase(p) && p.exibir_telacheia);
    if (elegiveis.length === 0) return;
    const pat = elegiveis[this.indiceVinhetaTelaCheia % elegiveis.length];
    this.indiceVinhetaTelaCheia++;

    SintetizadorSom.tocarVinhetaFifa();
    document.getElementById("vinhetaCategoria").textContent = pat.categoria;
    document.getElementById("vinhetaTitulo").textContent = pat.nome;
    document.getElementById("vinhetaSlogan").textContent = pat.slogan || "PATROCÍNIO OFICIAL";
    document.getElementById("vinhetaLogoGrande").innerHTML = `<img src="${this.escaparHtml(pat.obterLogoSegura())}" alt="${this.escaparHtml(pat.nome)}">`;

    const barra = document.getElementById("barraProgressoVinheta");
    barra.style.width = "0%";
    document.getElementById("vinhetaTelaCheia").classList.remove("oculto");

    if (this.temporizadorVinhetaTelaCheia) clearInterval(this.temporizadorVinhetaTelaCheia);
    const inicio = Date.now();
    this.temporizadorVinhetaTelaCheia = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - inicio) / 7000) * 100);
      barra.style.width = `${pct}%`;
      if (pct >= 100) this.fecharVinhetaTelaCheia();
    }, 50);
  }

  fecharVinhetaTelaCheia() {
    if (this.temporizadorVinhetaTelaCheia) clearInterval(this.temporizadorVinhetaTelaCheia);
    document.getElementById("vinhetaTelaCheia").classList.add("oculto");
  }

  exibirPassagemEntreBatalhas(motivo = "PASSAGEM ENTRE BATALHAS • APOIO OFICIAL", forcarManual = false) {
    let elegiveis = this.patrocinadores.filter(p => this.patrocinadorElegivelNaFase(p) && p.exibir_entre_batalhas);
    if (elegiveis.length === 0 && forcarManual) {
      elegiveis = this.patrocinadores.filter(p => p.ativo);
    }
    if (elegiveis.length === 0) {
      if (forcarManual) this.mostrarAvisoFlutuante("NENHUM PATROCINADOR CONFIGURADO PARA ENTRE BATALHAS");
      return;
    }

    const tela = document.getElementById("telaPassagemEntreBatalhas");
    const grade = document.getElementById("gradeLogosPassagem");
    const barra = document.getElementById("progressoPassagemBatalha");
    const etiqueta = document.getElementById("etiquetaPassagemBatalha");
    if (!tela || !grade) return;

    if (etiqueta) etiqueta.textContent = motivo;

    grade.innerHTML = elegiveis.map(p => `
    <div class="cartao-patrocinador-passagem">
    <img src="${this.escaparHtml(p.obterLogoSegura())}" alt="${this.escaparHtml(p.nome)}">
    <span class="patrocinador-passagem-cat">${this.escaparHtml(p.categoria)}</span>
    <strong class="patrocinador-passagem-nome">${this.escaparHtml(p.nome)}</strong>
    <span class="patrocinador-passagem-slogan">${this.escaparHtml(p.slogan || "")}</span>
    </div>
    `).join("");

    SintetizadorSom.tocarVinhetaFifa();
    if (barra) barra.style.width = "0%";
    tela.classList.remove("oculto");

    if (this.temporizadorPassagemBatalha) clearInterval(this.temporizadorPassagemBatalha);
    const inicio = Date.now();
    this.temporizadorPassagemBatalha = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - inicio) / 5500) * 100);
      if (barra) barra.style.width = `${pct}%`;
      if (pct >= 100) this.fecharPassagemEntreBatalhas();
    }, 50);
  }

  fecharPassagemEntreBatalhas() {
    if (this.temporizadorPassagemBatalha) clearInterval(this.temporizadorPassagemBatalha);
    document.getElementById("telaPassagemEntreBatalhas")?.classList.add("oculto");
  }

  // ===========================================================================
  // FERRAMENTAS DO TELÃO & UTILITÁRIOS
  // ===========================================================================

  lerArquivoBase64(arquivo) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = e => resolve(e.target.result);
      leitor.onerror = reject;
      leitor.readAsDataURL(arquivo);
    });
  }

  alternarFormatoTelao() {
    const el = document.getElementById("painelTelao");
    const sub = document.getElementById("subtituloEvento");

    if (el.classList.contains("formato-4x4")) {
      el.classList.replace("formato-4x4", "formato-16x9");
      if (sub) sub.textContent = "LADO VERMELHO VS LADO AZUL • TELÃO 16:9 HD";
    } else if (el.classList.contains("formato-16x9")) {
      el.classList.replace("formato-16x9", "formato-4x3");
      if (sub) sub.textContent = "LADO VERMELHO VS LADO AZUL • TELÃO 4:3";
    } else {
      el.classList.replace("formato-4x3", "formato-4x4");
      if (sub) sub.textContent = "LADO VERMELHO VS LADO AZUL • TELÃO 4X4";
    }

    setTimeout(() => {
      if (window.Cenario3D) window.Cenario3D.aoRedimensionar();
      this.desenharLinhasChaveamento();
    }, 120);
    setTimeout(() => {
      if (window.Cenario3D) window.Cenario3D.aoRedimensionar();
      this.desenharLinhasChaveamento();
    }, 340);
  }

  alternarTrava3D() {
    if (!window.Cenario3D) return;
    const travado = !window.Cenario3D.telaoTravado;
    window.Cenario3D.definirTravaTelao(travado);
    document.getElementById("botaoTravar3D")?.classList.toggle("ferramenta-ativa", travado);
    this.mostrarAvisoFlutuante(travado ? "3D TRAVADO 100% PARA TELÃO" : "PARALLAX 3D LIVRE");
  }

  alternarTelaoLimpo() {
    const ativo = document.getElementById("painelTelao").classList.toggle("modo-telao-limpo");
    this.mostrarAvisoFlutuante(ativo ? "MODO TELÃO LIMPO ATIVADO (T para sair)" : "MODO NORMAL");
  }

  mostrarAvisoFlutuante(texto) {
    const div = document.createElement("div");
    div.className = "aviso-flutuante-telao";
    div.textContent = texto;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2600);
  }

  alternarSom() {
    SintetizadorSom.somAtivo = !SintetizadorSom.somAtivo;
    const btn = document.getElementById("botaoSom");
    if (btn) {
      btn.innerHTML = SintetizadorSom.somAtivo
      ? `<i class="fa-solid fa-volume-high"></i>`
      : `<i class="fa-solid fa-volume-xmark"></i>`;
    }
  }

  alternarTelaCheia() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  }

  vincularEventos() {
    document.getElementById("seletorModeloChaveamentoTopo")?.addEventListener("change", (e) => {
      this.alterarModeloChaveamento(e.target.value);
    });

    document.getElementById("botaoSom")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.alternarSom();
    });
    document.getElementById("botaoCadastroCompetidores")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.abrirModalCadastroCompetidores();
    });
    document.getElementById("botaoCadastroPatrocinadores")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.abrirModalPatrocinadores();
    });
    document.getElementById("botaoDispararVinheta")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      const temEntreBatalhas = this.patrocinadores.some(p => this.patrocinadorElegivelNaFase(p) && p.exibir_entre_batalhas);
      if (temEntreBatalhas) {
        this.exibirPassagemEntreBatalhas("PASSAGEM ENTRE BATALHAS • APOIO OFICIAL", true);
      } else {
        this.exibirVinhetaTelaCheia();
      }
    });
    document.getElementById("botaoTelaoLimpo")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.alternarTelaoLimpo();
    });
    document.getElementById("botaoTravar3D")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.alternarTrava3D();
    });
    document.getElementById("botaoReiniciarChave")?.addEventListener("click", () => this.reiniciarChaveamentoNoBanco());
    document.getElementById("botaoAlternarFormato")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.alternarFormatoTelao();
    });
    document.getElementById("botaoTelaCheia")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.alternarTelaCheia();
    });
    document.getElementById("botaoAbrirDueloFinal")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.abrirTelaDuelo("final");
    });

    document.getElementById("botaoFecharDuelo")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.fecharTelaDuelo();
    });
    document.getElementById("botaoChoqueFotos")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.dispararChoqueFotos();
    });
    document.getElementById("botaoVerFotosPerto")?.addEventListener("click", () => this.alternarFotosDePerto());
    document.getElementById("botaoReiniciarTempo")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.tempo.reiniciar();
      this.pararTremorFotos();
      const aviso = document.getElementById("avisoTempoEsgotadoDuelo");
      if (aviso) {
        const lado = this.confrontoAtivoDuelo ? this.confrontoAtivoDuelo.lado : "final";
        const textoLado = lado === "final" ? "GRANDE FINAL • VERMELHO VS AZUL" : `BATALHA CHAVE ${lado.toUpperCase()}`;
        aviso.innerHTML = `<i class="fa-solid fa-fire"></i> ${textoLado}`;
        aviso.classList.remove("tempo-esgotado");
      }
    });
    document.getElementById("botaoMenos5s")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.tempo.ajustar(-5);
    });
    document.getElementById("botaoMais5s")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      this.tempo.ajustar(5);
    });
    document.getElementById("botaoIniciarPausarTempo")?.addEventListener("click", () => {
      SintetizadorSom.tocarCliqueControle();
      const iniciou = this.tempo.iniciarOuPausar(
        () => this.dispararChoqueFotos(),
                                                 () => this.iniciarTremorFotos(true),
                                                 () => {
                                                   this.pararTremorFotos();
                                                   const aviso = document.getElementById("avisoTempoEsgotadoDuelo");
                                                   if (aviso) {
                                                     aviso.innerHTML = `<i class="fa-solid fa-hourglass-end"></i> TEMPO ESGOTADO! CLIQUE NO VENCEDOR PARA AVANÇAR`;
                                                     aviso.classList.add("tempo-esgotado");
                                                   }
                                                   this.mostrarAvisoFlutuante("TEMPO DA BATALHA ENCERRADO! DEFINA O VENCEDOR");
                                                 }
      );
      if (!iniciou) this.pararTremorFotos();
    });

      document.querySelectorAll(".botao-tempo-preset").forEach(btn => {
        btn.addEventListener("click", (e) => {
          SintetizadorSom.tocarCliqueControle();
          this.tempo.definirDuracao(e.target.getAttribute("data-segundos"));
        });
      });

      document.getElementById("entradaTempoPersonalizado")?.addEventListener("change", (e) => {
        this.tempo.definirDuracao(e.target.value);
      });

      document.getElementById("botaoFecharModalCompetidores")?.addEventListener("click", () => this.fecharModalCadastroCompetidores());
      document.getElementById("botaoSalvarCompetidores")?.addEventListener("click", () => this.salvarTodosCompetidoresNoBanco());
      document.getElementById("botaoAplicarLote")?.addEventListener("click", () => this.aplicarListaEmLoteNoBanco());
      document.getElementById("botaoSortearChaves")?.addEventListener("click", () => this.sortearChavesNoBanco());
      document.getElementById("botaoExportarBanco")?.addEventListener("click", () => this.exportarBackupJson());

      const abaFichas = document.getElementById("abaFichasIndividuais");
      const abaLote = document.getElementById("abaColagemLote");
      abaFichas?.addEventListener("click", () => {
        abaFichas.classList.add("ativo");
        abaLote.classList.remove("ativo");
        document.getElementById("visaoFichasIndividuais").classList.remove("oculto");
        document.getElementById("visaoColagemLote").classList.add("oculto");
      });
      abaLote?.addEventListener("click", () => {
        abaLote.classList.add("ativo");
        abaFichas.classList.remove("ativo");
        document.getElementById("visaoColagemLote").classList.remove("oculto");
        document.getElementById("visaoFichasIndividuais").classList.add("oculto");
      });

      document.getElementById("botaoFecharModalPatrocinadores")?.addEventListener("click", () => this.fecharModalPatrocinadores());
      document.getElementById("botaoAdicionarPatrocinador")?.addEventListener("click", () => this.cadastrarPatrocinadorNoBanco());
      document.getElementById("botaoSalvarConfigPatrocinio")?.addEventListener("click", () => this.salvarConfiguracoesPatrocinio());
      document.getElementById("botaoTestarFifa")?.addEventListener("click", () => this.dispararTarjaFifaAleatoria(true));
      document.getElementById("botaoTestarEntreBatalhas")?.addEventListener("click", () => {
        this.fecharModalPatrocinadores();
        this.exibirPassagemEntreBatalhas("PASSAGEM ENTRE BATALHAS • TESTE DO TELÃO", true);
      });
      document.getElementById("botaoFecharVinheta")?.addEventListener("click", () => this.fecharVinhetaTelaCheia());
      document.getElementById("botaoContinuarProximaBatalha")?.addEventListener("click", () => {
        SintetizadorSom.tocarCliqueControle();
        this.fecharPassagemEntreBatalhas();
      });
      document.getElementById("botaoFecharModalFicha")?.addEventListener("click", () => this.fecharModalFicha());

      document.getElementById("btnRotativoAnterior")?.addEventListener("click", () => {
        SintetizadorSom.tocarCliqueControle();
        this.irParaPatrocinadorJanela(this.indiceJanelaPatrocinador - 1);
      });
      document.getElementById("btnRotativoProximo")?.addEventListener("click", () => {
        SintetizadorSom.tocarCliqueControle();
        this.irParaPatrocinadorJanela(this.indiceJanelaPatrocinador + 1);
      });
      document.getElementById("btnRotativoPausar")?.addEventListener("click", () => {
        SintetizadorSom.tocarCliqueControle();
        this.alternarPausaJanelaPatrocinadores();
      });
      document.getElementById("corpoJanelaPatrocinador")?.addEventListener("click", () => {
        const lista = this.obterPatrocinadoresJanelaCentral();
        const pat = lista[this.indiceJanelaPatrocinador];
        if (pat) this.exibirTarjaFifa(pat);
      });
        document.getElementById("botaoMostrarFichaNoTelao")?.addEventListener("click", () => {
          if (this.competidorIdFichaAtual) {
            this.fecharModalFicha();
            this.mostrarCompetidorNaHora(this.competidorIdFichaAtual);
          }
        });
        document.getElementById("botaoFecharApresentacao")?.addEventListener("click", () => {
          this.fecharApresentacaoCompetidor();
        });

        const titCat = document.getElementById("tituloCategoria");
        titCat?.addEventListener("click", () => {
          titCat.contentEditable = "true";
          titCat.focus();
        });
        titCat?.addEventListener("blur", async () => {
          titCat.contentEditable = "false";
          await BancoDadosAPI.salvarConfiguracoes({ titulo_categoria: titCat.textContent.trim() });
        });

        window.addEventListener("resize", () => this.desenharLinhasChaveamento());
        document.addEventListener("fullscreenchange", () => {
          const emTelaCheia = Boolean(document.fullscreenElement);
          document.body.classList.toggle("tela-cheia-ativa", emTelaCheia);
          setTimeout(() => {
            if (window.Cenario3D) window.Cenario3D.aoRedimensionar();
            this.desenharLinhasChaveamento();
          }, 120);
          setTimeout(() => {
            if (window.Cenario3D) window.Cenario3D.aoRedimensionar();
            this.desenharLinhasChaveamento();
          }, 360);
        });

        window.addEventListener("keydown", (e) => {
          if (e.target.matches("input, textarea, select") || e.target.isContentEditable) return;
          if (e.key === "Escape") {
            this.fecharTelaDuelo();
            this.fecharModalCadastroCompetidores();
            this.fecharModalPatrocinadores();
            this.fecharModalFicha();
            this.fecharVinhetaTelaCheia();
            this.fecharPassagemEntreBatalhas();
            this.fecharApresentacaoCompetidor();
          } else if (e.key === " " && !document.getElementById("telaDuelo").classList.contains("oculto")) {
            e.preventDefault();
            document.getElementById("botaoIniciarPausarTempo").click();
          } else if ((e.key === "b" || e.key === "B") && !document.getElementById("telaDuelo").classList.contains("oculto")) {
            this.dispararChoqueFotos();
          } else if ((e.key === "z" || e.key === "Z") && !document.getElementById("telaDuelo").classList.contains("oculto")) {
            this.alternarFotosDePerto();
          } else if (e.key === "p" || e.key === "P") {
            this.exibirPassagemEntreBatalhas("PASSAGEM ENTRE BATALHAS • APOIO OFICIAL", true);
          } else if (e.key === "t" || e.key === "T") {
            this.alternarTelaoLimpo();
          } else if (e.key === "l" || e.key === "L") {
            this.alternarTrava3D();
          } else if (e.key === "m" || e.key === "M") {
            this.alternarSom();
          } else if (e.key === "f" || e.key === "F") {
            this.alternarTelaCheia();
          }
        });
  }
}

const painel = new ChaveamentoPainel();
window.painel = painel;

document.addEventListener("DOMContentLoaded", () => {
  painel.iniciar();
});
