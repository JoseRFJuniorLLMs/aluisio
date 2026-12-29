"""Cadastro de zonas eleitorais e contagem de eleitores por zona (exclusivo desta base)."""
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .db import get_db
from .seguranca import auditar, exigir_admin, exigir_chave, ip_cliente, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave), Depends(usuario_atual)])


def _norm_zona(valor: str | None) -> str:
    v = (valor or "").strip()
    if not v:
        return ""
    if v.isdigit():
        return v.lstrip("0") or "0"
    return v.lower()


def _ordem_zona(numero: str):
    n = numero.strip()
    return (0, int(n), n) if n.isdigit() else (1, 0, n.lower())


class ZonaIn(BaseModel):
    numero: str = Field(min_length=1, max_length=20)
    nome: str | None = Field(default=None, max_length=160)
    local: str | None = Field(default=None, max_length=200)
    cidade: str | None = Field(default=None, max_length=100)
    uf: str | None = Field(default=None, max_length=2)
    meta_eleitores: int | None = Field(default=None, ge=0)
    observacoes: str | None = None

    @field_validator("numero", "nome", "local", "cidade", "uf", "observacoes", mode="before")
    @classmethod
    def limpar(cls, v):
        if isinstance(v, str):
            v = v.strip()
            return v or None
        return v

    @field_validator("uf")
    @classmethod
    def uf_upper(cls, v):
        return v.upper()[:2] if v else None


def _carregar_vinculos_nucleo(vinculos: list[models.Vinculo], ids_validos: set[int]) -> dict[int, int]:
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

    for v in vinculos:
        if v.pessoa_id in ids_validos and v.parente_id in ids_validos:
            unir(v.pessoa_id, v.parente_id)

    grupos: dict[int, list[int]] = defaultdict(list)
    for pid in pai:
        grupos[achar(pid)].append(pid)

    pessoa_nucleo: dict[int, int] = {}
    for ids in grupos.values():
        if len(ids) >= 2:
            nid = min(ids)
            for pid in ids:
                pessoa_nucleo[pid] = nid
    return pessoa_nucleo


def _montar_stats(lista_pessoas: list[models.Pessoa], tot_ajudas, pessoa_nucleo):
    secoes: dict[str, dict] = defaultdict(lambda: {"total": 0, "com_titulo": 0})
    nucleos = set()
    com_titulo = 0
    em_familia = 0
    total_ajudas = 0
    valor_total = 0.0
    pessoas_out = []

    for p in lista_pessoas:
        tem_titulo = bool(p.titulo_eleitor)
        if tem_titulo:
            com_titulo += 1
        sec = (p.secao_eleitoral or "").strip() or "Sem seção"
        secoes[sec]["total"] += 1
        if tem_titulo:
            secoes[sec]["com_titulo"] += 1
        nid = pessoa_nucleo.get(p.id)
        if nid is not None:
            em_familia += 1
            nucleos.add(nid)
        n_aj, v_aj = tot_ajudas.get(p.id, (0, 0.0))
        total_ajudas += n_aj
        valor_total += v_aj
        pessoas_out.append({
            "id": p.id,
            "nome": p.nome,
            "titulo_eleitor": p.titulo_eleitor,
            "secao_eleitoral": p.secao_eleitoral,
            "bairro": p.bairro,
            "telefone": p.telefone,
            "tem_foto": bool(p.foto_arquivo),
            "ajudas": n_aj,
            "valor": round(v_aj, 2),
        })

    secoes_out = [
        {"secao": s, **v}
        for s, v in sorted(secoes.items(), key=lambda item: (item[0] == "Sem seção", _ordem_zona(item[0])))
    ]
    return {
        "total_pessoas": len(lista_pessoas),
        "com_titulo": com_titulo,
        "sem_titulo": len(lista_pessoas) - com_titulo,
        "em_familia": em_familia,
        "qtd_nucleos": len(nucleos),
        "total_ajudas": total_ajudas,
        "valor_total": round(valor_total, 2),
        "secoes": secoes_out,
        "pessoas": pessoas_out,
    }


@r.get("/zonas")
def listar_zonas(db: Session = Depends(get_db)):
    zonas_db = db.scalars(select(models.ZonaEleitoral)).all()
    zonas_db.sort(key=lambda z: _ordem_zona(z.numero))

    pessoas = db.scalars(select(models.Pessoa).order_by(models.Pessoa.nome)).all()
    ids_validos = {p.id for p in pessoas}
    vinculos = db.scalars(select(models.Vinculo)).all()
    pessoa_nucleo = _carregar_vinculos_nucleo(vinculos, ids_validos)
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

    por_zona_norm: dict[str, list[models.Pessoa]] = defaultdict(list)
    sem_zona_lista: list[models.Pessoa] = []
    for p in pessoas:
        nk = _norm_zona(p.zona_eleitoral)
        if nk:
            por_zona_norm[nk].append(p)
        else:
            sem_zona_lista.append(p)

    cadastradas_norm = set()
    zonas_out = []
    total_eleitores_cadastradas = 0
    total_pessoas_cadastradas = 0

    for z in zonas_db:
        nk = _norm_zona(z.numero)
        cadastradas_norm.add(nk)
        ps = por_zona_norm.get(nk, [])
        stats = _montar_stats(ps, tot_ajudas, pessoa_nucleo)
        total_eleitores_cadastradas += stats["com_titulo"]
        total_pessoas_cadastradas += stats["total_pessoas"]
        pct_meta = None
        if z.meta_eleitores and z.meta_eleitores > 0:
            pct_meta = min(100, round(stats["com_titulo"] * 100 / z.meta_eleitores))
        zonas_out.append({
            "id": z.id,
            "numero": z.numero,
            "nome": z.nome,
            "local": z.local,
            "cidade": z.cidade,
            "uf": z.uf,
            "meta_eleitores": z.meta_eleitores,
            "observacoes": z.observacoes,
            "percentual_meta": pct_meta,
            **stats,
        })

    nao_cadastradas = []
    for nk, ps in por_zona_norm.items():
        if nk in cadastradas_norm:
            continue
        numero_ref = (ps[0].zona_eleitoral or nk).strip()
        stats = _montar_stats(ps, tot_ajudas, pessoa_nucleo)
        nao_cadastradas.append({"numero": numero_ref, **stats})
    nao_cadastradas.sort(key=lambda x: _ordem_zona(x["numero"]))

    sem_zona = {
        "total_pessoas": len(sem_zona_lista),
        "com_titulo": sum(1 for p in sem_zona_lista if p.titulo_eleitor),
    }

    return {
        "kpis": {
            "total_zonas": len(zonas_out),
            "total_pessoas": len(pessoas),
            "total_eleitores": sum(1 for p in pessoas if p.titulo_eleitor),
            "eleitores_em_zonas": total_eleitores_cadastradas,
            "pessoas_em_zonas": total_pessoas_cadastradas,
            "total_nao_cadastradas": len(nao_cadastradas),
            "sem_zona_pessoas": sem_zona["total_pessoas"],
            "sem_zona_eleitores": sem_zona["com_titulo"],
        },
        "zonas": zonas_out,
        "nao_cadastradas": nao_cadastradas,
        "sem_zona": sem_zona,
    }


@r.post("/zonas", status_code=201)
def criar_zona(dados: ZonaIn, u: models.Usuario = Depends(usuario_atual),
               ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    nk = _norm_zona(dados.numero)
    if not nk:
        raise HTTPException(422, "Informe o número da zona eleitoral.")
    for existente in db.scalars(select(models.ZonaEleitoral)).all():
        if _norm_zona(existente.numero) == nk:
            raise HTTPException(409, f"A zona eleitoral {existente.numero} já está cadastrada.")
    z = models.ZonaEleitoral(**dados.model_dump())
    db.add(z)
    db.flush()
    auditar(db, u, "criou zona", "zona_eleitoral", z.id, {"numero": z.numero, "nome": z.nome}, ip)
    db.commit()
    db.refresh(z)
    return {"id": z.id, "numero": z.numero}


@r.put("/zonas/{zona_id}")
def atualizar_zona(zona_id: int, dados: ZonaIn, u: models.Usuario = Depends(usuario_atual),
                   ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    z = db.get(models.ZonaEleitoral, zona_id)
    if not z:
        raise HTTPException(404, "Zona eleitoral não encontrada.")
    nk = _norm_zona(dados.numero)
    if not nk:
        raise HTTPException(422, "Informe o número da zona eleitoral.")
    for existente in db.scalars(select(models.ZonaEleitoral)).all():
        if existente.id != zona_id and _norm_zona(existente.numero) == nk:
            raise HTTPException(409, f"A zona eleitoral {existente.numero} já está cadastrada.")
    for k, v in dados.model_dump().items():
        setattr(z, k, v)
    auditar(db, u, "editou zona", "zona_eleitoral", z.id, {"numero": z.numero, "nome": z.nome}, ip)
    db.commit()
    return {"id": z.id, "numero": z.numero}


@r.delete("/zonas/{zona_id}", status_code=204)
def excluir_zona(zona_id: int, u: models.Usuario = Depends(exigir_admin),
                 ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    z = db.get(models.ZonaEleitoral, zona_id)
    if not z:
        raise HTTPException(404, "Zona eleitoral não encontrada.")
    auditar(db, u, "excluiu zona", "zona_eleitoral", z.id, {"numero": z.numero, "nome": z.nome}, ip)
    db.delete(z)
    db.commit()
