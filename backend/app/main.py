import math
import secrets
import time
import uuid
from decimal import Decimal

from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError, ProgrammingError
from sqlalchemy.orm import Session

from . import models, schemas
from .config import settings
from .cpf import so_digitos
from .db import Base, engine, get_db


def exigir_chave(x_api_key: str = Header(default="")):
    if not secrets.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(status_code=401, detail="Chave de API inválida")


app = FastAPI(
    title="Aluisio API - Cadastro de pessoas ajudadas",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.on_event("startup")
def criar_tabelas():
    # Com vários workers, dois podem tentar criar as tabelas ao mesmo tempo.
    for tentativa in range(3):
        try:
            Base.metadata.create_all(engine)
            return
        except (IntegrityError, ProgrammingError):
            if tentativa == 2:
                raise
            time.sleep(1)


@app.get("/api/health")
def health():
    return {"ok": True}


TIPOS_FOTO = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _totais(db: Session, ids: list[int]) -> dict[int, tuple[int, Decimal, object]]:
    if not ids:
        return {}
    linhas = db.execute(
        select(
            models.Ajuda.pessoa_id,
            func.count(models.Ajuda.id),
            func.coalesce(func.sum(models.Ajuda.valor), 0),
            func.max(models.Ajuda.data),
        )
        .where(models.Ajuda.pessoa_id.in_(ids))
        .group_by(models.Ajuda.pessoa_id)
    ).all()
    return {pid: (n, Decimal(str(total)), ultima) for pid, n, total, ultima in linhas}


def _buscar(db: Session, pessoa_id: int) -> models.Pessoa:
    pessoa = db.get(models.Pessoa, pessoa_id)
    if not pessoa:
        raise HTTPException(status_code=404, detail="Pessoa não encontrada")
    return pessoa


def _pessoa_out(pessoa: models.Pessoa) -> schemas.PessoaOut:
    out = schemas.PessoaOut.model_validate(pessoa)
    out.tem_foto = bool(pessoa.foto_arquivo)
    out.total_ajudas = len(pessoa.ajudas)
    out.valor_total = sum((a.valor or Decimal("0") for a in pessoa.ajudas), Decimal("0"))
    return out


api = Depends(exigir_chave)


@app.get("/api/pessoas", response_model=schemas.Pagina, dependencies=[api])
def listar_pessoas(
    q: str = Query(default="", description="CPF, título de eleitor ou nome"),
    pagina: int = Query(default=1, ge=1),
    tamanho: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    consulta = select(models.Pessoa)
    q = q.strip()
    if q:
        digitos = so_digitos(q)
        filtros = [models.Pessoa.nome.ilike(f"%{q}%")]
        if digitos and len(digitos) >= 3:
            filtros += [
                models.Pessoa.cpf.like(f"{digitos}%"),
                models.Pessoa.titulo_eleitor.like(f"{digitos}%"),
            ]
        consulta = consulta.where(or_(*filtros))
    total = db.scalar(select(func.count()).select_from(consulta.subquery())) or 0
    pessoas = db.scalars(
        consulta.order_by(models.Pessoa.nome).offset((pagina - 1) * tamanho).limit(tamanho)
    ).all()
    totais = _totais(db, [p.id for p in pessoas])
    itens = []
    for p in pessoas:
        n, valor, ultima = totais.get(p.id, (0, Decimal("0"), None))
        item = schemas.PessoaResumo.model_validate(p)
        item.tem_foto = bool(p.foto_arquivo)
        item.total_ajudas, item.valor_total, item.ultima_ajuda = n, valor, ultima
        itens.append(item)
    return schemas.Pagina(
        itens=itens, total=total, pagina=pagina, tamanho=tamanho,
        paginas=max(1, math.ceil(total / tamanho)),
    )


@app.post("/api/pessoas", response_model=schemas.PessoaOut, status_code=201, dependencies=[api])
def criar_pessoa(dados: schemas.PessoaCriar, db: Session = Depends(get_db)):
    pessoa = models.Pessoa(**dados.model_dump())
    db.add(pessoa)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Já existe uma pessoa com este CPF")
    db.refresh(pessoa)
    return _pessoa_out(pessoa)


@app.get("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api])
def obter_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    return _pessoa_out(_buscar(db, pessoa_id))


@app.put("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api])
def atualizar_pessoa(pessoa_id: int, dados: schemas.PessoaAtualizar, db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    for campo, valor in dados.model_dump().items():
        setattr(pessoa, campo, valor)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Já existe uma pessoa com este CPF")
    db.refresh(pessoa)
    return _pessoa_out(pessoa)


@app.delete("/api/pessoas/{pessoa_id}", status_code=204, dependencies=[api])
def excluir_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    arquivo = pessoa.foto_arquivo
    db.delete(pessoa)
    db.commit()
    if arquivo:
        (settings.upload_dir / arquivo).unlink(missing_ok=True)


@app.put("/api/pessoas/{pessoa_id}/foto", response_model=schemas.PessoaOut, dependencies=[api])
async def enviar_foto(pessoa_id: int, foto: UploadFile = File(...), db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    ext = TIPOS_FOTO.get(foto.content_type or "")
    if not ext:
        raise HTTPException(status_code=415, detail="Envie uma foto JPG, PNG ou WEBP")
    conteudo = await foto.read(settings.max_foto_mb * 1024 * 1024 + 1)
    if len(conteudo) > settings.max_foto_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Foto maior que {settings.max_foto_mb} MB")
    nome = f"{pessoa.id}_{uuid.uuid4().hex}{ext}"
    (settings.upload_dir / nome).write_bytes(conteudo)
    antigo = pessoa.foto_arquivo
    pessoa.foto_arquivo = nome
    db.commit()
    if antigo:
        (settings.upload_dir / antigo).unlink(missing_ok=True)
    db.refresh(pessoa)
    return _pessoa_out(pessoa)


@app.get("/api/pessoas/{pessoa_id}/foto", dependencies=[api])
def obter_foto(pessoa_id: int, db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    if not pessoa.foto_arquivo or not (settings.upload_dir / pessoa.foto_arquivo).exists():
        raise HTTPException(status_code=404, detail="Sem foto")
    return FileResponse(settings.upload_dir / pessoa.foto_arquivo)


@app.post("/api/pessoas/{pessoa_id}/ajudas", response_model=schemas.AjudaOut, status_code=201, dependencies=[api])
def registrar_ajuda(pessoa_id: int, dados: schemas.AjudaCriar, db: Session = Depends(get_db)):
    _buscar(db, pessoa_id)
    ajuda = models.Ajuda(pessoa_id=pessoa_id, **dados.model_dump())
    db.add(ajuda)
    db.commit()
    db.refresh(ajuda)
    return ajuda


@app.delete("/api/ajudas/{ajuda_id}", status_code=204, dependencies=[api])
def excluir_ajuda(ajuda_id: int, db: Session = Depends(get_db)):
    ajuda = db.get(models.Ajuda, ajuda_id)
    if not ajuda:
        raise HTTPException(status_code=404, detail="Ajuda não encontrada")
    db.delete(ajuda)
    db.commit()


@app.get("/api/mapa", response_model=list[schemas.PontoMapa], dependencies=[api])
def pontos_mapa(db: Session = Depends(get_db)):
    pessoas = db.scalars(
        select(models.Pessoa).where(
            models.Pessoa.latitude.is_not(None), models.Pessoa.longitude.is_not(None)
        )
    ).all()
    totais = _totais(db, [p.id for p in pessoas])
    return [
        schemas.PontoMapa(
            id=p.id, nome=p.nome, bairro=p.bairro, latitude=p.latitude, longitude=p.longitude,
            total_ajudas=totais.get(p.id, (0,))[0],
            valor_total=totais.get(p.id, (0, Decimal("0")))[1],
        )
        for p in pessoas
    ]


@app.get("/api/resumo", response_model=schemas.Resumo, dependencies=[api])
def resumo(db: Session = Depends(get_db)):
    return schemas.Resumo(
        pessoas=db.scalar(select(func.count(models.Pessoa.id))) or 0,
        ajudas=db.scalar(select(func.count(models.Ajuda.id))) or 0,
        valor_total=Decimal(str(db.scalar(select(func.coalesce(func.sum(models.Ajuda.valor), 0))) or 0)),
        com_localizacao=db.scalar(
            select(func.count(models.Pessoa.id)).where(models.Pessoa.latitude.is_not(None))
        ) or 0,
    )
