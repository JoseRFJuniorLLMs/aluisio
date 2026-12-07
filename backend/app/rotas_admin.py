"""Login, conta, usuários e auditoria."""
import json
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .db import get_db
from .seguranca import (
    agora, auditar, conferir_senha, exigir_admin, exigir_chave, gerar_hash,
    ip_cliente, usuario_atual, validar_forca,
)

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave)])


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    nome: str
    usuario: str
    papel: str
    ativo: bool
    criado_em: datetime | None = None
    ultimo_acesso: datetime | None = None


class LoginIn(BaseModel):
    usuario: str
    senha: str


@r.post("/login", response_model=UsuarioOut)
def login(dados: LoginIn, ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    nome_usuario = dados.usuario.strip().lower()
    u = db.scalar(select(models.Usuario).where(func.lower(models.Usuario.usuario) == nome_usuario))
    if not u or not u.ativo or not conferir_senha(dados.senha, u.senha_hash):
        auditar(db, None, "falha de login", "usuario", u.id if u else None, {"usuario": nome_usuario}, ip)
        db.commit()
        raise HTTPException(401, "Usuário ou senha incorretos.")
    u.ultimo_acesso = agora()
    auditar(db, u, "entrou", "usuario", u.id, None, ip)
    db.commit()
    return u


@r.get("/eu", response_model=UsuarioOut)
def eu(u: models.Usuario = Depends(usuario_atual)):
    return u


class TrocaSenhaIn(BaseModel):
    senha_atual: str
    nova_senha: str


@r.post("/eu/senha", status_code=204)
def trocar_minha_senha(dados: TrocaSenhaIn, u: models.Usuario = Depends(usuario_atual),
                       ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    if not conferir_senha(dados.senha_atual, u.senha_hash):
        raise HTTPException(422, "A senha atual está errada.")
    validar_forca(dados.nova_senha)
    u.senha_hash = gerar_hash(dados.nova_senha)
    auditar(db, u, "trocou a senha", "usuario", u.id, None, ip)
    db.commit()


# ------------------------------------------------------------------ usuários (admin)
class UsuarioCriar(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    usuario: str = Field(min_length=3, max_length=60, pattern=r"^[A-Za-z0-9._-]+$")
    senha: str
    papel: str = Field(pattern="^(admin|assessor)$")


class UsuarioEditar(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    papel: str = Field(pattern="^(admin|assessor)$")
    ativo: bool
    nova_senha: str | None = None


@r.get("/usuarios", response_model=list[UsuarioOut], dependencies=[Depends(exigir_admin)])
def listar_usuarios(db: Session = Depends(get_db)):
    return db.scalars(select(models.Usuario).order_by(models.Usuario.ativo.desc(), models.Usuario.nome)).all()


@r.get("/usuarios/nomes", dependencies=[Depends(usuario_atual)])
def nomes_usuarios(db: Session = Depends(get_db)):
    """Lista curta (id e nome) para escolher responsável por um pedido."""
    return [{"id": i, "nome": n} for i, n in db.execute(
        select(models.Usuario.id, models.Usuario.nome).where(models.Usuario.ativo.is_(True)).order_by(models.Usuario.nome)).all()]


@r.post("/usuarios", response_model=UsuarioOut, status_code=201)
def criar_usuario(dados: UsuarioCriar, admin: models.Usuario = Depends(exigir_admin),
                  ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    validar_forca(dados.senha)
    login_ = dados.usuario.strip().lower()
    if db.scalar(select(models.Usuario.id).where(func.lower(models.Usuario.usuario) == login_)):
        raise HTTPException(409, "Já existe um usuário com esse login.")
    u = models.Usuario(nome=dados.nome.strip(), usuario=login_, senha_hash=gerar_hash(dados.senha),
                       papel=dados.papel, ativo=True)
    db.add(u)
    db.flush()
    auditar(db, admin, "criou usuário", "usuario", u.id, {"usuario": u.usuario, "papel": u.papel}, ip)
    db.commit()
    db.refresh(u)
    return u


@r.put("/usuarios/{usuario_id}", response_model=UsuarioOut)
def editar_usuario(usuario_id: int, dados: UsuarioEditar, admin: models.Usuario = Depends(exigir_admin),
                   ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    u = db.get(models.Usuario, usuario_id)
    if not u:
        raise HTTPException(404, "Usuário não encontrado.")
    if u.id == admin.id and (not dados.ativo or dados.papel != "admin"):
        raise HTTPException(422, "Você não pode tirar o seu próprio acesso de administrador.")
    if u.papel == "admin" and (dados.papel != "admin" or not dados.ativo):
        outros = db.scalar(select(func.count(models.Usuario.id)).where(
            models.Usuario.papel == "admin", models.Usuario.ativo.is_(True), models.Usuario.id != u.id))
        if not outros:
            raise HTTPException(422, "Precisa ficar pelo menos um administrador ativo.")
    mudancas = {}
    for campo in ("nome", "papel", "ativo"):
        novo = getattr(dados, campo)
        if getattr(u, campo) != novo:
            mudancas[campo] = [getattr(u, campo), novo]
            setattr(u, campo, novo)
    if dados.nova_senha:
        validar_forca(dados.nova_senha)
        u.senha_hash = gerar_hash(dados.nova_senha)
        mudancas["senha"] = "redefinida"
    if mudancas:
        auditar(db, admin, "editou usuário", "usuario", u.id, mudancas, ip)
    db.commit()
    db.refresh(u)
    return u


# ------------------------------------------------------------------ auditoria (admin)
class AuditoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    usuario_nome: str | None
    acao: str
    entidade: str
    entidade_id: int | None
    detalhe: str | None
    ip: str | None
    criado_em: datetime


@r.get("/auditoria", dependencies=[Depends(exigir_admin)])
def listar_auditoria(
    pagina: int = Query(default=1, ge=1),
    usuario_id: int | None = None,
    pessoa_id: int | None = None,
    acao: str | None = None,
    db: Session = Depends(get_db),
):
    tamanho = 50
    q = select(models.Auditoria)
    if usuario_id:
        q = q.where(models.Auditoria.usuario_id == usuario_id)
    if pessoa_id:
        q = q.where(models.Auditoria.entidade == "pessoa", models.Auditoria.entidade_id == pessoa_id)
    if acao:
        q = q.where(models.Auditoria.acao == acao)
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    itens = db.scalars(q.order_by(models.Auditoria.id.desc()).offset((pagina - 1) * tamanho).limit(tamanho)).all()
    acoes = [a for (a,) in db.execute(select(models.Auditoria.acao).distinct().order_by(models.Auditoria.acao)).all()]
    return {
        "itens": [AuditoriaOut.model_validate(i).model_dump() for i in itens],
        "total": total, "pagina": pagina, "paginas": max(1, -(-total // tamanho)), "acoes": acoes,
    }

