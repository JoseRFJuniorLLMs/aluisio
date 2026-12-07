"""Localização automática pelo endereço (OpenStreetMap Nominatim) e CEP (ViaCEP).

Tenta do mais preciso para o menos preciso: rua + número, rua, CEP, bairro e cidade.
O Nominatim público aceita no máximo 1 consulta por segundo.
"""
import json
import logging
import threading
import time
import urllib.parse
import urllib.request

from .config import settings
from .cpf import so_digitos

log = logging.getLogger("geocode")
_UA = "aluisio-cadastro/1.0"
_trava = threading.Lock()
_ultima = 0.0


def _get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": _UA, "Accept-Language": "pt-BR"})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read().decode("utf-8"))


def _nominatim(params: dict) -> tuple[float, float] | None:
    global _ultima
    params = {k: v for k, v in params.items() if v} | {
        "format": "json", "limit": 1, "countrycodes": "br",
    }
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(params)
    with _trava:
        espera = 1.1 - (time.monotonic() - _ultima)
        if espera > 0:
            time.sleep(espera)
        try:
            dados = _get_json(url)
        except Exception as e:  # rede, limite de uso etc.
            log.warning("Nominatim falhou: %s", e)
            dados = []
        finally:
            _ultima = time.monotonic()
    if dados:
        return float(dados[0]["lat"]), float(dados[0]["lon"])
    return None


def completar_por_cep(p) -> None:
    """Preenche rua, bairro, cidade e UF vazios a partir do CEP."""
    cep = so_digitos(p.cep)
    if len(cep) != 8 or (p.logradouro and p.cidade and p.uf and p.bairro):
        return
    try:
        d = _get_json(f"https://viacep.com.br/ws/{cep}/json/")
    except Exception as e:
        log.warning("ViaCEP falhou: %s", e)
        return
    if d.get("erro"):
        return
    p.logradouro = p.logradouro or d.get("logradouro") or None
    p.bairro = p.bairro or d.get("bairro") or None
    p.cidade = p.cidade or d.get("localidade") or None
    p.uf = p.uf or d.get("uf") or None


def localizar(p) -> tuple[float, float] | None:
    completar_por_cep(p)
    # Sem cidade informada, assume a cidade do gabinete (padrão: Eirunepé/AM).
    cidade = p.cidade or settings.cidade_padrao
    uf = p.uf or (settings.uf_padrao if not p.cidade else None)
    cep = so_digitos(p.cep)
    cep_fmt = f"{cep[:5]}-{cep[5:]}" if len(cep) == 8 else None
    tentativas = []
    if p.logradouro and cidade:
        rua = f"{p.numero} {p.logradouro}" if p.numero else p.logradouro
        tentativas.append({"street": rua, "city": cidade, "state": uf})
        if p.numero:
            tentativas.append({"street": p.logradouro, "city": cidade, "state": uf})
        tentativas.append({"q": ", ".join(filter(None, [p.logradouro, p.numero, p.bairro, cidade, uf, "Brasil"]))})
    if cep_fmt:
        tentativas.append({"postalcode": cep_fmt, "country": "Brasil"})
    if p.bairro and cidade:
        tentativas.append({"q": ", ".join(filter(None, [p.bairro, cidade, uf, "Brasil"]))})
    if cidade:
        tentativas.append({"city": cidade, "state": uf})
    for params in tentativas:
        ponto = _nominatim(params)
        if ponto:
            return ponto
    return None
