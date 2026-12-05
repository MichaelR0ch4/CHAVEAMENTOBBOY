#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
=============================================================================
ALL STREET ROCK | SERVIDOR E BANCO DE DADOS SQLITE (CRUD EM PORTUGUÊS)
=============================================================================
Responsável por:
1. Servir os arquivos do painel (HTML, CSS, JS, assets e uploads).
2. Gerenciar o banco de dados SQLite em: banco/torneio.db
3. Receber upload de fotos de perfil e logos de patrocinadores em: uploads/
4. Fornecer API REST completa (Criar, Ler, Atualizar, Excluir) e sincronização ao vivo.
"""

import base64
import binascii
import json
import os
import random
import re
import sqlite3
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORTA = 8099
DIRETORIO_BASE = os.path.dirname(os.path.abspath(__file__))
CAMINHO_BANCO = os.path.join(DIRETORIO_BASE, "banco", "torneio.db")
PASTA_UPLOADS_COMPETIDORES = os.path.join(DIRETORIO_BASE, "uploads", "competidores")
PASTA_UPLOADS_PATROCINADORES = os.path.join(DIRETORIO_BASE, "uploads", "patrocinadores")

os.makedirs(os.path.dirname(CAMINHO_BANCO), exist_ok=True)
os.makedirs(PASTA_UPLOADS_COMPETIDORES, exist_ok=True)
os.makedirs(PASTA_UPLOADS_PATROCINADORES, exist_ok=True)

VERSAO_ESTADO = int(time.time() * 1000)


def atualizar_versao_estado():
    """Incrementa a versão em memória para notificar telões abertos em tempo real."""
    global VERSAO_ESTADO
    VERSAO_ESTADO += 1


def obter_conexao_banco():
    """Abre conexão com o banco SQLite retornando dicionários por linha."""
    conexao = sqlite3.connect(CAMINHO_BANCO)
    conexao.row_factory = sqlite3.Row
    return conexao


def inicializar_banco_dados():
    """Cria tabelas em Português e popula dados iniciais caso o banco esteja vazio."""
    conn = obter_conexao_banco()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS competidores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            posicao INTEGER NOT NULL,
            nome TEXT NOT NULL,
            crew TEXT DEFAULT '',
            estilo TEXT DEFAULT 'All Style',
            biografia TEXT DEFAULT '',
            fotoperfil TEXT DEFAULT '',
            pontos INTEGER DEFAULT 0,
            derrotas INTEGER DEFAULT 0,
            lado TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS confrontos (
            id TEXT PRIMARY KEY,
            fase TEXT NOT NULL,
            indice INTEGER NOT NULL,
            lado TEXT NOT NULL,
            competidor1_id INTEGER,
            competidor2_id INTEGER,
            vencedor_id INTEGER
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS patrocinadores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            categoria TEXT DEFAULT 'PATROCÍNIO',
            slogan TEXT DEFAULT '',
            logo TEXT DEFAULT '',
            ativo INTEGER DEFAULT 1,
            exibir_rodape INTEGER DEFAULT 1,
            exibir_entre_batalhas INTEGER DEFAULT 1,
            exibir_fifa INTEGER DEFAULT 1,
            exibir_telacheia INTEGER DEFAULT 1,
            exibir_piso3d INTEGER DEFAULT 0,
            regra_fase TEXT DEFAULT 'todas'
        )
    """)

    colunas_pat = [r["name"] for r in cur.execute("PRAGMA table_info(patrocinadores)").fetchall()]
    if "exibir_entre_batalhas" not in colunas_pat:
        cur.execute("ALTER TABLE patrocinadores ADD COLUMN exibir_entre_batalhas INTEGER DEFAULT 1")

    cur.execute("""
        CREATE TABLE IF NOT EXISTS configuracoes (
            chave TEXT PRIMARY KEY,
            valor TEXT
        )
    """)

    total_comp = cur.execute("SELECT COUNT(*) FROM competidores").fetchone()[0]
    if total_comp == 0:
        competidores_iniciais = [
            # LADO VERMELHO (Posições 0 a 7 - Asa Esquerda)
            (0, "B-Boy Marcos", "Força Break ES", "Breaking / Power", "Especialista em giros de cabeça, moinhos de vento e power moves explosivos.", "", 0, 0, "vermelho"),
            (1, "B-Boy Neguinho", "Underground Cypher", "Footwork Master", "Velocidade impressionante nos passos de chão e musicalidade afiada.", "", 0, 0, "vermelho"),
            (2, "B-Girl Sol", "Vitória Street", "Top Rock & Flow", "Destaque em All Style com presença magnética e freezes acrobáticos.", "", 0, 0, "vermelho"),
            (3, "Popper Lucas", "Wave Rockers", "Popping & Animation", "Ilusionista das contrações musculares, waves fluidas e robótica.", "", 0, 0, "vermelho"),
            (4, "B-Boy Tubarão", "Capuaba Crew", "Breaking / Tricks", "Transições agressivas, giros aéreos e combos de força na arena.", "", 0, 0, "vermelho"),
            (5, "B-Boy Dentinho", "Argolas Street", "Style & Freezes", "Mestre em freezes invertidos de um braço e precisão cirúrgica no beat.", "", 0, 0, "vermelho"),
            (6, "Locker Dani", "Soul Funk ES", "Locking & Groove", "Essência pura do funk, pointings expressivos e groove contagiante.", "", 0, 0, "vermelho"),
            (7, "B-Boy Zulu", "Original Kings", "Old School B-Boy", "Preservador das raízes do Bronx com tempero e ginga brasileira.", "", 0, 0, "vermelho"),

            # LADO AZUL (Posições 8 a 15 - Asa Direita)
            (8, "B-Girl Luna", "All Style Queens", "Hip-Hop Freestyle", "Versatilidade no chão e no ar, bounce potente e improvisação visceral.", "", 0, 0, "azul"),
            (9, "B-Boy Spider", "Ilha Cypher", "Air Power & Flares", "Flares infinitos, 1990 spins velozes e elasticidade acrobática.", "", 0, 0, "azul"),
            (10, "Krumper Jhow", "Beast Mode ES", "Krump / Hype Energy", "Explosão pura, chest pops intensos e energia que domina o tablado.", "", 0, 0, "azul"),
            (11, "B-Boy Flash", "Top Rock Kings", "Speed Footwork", "Entradas rápidas e combos milimetricamente sincronizados com o DJ.", "", 0, 0, "azul"),
            (12, "B-Girl Ray", "Paul Breaking", "Breaking Flow", "Especialista em threading, fluidez contínua e congelamentos complexos.", "", 0, 0, "azul"),
            (13, "B-Boy Wolverine", "Vila Velha Breakers", "Dynamic Power", "Resistência física extrema e combos de moinho sem as mãos.", "", 0, 0, "azul"),
            (14, "B-Boy Dan", "Glória Street", "Freezes & Threads", "Criatividade fora da caixa com assinatura própria nos freezes.", "", 0, 0, "azul"),
            (15, "Freestyle Kaio", "Urban Vibe", "All Style Fusion", "Fusão de breaking, popping, house e capoeira contemporânea.", "", 0, 0, "azul"),
        ]

        cur.executemany("""
            INSERT INTO competidores (posicao, nome, crew, estilo, biografia, fotoperfil, pontos, derrotas, lado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, competidores_iniciais)

        rows = cur.execute("SELECT id, posicao FROM competidores ORDER BY posicao ASC").fetchall()
        mapa_pos = {r["posicao"]: r["id"] for r in rows}
        recriar_confrontos_banco(cur, mapa_pos, "16")

    total_pat = cur.execute("SELECT COUNT(*) FROM patrocinadores").fetchone()[0]
    if total_pat == 0:
        patrocinadores_iniciais = [
            ("ALL STREET ROCK", "PRODUÇÃO MASTER", "Batalha Oficial de Danças Urbanas", "/assets/all_street_rock.png", 1, 1, 1, 1, 1, 1, "todas"),
            ("FORÇA BREAK ES", "PRODUÇÃO", "Associação Cultural de Danças Urbanas", "", 1, 1, 1, 1, 1, 0, "todas"),
            ("PREFEITURA DE VILA VELHA", "APOIO OFICIAL", "Sec. de Cultura e Turismo", "", 1, 1, 1, 1, 1, 0, "todas"),
            ("INSTITUTO CULTURAL VALE", "PATROCÍNIO MASTER", "Cultura e Arte Transformando Vidas", "", 1, 1, 1, 1, 1, 0, "todas"),
            ("MINISTÉRIO DA CULTURA", "REALIZAÇÃO", "Governo Federal • Brasil", "", 1, 1, 1, 1, 1, 0, "todas"),
        ]
        cur.executemany("""
            INSERT INTO patrocinadores (nome, categoria, slogan, logo, ativo, exibir_rodape, exibir_entre_batalhas, exibir_fifa, exibir_telacheia, exibir_piso3d, regra_fase)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, patrocinadores_iniciais)

    configs_padrao = {
        "modo_fifa": "auto",
        "intervalo_fifa": "45",
        "modo_rodape": "scroll",
        "tempo_padrao": "45",
        "modelo_chaveamento": "16",
        "titulo_categoria": "ALL STYLE 1X1 BATTLE",
        "subtitulo_evento": "LADO VERMELHO VS LADO AZUL • TELÃO OFICIAL",
        "campeao_id": ""
    }
    for k, v in configs_padrao.items():
        cur.execute("INSERT OR IGNORE INTO configuracoes (chave, valor) VALUES (?, ?)", (k, v))

    conn.commit()
    conn.close()


def recriar_confrontos_banco(cur, mapa_pos, modelo="16"):
    """Recria os confrontos eliminatórios de acordo com o modelo escolhido (16, 8 ou 4)."""
    cur.execute("DELETE FROM confrontos")

    if modelo == "4":
        confrontos_iniciais = [
            ("o0", "oitavas", 0, "vermelho", None, None, None),
            ("o1", "oitavas", 1, "vermelho", None, None, None),
            ("o2", "oitavas", 2, "vermelho", None, None, None),
            ("o3", "oitavas", 3, "vermelho", None, None, None),
            ("o4", "oitavas", 4, "azul", None, None, None),
            ("o5", "oitavas", 5, "azul", None, None, None),
            ("o6", "oitavas", 6, "azul", None, None, None),
            ("o7", "oitavas", 7, "azul", None, None, None),
            ("q0", "quartas", 0, "vermelho", None, None, None),
            ("q1", "quartas", 1, "vermelho", None, None, None),
            ("q2", "quartas", 2, "azul", None, None, None),
            ("q3", "quartas", 3, "azul", None, None, None),
            ("s0", "semifinais", 0, "vermelho", mapa_pos.get(0), mapa_pos.get(1), None),
            ("s1", "semifinais", 1, "azul", mapa_pos.get(8), mapa_pos.get(9), None),
            ("final", "final", 0, "final", None, None, None),
        ]
    elif modelo == "8":
        confrontos_iniciais = [
            ("o0", "oitavas", 0, "vermelho", None, None, None),
            ("o1", "oitavas", 1, "vermelho", None, None, None),
            ("o2", "oitavas", 2, "vermelho", None, None, None),
            ("o3", "oitavas", 3, "vermelho", None, None, None),
            ("o4", "oitavas", 4, "azul", None, None, None),
            ("o5", "oitavas", 5, "azul", None, None, None),
            ("o6", "oitavas", 6, "azul", None, None, None),
            ("o7", "oitavas", 7, "azul", None, None, None),
            ("q0", "quartas", 0, "vermelho", mapa_pos.get(0), mapa_pos.get(1), None),
            ("q1", "quartas", 1, "vermelho", mapa_pos.get(2), mapa_pos.get(3), None),
            ("q2", "quartas", 2, "azul", mapa_pos.get(8), mapa_pos.get(9), None),
            ("q3", "quartas", 3, "azul", mapa_pos.get(10), mapa_pos.get(11), None),
            ("s0", "semifinais", 0, "vermelho", None, None, None),
            ("s1", "semifinais", 1, "azul", None, None, None),
            ("final", "final", 0, "final", None, None, None),
        ]
    else:
        confrontos_iniciais = [
            ("o0", "oitavas", 0, "vermelho", mapa_pos.get(0), mapa_pos.get(1), None),
            ("o1", "oitavas", 1, "vermelho", mapa_pos.get(2), mapa_pos.get(3), None),
            ("o2", "oitavas", 2, "vermelho", mapa_pos.get(4), mapa_pos.get(5), None),
            ("o3", "oitavas", 3, "vermelho", mapa_pos.get(6), mapa_pos.get(7), None),
            ("o4", "oitavas", 4, "azul", mapa_pos.get(8), mapa_pos.get(9), None),
            ("o5", "oitavas", 5, "azul", mapa_pos.get(10), mapa_pos.get(11), None),
            ("o6", "oitavas", 6, "azul", mapa_pos.get(12), mapa_pos.get(13), None),
            ("o7", "oitavas", 7, "azul", mapa_pos.get(14), mapa_pos.get(15), None),
            ("q0", "quartas", 0, "vermelho", None, None, None),
            ("q1", "quartas", 1, "vermelho", None, None, None),
            ("q2", "quartas", 2, "azul", None, None, None),
            ("q3", "quartas", 3, "azul", None, None, None),
            ("s0", "semifinais", 0, "vermelho", None, None, None),
            ("s1", "semifinais", 1, "azul", None, None, None),
            ("final", "final", 0, "final", None, None, None),
        ]

    cur.executemany("""
        INSERT INTO confrontos (id, fase, indice, lado, competidor1_id, competidor2_id, vencedor_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, confrontos_iniciais)


def propagar_ou_limpar_proxima_fase(cur, fase, idx, novo_id):
    """Atualiza o slot na próxima fase e invalida resultados posteriores caso o participante mude."""
    if fase == "oitavas":
        prox_id = f"q{idx // 2}"
        prox_fase, prox_idx = "quartas", idx // 2
        col = "competidor1_id" if idx % 2 == 0 else "competidor2_id"
    elif fase == "quartas":
        prox_id = f"s{idx // 2}"
        prox_fase, prox_idx = "semifinais", idx // 2
        col = "competidor1_id" if idx % 2 == 0 else "competidor2_id"
    elif fase == "semifinais":
        prox_id = "final"
        prox_fase, prox_idx = "final", 0
        col = "competidor1_id" if idx == 0 else "competidor2_id"
    else:
        return

    prox = cur.execute("SELECT * FROM confrontos WHERE id = ?", (prox_id,)).fetchone()
    if not prox:
        return

    mudou = prox[col] != novo_id
    cur.execute(f"UPDATE confrontos SET {col} = ? WHERE id = ?", (novo_id, prox_id))

    if mudou and prox["vencedor_id"] is not None:
        cur.execute("UPDATE confrontos SET vencedor_id = NULL WHERE id = ?", (prox_id,))
        if prox_fase == "final":
            cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('campeao_id', '')")
        else:
            propagar_ou_limpar_proxima_fase(cur, prox_fase, prox_idx, None)


def recalcular_placar_competidores(cur):
    """Recalcula pontos e derrotas exatamente a partir da tabela de confrontos."""
    cur.execute("UPDATE competidores SET pontos = 0, derrotas = 0")
    decididos = cur.execute(
        "SELECT competidor1_id, competidor2_id, vencedor_id FROM confrontos WHERE vencedor_id IS NOT NULL"
    ).fetchall()
    for row in decididos:
        v = row["vencedor_id"]
        c1 = row["competidor1_id"]
        c2 = row["competidor2_id"]
        p = c2 if c1 == v else c1
        if v is not None:
            cur.execute("UPDATE competidores SET pontos = pontos + 1 WHERE id = ?", (v,))
        if p is not None:
            cur.execute("UPDATE competidores SET derrotas = derrotas + 1 WHERE id = ?", (p,))


def carregar_estado_completo():
    """Lê todos os dados do SQLite para enviar ao painel."""
    conn = obter_conexao_banco()
    cur = conn.cursor()

    competidores = [dict(r) for r in cur.execute("SELECT * FROM competidores ORDER BY posicao ASC, id ASC").fetchall()]
    confrontos = [dict(r) for r in cur.execute("SELECT * FROM confrontos").fetchall()]
    patrocinadores = [dict(r) for r in cur.execute("SELECT * FROM patrocinadores ORDER BY id ASC").fetchall()]
    configs_rows = cur.execute("SELECT chave, valor FROM configuracoes").fetchall()
    configuracoes = {r["chave"]: r["valor"] for r in configs_rows}

    conn.close()
    return {
        "competidores": competidores,
        "confrontos": confrontos,
        "patrocinadores": patrocinadores,
        "configuracoes": configuracoes
    }


def salvar_imagem_upload(tipo, referencia_id, nome_arquivo, dados_base64):
    """Decodifica imagem Base64, salva em disco na pasta uploads/ e retorna o caminho URL."""
    match = re.match(r"^data:image/([a-zA-Z0-9+.-]+);base64,(.+)$", dados_base64, re.DOTALL)
    if match:
        extensao = match.group(1).lower().replace("jpeg", "jpg").replace("svg+xml", "svg")
        conteudo_b64 = match.group(2)
    else:
        extensao = os.path.splitext(nome_arquivo or "")[1].lstrip(".").lower() or "png"
        conteudo_b64 = dados_base64

    if extensao not in ("png", "jpg", "webp", "gif", "svg"):
        extensao = "png"

    bytes_img = base64.b64decode(conteudo_b64, validate=True)
    timestamp = int(time.time() * 1000)
    ref_segura = re.sub(r"[^a-zA-Z0-9_-]", "", str(referencia_id)) or "0"

    if tipo == "patrocinador":
        nome_limpo = f"patrocinador_{ref_segura}_{timestamp}.{extensao}"
        caminho_fisico = os.path.join(PASTA_UPLOADS_PATROCINADORES, nome_limpo)
        caminho_url = f"/uploads/patrocinadores/{nome_limpo}"
    else:
        nome_limpo = f"competidor_{ref_segura}_{timestamp}.{extensao}"
        caminho_fisico = os.path.join(PASTA_UPLOADS_COMPETIDORES, nome_limpo)
        caminho_url = f"/uploads/competidores/{nome_limpo}"

    with open(caminho_fisico, "wb") as f:
        f.write(bytes_img)

    return caminho_url


class ManipuladorPainel(SimpleHTTPRequestHandler):
    """Servidor HTTP com suporte a arquivos estáticos e API REST CRUD em Português."""

    def translate_path(self, path):
        parsed = urlparse(path).path
        rel = parsed.lstrip("/")
        if not rel:
            rel = "index.html"

        base_real = os.path.realpath(DIRETORIO_BASE)
        destino = os.path.realpath(os.path.join(base_real, rel.replace("/", os.sep)))

        if destino != base_real and not destino.startswith(base_real + os.sep):
            return os.path.join(base_real, "__bloqueado__")

        if rel.lower() == "banco" or rel.lower().startswith("banco/"):
            return os.path.join(base_real, "__bloqueado__")

        return destino

    def enviar_json(self, dados, status=200):
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(corpo)
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            pass

    def ler_corpo_json(self):
        tamanho = int(self.headers.get("Content-Length", 0))
        if tamanho <= 0:
            return {}
        bruto = self.rfile.read(tamanho).decode("utf-8")
        return json.loads(bruto)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        caminho = urlparse(self.path).path

        if caminho == "/api/versao":
            return self.enviar_json({"versao": VERSAO_ESTADO})

        if caminho == "/api/estado":
            return self.enviar_json(carregar_estado_completo())

        if caminho == "/api/backup":
            estado = carregar_estado_completo()
            estado["data_backup"] = time.strftime("%Y-%m-%dT%H:%M:%S")
            return self.enviar_json(estado)

        if caminho == "/api/competidores":
            conn = obter_conexao_banco()
            rows = [dict(r) for r in conn.execute("SELECT * FROM competidores ORDER BY posicao ASC").fetchall()]
            conn.close()
            return self.enviar_json(rows)

        if caminho == "/api/patrocinadores":
            conn = obter_conexao_banco()
            rows = [dict(r) for r in conn.execute("SELECT * FROM patrocinadores ORDER BY id ASC").fetchall()]
            conn.close()
            return self.enviar_json(rows)

        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            pass

    def do_POST(self):
        caminho = urlparse(self.path).path
        try:
            dados = self.ler_corpo_json()
        except Exception as e:
            return self.enviar_json({"erro": f"JSON inválido: {e}"}, 400)

        if caminho == "/api/destaque-competidor":
            comp_id = dados.get("competidor_id")
            conn = obter_conexao_banco()
            cur = conn.cursor()
            cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('destaque_competidor_id', ?)", (str(comp_id or ""),))
            cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('destaque_timestamp', ?)", (str(int(time.time() * 1000)),))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/upload":
            tipo = dados.get("tipo", "competidor")
            ref_id = dados.get("referencia_id", "0")
            nome_arq = dados.get("nome_arquivo", "imagem.png")
            base64_str = dados.get("dados_base64", "")
            if not base64_str:
                return self.enviar_json({"erro": "Imagem vazia"}, 400)

            try:
                url_salva = salvar_imagem_upload(tipo, ref_id, nome_arq, base64_str)
            except (binascii.Error, ValueError) as e:
                return self.enviar_json({"erro": f"Imagem Base64 inválida: {e}"}, 400)

            conn = obter_conexao_banco()
            if tipo == "competidor" and str(ref_id).isdigit():
                conn.execute("UPDATE competidores SET fotoperfil = ? WHERE id = ?", (url_salva, int(ref_id)))
            elif tipo == "patrocinador" and str(ref_id).isdigit():
                conn.execute("UPDATE patrocinadores SET logo = ? WHERE id = ?", (url_salva, int(ref_id)))
            conn.commit()
            conn.close()
            atualizar_versao_estado()

            return self.enviar_json({"sucesso": True, "caminho": url_salva, "estado": carregar_estado_completo()})

        if caminho == "/api/competidores":
            conn = obter_conexao_banco()
            cur = conn.cursor()
            max_pos = cur.execute("SELECT COALESCE(MAX(posicao), -1) FROM competidores").fetchone()[0]
            nova_pos = dados.get("posicao", max_pos + 1)
            lado = dados.get("lado") or ("vermelho" if nova_pos < 8 else "azul")

            cur.execute("""
                INSERT INTO competidores (posicao, nome, crew, estilo, biografia, fotoperfil, pontos, derrotas, lado)
                VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)
            """, (
                nova_pos,
                dados.get("nome", "Novo Competidor"),
                dados.get("crew", ""),
                dados.get("estilo", "All Style"),
                dados.get("biografia", ""),
                dados.get("fotoperfil", ""),
                lado
            ))
            novo_id = cur.lastrowid
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "id": novo_id, "estado": carregar_estado_completo()})

        if caminho == "/api/competidores/lote":
            linhas = dados.get("linhas", [])
            conn = obter_conexao_banco()
            cur = conn.cursor()
            competidores = cur.execute("SELECT id, posicao FROM competidores ORDER BY posicao ASC").fetchall()

            for idx, linha in enumerate(linhas[:16]):
                if idx < len(competidores):
                    comp_id = competidores[idx]["id"]
                    partes = [p.strip() for p in linha.split(" - ")]
                    nome = partes[0] if len(partes) >= 1 and partes[0] else None
                    crew = partes[1] if len(partes) >= 2 else None
                    estilo = partes[2] if len(partes) >= 3 else None

                    if nome:
                        cur.execute("UPDATE competidores SET nome = ? WHERE id = ?", (nome, comp_id))
                    if crew is not None:
                        cur.execute("UPDATE competidores SET crew = ? WHERE id = ?", (crew, comp_id))
                    if estilo is not None:
                        cur.execute("UPDATE competidores SET estilo = ? WHERE id = ?", (estilo, comp_id))

            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/competidores/sortear":
            conn = obter_conexao_banco()
            cur = conn.cursor()
            comps = [dict(r) for r in cur.execute("SELECT id FROM competidores ORDER BY posicao ASC").fetchall()]
            random.shuffle(comps)

            mapa_pos = {}
            for pos, c in enumerate(comps):
                lado = "vermelho" if pos < 8 else "azul"
                cur.execute("UPDATE competidores SET posicao = ?, lado = ? WHERE id = ?", (pos, lado, c["id"]))
                mapa_pos[pos] = c["id"]

            row_mod = cur.execute("SELECT valor FROM configuracoes WHERE chave = 'modelo_chaveamento'").fetchone()
            modelo = row_mod["valor"] if row_mod else "16"
            recriar_confrontos_banco(cur, mapa_pos, modelo)
            cur.execute("UPDATE competidores SET pontos = 0, derrotas = 0")
            cur.execute("UPDATE configuracoes SET valor = '' WHERE chave = 'campeao_id'")
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/modelo-chaveamento":
            modelo = str(dados.get("modelo", "16"))
            if modelo not in ("4", "8", "16"):
                modelo = "16"
            conn = obter_conexao_banco()
            cur = conn.cursor()
            cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('modelo_chaveamento', ?)", (modelo,))
            rows = cur.execute("SELECT id, posicao FROM competidores ORDER BY posicao ASC").fetchall()
            mapa_pos = {r["posicao"]: r["id"] for r in rows}
            recriar_confrontos_banco(cur, mapa_pos, modelo)
            cur.execute("UPDATE competidores SET pontos = 0, derrotas = 0")
            cur.execute("UPDATE configuracoes SET valor = '' WHERE chave = 'campeao_id'")
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/confrontos/vencer":
            confronto_id = dados.get("confronto_id")
            vencedor_id = dados.get("vencedor_id")

            conn = obter_conexao_banco()
            cur = conn.cursor()
            conf = cur.execute("SELECT * FROM confrontos WHERE id = ?", (confronto_id,)).fetchone()
            if not conf:
                conn.close()
                return self.enviar_json({"erro": "Confronto não encontrado"}, 404)

            if vencedor_id not in (conf["competidor1_id"], conf["competidor2_id"]):
                conn.close()
                return self.enviar_json({"erro": "Vencedor não pertence a este confronto"}, 400)

            if conf["vencedor_id"] == vencedor_id:
                conn.close()
                return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

            cur.execute("UPDATE confrontos SET vencedor_id = ? WHERE id = ?", (vencedor_id, confronto_id))
            if conf["fase"] == "final":
                cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('campeao_id', ?)", (str(vencedor_id),))
            else:
                propagar_ou_limpar_proxima_fase(cur, conf["fase"], conf["indice"], vencedor_id)

            recalcular_placar_competidores(cur)
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/confrontos/reiniciar":
            conn = obter_conexao_banco()
            cur = conn.cursor()
            row_mod = cur.execute("SELECT valor FROM configuracoes WHERE chave = 'modelo_chaveamento'").fetchone()
            modelo = row_mod["valor"] if row_mod else "16"
            rows = cur.execute("SELECT id, posicao FROM competidores ORDER BY posicao ASC").fetchall()
            mapa_pos = {r["posicao"]: r["id"] for r in rows}
            recriar_confrontos_banco(cur, mapa_pos, modelo)
            cur.execute("UPDATE competidores SET pontos = 0, derrotas = 0")
            cur.execute("UPDATE configuracoes SET valor = '' WHERE chave = 'campeao_id'")
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/patrocinadores":
            conn = obter_conexao_banco()
            cur = conn.cursor()

            logo_val = dados.get("logo", "")
            cur.execute("""
                INSERT INTO patrocinadores (nome, categoria, slogan, logo, ativo, exibir_rodape, exibir_entre_batalhas, exibir_fifa, exibir_telacheia, exibir_piso3d, regra_fase)
                VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
            """, (
                dados.get("nome", "Patrocinador"),
                dados.get("categoria", "PATROCÍNIO"),
                dados.get("slogan", ""),
                "",
                1 if dados.get("exibir_rodape", True) else 0,
                1 if dados.get("exibir_entre_batalhas", True) else 0,
                1 if dados.get("exibir_fifa", True) else 0,
                1 if dados.get("exibir_telacheia", True) else 0,
                1 if dados.get("exibir_piso3d", False) else 0,
                dados.get("regra_fase", "todas")
            ))
            novo_id = cur.lastrowid

            if logo_val and logo_val.startswith("data:image/"):
                try:
                    logo_val = salvar_imagem_upload("patrocinador", novo_id, "logo.png", logo_val)
                except (binascii.Error, ValueError):
                    logo_val = ""

            if dados.get("exibir_piso3d"):
                cur.execute("UPDATE patrocinadores SET exibir_piso3d = 0 WHERE id != ?", (novo_id,))

            cur.execute("UPDATE patrocinadores SET logo = ? WHERE id = ?", (logo_val, novo_id))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "id": novo_id, "estado": carregar_estado_completo()})

        if caminho == "/api/restaurar":
            conn = obter_conexao_banco()
            cur = conn.cursor()
            if "competidores" in dados and "confrontos" in dados:
                cur.execute("DELETE FROM competidores")
                for c in dados["competidores"]:
                    cur.execute("""
                        INSERT INTO competidores (id, posicao, nome, crew, estilo, biografia, fotoperfil, pontos, derrotas, lado)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (c["id"], c["posicao"], c["nome"], c.get("crew", ""), c.get("estilo", ""), c.get("biografia", ""), c.get("fotoperfil", ""), c.get("pontos", 0), c.get("derrotas", 0), c.get("lado", "vermelho")))

                cur.execute("DELETE FROM confrontos")
                for m in dados["confrontos"]:
                    cur.execute("""
                        INSERT INTO confrontos (id, fase, indice, lado, competidor1_id, competidor2_id, vencedor_id)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (m["id"], m["fase"], m["indice"], m["lado"], m.get("competidor1_id"), m.get("competidor2_id"), m.get("vencedor_id")))

            if "patrocinadores" in dados:
                cur.execute("DELETE FROM patrocinadores")
                for p in dados["patrocinadores"]:
                    cur.execute("""
                        INSERT INTO patrocinadores (id, nome, categoria, slogan, logo, ativo, exibir_rodape, exibir_entre_batalhas, exibir_fifa, exibir_telacheia, exibir_piso3d, regra_fase)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (p["id"], p["nome"], p.get("categoria", ""), p.get("slogan", ""), p.get("logo", ""), p.get("ativo", 1), p.get("exibir_rodape", 1), p.get("exibir_entre_batalhas", 1), p.get("exibir_fifa", 1), p.get("exibir_telacheia", 1), p.get("exibir_piso3d", 0), p.get("regra_fase", "todas")))

            if "configuracoes" in dados:
                for k, v in dados["configuracoes"].items():
                    cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)", (k, str(v)))

            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        return self.enviar_json({"erro": "Rota POST não encontrada"}, 404)

    def do_PUT(self):
        caminho = urlparse(self.path).path
        try:
            dados = self.ler_corpo_json()
        except Exception as e:
            return self.enviar_json({"erro": f"JSON inválido: {e}"}, 400)

        match_comp = re.match(r"^/api/competidores/(\d+)$", caminho)
        if match_comp:
            comp_id = int(match_comp.group(1))
            conn = obter_conexao_banco()
            cur = conn.cursor()
            cur.execute("""
                UPDATE competidores
                SET nome = COALESCE(?, nome),
                    crew = COALESCE(?, crew),
                    estilo = COALESCE(?, estilo),
                    biografia = COALESCE(?, biografia),
                    fotoperfil = COALESCE(?, fotoperfil)
                WHERE id = ?
            """, (
                dados.get("nome"),
                dados.get("crew"),
                dados.get("estilo"),
                dados.get("biografia"),
                dados.get("fotoperfil"),
                comp_id
            ))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/competidores/salvar-todos":
            lista = dados.get("competidores", [])
            conn = obter_conexao_banco()
            cur = conn.cursor()
            for item in lista:
                cur.execute("""
                    UPDATE competidores
                    SET nome = ?, crew = ?, estilo = ?, biografia = ?
                    WHERE id = ?
                """, (
                    item.get("nome", ""),
                    item.get("crew", ""),
                    item.get("estilo", ""),
                    item.get("biografia", ""),
                    item["id"]
                ))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        match_pat = re.match(r"^/api/patrocinadores/(\d+)$", caminho)
        if match_pat:
            pat_id = int(match_pat.group(1))
            conn = obter_conexao_banco()
            cur = conn.cursor()

            if dados.get("exibir_piso3d") == 1:
                cur.execute("UPDATE patrocinadores SET exibir_piso3d = 0")

            campos = ["nome", "categoria", "slogan", "logo", "ativo", "exibir_rodape", "exibir_entre_batalhas", "exibir_fifa", "exibir_telacheia", "exibir_piso3d", "regra_fase"]
            for campo in campos:
                if campo in dados:
                    cur.execute(f"UPDATE patrocinadores SET {campo} = ? WHERE id = ?", (dados[campo], pat_id))

            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        if caminho == "/api/configuracoes":
            conn = obter_conexao_banco()
            cur = conn.cursor()
            for k, v in dados.items():
                cur.execute("INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)", (k, str(v)))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        return self.enviar_json({"erro": "Rota PUT não encontrada"}, 404)

    def do_DELETE(self):
        caminho = urlparse(self.path).path

        match_comp = re.match(r"^/api/competidores/(\d+)$", caminho)
        if match_comp:
            comp_id = int(match_comp.group(1))
            conn = obter_conexao_banco()
            cur = conn.cursor()
            cur.execute("""
                UPDATE competidores
                SET nome = 'Vaga em Aberto', crew = '', estilo = 'All Style', biografia = '', fotoperfil = '', pontos = 0, derrotas = 0
                WHERE id = ?
            """, (comp_id,))
            cur.execute("UPDATE confrontos SET vencedor_id = NULL WHERE vencedor_id = ?", (comp_id,))
            recalcular_placar_competidores(cur)
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        match_pat = re.match(r"^/api/patrocinadores/(\d+)$", caminho)
        if match_pat:
            pat_id = int(match_pat.group(1))
            conn = obter_conexao_banco()
            conn.execute("DELETE FROM patrocinadores WHERE id = ?", (pat_id,))
            conn.commit()
            conn.close()
            atualizar_versao_estado()
            return self.enviar_json({"sucesso": True, "estado": carregar_estado_completo()})

        return self.enviar_json({"erro": "Rota DELETE não encontrada"}, 404)


if __name__ == "__main__":
    inicializar_banco_dados()
    print("================================================================")
    print(" ALL STREET ROCK - SERVIDOR DE CHAVEAMENTO E BANCO DE DADOS")
    print(f" Banco SQLite: {CAMINHO_BANCO}")
    print(f" Uploads:      {PASTA_UPLOADS_COMPETIDORES}")
    print(f" Acesse:       http://localhost:{PORTA}")
    print("================================================================")
    servidor = ThreadingHTTPServer(("0.0.0.0", PORTA), ManipuladorPainel)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor encerrado.")
        servidor.server_close()
