"""Família (parentes) e indicações (lideranças de bairro)."""
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import models
from .cpf import so_digitos
from .db import get_db
from .seguranca import auditar, exigir_chave, ip_cliente, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave), Depends(usuario_atual)])

# parentesco -> parentesco visto pelo outro lado
INVERSO = {
    "Cônjuge": "Cônjuge", "Pai/Mãe": "Filho(a)", "Filho(a)": "Pai/Mãe", "Irmão(ã)": "Irmão(ã)",
    "Avô/Avó": "Neto(a)", "Neto(a)": "Avô/Avó", "Tio(a)": "Sobrinho(a)", "Sobrinho(a)": "Tio(a)",
    "Primo(a)": "Primo(a)", "Sogro(a)": "Genro/Nora", "Genro/Nora": "Sogro(a)", "Outro": "Outro",
}


@r.get("/parentescos")
def parentescos():
    return list(INVERSO)


@r.get("/pessoas-busca")
def busca_rapida(q: str = "", excluir: int | None = None, db: Session = Depends(get_db)):
    q = q.strip()
    if len(q) < 2:
        return []
    d = so_digitos(q)
    filtros = [models.Pessoa.nome.ilike(f"%{q}%")]
    if len(d) >= 3:
        filtros.append(models.Pessoa.cpf.like(f"{d}%"))
    consulta = select(models.Pessoa).where(or_(*filtros))
    if excluir:
        consulta = consulta.where(models.Pessoa.id != excluir)
    return [{"id": p.id, "nome": p.nome, "bairro": p.bairro, "cpf": p.cpf}
            for p in db.scalars(consulta.order_by(models.Pessoa.nome).limit(10)).all()]


def _resumo(p: models.Pessoa) -> dict:
    return {"id": p.id, "nome": p.nome, "telefone": p.telefone, "bairro": p.bairro, "tem_foto": bool(p.foto_arquivo)}


@r.get("/pessoas/{pessoa_id}/familia")
def familia(pessoa_id: int, db: Session = Depends(get_db)):
    vinc = db.scalars(select(models.Vinculo).where(
        or_(models.Vinculo.pessoa_id == pessoa_id, models.Vinculo.parente_id == pessoa_id))).all()
    out = []
    for v in vinc:
        if v.pessoa_id == pessoa_id:
            outro, parentesco = v.parente_id, v.parentesco
        else:
            outro, parentesco = v.pessoa_id, INVERSO.get(v.parentesco, "Outro")
        p = db.get(models.Pessoa, outro)
        if p:
            out.append({"vinculo_id": v.id, "parentesco": parentesco, "pessoa": _resumo(p)})
    return sorted(out, key=lambda x: (list(INVERSO).index(x["parentesco"]) if x["parentesco"] in INVERSO else 99, x["pessoa"]["nome"]))


class VinculoIn(BaseModel):
    parente_id: int
    parentesco: str = Field(min_length=1)


@r.post("/pessoas/{pessoa_id}/familia", status_code=201)
def adicionar_parente(pessoa_id: int, dados: VinculoIn, u: models.Usuario = Depends(usuario_atual),
                      ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    if dados.parente_id == pessoa_id:
        raise HTTPException(422, "Escolha outra pessoa.")
    if dados.parentesco not in INVERSO:
        raise HTTPException(422, "Parentesco inválido.")
    if not db.get(models.Pessoa, pessoa_id) or not db.get(models.Pessoa, dados.parente_id):
        raise HTTPException(404, "Pessoa não encontrada.")
    ja = db.scalar(select(models.Vinculo.id).where(or_(
        (models.Vinculo.pessoa_id == pessoa_id) & (models.Vinculo.parente_id == dados.parente_id),
        (models.Vinculo.pessoa_id == dados.parente_id) & (models.Vinculo.parente_id == pessoa_id))))
    if ja:
        raise HTTPException(409, "Essas pessoas já estão ligadas.")
    v = models.Vinculo(pessoa_id=pessoa_id, parente_id=dados.parente_id, parentesco=dados.parentesco)
    db.add(v)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Essas pessoas já estão ligadas.")
    auditar(db, u, "ligou parente", "pessoa", pessoa_id, {"parente_id": dados.parente_id, "parentesco": dados.parentesco}, ip)
    db.commit()
    return {"id": v.id}


@r.delete("/vinculos/{vinculo_id}", status_code=204)
def remover_parente(vinculo_id: int, u: models.Usuario = Depends(usuario_atual),
                    ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    v = db.get(models.Vinculo, vinculo_id)
    if not v:
        raise HTTPException(404, "Ligação não encontrada.")
    auditar(db, u, "removeu parente", "pessoa", v.pessoa_id, {"parente_id": v.parente_id, "parentesco": v.parentesco}, ip)
    db.delete(v)
    db.commit()


@r.get("/pessoas/{pessoa_id}/indicados")
def indicados(pessoa_id: int, db: Session = Depends(get_db)):
    pessoas = db.scalars(select(models.Pessoa).where(models.Pessoa.indicado_por_id == pessoa_id).order_by(models.Pessoa.nome)).all()
    return [_resumo(p) for p in pessoas]


@r.get("/liderancas")
def liderancas(db: Session = Depends(get_db)):
    """Quem mais indicou pessoas, com quanto os indicados receberam."""
    todas = {p.id: p for p in db.scalars(select(models.Pessoa)).all()}
    tot = {pid: (n, float(v or 0)) for pid, n, v in db.execute(
        select(models.Ajuda.pessoa_id, func.count(models.Ajuda.id), func.coalesce(func.sum(models.Ajuda.valor), 0))
        .group_by(models.Ajuda.pessoa_id)).all()}
    g = defaultdict(lambda: {"indicados": 0, "ajudas": 0, "valor": 0.0, "bairros": set()})
    for p in todas.values():
        if p.indicado_por_id and p.indicado_por_id in todas:
            x = g[p.indicado_por_id]
            x["indicados"] += 1
            n, v = tot.get(p.id, (0, 0.0))
            x["ajudas"] += n
            x["valor"] += v
            if p.bairro:
                x["bairros"].add(p.bairro)
    out = []
    for lid, x in g.items():
        p = todas[lid]
        out.append({**_resumo(p), "indicados": x["indicados"], "ajudas_indicados": x["ajudas"],
                    "valor_indicados": x["valor"], "bairros": sorted(x["bairros"])})
    return sorted(out, key=lambda x: (-x["indicados"], -x["valor_indicados"], x["nome"]))



@r.get("/grafo-indicacoes")
def grafo_indicacoes(db: Session = Depends(get_db)):
    """Grafo operacional das indicações registradas, sem dados eleitorais individuais."""
    pessoas = db.scalars(select(models.Pessoa).order_by(models.Pessoa.nome)).all()
    por_id = {p.id: p for p in pessoas}
    contagem = defaultdict(int)
    for p in pessoas:
        if p.indicado_por_id in por_id:
            contagem[p.indicado_por_id] += 1

    ids_relevantes = {
        p.id for p in pessoas
        if p.indicado_por_id in por_id or contagem.get(p.id, 0) > 0
    }
    nodes = []
    for pessoa_id in ids_relevantes:
        p = por_id[pessoa_id]
        nodes.append({
            "data": {
                "id": str(p.id),
                "label": p.nome,
                "bairro": p.bairro or "Bairro não informado",
                "indicados_diretos": contagem.get(p.id, 0),
            }
        })

    edges = [
        {"data": {"id": f"indicacao-{p.indicado_por_id}-{p.id}",
                  "source": str(p.indicado_por_id), "target": str(p.id),
                  "label": "indicação registrada"}}
        for p in pessoas
        if p.indicado_por_id in ids_relevantes and p.id in ids_relevantes
    ]
    return {"nodes": nodes, "edges": edges,
            "resumo": {"pessoas_no_grafo": len(nodes), "indicacoes_registradas": len(edges)}}
