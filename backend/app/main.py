import logging
import math
import secrets
import threading
import time
import uuid
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
from decimal import Decimal

from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
try:
    import fcntl
except ImportError:  # Windows (desenvolvimento)
    fcntl = None

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError, ProgrammingError
from sqlalchemy.orm import Session

from . import geocode, models, schemas
from .config import settings
from .cpf import so_digitos
from .db import Base, SessionLocal, engine, get_db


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


def _endereco(p: models.Pessoa):
    return (p.cep, p.logradouro, p.numero, p.bairro, p.cidade, p.uf)


def _auto_localizar(db: Session, pessoa: models.Pessoa) -> bool:
    """Localiza pelo endereço/CEP e grava latitude/longitude. Retorna True se achou."""
    if not any(_endereco(pessoa)):
        return False
    ponto = geocode.localizar(pessoa)  # também completa rua/bairro/cidade pelo CEP
    if ponto:
        pessoa.latitude, pessoa.longitude = ponto
    db.commit()
    return bool(ponto)


_lote_rodando = threading.Lock()
_tentados: dict[int, float] = {}


def _localizar_pendentes() -> None:
    """Localiza, em segundo plano, todos os cadastros com endereço e sem ponto no mapa."""
    if not _lote_rodando.acquire(blocking=False):
        return
    arquivo_trava = None
    try:
        if fcntl:  # trava entre os workers do mesmo servidor
            arquivo_trava = open(settings.upload_dir / ".localizando.lock", "w")
            try:
                fcntl.flock(arquivo_trava, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError:
                return  # outro worker já está fazendo
        with SessionLocal() as db:
            ids = db.scalars(
                select(models.Pessoa.id).where(models.Pessoa.latitude.is_(None))
            ).all()
            for pid in ids:
                if time.time() - _tentados.get(pid, 0) < 6 * 3600:
                    continue  # já tentou há pouco e não achou
                _tentados[pid] = time.time()
                pessoa = db.get(models.Pessoa, pid)
                if pessoa and pessoa.latitude is None:
                    try:
                        _auto_localizar(db, pessoa)
                    except Exception:
                        db.rollback()
                        logging.exception("Falha ao localizar pessoa %s", pid)
    finally:
        if arquivo_trava:
            arquivo_trava.close()
        _lote_rodando.release()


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
    if pessoa.latitude is None:
        _auto_localizar(db, pessoa)
    db.refresh(pessoa)
    return _pessoa_out(pessoa)


@app.get("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api])
def obter_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    return _pessoa_out(_buscar(db, pessoa_id))


@app.put("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api])
def atualizar_pessoa(pessoa_id: int, dados: schemas.PessoaAtualizar, db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    antes_end = _endereco(pessoa)
    antes_geo = (pessoa.latitude, pessoa.longitude)
    novos = dados.model_dump()
    for campo, valor in novos.items():
        setattr(pessoa, campo, valor)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Já existe uma pessoa com este CPF")
    # Sem ponto no mapa, ou endereço mudou sem o ponto ter sido mexido: localiza de novo.
    mudou_end = _endereco(pessoa) != antes_end
    mexeu_geo = (novos["latitude"], novos["longitude"]) != antes_geo
    if pessoa.latitude is None or (mudou_end and not mexeu_geo):
        _auto_localizar(db, pessoa)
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


@app.post("/api/localizar-pendentes", status_code=202, dependencies=[api])
def localizar_pendentes():
    threading.Thread(target=_localizar_pendentes, daemon=True).start()
    return {"iniciado": True}


@app.get("/api/mapa", response_model=schemas.Mapa, dependencies=[api])
def pontos_mapa(db: Session = Depends(get_db)):
    # Quem tem endereço mas ainda não tem ponto é localizado em segundo plano.
    threading.Thread(target=_localizar_pendentes, daemon=True).start()
    pessoas = db.scalars(select(models.Pessoa).order_by(models.Pessoa.nome)).all()
    com = [p for p in pessoas if p.latitude is not None and p.longitude is not None]
    sem = [p for p in pessoas if p.latitude is None or p.longitude is None]
    totais = _totais(db, [p.id for p in com])
    pontos = []
    for p in com:
        n, valor, ultima = totais.get(p.id, (0, Decimal("0"), None))
        pontos.append(schemas.PontoMapa(
            id=p.id, nome=p.nome, bairro=p.bairro, cidade=p.cidade,
            latitude=p.latitude, longitude=p.longitude,
            total_ajudas=n, valor_total=valor, ultima_ajuda=ultima, tem_foto=bool(p.foto_arquivo), telefone=p.telefone,
        ))
    return schemas.Mapa(
        pontos=pontos,
        sem_local=[
            schemas.SemLocal(id=p.id, nome=p.nome, bairro=p.bairro, cidade=p.cidade,
                             tem_endereco=any(_endereco(p)))
            for p in sem
        ],
    )


def _aniversario_em(nasc: date, ano: int) -> date:
    try:
        return nasc.replace(year=ano)
    except ValueError:  # 29/02 em ano que não é bissexto
        return date(ano, 2, 28)


@app.get("/api/aniversariantes", response_model=list[schemas.Aniversariante], dependencies=[api])
def aniversariantes(
    periodo: str = Query(default="hoje", pattern="^(hoje|semana|mes)$"),
    db: Session = Depends(get_db),
):
    hoje = datetime.now(ZoneInfo(settings.fuso)).date()
    if periodo == "hoje":
        fim = hoje
    elif periodo == "semana":
        fim = hoje + timedelta(days=6)
    else:
        fim = hoje + timedelta(days=30)
    pessoas = db.scalars(select(models.Pessoa).where(models.Pessoa.data_nascimento.is_not(None))).all()
    totais = _totais(db, [p.id for p in pessoas])
    lista = []
    for p in pessoas:
        dia = _aniversario_em(p.data_nascimento, hoje.year)
        if dia < hoje:
            dia = _aniversario_em(p.data_nascimento, hoje.year + 1)
        if dia > fim:
            continue
        n, valor, ultima = totais.get(p.id, (0, Decimal("0"), None))
        lista.append(schemas.Aniversariante(
            id=p.id, nome=p.nome, data_nascimento=p.data_nascimento, aniversario=dia,
            dias_para=(dia - hoje).days, idade=dia.year - p.data_nascimento.year,
            telefone=p.telefone, bairro=p.bairro, cidade=p.cidade, tem_foto=bool(p.foto_arquivo),
            total_ajudas=n, valor_total=valor,
        ))
    lista.sort(key=lambda a: (a.dias_para, a.nome))
    return lista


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
