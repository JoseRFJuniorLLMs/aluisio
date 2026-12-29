import logging
import math
import threading
import time
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
try:
    import fcntl
except ImportError:  # Windows (desenvolvimento)
    fcntl = None

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError, OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from . import geocode, models, schemas
from .config import settings
from .cpf import so_digitos
from .db import SessionLocal, get_db
from .migracoes import migrar
from .seguranca import (
    auditar, criar_admin_inicial, diferencas, exigir_admin, exigir_chave, ip_cliente,
    usuario_atual,
)

app = FastAPI(
    title="Aluisio API - Cadastro de pessoas ajudadas",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.on_event("startup")
def preparar_banco():
    # Com vários workers, dois podem tentar migrar ao mesmo tempo.
    for tentativa in range(5):
        try:
            migrar()
            with SessionLocal() as db:
                criar_admin_inicial(db)
            return
        except (IntegrityError, ProgrammingError, OperationalError):
            if tentativa == 4:
                raise
            time.sleep(1 + tentativa)


from . import rotas_admin, rotas_bairros, rotas_cruzamentos, rotas_pedidos, rotas_relatorios, rotas_relatorios_extra, rotas_vinculos, rotas_zonas  # noqa: E402

app.include_router(rotas_admin.r)
app.include_router(rotas_bairros.r)
app.include_router(rotas_cruzamentos.r)
app.include_router(rotas_pedidos.r)
app.include_router(rotas_relatorios.r)
app.include_router(rotas_relatorios_extra.r)
app.include_router(rotas_vinculos.r)
app.include_router(rotas_zonas.r)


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
UsuarioAtual = Depends(usuario_atual)
Admin = Depends(exigir_admin)


def _nomes_usuarios(db: Session, ids) -> dict[int, str]:
    ids = {i for i in ids if i}
    if not ids:
        return {}
    return dict(db.execute(select(models.Usuario.id, models.Usuario.nome).where(models.Usuario.id.in_(ids))).all())


def _pessoa_completa(db: Session, pessoa: models.Pessoa) -> schemas.PessoaOut:
    out = _pessoa_out(pessoa)
    nomes = _nomes_usuarios(db, [pessoa.criado_por_id, pessoa.atualizado_por_id, *[a.registrado_por_id for a in pessoa.ajudas]])
    out.criado_por_nome = nomes.get(pessoa.criado_por_id)
    out.atualizado_por_nome = nomes.get(pessoa.atualizado_por_id)
    for a in out.ajudas:
        a.registrado_por_nome = nomes.get(a.registrado_por_id)
    if pessoa.indicado_por_id:
        ind = db.get(models.Pessoa, pessoa.indicado_por_id)
        out.indicado_por_nome = ind.nome if ind else None
    out.total_indicados = db.scalar(
        select(func.count(models.Pessoa.id)).where(models.Pessoa.indicado_por_id == pessoa.id)) or 0
    return out


def _checar_indicacao(db: Session, pessoa_id: int | None, indicado_por_id: int | None) -> None:
    if not indicado_por_id:
        return
    if indicado_por_id == pessoa_id:
        raise HTTPException(422, "A pessoa não pode ter indicado a si mesma.")
    if not db.get(models.Pessoa, indicado_por_id):
        raise HTTPException(422, "Quem indicou não foi encontrado.")


def _checar_titulo_unico(db: Session, pessoa_id: int | None, titulo: str | None) -> None:
    if not titulo:
        return
    q = select(models.Pessoa).where(models.Pessoa.titulo_eleitor == titulo)
    if pessoa_id is not None:
        q = q.where(models.Pessoa.id != pessoa_id)
    outra = db.scalar(q)
    if outra:
        raise HTTPException(
            status_code=409,
            detail=f"Já existe uma pessoa com este título de eleitor ({outra.nome})",
        )


CAMPOS_AUDITADOS = [
    "cpf", "nome", "titulo_eleitor", "zona_eleitoral", "secao_eleitoral", "data_nascimento", "telefone",
    "email", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf", "observacoes",
    "indicado_por_id",
]


def _foto(p):
    return {c: getattr(p, c) for c in CAMPOS_AUDITADOS}


@app.get("/api/pessoas", response_model=schemas.Pagina, dependencies=[api, UsuarioAtual])
def listar_pessoas(
    q: str = Query(default="", description="CPF, título de eleitor ou nome"),
    pagina: int = Query(default=1, ge=1),
    tamanho: int = Query(default=20, ge=1, le=100),
    indicado_por: int | None = None,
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
    if indicado_por:
        consulta = consulta.where(models.Pessoa.indicado_por_id == indicado_por)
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
def criar_pessoa(dados: schemas.PessoaCriar, u: models.Usuario = UsuarioAtual,
                 ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    _checar_indicacao(db, None, dados.indicado_por_id)
    _checar_titulo_unico(db, None, dados.titulo_eleitor)
    pessoa = models.Pessoa(**dados.model_dump(), criado_por_id=u.id, atualizado_por_id=u.id)
    db.add(pessoa)
    try:
        db.flush()
        auditar(db, u, "criou", "pessoa", pessoa.id, {"nome": pessoa.nome}, ip)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Já existe uma pessoa com este CPF")
    if pessoa.latitude is None:
        _auto_localizar(db, pessoa)
    db.refresh(pessoa)
    return _pessoa_completa(db, pessoa)


@app.get("/api/pessoas/verificar-titulo", dependencies=[api, UsuarioAtual])
def verificar_titulo(
    titulo: str = Query(default=""),
    excluir: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    d = so_digitos(titulo)
    if len(d) != 12:
        return {"existe": False, "nome": None}
    q = select(models.Pessoa).where(models.Pessoa.titulo_eleitor == d)
    if excluir is not None:
        q = q.where(models.Pessoa.id != excluir)
    outra = db.scalar(q)
    return {"existe": bool(outra), "nome": outra.nome if outra else None}


@app.get("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api, UsuarioAtual])
def obter_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    return _pessoa_completa(db, _buscar(db, pessoa_id))


@app.put("/api/pessoas/{pessoa_id}", response_model=schemas.PessoaOut, dependencies=[api])
def atualizar_pessoa(pessoa_id: int, dados: schemas.PessoaAtualizar, u: models.Usuario = UsuarioAtual,
                     ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    _checar_indicacao(db, pessoa_id, dados.indicado_por_id)
    if dados.titulo_eleitor != pessoa.titulo_eleitor:
        _checar_titulo_unico(db, pessoa_id, dados.titulo_eleitor)
    antes = _foto(pessoa)
    antes_end = _endereco(pessoa)
    antes_geo = (pessoa.latitude, pessoa.longitude)
    novos = dados.model_dump()
    for campo, valor in novos.items():
        setattr(pessoa, campo, valor)
    pessoa.atualizado_por_id = u.id
    mudancas = diferencas(antes, _foto(pessoa))
    if mudancas:
        auditar(db, u, "editou", "pessoa", pessoa.id, mudancas, ip)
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
    return _pessoa_completa(db, pessoa)


@app.delete("/api/pessoas/{pessoa_id}", status_code=204, dependencies=[api])
def excluir_pessoa(pessoa_id: int, u: models.Usuario = Admin, ip: str = Depends(ip_cliente),
                   db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    arquivo = pessoa.foto_arquivo
    auditar(db, u, "excluiu", "pessoa", pessoa.id, {"nome": pessoa.nome, "cpf": pessoa.cpf}, ip)
    db.execute(update(models.Pessoa).where(models.Pessoa.indicado_por_id == pessoa_id).values(indicado_por_id=None))
    db.query(models.Pedido).filter(models.Pedido.pessoa_id == pessoa_id).delete()
    db.query(models.Vinculo).filter(or_(models.Vinculo.pessoa_id == pessoa_id, models.Vinculo.parente_id == pessoa_id)).delete()
    db.delete(pessoa)
    db.commit()
    if arquivo:
        (settings.upload_dir / arquivo).unlink(missing_ok=True)


@app.put("/api/pessoas/{pessoa_id}/foto", response_model=schemas.PessoaOut, dependencies=[api])
async def enviar_foto(pessoa_id: int, foto: UploadFile = File(...), u: models.Usuario = UsuarioAtual,
                      ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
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
    pessoa.atualizado_por_id = u.id
    auditar(db, u, "trocou foto", "pessoa", pessoa.id, None, ip)
    db.commit()
    if antigo:
        (settings.upload_dir / antigo).unlink(missing_ok=True)
    db.refresh(pessoa)
    return _pessoa_completa(db, pessoa)


@app.get("/api/pessoas/{pessoa_id}/foto", dependencies=[api, UsuarioAtual])
def obter_foto(pessoa_id: int, db: Session = Depends(get_db)):
    pessoa = _buscar(db, pessoa_id)
    if not pessoa.foto_arquivo or not (settings.upload_dir / pessoa.foto_arquivo).exists():
        raise HTTPException(status_code=404, detail="Sem foto")
    return FileResponse(settings.upload_dir / pessoa.foto_arquivo)


@app.post("/api/pessoas/{pessoa_id}/ajudas", response_model=schemas.AjudaOut, status_code=201, dependencies=[api])
def registrar_ajuda(pessoa_id: int, dados: schemas.AjudaCriar, u: models.Usuario = UsuarioAtual,
                    ip: str = Depends(ip_cliente), db: Session = Depends(get_db)):
    _buscar(db, pessoa_id)
    ajuda = models.Ajuda(pessoa_id=pessoa_id, registrado_por_id=u.id, **dados.model_dump())
    db.add(ajuda)
    db.flush()
    auditar(db, u, "registrou ajuda", "pessoa", pessoa_id,
            {"ajuda_id": ajuda.id, "tipo": ajuda.tipo, "valor": ajuda.valor, "descricao": ajuda.descricao}, ip)
    db.commit()
    db.refresh(ajuda)
    return ajuda


@app.delete("/api/ajudas/{ajuda_id}", status_code=204, dependencies=[api])
def excluir_ajuda(ajuda_id: int, u: models.Usuario = Admin, ip: str = Depends(ip_cliente),
                  db: Session = Depends(get_db)):
    ajuda = db.get(models.Ajuda, ajuda_id)
    if not ajuda:
        raise HTTPException(status_code=404, detail="Ajuda não encontrada")
    auditar(db, u, "excluiu ajuda", "pessoa", ajuda.pessoa_id,
            {"ajuda_id": ajuda.id, "tipo": ajuda.tipo, "valor": ajuda.valor, "descricao": ajuda.descricao}, ip)
    db.query(models.Pedido).filter(models.Pedido.ajuda_id == ajuda_id).update({"ajuda_id": None})
    db.delete(ajuda)
    db.commit()


@app.post("/api/localizar-pendentes", status_code=202, dependencies=[api, UsuarioAtual])
def localizar_pendentes():
    threading.Thread(target=_localizar_pendentes, daemon=True).start()
    return {"iniciado": True}


@app.get("/api/mapa", response_model=schemas.Mapa, dependencies=[api, UsuarioAtual])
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
            zona_eleitoral=p.zona_eleitoral, secao_eleitoral=p.secao_eleitoral, indicado_por_id=p.indicado_por_id,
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


@app.get("/api/aniversariantes", response_model=list[schemas.Aniversariante], dependencies=[api, UsuarioAtual])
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


@app.get("/api/resumo", response_model=schemas.Resumo, dependencies=[api, UsuarioAtual])
def resumo(db: Session = Depends(get_db)):
    return schemas.Resumo(
        pessoas=db.scalar(select(func.count(models.Pessoa.id))) or 0,
        ajudas=db.scalar(select(func.count(models.Ajuda.id))) or 0,
        valor_total=Decimal(str(db.scalar(select(func.coalesce(func.sum(models.Ajuda.valor), 0))) or 0)),
        com_localizacao=db.scalar(
            select(func.count(models.Pessoa.id)).where(models.Pessoa.latitude.is_not(None))
        ) or 0,
    )
