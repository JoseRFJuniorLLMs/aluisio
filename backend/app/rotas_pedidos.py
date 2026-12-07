"""Pedidos e atendimentos: o que a pessoa pediu, quem atende e em que pé está."""
from datetime import date, datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from . import models
from .db import get_db
from .seguranca import auditar, exigir_admin, exigir_chave, ip_cliente, usuario_atual

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave)])

STATUS = ("pendente", "andamento", "resolvido", "nao_atendido")


class PedidoIn(BaseModel):
    data_pedido: date = Field(default_factory=date.today)
    categoria: str | None = None
    descricao: str = Field(min_length=1)
    prioridade: str = Field(default="normal", pattern="^(baixa|normal|alta)$")
    responsavel_id: int | None = None

    @field_validator("categoria", "responsavel_id", mode="before")
    @classmethod
    def vazio(cls, v):
        return None if v == "" else v


class PedidoStatusIn(BaseModel):
    status: str = Field(pattern="^(pendente|andamento|resolvido|nao_atendido)$")
    resolucao: str | None = None
    responsavel_id: int | None = None
    # Ao resolver, pode registrar a ajuda dada junto
    registrar_ajuda: bool = False
    ajuda_tipo: str | None = None
    ajuda_valor: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)

    @field_validator("responsavel_id", "ajuda_tipo", "resolucao", mode="before")
    @classmethod
    def vazio(cls, v):
        return None if v == "" else v


class PedidoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    pessoa_id: int
    pessoa_nome: str | None = None
    pessoa_telefone: str | None = None
    pessoa_bairro: str | None = None
    data_pedido: date = Field(default_factory=date.today)
    categoria: str | None
    descricao: str
    status: str
    prioridade: str
    responsavel_id: int | None
    responsavel_nome: str | None = None
    resolucao: str | None
    resolvido_em: date | None
    ajuda_id: int | None
    criado_por_nome: str | None = None
    criado_em: datetime | None = None
    dias_aberto: int | None = None


def _montar(db: Session, pedidos: list[models.Pedido]) -> list[PedidoOut]:
    ids_u = {x for p in pedidos for x in (p.responsavel_id, p.criado_por_id) if x}
    nomes = dict(db.execute(select(models.Usuario.id, models.Usuario.nome).where(models.Usuario.id.in_(ids_u))).all()) if ids_u else {}
    ids_p = {p.pessoa_id for p in pedidos}
    pessoas = {p.id: p for p in db.scalars(select(models.Pessoa).where(models.Pessoa.id.in_(ids_p))).all()} if ids_p else {}
    hoje = date.today()
    out = []
    for p in pedidos:
        o = PedidoOut.model_validate(p)
        pe = pessoas.get(p.pessoa_id)
        if pe:
            o.pessoa_nome, o.pessoa_telefone, o.pessoa_bairro = pe.nome, pe.telefone, pe.bairro
        o.responsavel_nome = nomes.get(p.responsavel_id)
        o.criado_por_nome = nomes.get(p.criado_por_id)
        fim = p.resolvido_em or hoje
        o.dias_aberto = (fim - p.data_pedido).days
        out.append(o)
    return out


@r.get("/pedidos")
def listar_pedidos(
    status: str | None = Query(default=None),
    responsavel_id: int | None = None,
    q: str = "",
    pagina: int = Query(default=1, ge=1),
    u: models.Usuario = Depends(usuario_atual),
    db: Session = Depends(get_db),
):
    tamanho = 30
    consulta = select(models.Pedido)
    if status in STATUS:
        consulta = consulta.where(models.Pedido.status == status)
    elif status == "abertos":
        consulta = consulta.where(models.Pedido.status.in_(("pendente", "andamento")))
    if responsavel_id:
        consulta = consulta.where(models.Pedido.responsavel_id == responsavel_id)
    if q.strip():
        consulta = consulta.join(models.Pessoa, models.Pessoa.id == models.Pedido.pessoa_id).where(
            or_(models.Pessoa.nome.ilike(f"%{q.strip()}%"), models.Pedido.descricao.ilike(f"%{q.strip()}%")))
    total = db.scalar(select(func.count()).select_from(consulta.subquery())) or 0
    ordem_prio = case({"alta": 0, "normal": 1, "baixa": 2}, value=models.Pedido.prioridade, else_=3)
    pedidos = db.scalars(consulta.order_by(ordem_prio, models.Pedido.data_pedido.desc(), models.Pedido.id.desc())
                         .offset((pagina - 1) * tamanho).limit(tamanho)).all()
    contagem = dict(db.execute(select(models.Pedido.status, func.count(models.Pedido.id)).group_by(models.Pedido.status)).all())
    return {
        "itens": [p.model_dump(mode="json") for p in _montar(db, pedidos)],
        "total": total, "pagina": pagina, "paginas": max(1, -(-total // tamanho)),
        "contagem": {s: contagem.get(s, 0) for s in STATUS},
    }


@r.get("/pessoas/{pessoa_id}/pedidos", response_model=list[PedidoOut])
def pedidos_da_pessoa(pessoa_id: int, u: models.Usuario = Depends(usuario_atual), db: Session = Depends(get_db)):
    pedidos = db.scalars(select(models.Pedido).where(models.Pedido.pessoa_id == pessoa_id)
                         .order_by(models.Pedido.data_pedido.desc(), models.Pedido.id.desc())).all()
    return _montar(db, pedidos)


@r.post("/pessoas/{pessoa_id}/pedidos", response_model=PedidoOut, status_code=201)
def criar_pedido(pessoa_id: int, dados: PedidoIn, u: models.Usuario = Depends(usuario_atual),
                 ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    if not db.get(models.Pessoa, pessoa_id):
        raise HTTPException(404, "Pessoa não encontrada")
    p = models.Pedido(pessoa_id=pessoa_id, status="pendente", criado_por_id=u.id, **dados.model_dump())
    db.add(p)
    db.flush()
    auditar(db, u, "registrou pedido", "pessoa", pessoa_id, {"pedido_id": p.id, "descricao": p.descricao}, ip)
    db.commit()
    db.refresh(p)
    return _montar(db, [p])[0]


@r.put("/pedidos/{pedido_id}/status", response_model=PedidoOut)
def mudar_status(pedido_id: int, dados: PedidoStatusIn, u: models.Usuario = Depends(usuario_atual),
                 ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    p = db.get(models.Pedido, pedido_id)
    if not p:
        raise HTTPException(404, "Pedido não encontrado")
    antes = p.status
    p.status = dados.status
    if dados.resolucao is not None:
        p.resolucao = dados.resolucao
    if dados.responsavel_id is not None:
        p.responsavel_id = dados.responsavel_id or None
    if dados.status in ("resolvido", "nao_atendido"):
        p.resolvido_em = p.resolvido_em or date.today()
    else:
        p.resolvido_em = None
    if dados.status == "resolvido" and dados.registrar_ajuda and not p.ajuda_id:
        ajuda = models.Ajuda(pessoa_id=p.pessoa_id, data=date.today(), tipo=dados.ajuda_tipo or p.categoria,
                             descricao=p.resolucao or p.descricao, valor=dados.ajuda_valor, registrado_por_id=u.id)
        db.add(ajuda)
        db.flush()
        p.ajuda_id = ajuda.id
    auditar(db, u, "mudou pedido", "pessoa", p.pessoa_id,
            {"pedido_id": p.id, "status": [antes, p.status], "resolucao": p.resolucao}, ip)
    db.commit()
    db.refresh(p)
    return _montar(db, [p])[0]


@r.delete("/pedidos/{pedido_id}", status_code=204)
def excluir_pedido(pedido_id: int, u: models.Usuario = Depends(exigir_admin),
                   ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    p = db.get(models.Pedido, pedido_id)
    if not p:
        raise HTTPException(404, "Pedido não encontrado")
    auditar(db, u, "excluiu pedido", "pessoa", p.pessoa_id, {"pedido_id": p.id, "descricao": p.descricao}, ip)
    db.delete(p)
    db.commit()
