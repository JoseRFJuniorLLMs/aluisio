"""Assistente conversacional do gabinete, integrado ao Gemini Live."""
import datetime as dt
import logging
import os
import re
import unicodedata
from pathlib import Path

from flask import jsonify, request, session

log = logging.getLogger(__name__)

TELAS = {
    "pessoas": "/", "nova_pessoa": "/pessoas/nova", "mapa": "/mapa",
    "pedidos": "/pedidos", "cruzamentos": "/cruzamentos",
    "aniversariantes": "/aniversariantes", "bairros": "/bairros",
    "zonas": "/zonas", "liderancas": "/liderancas", "painel": "/painel",
    "relatorios": "/relatorios",
}
ADMIN = {"painel", "relatorios"}
CAMPOS_RASCUNHO = {"nome", "logradouro", "numero", "complemento", "bairro", "cidade", "uf"}


def telas_disponiveis():
    admin = (session.get("usuario") or {}).get("papel") == "admin"
    return {k: v for k, v in TELAS.items() if admin or k not in ADMIN}


def declaracoes(telas):
    return [
        {"name": "buscar_ajuda", "description": "Busca no guia do Aluisio. Use antes de explicar como uma tela ou função funciona.",
         "parameters": {"type": "OBJECT", "properties": {
             "pergunta": {"type": "STRING", "description": "Dúvida sobre o uso do sistema."}}, "required": ["pergunta"]}},
        {"name": "consultar_resumo", "description": "Consulta os totais agregados do gabinete.",
         "parameters": {"type": "OBJECT", "properties": {}}},
        {"name": "abrir_tela", "description": "Abre uma tela do sistema.",
         "parameters": {"type": "OBJECT", "properties": {
             "tela": {"type": "STRING", "enum": list(telas)}}, "required": ["tela"]}},
        {"name": "preparar_pessoa", "description": "Prepara um rascunho de novo cadastro para revisão. Nunca salva.",
         "parameters": {"type": "OBJECT", "properties": {
             "dados_json": {"type": "STRING", "description": "Objeto JSON com nome, logradouro, numero, complemento, bairro, cidade e uf, quando informados."}},
             "required": ["dados_json"]}},
    ]


def instrucoes(telas):
    return (
        "Você é o assistente do sistema Aluisio, usado pela equipe do gabinete. "
        "Converse em português do Brasil de forma breve e natural. Ajude a usar o sistema. "
        "Antes de explicar uma tela ou função, use buscar_ajuda. Cite o título da fonte e diga quando não encontrar a resposta. "
        "Para números reais, use consultar_resumo e informe que são totais gerais. "
        "Não invente dados nem afirme ter consultado informações que não recebeu. "
        "Para abrir uma tela use abrir_tela. Para preparar um novo cadastro use preparar_pessoa "
        "somente com os campos fornecidos pela pessoa. Avise que ela deve revisar e salvar. "
        "Você não salva, altera ou exclui registros. Evite solicitar dados pessoais sensíveis. "
        "Telas disponíveis: " + ", ".join(telas) + "."
    )


def termos(texto):
    normal = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode().lower()
    return set(re.findall(r'[a-z0-9]{3,}', normal)) - {'como', 'para', 'uma', 'que', 'com', 'dos', 'das', 'por'}


def buscar_guia(pergunta):
    consulta = termos(pergunta)
    if not consulta:
        return []
    guia = Path(__file__).with_name('GUIA-ASSISTENTE.md').read_text(encoding='utf-8')
    resultados = []
    for secao in guia.split('\n## ')[1:]:
        titulo, _, texto = secao.partition('\n')
        pontos = 3 * len(consulta & termos(titulo)) + len(consulta & termos(texto))
        if pontos:
            resultados.append((pontos, {'fonte': 'GUIA-ASSISTENTE.md', 'titulo': titulo.strip(), 'texto': texto.strip()}))
    resultados.sort(key=lambda item: item[0], reverse=True)
    return [item for _, item in resultados[:3]]


def registrar(app, api, login_obrigatorio):
    @app.get("/assistente/estado")
    @login_obrigatorio
    def assistente_estado():
        return jsonify(ligado=bool(os.getenv("GEMINI_API_KEY")))

    @app.post("/assistente/sessao")
    @login_obrigatorio
    def assistente_sessao():
        chave = os.getenv("GEMINI_API_KEY", "").strip()
        if not chave:
            return jsonify(erro="Configure GEMINI_API_KEY no servidor para ativar o assistente."), 503
        modelo = os.getenv("GEMINI_LIVE_MODEL", "gemini-live-1")
        telas = telas_disponiveis()
        ferramentas = [{"function_declarations": declaracoes(telas)}]
        texto = instrucoes(telas)
        try:
            from google import genai
            agora = dt.datetime.now(dt.timezone.utc)
            cliente = genai.Client(api_key=chave, http_options={"api_version": "v1beta"})
            token = cliente.auth_tokens.create(config={
                "uses": 1,
                "expire_time": agora + dt.timedelta(minutes=30),
                "new_session_expire_time": agora + dt.timedelta(minutes=2),
                "live_connect_constraints": {"model": modelo, "config": {
                    "response_modalities": ["AUDIO"], "system_instruction": texto,
                    "tools": ferramentas, "input_audio_transcription": {},
                    "output_audio_transcription": {},
                }},
            })
        except Exception:
            log.exception("Falha ao iniciar o assistente Gemini")
            return jsonify(erro="Não foi possível iniciar o Gemini. Confira a configuração do servidor."), 503
        return jsonify(token=token.name, modelo=modelo, telas=telas,
                       instrucoes=texto, ferramentas=ferramentas)

    @app.get("/assistente/resumo")
    @login_obrigatorio
    def assistente_resumo():
        dados = api("GET", "/api/resumo").json()
        # Somente os indicadores gerais são compartilhados com o modelo.
        return jsonify({k: dados.get(k) for k in ("pessoas", "ajudas", "valor_total", "com_localizacao")})

    @app.get("/assistente/ajuda")
    @login_obrigatorio
    def assistente_ajuda():
        pergunta = request.args.get('q', '')[:300]
        return jsonify(fontes=buscar_guia(pergunta))
