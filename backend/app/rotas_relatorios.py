"""Painel com gráficos, relatórios e dados por seção eleitoral."""
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .db import get_db
from .seguranca import auditar, exigir_admin, exigir_chave, ip_cliente, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave)])


def _d(v) -> float:
    return float(v or 0)


def _meses(fim: date, n: int = 12) -> list[str]:
    ano, mes = fim.year, fim.month
    out = []
    for _ in range(n):
        out.append(f"{ano:04d}-{mes:02d}")
        mes -= 1
        if mes == 0:
            ano, mes = ano - 1, 12
    return out[::-1]


def _secao(p) -> str:
    if p.zona_eleitoral or p.secao_eleitoral:
        return f"Zona {p.zona_eleitoral or '?'} · Seção {p.secao_eleitoral or '?'}"
    return "Sem seção"


@r.get("/painel", dependencies=[Depends(exigir_admin)])
def painel(inicio: date | None = None, fim: date | None = None, db: Session = Depends(get_db)):
    hoje = date.today()
    fim = fim or hoje
    inicio = inicio or fim.replace(day=1)
    ini12 = date(fim.year - 1, fim.month, 1) + timedelta(days=32)
    ini12 = ini12.replace(day=1)
    pessoas = {p.id: p for p in db.scalars(select(models.Pessoa)).all()}
    ajudas = db.scalars(select(models.Ajuda).where(models.Ajuda.data >= min(ini12, inicio), models.Ajuda.data <= fim)).all()
    no_periodo = [a for a in ajudas if inicio <= a.data <= fim]

    # por mês (12 meses)
    meses = _meses(fim)
    pm = {m: {"mes": m, "valor": 0.0, "ajudas": 0, "pessoas": set()} for m in meses}
    for a in ajudas:
        m = f"{a.data.year:04d}-{a.data.month:02d}"
        if m in pm:
            pm[m]["valor"] += _d(a.valor)
            pm[m]["ajudas"] += 1
            pm[m]["pessoas"].add(a.pessoa_id)
    por_mes = [{**v, "pessoas": len(v["pessoas"])} for v in pm.values()]

    def agrupar(chave):
        g = defaultdict(lambda: {"valor": 0.0, "ajudas": 0, "pessoas": set()})
        for a in no_periodo:
            k = chave(a)
            g[k]["valor"] += _d(a.valor)
            g[k]["ajudas"] += 1
            g[k]["pessoas"].add(a.pessoa_id)
        return sorted(({"nome": k, "valor": v["valor"], "ajudas": v["ajudas"], "pessoas": len(v["pessoas"])}
                       for k, v in g.items()), key=lambda x: (-x["valor"], -x["ajudas"]))

    por_tipo = agrupar(lambda a: a.tipo or "Sem tipo")
    por_bairro = agrupar(lambda a: (pessoas.get(a.pessoa_id).bairro if pessoas.get(a.pessoa_id) else None) or "Sem bairro")
    nomes_u = dict(db.execute(select(models.Usuario.id, models.Usuario.nome)).all())
    por_usuario = agrupar(lambda a: nomes_u.get(a.registrado_por_id) or "Antes dos usuários")

    # por seção eleitoral (todas as pessoas, valor de todo o histórico)
    tot = dict(db.execute(select(models.Ajuda.pessoa_id, func.coalesce(func.sum(models.Ajuda.valor), 0))
                          .group_by(models.Ajuda.pessoa_id)).all())
    sec = defaultdict(lambda: {"pessoas": 0, "valor": 0.0, "zona": None, "secao": None})
    for p in pessoas.values():
        k = _secao(p)
        sec[k]["pessoas"] += 1
        sec[k]["valor"] += _d(tot.get(p.id))
        sec[k]["zona"], sec[k]["secao"] = p.zona_eleitoral, p.secao_eleitoral
    por_secao = sorted(({"nome": k, **v} for k, v in sec.items()), key=lambda x: (x["nome"] == "Sem seção", -x["pessoas"]))

    # lideranças (quem mais indicou)
    ind = defaultdict(int)
    for p in pessoas.values():
        if p.indicado_por_id:
            ind[p.indicado_por_id] += 1
    liderancas = sorted(({"id": i, "nome": pessoas[i].nome, "bairro": pessoas[i].bairro, "indicados": n}
                         for i, n in ind.items() if i in pessoas), key=lambda x: -x["indicados"])[:10]

    pedidos = dict(db.execute(select(models.Pedido.status, func.count(models.Pedido.id)).group_by(models.Pedido.status)).all())
    return {
        "inicio": inicio, "fim": fim,
        "kpis": {
            "valor": sum(_d(a.valor) for a in no_periodo),
            "ajudas": len(no_periodo),
            "pessoas_atendidas": len({a.pessoa_id for a in no_periodo}),
            "novos_cadastros": sum(1 for p in pessoas.values() if p.criado_em and inicio <= p.criado_em.date() <= fim),
            "total_pessoas": len(pessoas),
            "pedidos_abertos": pedidos.get("pendente", 0) + pedidos.get("andamento", 0),
        },
        "por_mes": por_mes, "por_tipo": por_tipo, "por_bairro": por_bairro[:12], "por_usuario": por_usuario,
        "por_secao": por_secao, "liderancas": liderancas,
        "pedidos": {s: pedidos.get(s, 0) for s in ("pendente", "andamento", "resolvido", "nao_atendido")},
    }


@r.get("/relatorio/opcoes", dependencies=[Depends(exigir_admin)])
def opcoes(db: Session = Depends(get_db)):
    def distintos(col):
        return [v for (v,) in db.execute(select(col).where(col.is_not(None)).distinct().order_by(col)).all() if v]
    return {
        "bairros": distintos(models.Pessoa.bairro),
        "tipos": distintos(models.Ajuda.tipo),
        "zonas": distintos(models.Pessoa.zona_eleitoral),
        "secoes": distintos(models.Pessoa.secao_eleitoral),
    }


@r.get("/relatorio/ajudas")
def relatorio_ajudas(
    inicio: date | None = None, fim: date | None = None, bairro: str | None = None,
    tipo: str | None = None, zona: str | None = None, secao: str | None = None,
    u: models.Usuario = Depends(exigir_admin), ip: str = Depends(ip_cliente), db: Session = Depends(get_db),
):
    q = select(models.Ajuda, models.Pessoa).join(models.Pessoa, models.Pessoa.id == models.Ajuda.pessoa_id)
    if inicio:
        q = q.where(models.Ajuda.data >= inicio)
    if fim:
        q = q.where(models.Ajuda.data <= fim)
    if bairro:
        q = q.where(models.Pessoa.bairro == bairro)
    if tipo:
        q = q.where(models.Ajuda.tipo == tipo)
    if zona:
        q = q.where(models.Pessoa.zona_eleitoral == zona)
    if secao:
        q = q.where(models.Pessoa.secao_eleitoral == secao)
    nomes_u = dict(db.execute(select(models.Usuario.id, models.Usuario.nome)).all())
    linhas = [{
        "data": a.data, "pessoa_id": p.id, "nome": p.nome, "cpf": p.cpf, "titulo": p.titulo_eleitor,
        "zona": p.zona_eleitoral, "secao": p.secao_eleitoral, "bairro": p.bairro, "telefone": p.telefone,
        "tipo": a.tipo, "descricao": a.descricao, "valor": _d(a.valor),
        "registrado_por": nomes_u.get(a.registrado_por_id),
    } for a, p in db.execute(q.order_by(models.Ajuda.data, models.Pessoa.nome)).all()]
    auditar(db, u, "gerou relatório", "relatorio", None,
            {"tipo": "ajudas", "filtros": {"inicio": inicio, "fim": fim, "bairro": bairro, "tipo": tipo, "zona": zona, "secao": secao}}, ip)
    db.commit()
    return {"linhas": linhas, "total_valor": sum(l["valor"] for l in linhas), "total_ajudas": len(linhas),
            "pessoas": len({l["pessoa_id"] for l in linhas})}


@r.get("/relatorio/pessoas")
def relatorio_pessoas(
    bairro: str | None = None, zona: str | None = None, secao: str | None = None,
    u: models.Usuario = Depends(exigir_admin), ip: str = Depends(ip_cliente), db: Session = Depends(get_db),
):
    q = select(models.Pessoa)
    if bairro:
        q = q.where(models.Pessoa.bairro == bairro)
    if zona:
        q = q.where(models.Pessoa.zona_eleitoral == zona)
    if secao:
        q = q.where(models.Pessoa.secao_eleitoral == secao)
    pessoas = db.scalars(q.order_by(models.Pessoa.nome)).all()
    tot = {pid: (n, v, ul) for pid, n, v, ul in db.execute(
        select(models.Ajuda.pessoa_id, func.count(models.Ajuda.id), func.coalesce(func.sum(models.Ajuda.valor), 0),
               func.max(models.Ajuda.data)).group_by(models.Ajuda.pessoa_id)).all()}
    linhas = []
    for p in pessoas:
        n, v, ul = tot.get(p.id, (0, 0, None))
        linhas.append({
            "nome": p.nome, "cpf": p.cpf, "titulo": p.titulo_eleitor, "zona": p.zona_eleitoral,
            "secao": p.secao_eleitoral, "nascimento": p.data_nascimento, "telefone": p.telefone,
            "endereco": ", ".join(x for x in (p.logradouro, p.numero) if x), "bairro": p.bairro,
            "ajudas": n, "valor": _d(v), "ultima_ajuda": ul,
        })
    auditar(db, u, "gerou relatório", "relatorio", None,
            {"tipo": "pessoas", "filtros": {"bairro": bairro, "zona": zona, "secao": secao}}, ip)
    db.commit()
    return {"linhas": linhas, "total_valor": sum(l["valor"] for l in linhas), "total_pessoas": len(linhas)}


@r.get("/secoes", dependencies=[Depends(usuario_atual)])
def secoes(db: Session = Depends(get_db)):
    """Pessoas e valor por zona/seção eleitoral."""
    tot = dict(db.execute(select(models.Ajuda.pessoa_id, func.coalesce(func.sum(models.Ajuda.valor), 0))
                          .group_by(models.Ajuda.pessoa_id)).all())
    g = defaultdict(lambda: {"pessoas": 0, "valor": 0.0})
    for p in db.scalars(select(models.Pessoa)).all():
        k = (p.zona_eleitoral or "", p.secao_eleitoral or "")
        g[k]["pessoas"] += 1
        g[k]["valor"] += _d(tot.get(p.id))
    return sorted(({"zona": z, "secao": s, **v} for (z, s), v in g.items()),
                  key=lambda x: (not x["zona"], x["zona"], x["secao"]))
