from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Ex.: postgresql+psycopg://aluisio:senha@127.0.0.1:5432/aluisio
    database_url: str = "sqlite:///./aluisio_dev.db"
    # Chave compartilhada com o frontend (header X-API-Key). Obrigatória em produção.
    api_key: str = "troque-esta-chave"
    upload_dir: Path = Path("./uploads")
    max_foto_mb: int = 5
    # Cidade do gabinete: usada quando o cadastro não informa cidade.
    cidade_padrao: str = "Eirunepé"
    uf_padrao: str = "AM"
    fuso: str = "America/Eirunepe"
    # Primeiro administrador (criado só se ainda não existir nenhum usuário)
    admin_nome: str = "Administrador"
    admin_usuario: str = "aluisio"
    admin_senha: str = "aluisio"


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
