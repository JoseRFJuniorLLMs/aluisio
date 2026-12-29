"""Cadastro de bairros/comunidades com contagem de pessoas e eleitores (exclusivo desta base)."""
import unicodedata
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .db import get_db
from .seguranca import auditar, exigir_admin, exigir_chave, ip_cliente, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave), Depends(usuario_atual)])


def _norm(s: str | None) -> str:
    if not s:
        return ""
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii").lower().strip()


class BairroIn(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    tipo: str = Field(default="urbano")
    cidade: str | None = Field(default=None, max_length=100)
    uf: str | None = Field(default=None, max_length=2)

    @field_validator("nome", "cidade", "uf", mode="before")
    @classmethod
    def limpar(cls, v):
        if isinstance(v, str):
            v = v.strip()
            return v or None
        return v

    @field_validator("tipo")
    @classmethod
    def validar_tipo(cls, v):
        v = (v or "urbano").strip().lower()
        return v if v in ("urbano", "rural") else "urbano"

    @field_validator("uf")
    @classmethod
    def uf_upper(cls, v):
        return v.upper()[:2] if v else None


@r.get("/bairros")
def listar_bairros(db: Session = Depends(get_db)):
    bairros = db.scalars(select(models.Bairro).order_by(models.Bairro.nome)).all()
    pessoas = db.scalars(select(models.Pessoa)).all()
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
    stats = defaultdict(lambda: {"pessoas": 0, "eleitores": 0, "ajudas": 0, "valor": 0.0})
    for p in pessoas:
        nk = _norm(p.bairro)
        if not nk:
            continue
        s = stats[nk]
        s["pessoas"] += 1
        if p.titulo_eleitor:
            s["eleitores"] += 1
        n, v = tot_ajudas.get(p.id, (0, 0.0))
        s["ajudas"] += n
        s["valor"] += v

    out = []
    for b in bairros:
        s = stats.get(_norm(b.nome), {"pessoas": 0, "eleitores": 0, "ajudas": 0, "valor": 0.0})
        out.append({
            "id": b.id,
            "nome": b.nome,
            "tipo": b.tipo,
            "cidade": b.cidade,
            "uf": b.uf,
            "pessoas": s["pessoas"],
            "eleitores": s["eleitores"],
            "ajudas": s["ajudas"],
            "valor_total": round(s["valor"], 2),
        })
    return {"bairros": out, "total": len(out)}


@r.post("/bairros", status_code=201)
def criar_bairro(dados: BairroIn, u: models.Usuario = Depends(usuario_atual),
                 ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    nk = _norm(dados.nome)
    for b in db.scalars(select(models.Bairro)).all():
        if _norm(b.nome) == nk:
            raise HTTPException(409, f"O bairro '{b.nome}' já está cadastrado.")
    novo = models.Bairro(
        nome=dados.nome,
        tipo=dados.tipo,
        cidade=dados.cidade or settings.cidade_padrao,
        uf=dados.uf or settings.uf_padrao,
    )
    db.add(novo)
    db.flush()
    auditar(db, u, "criou bairro", "bairro", novo.id, {"nome": novo.nome, "tipo": novo.tipo}, ip)
    db.commit()
    return {"id": novo.id, "nome": novo.nome}


@r.put("/bairros/{bairro_id}")
def editar_bairro(bairro_id: int, dados: BairroIn, u: models.Usuario = Depends(usuario_atual),
                  ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    b = db.get(models.Bairro, bairro_id)
    if not b:
        raise HTTPException(404, "Bairro não encontrado.")
    nk = _norm(dados.nome)
    for outro in db.scalars(select(models.Bairro)).all():
        if outro.id != bairro_id and _norm(outro.nome) == nk:
            raise HTTPException(409, f"O bairro '{outro.nome}' já está cadastrado.")
    b.nome = dados.nome
    b.tipo = dados.tipo
    b.cidade = dados.cidade or settings.cidade_padrao
    b.uf = dados.uf or settings.uf_padrao
    auditar(db, u, "editou bairro", "bairro", b.id, {"nome": b.nome, "tipo": b.tipo}, ip)
    db.commit()
    return {"id": b.id, "nome": b.nome}


@r.delete("/bairros/{bairro_id}", status_code=204)
def excluir_bairro(bairro_id: int, u: models.Usuario = Depends(exigir_admin),
                   ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    b = db.get(models.Bairro, bairro_id)
    if not b:
        raise HTTPException(404, "Bairro não encontrado.")
    auditar(db, u, "excluiu bairro", "bairro", b.id, {"nome": b.nome}, ip)
    db.delete(b)
    db.commit()
