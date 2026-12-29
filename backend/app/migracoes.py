"""Migrações simples: cria tabelas novas e acrescenta colunas novas em tabelas existentes."""
import logging

from sqlalchemy import inspect, text

from .config import settings
from .db import Base, engine

log = logging.getLogger("migracoes")

# Bairros oficiais da sede urbana de Eirunepé/AM (IBGE) + opção de zona rural.
BAIRROS_PADRAO_EIRUNEPE = [
    ("Centro", "urbano"),
    ("Nossa Senhora Aparecida", "urbano"),
    ("Nossa Senhora de Fátima", "urbano"),
    ("Nossa Senhora do Perpétuo Socorro", "urbano"),
    ("Santo Antônio", "urbano"),
    ("São José", "urbano"),
    ("Zona Rural", "rural"),
]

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

        # Popula a tabela bairros se vazia (ou garante os bairros padrão e os já usados em pessoas).
        qtd_bairros = conn.execute(text("SELECT count(*) FROM bairros")).scalar() or 0
        if qtd_bairros == 0:
            nomes_existentes: set[str] = set()
            for nome, tipo in BAIRROS_PADRAO_EIRUNEPE:
                conn.execute(
                    text("INSERT INTO bairros (nome, tipo, cidade, uf) VALUES (:n, :t, :c, :u)"),
                    {"n": nome, "t": tipo, "c": settings.cidade_padrao, "u": settings.uf_padrao},
                )
                nomes_existentes.add(nome.lower())
            # Inclui também bairros já digitados em pessoas desta base.
            usados = conn.execute(
                text("SELECT DISTINCT trim(bairro) FROM pessoas WHERE bairro IS NOT NULL AND trim(bairro) <> ''")
            ).scalars().all()
            for b in usados:
                if b.lower() not in nomes_existentes:
                    conn.execute(
                        text("INSERT INTO bairros (nome, tipo, cidade, uf) VALUES (:n, 'urbano', :c, :u)"),
                        {"n": b, "c": settings.cidade_padrao, "u": settings.uf_padrao},
                    )
                    nomes_existentes.add(b.lower())
