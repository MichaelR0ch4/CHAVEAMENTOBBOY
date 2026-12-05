/**
 * =============================================================================
 * ALL STREET ROCK | MOTOR 3D WEBGL EM PORTUGUÊS (VERMELHO VS AZUL)
 * =============================================================================
 * Responsável pelo palco 3D realista ao fundo do telão:
 * - Piso reflexivo dividido em lado Vermelho (esquerda) e lado Azul (direita)
 * - Holofotes móveis e cones de luz volumétricos Vermelhos e Azuis
 * - Troféu 3D dourado giratório no topo central
 * - Disco holográfico de patrocinador projetado no piso 3D da arena
 * - Ondas de choque 3D e confetes dourados/vermelhos/azuis na vitória
 * - Modo travado para alinhamento 100% fixo em telões de LED
 */

const Cenario3D = {
  tela: null,
  renderizador: null,
  cena: null,
  camera: null,
  compositor: null,
  passoBloom: null,
  relogio: null,

  // Objetos da Arena 3D
  piso: null,
  discoPatrocinadorPiso: null,
  anelOndaChoque: null,
  holofotes: [],
  conesLuz: [],
  particulas: null,
  aneisNeblina: [],
  trofeu3D: null,
  grupoConfetes: null,

  // Estado da Câmera
  modo: 'chaveamento', // 'chaveamento' | 'duelo'
  telaoTravado: true,
  mouse: { x: 0, y: 0, alvoX: 0, alvoY: 0 },

  iniciar(idCanvas) {
    try {
      this.tela = document.getElementById(idCanvas);
      if (!this.tela) return;

      this.relogio = new THREE.Clock();

      // Cena com neblina escura profunda
      this.cena = new THREE.Scene();
      this.cena.fog = new THREE.FogExp2(0x05050a, 0.011);

      const largura = this.tela.clientWidth || window.innerWidth;
      const altura = this.tela.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(46, largura / Math.max(1, altura), 0.1, 1000);
      this.camera.position.set(0, 0, 48);

      this.renderizador = new THREE.WebGLRenderer({
        canvas: this.tela,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      this.renderizador.setSize(largura, altura);
      this.renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderizador.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderizador.toneMappingExposure = 1.3;

      this.configurarPosProcessamento(largura, altura);
      this.configurarIluminacao();
      this.criarPisoArena();
      this.criarDiscoPatrocinadorPiso();
      this.criarAnelOndaChoque();
      this.criarConesLuzVolumetrica();
      this.criarNeblinaChao();
      this.criarParticulasArena();
      this.criarTrofeu3D();
      this.criarSistemaConfetes();
      this.atualizarAlinhamentoCamera();

      window.addEventListener('resize', () => this.aoRedimensionar());
      window.addEventListener('mousemove', (e) => this.aoMoverMouse(e));

      this.animar();
    } catch (erro) {
      console.warn("Cenario3D iniciado em modo simplificado:", erro);
    }
  },

  configurarPosProcessamento(largura, altura) {
    try {
      if (typeof THREE.EffectComposer === 'function' && typeof THREE.UnrealBloomPass === 'function') {
        this.compositor = new THREE.EffectComposer(this.renderizador);
        const renderPass = new THREE.RenderPass(this.cena, this.camera);
        this.compositor.addPass(renderPass);

        this.passoBloom = new THREE.UnrealBloomPass(
          new THREE.Vector2(largura, altura),
                                                    1.35,
                                                    0.6,
                                                    0.2
        );
        this.compositor.addPass(this.passoBloom);
      }
    } catch (erro) {
      this.compositor = null;
    }
  },

  configurarIluminacao() {
    const luzAmbiente = new THREE.AmbientLight(0x161626, 2.0);
    this.cena.add(luzAmbiente);

    const luzPrincipal = new THREE.DirectionalLight(0xffffff, 2.2);
    luzPrincipal.position.set(0, 40, 26);
    this.cena.add(luzPrincipal);

    // 2 Holofotes Vermelhos (Esquerda) + 2 Holofotes Azuis (Direita)
    const coresHolofotes = [0xff2e44, 0x1e90ff, 0xff5533, 0x00d4ff];
    const posicoesHolofotes = [
      new THREE.Vector3(-30, 30, 14),
      new THREE.Vector3(30, 30, 14),
      new THREE.Vector3(-18, -18, 18),
      new THREE.Vector3(18, -18, 18)
    ];

    posicoesHolofotes.forEach((pos, idx) => {
      const holofote = new THREE.SpotLight(coresHolofotes[idx], 8.5, 115, Math.PI / 5.0, 0.4, 1.1);
      holofote.position.copy(pos);
      holofote.userData.posBase = pos.clone();
      holofote.target.position.set(idx % 2 === 0 ? -12 : 12, 0, 0);
      this.cena.add(holofote);
      this.cena.add(holofote.target);
      this.holofotes.push(holofote);

      const lampada = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 16, 16),
                                     new THREE.MeshBasicMaterial({ color: coresHolofotes[idx] })
      );
      lampada.position.copy(pos);
      this.cena.add(lampada);
    });
  },

  criarConesLuzVolumetrica() {
    const geoCone = new THREE.CylinderGeometry(0.4, 8.5, 45, 24, 1, true);

    this.holofotes.forEach((holofote) => {
      const matCone = new THREE.MeshBasicMaterial({
        color: holofote.color,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const cone = new THREE.Mesh(geoCone, matCone);
      cone.position.copy(holofote.position);
      cone.position.y -= 22;
      cone.rotation.x = Math.PI / 4.8;
      this.cena.add(cone);
      this.conesLuz.push(cone);
    });
  },

  criarPisoArena() {
    const geoPiso = new THREE.PlaneGeometry(220, 220, 32, 32);

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Metade esquerda Vermelha escura, metade direita Azul escura
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#2a0409');
    grad.addColorStop(0.48, '#190308');
    grad.addColorStop(0.5, '#070812');
    grad.addColorStop(0.52, '#030d24');
    grad.addColorStop(1, '#041438');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Grade de arena
    ctx.lineWidth = 3;
    const passo = 64;
    for (let x = 0; x <= 1024; x += passo) {
      ctx.strokeStyle = x < 512 ? 'rgba(255, 46, 68, 0.22)' : 'rgba(30, 144, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += passo) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Semicírculo Vermelho (Esquerda) e Semicírculo Azul (Direita) no Cypher
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#ff2e44';
    ctx.beginPath();
    ctx.arc(512, 512, 360, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = '#00d4ff';
    ctx.beginPath();
    ctx.arc(512, 512, 360, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    const texturaPiso = new THREE.CanvasTexture(canvas);
    const matPiso = new THREE.MeshStandardMaterial({
      map: texturaPiso,
      roughness: 0.18,
      metalness: 0.85
    });

    this.piso = new THREE.Mesh(geoPiso, matPiso);
    this.piso.position.set(0, -18, -12);
    this.piso.rotation.x = -Math.PI / 2.3;
    this.cena.add(this.piso);
  },

  criarDiscoPatrocinadorPiso() {
    try {
      const geo = new THREE.CircleGeometry(11, 64);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.discoPatrocinadorPiso = new THREE.Mesh(geo, mat);
      this.discoPatrocinadorPiso.position.set(0, -17.4, -12);
      this.discoPatrocinadorPiso.rotation.x = -Math.PI / 2.3;
      this.discoPatrocinadorPiso.visible = false;
      this.cena.add(this.discoPatrocinadorPiso);
    } catch (e) {}
  },

  atualizarPatrocinadorPiso(urlLogo, nomeMarca) {
    try {
      if (!this.discoPatrocinadorPiso) return;
      if (!urlLogo && !nomeMarca) {
        this.discoPatrocinadorPiso.visible = false;
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      const desenharAneis = () => {
        ctx.beginPath();
        ctx.arc(256, 256, 238, Math.PI * 0.5, Math.PI * 1.5);
        ctx.strokeStyle = 'rgba(255, 46, 68, 0.85)';
        ctx.lineWidth = 10;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(256, 256, 238, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.85)';
        ctx.lineWidth = 10;
        ctx.stroke();
      };

      const aplicarTextura = () => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true;
        if (this.discoPatrocinadorPiso.material.map) {
          this.discoPatrocinadorPiso.material.map.dispose();
        }
        this.discoPatrocinadorPiso.material.map = tex;
        this.discoPatrocinadorPiso.material.needsUpdate = true;
        this.discoPatrocinadorPiso.visible = true;
      };

      if (urlLogo) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.clearRect(0, 0, 512, 512);
          desenharAneis();
          const maxW = 320;
          const maxH = 220;
          const razao = Math.min(maxW / (img.width || 240), maxH / (img.height || 80));
          const w = (img.width || 240) * razao;
          const h = (img.height || 80) * razao;
          ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
          aplicarTextura();
        };
        img.onerror = () => {
          ctx.clearRect(0, 0, 512, 512);
          desenharAneis();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 40px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText((nomeMarca || '').toUpperCase(), 256, 268);
          aplicarTextura();
        };
        img.src = urlLogo;
      } else {
        ctx.clearRect(0, 0, 512, 512);
        desenharAneis();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((nomeMarca || '').toUpperCase(), 256, 268);
        aplicarTextura();
      }
    } catch (e) {}
  },

  criarAnelOndaChoque() {
    try {
      const geo = new THREE.RingGeometry(1.5, 2.8, 64);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.anelOndaChoque = new THREE.Mesh(geo, mat);
      this.anelOndaChoque.position.set(0, -14, -6);
      this.anelOndaChoque.rotation.x = -Math.PI / 2.3;
      this.cena.add(this.anelOndaChoque);
    } catch (e) {}
  },

  dispararImpacto3D(corHex = 0xffffff) {
    try {
      if (this.anelOndaChoque && window.gsap) {
        gsap.killTweensOf(this.anelOndaChoque.scale);
        gsap.killTweensOf(this.anelOndaChoque.material);
        this.anelOndaChoque.material.color.setHex(corHex);
        this.anelOndaChoque.scale.set(1, 1, 1);
        this.anelOndaChoque.material.opacity = 0.95;
        gsap.to(this.anelOndaChoque.scale, { x: 18, y: 18, z: 1, duration: 0.75, ease: 'power2.out' });
        gsap.to(this.anelOndaChoque.material, { opacity: 0, duration: 0.75, ease: 'power2.out' });
      }
      if (this.passoBloom && window.gsap) {
        gsap.to(this.passoBloom, { strength: 2.5, duration: 0.15, yoyo: true, repeat: 1 });
      }
    } catch (e) {}
  },

  criarNeblinaChao() {
    const canvasNeb = document.createElement('canvas');
    canvasNeb.width = 128;
    canvasNeb.height = 128;
    const ctx = canvasNeb.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(canvasNeb);
    const geo = new THREE.PlaneGeometry(24, 24);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 14; i++) {
      const malha = new THREE.Mesh(geo, mat);
      const angulo = (i / 14) * Math.PI * 2;
      const dist = 16 + Math.random() * 20;
      malha.position.set(Math.cos(angulo) * dist, -16.5, Math.sin(angulo) * dist * 0.5 - 5);
      malha.rotation.x = -Math.PI / 2;
      malha.userData = { velRot: (Math.random() - 0.5) * 0.005 };
      this.cena.add(malha);
      this.aneisNeblina.push(malha);
    }
  },

  criarParticulasArena() {
    const total = 1400;
    const geo = new THREE.BufferGeometry();
    const posicoes = new Float32Array(total * 3);
    const cores = new Float32Array(total * 3);

    const corVermelha = new THREE.Color(0xff2e44);
    const corAzul = new THREE.Color(0x1e90ff);
    const corOuro = new THREE.Color(0xffd700);

    for (let i = 0; i < total; i++) {
      const px = (Math.random() - 0.5) * 100;
      posicoes[i * 3 + 0] = px;
      posicoes[i * 3 + 1] = (Math.random() - 0.5) * 75;
      posicoes[i * 3 + 2] = (Math.random() - 0.5) * 65;

      // Esquerda vermelha, direita azul, algumas partículas douradas
      let cor = px < 0 ? corVermelha : corAzul;
      if (Math.random() > 0.9) cor = corOuro;

      cores[i * 3 + 0] = cor.r;
      cores[i * 3 + 1] = cor.g;
      cores[i * 3 + 2] = cor.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });

    this.particulas = new THREE.Points(geo, mat);
    this.cena.add(this.particulas);
  },

  criarTrofeu3D() {
    const grupo = new THREE.Group();
    const matOuro = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x775500,
      emissiveIntensity: 0.35
    });

    const taca = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.9, 3.5, 32), matOuro);
    taca.position.y = 2.2;
    grupo.add(taca);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.0, 1.4, 32),
                                new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.2 })
    );
    grupo.add(base);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 16, 64), new THREE.MeshBasicMaterial({ color: 0xffd700 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 4.0;
    grupo.add(halo);

    grupo.position.set(0, 11, 2);
    grupo.scale.set(0.75, 0.75, 0.75);
    this.cena.add(grupo);
    this.trofeu3D = grupo;
  },

  criarSistemaConfetes() {
    this.grupoConfetes = new THREE.Group();
    const geo = new THREE.PlaneGeometry(0.65, 0.45);
    const cores = [0xff2e44, 0x1e90ff, 0xffd700, 0xffffff];

    for (let i = 0; i < 360; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: cores[i % cores.length], side: THREE.DoubleSide });
      const folha = new THREE.Mesh(geo, mat);
      folha.position.set((Math.random() - 0.5) * 45, Math.random() * 30 + 10, (Math.random() - 0.5) * 20);
      folha.userData = {
        velY: -(0.18 + Math.random() * 0.22),
        rotX: 0.05 + Math.random() * 0.1,
        rotY: 0.04 + Math.random() * 0.08
      };
      this.grupoConfetes.add(folha);
    }

    this.grupoConfetes.visible = false;
    this.cena.add(this.grupoConfetes);
  },

  dispararConfetesVitoria() {
    try {
      if (!this.grupoConfetes) return;
      this.grupoConfetes.visible = true;
      this.grupoConfetes.children.forEach(folha => {
        folha.position.y = Math.random() * 25 + 10;
        folha.position.x = (Math.random() - 0.5) * 45;
      });
    } catch (e) {}
  },

  definirTravaTelao(travado) {
    this.telaoTravado = !!travado;
    this.atualizarAlinhamentoCamera();
  },

  atualizarAlinhamentoCamera() {
    try {
      if (!this.camera) return;
      const largura = this.tela ? (this.tela.clientWidth || window.innerWidth) : window.innerWidth;
      const altura = this.tela ? (this.tela.clientHeight || window.innerHeight) : window.innerHeight;
      const proporcao = largura / Math.max(1, altura);

      if (proporcao < 1.15) this.camera.fov = 52;
      else if (proporcao < 1.45) this.camera.fov = 48;
      else this.camera.fov = 44;

      this.camera.updateProjectionMatrix();

      if (this.telaoTravado) {
        const zAlvo = this.modo === 'duelo' ? 32 : 48;
        const yAlvo = this.modo === 'duelo' ? -2.0 : 0;
        this.camera.position.set(0, yAlvo, zAlvo);
        this.camera.lookAt(0, 0, 0);
      }
    } catch (e) {}
  },

  mudarParaModoDuelo() {
    try {
      this.modo = 'duelo';
      if (window.gsap) {
        gsap.killTweensOf(this.camera.position);
        gsap.to(this.camera.position, { x: 0, y: -2.0, z: 32, duration: 1.0, ease: "power3.out" });
      } else {
        this.camera.position.set(0, -2.0, 32);
      }
    } catch (e) {}
  },

  mudarParaModoChaveamento() {
    try {
      this.modo = 'chaveamento';
      if (this.grupoConfetes) this.grupoConfetes.visible = false;
      if (window.gsap) {
        gsap.to(this.camera.position, { x: 0, y: 0, z: 48, duration: 0.85, ease: "power2.inOut" });
      } else {
        this.camera.position.set(0, 0, 48);
      }
    } catch (e) {}
  },

  aoMoverMouse(e) {
    this.mouse.alvoX = (e.clientX / window.innerWidth - 0.5) * 2;
    this.mouse.alvoY = (e.clientY / window.innerHeight - 0.5) * 2;
  },

  aoRedimensionar() {
    try {
      const largura = this.tela.clientWidth || window.innerWidth;
      const altura = this.tela.clientHeight || window.innerHeight;
      this.camera.aspect = largura / Math.max(1, altura);
      this.atualizarAlinhamentoCamera();
      this.renderizador.setSize(largura, altura);
      if (this.compositor) this.compositor.setSize(largura, altura);
    } catch (e) {}
  },

  animar() {
    requestAnimationFrame(() => this.animar());

    try {
      const tempo = this.relogio.getElapsedTime();
      this.mouse.x += (this.mouse.alvoX - this.mouse.x) * 0.06;
      this.mouse.y += (this.mouse.alvoY - this.mouse.y) * 0.06;

      if (this.telaoTravado) {
        this.camera.lookAt(0, 0, 0);
      } else if (this.modo === 'chaveamento') {
        this.camera.position.x = this.mouse.x * 3.8;
        this.camera.position.y = -this.mouse.y * 2.8;
        this.camera.lookAt(0, 0, 0);
      } else {
        this.camera.position.x = this.mouse.x * 2.2;
        this.camera.position.y = -2.0 - this.mouse.y * 1.5;
        this.camera.lookAt(0, 0, 0);
      }

      if (this.modo === 'duelo' && this.grupoConfetes && this.grupoConfetes.visible) {
        this.grupoConfetes.children.forEach(folha => {
          folha.position.y += folha.userData.velY;
          folha.rotation.x += folha.userData.rotX;
          folha.rotation.y += folha.userData.rotY;
          if (folha.position.y < -16) folha.position.y = 26;
        });
      }

      this.holofotes.forEach((h, idx) => {
        const deslocamento = idx * Math.PI * 0.5;
        const base = h.userData.posBase || h.position;
        h.position.x = base.x + Math.sin(tempo * 0.85 + deslocamento) * 4.5;
        h.position.z = base.z + Math.cos(tempo * 0.7 + deslocamento) * 3.5;
        if (this.conesLuz[idx]) {
          this.conesLuz[idx].position.x = h.position.x;
          this.conesLuz[idx].position.z = h.position.z;
        }
      });

      if (this.particulas) {
        const pos = this.particulas.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] += 0.09;
          if (pos[i] > 38) pos[i] = -38;
        }
        this.particulas.geometry.attributes.position.needsUpdate = true;
      }

      this.aneisNeblina.forEach(n => {
        n.rotation.z += n.userData.velRot;
      });

      if (this.trofeu3D) {
        this.trofeu3D.rotation.y = tempo * 0.7;
      }

      if (this.compositor) {
        this.compositor.render();
      } else {
        this.renderizador.render(this.cena, this.camera);
      }
    } catch (e) {}
  }
};

window.Cenario3D = Cenario3D;
