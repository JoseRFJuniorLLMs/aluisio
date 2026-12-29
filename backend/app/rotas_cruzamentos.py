"""Cruzamentos internos da própria base: famílias (núcleos), possíveis parentes e eleitores.

Importante: opera EXCLUSIVAMENTE sobre o banco de dados desta instância (get_db).
Nunca acessa ou cruza dados com outros bancos/gabinetes.
"""
import math
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .cpf import so_digitos
from .db import get_db
from .seguranca import exigir_chave, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave), Depends(usuario_atual)])

_CONECTIVOS = {"de", "da", "do", "das", "dos", "e", "jr", "junior", "filho", "neto", "sobrinho", "ii", "iii"}
_SEM_NUMERO = {"", "sn", "s/n", "sem numero", "semnumero", "0"}


# ------------------------------------------------------------------ normalização
def _norm(texto: str | None) -> str:
    if not texto:
        return ""
    s = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    s = re.sub(r"[^a-z0-9\s]", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def _sobrenomes(nome: str | None) -> set[str]:
    tokens = _norm(nome).split()
    if len(tokens) <= 1:
        return set()
    return {t for t in tokens[1:] if len(t) >= 3 and t not in _CONECTIVOS}


def _tel_norm(telefone: str | None) -> str:
    d = so_digitos(telefone or "")
    if len(d) >= 12 and d.startswith("55"):
        d = d[2:]
    return d if len(d) >= 8 else ""


def _numero_norm(numero: str | None) -> str:
    n = _norm(numero)
    return "" if n in _SEM_NUMERO else n


def _chaves_endereco(p: models.Pessoa) -> set[str]:
    chaves = set()
    num = _numero_norm(p.numero)
    cep = so_digitos(p.cep or "")
    if len(cep) == 8 and num:
        chaves.add(f"cep:{cep}:{num}")
    log = _norm(p.logradouro)
    if log and num:
        log = re.sub(r"^(rua|r|avenida|av|travessa|tv|alameda|al|estrada|est|rodovia|rod|praca|pca)\s+", "", log).strip()
        bairro = _norm(p.bairro)
        if log:
            chaves.add(f"log:{log}:{num}:{bairro}")
    return chaves


def _dist_m(a: models.Pessoa, b: models.Pessoa) -> float | None:
    if None in (a.latitude, a.longitude, b.latitude, b.longitude):
        return None
    r_terra = 6_371_000.0
    lat1, lat2 = math.radians(a.latitude), math.radians(b.latitude)
    dlat = lat2 - lat1
    dlon = math.radians(b.longitude - a.longitude)
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * r_terra * math.asin(min(1.0, math.sqrt(h)))


def _idade(d: date | None) -> int | None:
    if not d:
        return None
    h = date.today()
    return h.year - d.year - ((h.month, h.day) < (d.month, d.day))


def _secao_chave(p: models.Pessoa) -> tuple[str, str]:
    return ((p.zona_eleitoral or "").strip(), (p.secao_eleitoral or "").strip())


def _resumo_pessoa(p: models.Pessoa, tot_ajudas: dict[int, tuple[int, float]]) -> dict:
    n, v = tot_ajudas.get(p.id, (0, 0.0))
    return {
        "id": p.id,
        "nome": p.nome,
        "cpf": p.cpf,
        "titulo_eleitor": p.titulo_eleitor,
        "zona_eleitoral": p.zona_eleitoral,
        "secao_eleitoral": p.secao_eleitoral,
        "bairro": p.bairro,
        "cidade": p.cidade,
        "telefone": p.telefone,
        "tem_foto": bool(p.foto_arquivo),
        "idade": _idade(p.data_nascimento),
        "ajudas": n,
        "valor": round(v, 2),
    }


def _carregar_base(db: Session):
    pessoas = db.scalars(select(models.Pessoa).order_by(models.Pessoa.nome)).all()
    por_id = {p.id: p for p in pessoas}
    vinculos = db.scalars(select(models.Vinculo)).all()
    tot_ajudas = {
        pid: (int(n), float(v or 0))
        for pid, n, v in db.execute(
            select(
                models.Ajuda.pessoa_id,
                func.count(models.Ajuda.id),
                func.coalesce(func.sum(models.Ajuda.valor), 0),
            ).group_by(models.Ajuda.pessoa_id)
        ).all()
    }
    pedidos_abertos = dict(
        db.execute(
            select(models.Pedido.pessoa_id, func.count(models.Pedido.id))
            .where(models.Pedido.status.in_(("pendente", "andamento")))
            .group_by(models.Pedido.pessoa_id)
        ).all()
    )
    return pessoas, por_id, vinculos, tot_ajudas, pedidos_abertos


# ------------------------------------------------------------------ núcleos familiares
def _calcular_nucleos(
    por_id: dict[int, models.Pessoa],
    vinculos: list[models.Vinculo],
    tot_ajudas: dict[int, tuple[int, float]],
    pedidos_abertos: dict[int, int],
) -> tuple[list[dict], dict[int, int]]:
    pai: dict[int, int] = {}

    def achar(x: int) -> int:
        pai.setdefault(x, x)
        while pai[x] != x:
            pai[x] = pai[pai[x]]
            x = pai[x]
        return x

    def unir(a: int, b: int):
        ra, rb = achar(a), achar(b)
        if ra != rb:
            if ra < rb:
                pai[rb] = ra
            else:
                pai[ra] = rb

    ligacoes_por_pessoa: dict[int, list[str]] = defaultdict(list)
    for v in vinculos:
        if v.pessoa_id in por_id and v.parente_id in por_id:
            unir(v.pessoa_id, v.parente_id)
            ligacoes_por_pessoa[v.pessoa_id].append(v.parentesco)
            ligacoes_por_pessoa[v.parente_id].append(v.parentesco)

    grupos: dict[int, list[int]] = defaultdict(list)
    for pid in pai:
        grupos[achar(pid)].append(pid)

    nucleos = []
    pessoa_para_nucleo: dict[int, int] = {}
    for root, ids in grupos.items():
        if len(ids) < 2:
            continue
        ids.sort(key=lambda i: por_id[i].nome.lower())
        nid = min(ids)
        membros = []
        secoes_cnt: Counter[tuple[str, str]] = Counter()
        bairros_set: set[str] = set()
        sobrenomes_cnt: Counter[str] = Counter()
        com_titulo = 0
        aptos_idade = 0
        total_ajudas = 0
        valor_total = 0.0
        total_pedidos = 0

        for pid in ids:
            pessoa_para_nucleo[pid] = nid
            p = por_id[pid]
            res = _resumo_pessoa(p, tot_ajudas)
            res["parentescos"] = sorted(set(ligacoes_por_pessoa[pid]))
            membros.append(res)
            if p.titulo_eleitor:
                com_titulo += 1
            if res["idade"] is not None and res["idade"] >= 16:
                aptos_idade += 1
            total_ajudas += res["ajudas"]
            valor_total += res["valor"]
            total_pedidos += int(pedidos_abertos.get(pid, 0))
            if p.bairro:
                bairros_set.add(p.bairro)
            z, s = _secao_chave(p)
            if z or s:
                secoes_cnt[(z, s)] += 1
            for sob in _sobrenomes(p.nome):
                sobrenomes_cnt[sob] += 1

        # Título amigável para o núcleo
        if sobrenomes_cnt:
            sob_top, qtd_sob = sobrenomes_cnt.most_common(1)[0]
            if qtd_sob >= 2:
                nome_familia = f"Família {sob_top.title()}"
            else:
                nome_familia = f"Família de {por_id[ids[0]].nome.split()[0]}"
        else:
            nome_familia = f"Família de {por_id[ids[0]].nome.split()[0]}"

        secoes = [
            {"zona": z, "secao": s, "qtd": qtd}
            for (z, s), qtd in secoes_cnt.most_common()
        ]
        qtd_com_secao = sum(secoes_cnt.values())
        mesma_secao = len(secoes) == 1 and qtd_com_secao >= 2

        nucleos.append({
            "id": nid,
            "nome_familia": nome_familia,
            "total_membros": len(ids),
            "com_titulo": com_titulo,
            "sem_titulo": len(ids) - com_titulo,
            "aptos_idade": aptos_idade,
            "secoes": secoes,
            "mesma_secao": mesma_secao,
            "bairros": sorted(bairros_set),
            "total_ajudas": total_ajudas,
            "valor_total": round(valor_total, 2),
            "pedidos_abertos": total_pedidos,
            "membros": membros,
        })

    nucleos.sort(key=lambda x: (-x["com_titulo"], -x["valor_total"], -x["total_membros"], x["nome_familia"]))
    return nucleos, pessoa_para_nucleo


# ------------------------------------------------------------------ sugestões de familiares
def _avaliar_par(
    a: models.Pessoa,
    b: models.Pessoa,
    meta_a: dict,
    meta_b: dict,
    mesmo_tel: bool,
    mesmo_end: bool,
) -> dict | None:
    motivos = []
    score = 0
    sobs_comuns = sorted(meta_a["sobs"] & meta_b["sobs"])
    mesmo_bairro = bool(meta_a["bairro"] and meta_a["bairro"] == meta_b["bairro"])
    za, sa = meta_a["secao"]
    zb, sb = meta_b["secao"]
    mesma_secao = bool((za or sa) and (za, sa) == (zb, sb))
    dist = _dist_m(a, b)

    if mesmo_tel:
        motivos.append("Mesmo telefone")
        score += 5
    if mesmo_end:
        motivos.append("Mesmo endereço")
        score += 5
    if dist is not None and dist <= 50:
        motivos.append(f"Perto no mapa ({int(round(dist))} m)")
        score += 4
    elif dist is not None and dist <= 120 and sobs_comuns:
        motivos.append(f"Mesma rua/quadra ({int(round(dist))} m)")
        score += 2
    if sobs_comuns:
        sob_txt = ", ".join(s.title() for s in sobs_comuns[:3])
        if mesma_secao:
            motivos.append(f"Mesma seção + sobrenome ({sob_txt})")
            score += 4
        elif mesmo_bairro:
            motivos.append(f"Mesmo bairro + sobrenome ({sob_txt})")
            score += 3
        elif len(sobs_comuns) >= 2:
            motivos.append(f"Sobrenomes em comum ({sob_txt})")
            score += 2
        elif mesmo_tel or mesmo_end or (dist is not None and dist <= 120):
            motivos.append(f"Sobrenome em comum ({sob_txt})")
            score += 2

    if not motivos:
        return None

    if mesmo_tel or mesmo_end or (mesma_secao and sobs_comuns) or score >= 6:
        confianca = "alta"
    elif score >= 4:
        confianca = "media"
    else:
        confianca = "baixa"

    return {
        "score": score,
        "confianca": confianca,
        "motivos": motivos,
        "distancia_m": int(round(dist)) if dist is not None else None,
        "mesma_secao": mesma_secao,
    }


def _gerar_sugestoes(
    pessoas: list[models.Pessoa],
    por_id: dict[int, models.Pessoa],
    vinculos: list[models.Vinculo],
    tot_ajudas: dict[int, tuple[int, float]],
    limite: int = 200,
    pessoa_alvo: int | None = None,
) -> list[dict]:
    ja_ligados = {
        (min(v.pessoa_id, v.parente_id), max(v.pessoa_id, v.parente_id))
        for v in vinculos
    }

    meta = {}
    por_tel: dict[str, list[int]] = defaultdict(list)
    por_end: dict[str, list[int]] = defaultdict(list)
    por_sob: dict[str, list[int]] = defaultdict(list)
    com_geo: list[models.Pessoa] = []

    for p in pessoas:
        tel = _tel_norm(p.telefone)
        ends = _chaves_endereco(p)
        sobs = _sobrenomes(p.nome)
        meta[p.id] = {
            "tel": tel,
            "ends": ends,
            "sobs": sobs,
            "bairro": _norm(p.bairro),
            "secao": _secao_chave(p),
        }
        if tel:
            por_tel[tel].append(p.id)
        for e in ends:
            por_end[e].append(p.id)
        for s in sobs:
            por_sob[s].append(p.id)
        if p.latitude is not None and p.longitude is not None:
            com_geo.append(p)

    # Coleta apenas pares candidatos via índices invertidos + grade geográfica
    candidatos: set[tuple[int, int]] = set()
    pares_tel: set[tuple[int, int]] = set()
    pares_end: set[tuple[int, int]] = set()

    def add_par(i: int, j: int, origem: set[tuple[int, int]] | None = None):
        if i == j:
            return
        if pessoa_alvo is not None and pessoa_alvo not in (i, j):
            return
        par = (i, j) if i < j else (j, i)
        if par in ja_ligados:
            return
        candidatos.add(par)
        if origem is not None:
            origem.add(par)

    for ids in por_tel.values():
        if len(ids) <= 25:
            for idx, i in enumerate(ids):
                for j in ids[idx + 1:]:
                    add_par(i, j, pares_tel)

    for ids in por_end.values():
        if len(ids) <= 25:
            for idx, i in enumerate(ids):
                for j in ids[idx + 1:]:
                    add_par(i, j, pares_end)

    for ids in por_sob.values():
        # Evita explosão quadrática em sobrenomes muito comuns (ainda checados por tel/end/geo)
        if len(ids) <= 80:
            for idx, i in enumerate(ids):
                for j in ids[idx + 1:]:
                    add_par(i, j)

    # Grade aproximada (~150 m) para detectar proximidade sem O(n²)
    celula = 0.0015
    grade: dict[tuple[int, int], list[int]] = defaultdict(list)
    for p in com_geo:
        cx, cy = int(p.latitude / celula), int(p.longitude / celula)
        grade[(cx, cy)].append(p.id)
    for (cx, cy), ids in grade.items():
        vizinhos = []
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                vizinhos.extend(grade.get((cx + dx, cy + dy), ()))
        if len(vizinhos) > 80:
            continue
        for i in ids:
            for j in vizinhos:
                if i < j:
                    add_par(i, j)

    out = []
    for i, j in candidatos:
        a, b = por_id[i], por_id[j]
        av = _avaliar_par(a, b, meta[i], meta[j], (i, j) in pares_tel, (i, j) in pares_end)
        if not av:
            continue
        out.append({
            **av,
            "pessoa_a": _resumo_pessoa(a, tot_ajudas),
            "pessoa_b": _resumo_pessoa(b, tot_ajudas),
        })

    ordem_conf = {"alta": 0, "media": 1, "baixa": 2}
    out.sort(key=lambda x: (ordem_conf[x["confianca"]], -x["score"], x["pessoa_a"]["nome"], x["pessoa_b"]["nome"]))
    return out[:limite]


# ------------------------------------------------------------------ títulos duplicados
def _titulos_duplicados(
    pessoas: list[models.Pessoa],
    tot_ajudas: dict[int, tuple[int, float]],
) -> list[dict]:
    grupos: dict[str, list[models.Pessoa]] = defaultdict(list)
    for p in pessoas:
        if p.titulo_eleitor:
            grupos[p.titulo_eleitor].append(p)
    out = []
    for titulo, lista in grupos.items():
        if len(lista) >= 2:
            out.append({
                "titulo_eleitor": titulo,
                "pessoas": [_resumo_pessoa(p, tot_ajudas) for p in lista],
            })
    return sorted(out, key=lambda x: (-len(x["pessoas"]), x["titulo_eleitor"]))


# ------------------------------------------------------------------ cruzamento por seção
def _secoes_cruzadas(
    pessoas: list[models.Pessoa],
    pessoa_para_nucleo: dict[int, int],
    tot_ajudas: dict[int, tuple[int, float]],
) -> list[dict]:
    grupos: dict[tuple[str, str], dict] = defaultdict(lambda: {
        "total_pessoas": 0, "com_titulo": 0, "em_familia": 0, "sem_familia": 0,
        "nucleos": set(), "total_ajudas": 0, "valor_total": 0.0,
    })
    for p in pessoas:
        k = _secao_chave(p)
        g = grupos[k]
        g["total_pessoas"] += 1
        if p.titulo_eleitor:
            g["com_titulo"] += 1
        nid = pessoa_para_nucleo.get(p.id)
        if nid is not None:
            g["em_familia"] += 1
            g["nucleos"].add(nid)
        else:
            g["sem_familia"] += 1
        n, v = tot_ajudas.get(p.id, (0, 0.0))
        g["total_ajudas"] += n
        g["valor_total"] += v

    out = []
    for (z, s), g in grupos.items():
        out.append({
            "zona": z,
            "secao": s,
            "total_pessoas": g["total_pessoas"],
            "com_titulo": g["com_titulo"],
            "em_familia": g["em_familia"],
            "sem_familia": g["sem_familia"],
            "qtd_nucleos": len(g["nucleos"]),
            "total_ajudas": g["total_ajudas"],
            "valor_total": round(g["valor_total"], 2),
        })
    return sorted(
        out,
        key=lambda x: (not (x["zona"] or x["secao"]), -x["qtd_nucleos"], -x["com_titulo"], -x["total_pessoas"], x["zona"], x["secao"]),
    )


# ------------------------------------------------------------------ endpoints
@r.get("/cruzamentos")
def cruzamentos(
    q: str = "",
    bairro: str = "",
    zona: str = "",
    secao: str = "",
    confianca: str = "",
    db: Session = Depends(get_db),
):
    pessoas, por_id, vinculos, tot_ajudas, pedidos_abertos = _carregar_base(db)
    nucleos, pessoa_para_nucleo = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
    sugestoes_todas = _gerar_sugestoes(pessoas, por_id, vinculos, tot_ajudas)
    duplicados = _titulos_duplicados(pessoas, tot_ajudas)
    secoes = _secoes_cruzadas(pessoas, pessoa_para_nucleo, tot_ajudas)

    # Opções de filtro (antes de filtrar)
    bairros_cad = [b for (b,) in db.execute(select(models.Bairro.nome)).all() if b]
    opcoes = {
        "bairros": sorted(set(bairros_cad) | {p.bairro for p in pessoas if p.bairro}),
        "zonas": sorted({p.zona_eleitoral for p in pessoas if p.zona_eleitoral}),
        "secoes": sorted({p.secao_eleitoral for p in pessoas if p.secao_eleitoral}),
    }

    # KPIs globais
    kpis = {
        "total_pessoas": len(pessoas),
        "total_com_titulo": sum(1 for p in pessoas if p.titulo_eleitor),
        "total_nucleos": len(nucleos),
        "pessoas_em_familia": len(pessoa_para_nucleo),
        "eleitores_em_familia": sum(n["com_titulo"] for n in nucleos),
        "nucleos_mesma_secao": sum(1 for n in nucleos if n["mesma_secao"]),
        "total_sugestoes": len(sugestoes_todas),
        "sugestoes_alta": sum(1 for s in sugestoes_todas if s["confianca"] == "alta"),
        "titulos_duplicados": len(duplicados),
    }

    # Aplicação de filtros
    qn = _norm(q)
    bn = _norm(bairro)
    zn = zona.strip()
    sn = secao.strip()
    cf = confianca.strip().lower()

    def membro_bate(m: dict) -> bool:
        if qn and qn not in _norm(m["nome"]) and qn not in _norm(m["bairro"]) and (not so_digitos(q) or so_digitos(q) not in (m["cpf"] or "") + (m["titulo_eleitor"] or "")):
            return False
        if bn and _norm(m["bairro"]) != bn:
            return False
        if zn and (m["zona_eleitoral"] or "").strip() != zn:
            return False
        if sn and (m["secao_eleitoral"] or "").strip() != sn:
            return False
        return True

    if any((qn, bn, zn, sn)):
        nucleos_filtrados = [
            n for n in nucleos
            if (qn and qn in _norm(n["nome_familia"])) or any(membro_bate(m) for m in n["membros"])
        ]
        sugestoes_filtradas = [
            s for s in sugestoes_todas
            if membro_bate(s["pessoa_a"]) or membro_bate(s["pessoa_b"])
        ]
        secoes_filtradas = [
            sc for sc in secoes
            if (not zn or sc["zona"] == zn) and (not sn or sc["secao"] == sn)
        ]
    else:
        nucleos_filtrados = nucleos
        sugestoes_filtradas = sugestoes_todas
        secoes_filtradas = secoes

    if cf in ("alta", "media", "baixa"):
        sugestoes_filtradas = [s for s in sugestoes_filtradas if s["confianca"] == cf]

    return {
        "kpis": kpis,
        "opcoes": opcoes,
        "nucleos": nucleos_filtrados,
        "sugestoes": sugestoes_filtradas,
        "secoes": secoes_filtradas,
        "duplicados": duplicados,
    }


@r.get("/pessoas/{pessoa_id}/cruzamentos")
def cruzamentos_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    pessoas, por_id, vinculos, tot_ajudas, pedidos_abertos = _carregar_base(db)
    alvo = por_id.get(pessoa_id)
    if not alvo:
        raise HTTPException(404, "Pessoa não encontrada.")

    nucleos, pessoa_para_nucleo = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
    nid = pessoa_para_nucleo.get(pessoa_id)
    nucleo = next((n for n in nucleos if n["id"] == nid), None) if nid is not None else None

    sugestoes_raw = _gerar_sugestoes(pessoas, por_id, vinculos, tot_ajudas, limite=20, pessoa_alvo=pessoa_id)
    sugestoes = []
    for s in sugestoes_raw:
        outro = s["pessoa_b"] if s["pessoa_a"]["id"] == pessoa_id else s["pessoa_a"]
        sugestoes.append({
            "pessoa": outro,
            "confianca": s["confianca"],
            "score": s["score"],
            "motivos": s["motivos"],
            "mesma_secao": s["mesma_secao"],
            "distancia_m": s["distancia_m"],
        })

    duplicado_com = []
    if alvo.titulo_eleitor:
        duplicado_com = [
            _resumo_pessoa(p, tot_ajudas)
            for p in pessoas
            if p.id != pessoa_id and p.titulo_eleitor == alvo.titulo_eleitor
        ]

    return {
        "nucleo": nucleo,
        "sugestoes": sugestoes,
        "titulo_duplicado_com": duplicado_com,
    }
