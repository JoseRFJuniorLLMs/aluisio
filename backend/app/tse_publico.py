"""Leitura e agregação descritiva de resultados públicos do TSE.

Este módulo trabalha exclusivamente com arquivos públicos de totalização.
Não importa, consulta ou cruza cadastro individual de pessoas atendidas.
"""
from __future__ import annotations

import csv
import io
import zipfile
from collections import defaultdict
from typing import BinaryIO

ANOS_SUPORTADOS = {2022, 2024}
ALIASES = {
    "ano": ("ANO_ELEICAO",),
    "uf": ("SG_UF",),
    "codigo_municipio": ("CD_MUNICIPIO",),
    "municipio": ("NM_MUNICIPIO",),
    "zona": ("NR_ZONA",),
    "secao": ("NR_SECAO",),
    "cargo": ("DS_CARGO",),
    "numero_votavel": ("NR_VOTAVEL",),
    "nome_votavel": ("NM_VOTAVEL",),
    "votos": ("QT_VOTOS", "QT_VOTOS_NOMINAIS"),
}


class ArquivoTSEInvalido(ValueError):
    """Arquivo não corresponde ao leiaute esperado de resultados do TSE."""


def _texto(valor: object) -> str:
    return str(valor or "").strip()


def _inteiro(valor: object, campo: str) -> int:
    texto = _texto(valor)
    try:
        return int(texto)
    except (TypeError, ValueError):
        raise ArquivoTSEInvalido(f"Valor inválido no campo {campo}: {texto!r}") from None


def _resolver_colunas(campos: list[str]) -> dict[str, str]:
    disponiveis = {c.strip().upper(): c for c in campos}
    resolvidas = {}
    for destino, alternativas in ALIASES.items():
        coluna = next((disponiveis[a] for a in alternativas if a in disponiveis), None)
        if coluna is None:
            raise ArquivoTSEInvalido(
                "Coluna obrigatória ausente: " + " ou ".join(alternativas)
            )
        resolvidas[destino] = coluna
    return resolvidas


def _abrir_csv(conteudo: bytes):
    """Aceita CSV simples ou ZIP contendo um CSV de resultados."""
    if conteudo[:2] == b"PK":
        try:
            with zipfile.ZipFile(io.BytesIO(conteudo)) as arquivo_zip:
                candidatos = [n for n in arquivo_zip.namelist()
                              if n.lower().endswith(".csv") and not n.endswith("/")]
                if len(candidatos) != 1:
                    raise ArquivoTSEInvalido(
                        "O ZIP deve conter exatamente um CSV. Extraia o arquivo desejado e envie-o separadamente."
                    )
                conteudo = arquivo_zip.read(candidatos[0])
        except zipfile.BadZipFile:
            raise ArquivoTSEInvalido("Arquivo ZIP inválido.") from None
    try:
        texto = conteudo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = conteudo.decode("latin-1")
    amostra = texto[:8192]
    try:
        dialeto = csv.Sniffer().sniff(amostra, delimiters=";,	")
    except csv.Error:
        dialeto = csv.excel
        dialeto.delimiter = ";"
    return csv.DictReader(io.StringIO(texto), dialect=dialeto)


def agregar_resultados(conteudo: bytes, ano_esperado: int | None = None) -> dict:
    """Retorna totais agregados por município/zona/seção/cargo e votável."""
    leitor = _abrir_csv(conteudo)
    if not leitor.fieldnames:
        raise ArquivoTSEInvalido("CSV sem cabeçalho.")
    colunas = _resolver_colunas(leitor.fieldnames)

    totais = defaultdict(int)
    linhas_lidas = 0
    linhas_ignoradas = 0
    anos_encontrados = set()
    municipios = {}

    for linha in leitor:
        try:
            ano = _inteiro(linha.get(colunas["ano"]), "ANO_ELEICAO")
            if ano not in ANOS_SUPORTADOS:
                linhas_ignoradas += 1
                continue
            if ano_esperado and ano != ano_esperado:
                linhas_ignoradas += 1
                continue
            votos = _inteiro(linha.get(colunas["votos"]), colunas["votos"])
            if votos < 0:
                raise ArquivoTSEInvalido("Quantidade de votos não pode ser negativa.")
            uf = _texto(linha.get(colunas["uf"])).upper()
            codigo = _texto(linha.get(colunas["codigo_municipio"]))
            municipio = _texto(linha.get(colunas["municipio"]))
            zona = _texto(linha.get(colunas["zona"]))
            secao = _texto(linha.get(colunas["secao"]))
            cargo = _texto(linha.get(colunas["cargo"]))
            numero = _texto(linha.get(colunas["numero_votavel"]))
            nome = _texto(linha.get(colunas["nome_votavel"]))
            if not all((uf, codigo, municipio, zona, secao, cargo)):
                linhas_ignoradas += 1
                continue
            chave = (ano, uf, codigo, municipio, zona, secao, cargo, numero, nome)
            totais[chave] += votos
            anos_encontrados.add(ano)
            municipios[(ano, uf, codigo)] = municipio
            linhas_lidas += 1
        except (ValueError, TypeError):
            raise

    if not linhas_lidas:
        raise ArquivoTSEInvalido(
            "Nenhuma linha válida de 2022 ou 2024 foi encontrada. Confira se enviou o arquivo de votação por seção."
        )

    resultados = [
        {
            "ano": k[0], "uf": k[1], "codigo_municipio": k[2],
            "municipio": k[3], "zona": k[4], "secao": k[5],
            "cargo": k[6], "numero_votavel": k[7],
            "nome_votavel": k[8], "votos": votos,
        }
        for k, votos in sorted(totais.items())
    ]
    por_secao = defaultdict(int)
    por_zona = defaultdict(int)
    por_municipio = defaultdict(int)
    for item in resultados:
        base = (item["ano"], item["uf"], item["codigo_municipio"])
        por_secao[base + (item["zona"], item["secao"])] += item["votos"]
        por_zona[base + (item["zona"],)] += item["votos"]
        por_municipio[base] += item["votos"]

    return {
        "fonte": "Tribunal Superior Eleitoral — resultados públicos por seção",
        "anos": sorted(anos_encontrados),
        "linhas_processadas": linhas_lidas,
        "linhas_ignoradas": linhas_ignoradas,
        "total_votos_registrados": sum(por_municipio.values()),
        "totais_municipio": [
            {"ano": k[0], "uf": k[1], "codigo_municipio": k[2],
             "municipio": municipios[k], "votos_registrados": v}
            for k, v in sorted(por_municipio.items())
        ],
        "totais_zona": [
            {"ano": k[0], "uf": k[1], "codigo_municipio": k[2],
             "zona": k[3], "votos_registrados": v}
            for k, v in sorted(por_zona.items())
        ],
        "totais_secao": [
            {"ano": k[0], "uf": k[1], "codigo_municipio": k[2],
             "zona": k[3], "secao": k[4], "votos_registrados": v}
            for k, v in sorted(por_secao.items())
        ],
        "resultados_por_votavel": resultados,
    }
