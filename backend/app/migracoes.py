"""Migrações simples: cria tabelas novas e acrescenta colunas novas em tabelas existentes."""
import logging

from sqlalchemy import inspect, text

from .db import Base, engine

log = logging.getLogger("migracoes")

# tabela -> {coluna: definição SQL}
COLUNAS_NOVAS = {
    "pessoas": {
        "indicado_por_id": "INTEGER",
        "criado_por_id": "INTEGER",
        "atualizado_por_id": "INTEGER",
    },
    "ajudas": {
        "registrado_por_id": "INTEGER",
    },
}


def migrar() -> None:
    Base.metadata.create_all(engine)
    insp = inspect(engine)
    with engine.begin() as conn:
        for tabela, colunas in COLUNAS_NOVAS.items():
            existentes = {c["name"] for c in insp.get_columns(tabela)}
            for coluna, definicao in colunas.items():
                if coluna not in existentes:
                    tipo = definicao
                    if engine.dialect.name == "sqlite":
                        tipo = tipo.replace("TIMESTAMP WITH TIME ZONE", "DATETIME")
                    log.info("Adicionando coluna %s.%s", tabela, coluna)
                    conn.execute(text(f"ALTER TABLE {tabela} ADD COLUMN {coluna} {tipo}"))
        if engine.dialect.name == "postgresql":
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_pessoas_indicado_por_id ON pessoas (indicado_por_id)"))
            # Trava no próprio banco contra título duplicado, quando não há legado duplicado.
            dups = conn.execute(text(
                "SELECT count(*) FROM ("
                "  SELECT titulo_eleitor FROM pessoas "
                "  WHERE titulo_eleitor IS NOT NULL AND titulo_eleitor <> '' "
                "  GROUP BY titulo_eleitor HAVING count(*) > 1"
                ") t"
            )).scalar() or 0
            if dups == 0:
                conn.execute(text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS ux_pessoas_titulo_eleitor "
                    "ON pessoas (titulo_eleitor) WHERE titulo_eleitor IS NOT NULL AND titulo_eleitor <> ''"
                ))
            else:
                log.warning("Há %s título(s) duplicado(s) legado(s); corrija para ativar índice único no banco.", dups)
