"""Senhas, usuários, permissões e registro de auditoria."""
import base64
import hashlib
import hmac
import json
import secrets
from datetime import datetime, timezone

from fastapi import Depends, Header, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .db import get_db

# ------------------------------------------------------------------ senhas (scrypt)
_N, _R, _P = 2**14, 8, 1


def gerar_hash(senha: str) -> str:
    sal = secrets.token_bytes(16)
    h = hashlib.scrypt(senha.encode(), salt=sal, n=_N, r=_R, p=_P, dklen=32)
    return f"scrypt${_N}${_R}${_P}${base64.b64encode(sal).decode()}${base64.b64encode(h).decode()}"


def conferir_senha(senha: str, armazenado: str) -> bool:
    try:
        _, n, r, p, sal, h = armazenado.split("$")
        calc = hashlib.scrypt(senha.encode(), salt=base64.b64decode(sal), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(calc, base64.b64decode(h))
    except Exception:
        return False


def validar_forca(senha: str) -> None:
    if not senha or not senha.strip():
        raise HTTPException(422, "Informe uma senha.")



# ------------------------------------------------------------------ usuário atual e permissões
def exigir_chave(x_api_key: str = Header(default="")):
    if not secrets.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(status_code=401, detail="Chave de API inválida")


def usuario_atual(
    x_usuario_id: str = Header(default=""),
    db: Session = Depends(get_db),
) -> models.Usuario:
    """O frontend (que tem a chave da API) informa quem está logado."""
    if not x_usuario_id.isdigit():
        raise HTTPException(401, "Faça login novamente.")
    u = db.get(models.Usuario, int(x_usuario_id))
    if not u or not u.ativo:
        raise HTTPException(401, "Usuário inativo. Faça login novamente.")
    return u


def exigir_admin(u: models.Usuario = Depends(usuario_atual)) -> models.Usuario:
    if u.papel != "admin":
        raise HTTPException(403, "Só o administrador pode fazer isso.")
    return u


def ip_cliente(x_cliente_ip: str = Header(default="")) -> str:
    return x_cliente_ip[:60]


# ------------------------------------------------------------------ auditoria
def auditar(db: Session, usuario: models.Usuario | None, acao: str, entidade: str,
            entidade_id: int | None = None, detalhe=None, ip: str | None = None) -> None:
    db.add(models.Auditoria(
        usuario_id=usuario.id if usuario else None,
        usuario_nome=usuario.nome if usuario else None,
        acao=acao, entidade=entidade, entidade_id=entidade_id,
        detalhe=json.dumps(detalhe, ensure_ascii=False, default=str) if detalhe is not None else None,
        ip=ip,
    ))


def diferencas(antes: dict, depois: dict) -> dict:
    return {k: [antes.get(k), v] for k, v in depois.items() if antes.get(k) != v}


# ------------------------------------------------------------------ primeiro acesso
def criar_admin_inicial(db: Session) -> None:
    if db.scalar(select(func.count(models.Usuario.id))):
        return
    db.add(models.Usuario(
        nome=settings.admin_nome, usuario=settings.admin_usuario,
        senha_hash=gerar_hash(settings.admin_senha), papel="admin", ativo=True,
    ))
    db.commit()


def agora() -> datetime:
    return datetime.now(timezone.utc)
