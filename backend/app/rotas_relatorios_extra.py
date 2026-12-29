"""Central de relatórios dinâmicos (21 relatórios com filtros, KPIs e totais).

Importante: consulta EXCLUSIVAMENTE o banco desta instância (get_db).
"""
from collections import Counter, defaultdict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .db import get_db
from .rotas_cruzamentos import _calcular_nucleos, _carregar_base, _idade
from .rotas_zonas import _norm_zona, _ordem_zona
from .seguranca import auditar, exigir_admin, exigir_chave, ip_cliente

r = APIRouter(prefix="/api", dependencies=[Depends(exigir_chave)])


def _faixa_etaria(idade: int | None) -> tuple[int, str]:
    if idade is None:
        return (99, "Sem data de nascimento")
    if idade <= 15:
        return (0, "0 a 15 anos")
    if idade <= 17:
        return (1, "16 a 17 anos")
    if idade <= 24:
        return (2, "18 a 24 anos")
    if idade <= 34:
        return (3, "25 a 34 anos")
    if idade <= 44:
        return (4, "35 a 44 anos")
    if idade <= 59:
        return (5, "45 a 59 anos")
    return (6, "60 anos ou mais")


def _faixa_custo(valor: float) -> tuple[int, str]:
    if valor <= 0:
        return (0, "Gratuita / R$ 0,00")
    if valor <= 50:
        return (1, "Até R$ 50,00")
    if valor <= 150:
        return (2, "R$ 50,01 a R$ 150,00")
    if valor <= 300:
        return (3, "R$ 150,01 a R$ 300,00")
    if valor <= 500:
        return (4, "R$ 300,01 a R$ 500,00")
    if valor <= 1000:
        return (5, "R$ 500,01 a R$ 1.000,00")
    return (6, "Acima de R$ 1.000,00")


def _pct(parte: float, total: float) -> float:
    return round(parte * 100.0 / total, 1) if total > 0 else 0.0


def _iso(d) -> str | None:
    return d.isoformat() if d else None


def _col(chave: str, rotulo: str, tipo: str = "texto", larg: int = 18) -> dict:
    # tipo: texto | data | cpf | titulo | tel | moeda | int | pct | link
    return {"chave": chave, "rotulo": rotulo, "tipo": tipo, "larg": larg}


CATALOGO: list[dict] = [
    # --- Ajudas e Custos
    {
        "slug": "ajudas", "categoria": "Ajudas e custos", "icone": "hand-coins",
        "titulo": "Ajudas (detalhado)",
        "descricao": "Lista completa de cada ajuda prestada, com pessoa, bairro, zona/seção, valor e responsável.",
        "filtros": ["inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao"],
    },
    {
        "slug": "ajudas_por_idade", "categoria": "Ajudas e custos", "icone": "users-round",
        "titulo": "Ajudas por faixa etária",
        "descricao": "Quantas pessoas, ajudas e quanto foi investido em cada faixa de idade (16-17, 18-24, 60+, etc.).",
        "filtros": ["inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao"],
    },
    {
        "slug": "ajudas_por_custo", "categoria": "Ajudas e custos", "icone": "circle-dollar-sign",
        "titulo": "Ajudas por faixa de custo",
        "descricao": "Distribuição das ajudas por valor (gratuitas, até R$ 50, R$ 50-150, acima de R$ 1.000...).",
        "filtros": ["inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao"],
    },
    {
        "slug": "ajudas_por_bairro", "categoria": "Ajudas e custos", "icone": "map-pin",
        "titulo": "Ajudas e custo por bairro",
        "descricao": "Ranking dos bairros com pessoas atendidas, quantidade de ajudas, custo total, ticket médio e %.",
        "filtros": ["inicio", "fim", "tipo_ajuda", "zona", "secao"],
    },
    {
        "slug": "ajudas_por_tipo", "categoria": "Ajudas e custos", "icone": "layers",
        "titulo": "Ajudas e custo por tipo",
        "descricao": "Quanto foi gasto em cesta básica, remédio, exame, transporte, auxílio financeiro, etc.",
        "filtros": ["inicio", "fim", "bairro", "zona", "secao"],
    },
    {
        "slug": "ajudas_por_mes", "categoria": "Ajudas e custos", "icone": "calendar-range",
        "titulo": "Evolução mensal de custos",
        "descricao": "Comparativo mês a mês de pessoas atendidas, ajudas, custo total e ticket médio.",
        "filtros": ["inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao"],
    },
    {
        "slug": "top_atendidos", "categoria": "Ajudas e custos", "icone": "trending-up",
        "titulo": "Ranking de mais atendidos",
        "descricao": "Pessoas que mais receberam ajudas e maior valor acumulado no período.",
        "filtros": ["inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao"],
    },
    # --- Eleitores, Zonas e Bairros
    {
        "slug": "pessoas", "categoria": "Eleitores, zonas e bairros", "icone": "users",
        "titulo": "Pessoas (detalhado)",
        "descricao": "Cadastro completo com CPF, título, zona/seção, idade, telefone, endereço e total recebido.",
        "filtros": ["bairro", "zona", "secao"],
    },
    {
        "slug": "pessoas_por_bairro", "categoria": "Eleitores, zonas e bairros", "icone": "building-2",
        "titulo": "Pessoas e eleitores por bairro",
        "descricao": "Total de pessoas, eleitores com título, sem título, em famílias e investimento por bairro.",
        "filtros": ["zona", "secao"],
    },
    {
        "slug": "por_zona", "categoria": "Eleitores, zonas e bairros", "icone": "vote",
        "titulo": "Zonas eleitorais e metas",
        "descricao": "Eleitores por zona cadastrada (e não cadastrada), seções, famílias, custo e % da meta.",
        "filtros": [],
    },
    {
        "slug": "por_secao", "categoria": "Eleitores, zonas e bairros", "icone": "grid-2x2",
        "titulo": "Eleitores por zona e seção",
        "descricao": "Detalhamento por zona/seção com pessoas, títulos, famílias presentes e ajudas.",
        "filtros": ["zona", "secao"],
    },
    {
        "slug": "pessoas_por_idade", "categoria": "Eleitores, zonas e bairros", "icone": "bar-chart-3",
        "titulo": "Perfil etário de eleitores",
        "descricao": "Distribuição da base por idade cruzando com título cadastrado e ajudas recebidas.",
        "filtros": ["bairro", "zona", "secao"],
    },
    # --- Famílias, Pedidos e Lideranças
    {
        "slug": "pessoas_por_familia", "categoria": "Famílias, pedidos e lideranças", "icone": "house",
        "titulo": "Pessoas por família",
        "descricao": "Cada pessoa agrupada no seu núcleo familiar, com parentesco, título, seção e custo da família.",
        "filtros": ["bairro", "zona", "secao"],
    },
    {
        "slug": "resumo_familias", "categoria": "Famílias, pedidos e lideranças", "icone": "network",
        "titulo": "Resumo de núcleos familiares",
        "descricao": "Uma linha por família: membros, eleitores com título, mesma seção?, ajudas, custo e pedidos abertos.",
        "filtros": ["bairro", "zona", "secao"],
    },
    {
        "slug": "pedidos", "categoria": "Famílias, pedidos e lideranças", "icone": "clipboard-list",
        "titulo": "Pedidos (detalhado)",
        "descricao": "Histórico de pedidos com categoria, prioridade, status, responsável, descrição e resolução.",
        "filtros": ["inicio", "fim", "bairro", "zona", "secao", "status_pedido", "categoria_pedido"],
    },
    {
        "slug": "pedidos_resumo", "categoria": "Famílias, pedidos e lideranças", "icone": "check-check",
        "titulo": "Pedidos por categoria e status",
        "descricao": "Volume de pedidos pendentes, em andamento, resolvidos, não atendidos e taxa de solução (%).",
        "filtros": ["inicio", "fim", "bairro", "zona", "secao"],
    },
    {
        "slug": "liderancas", "categoria": "Famílias, pedidos e lideranças", "icone": "award",
        "titulo": "Lideranças e indicações",
        "descricao": "Ranking de quem mais indicou pessoas, com eleitores trazidos, bairros e valor investido nos indicados.",
        "filtros": ["bairro", "zona", "secao"],
    },
    # --- Operação e Qualidade
    {
        "slug": "aniversariantes_mes", "categoria": "Operação e qualidade", "icone": "cake",
        "titulo": "Aniversariantes do mês",
        "descricao": "Pessoas que fazem aniversário no mês escolhido, com dia, idade, telefone, bairro e zona/seção.",
        "filtros": ["mes", "bairro", "zona", "secao"],
    },
    {
        "slug": "sem_ajuda", "categoria": "Operação e qualidade", "icone": "user-x",
        "titulo": "Cadastrados sem nenhuma ajuda",
        "descricao": "Pessoas na base que ainda não receberam nenhum atendimento — ótimo para ações de contato.",
        "filtros": ["bairro", "zona", "secao"],
    },
    {
        "slug": "equipe_producao", "categoria": "Operação e qualidade", "icone": "user-check",
        "titulo": "Produção da equipe",
        "descricao": "Cadastros, ajudas registradas, valor movimentado e pedidos resolvidos por cada usuário.",
        "filtros": ["inicio", "fim"],
    },
    {
        "slug": "qualidade_cadastro", "categoria": "Operação e qualidade", "icone": "shield-alert",
        "titulo": "Cadastros incompletos",
        "descricao": "Lista pessoas sem título, sem zona/seção, sem nascimento, sem telefone ou sem ponto no mapa.",
        "filtros": ["bairro", "zona", "secao"],
    },
]
CATALOGO_MAP = {c["slug"]: c for c in CATALOGO}
STATUS_NOMES = {"pendente": "Pendente", "andamento": "Em andamento", "resolvido": "Resolvido", "nao_atendido": "Não atendido"}
PRIORIDADE_NOMES = {"alta": "Alta", "normal": "Normal", "baixa": "Baixa"}


TIPOS_AJUDA_PADRAO = [
    "Cesta básica", "Remédio", "Consulta / exame", "Transporte", "Material de construção",
    "Auxílio financeiro", "Documentação", "Encaminhamento", "Outro",
]
CATEGORIAS_PEDIDO_PADRAO = [
    "Saúde", "Remédio", "Exame / consulta", "Emprego", "Documentação", "Moradia / reforma",
    "Transporte", "Alimentação", "Educação", "Infraestrutura do bairro", "Auxílio financeiro", "Outro",
]


def _opcoes(db: Session) -> dict:
    def distintos(col):
        return [v for (v,) in db.execute(select(col).where(col.is_not(None)).distinct().order_by(col)).all() if v]
    bairros_todos = sorted(set(distintos(models.Bairro.nome)) | set(distintos(models.Pessoa.bairro)), key=lambda x: x.lower())
    tipos_todos = sorted(set(TIPOS_AJUDA_PADRAO) | set(distintos(models.Ajuda.tipo)), key=lambda x: x.lower())
    zonas_todas = sorted(set(distintos(models.ZonaEleitoral.numero)) | set(distintos(models.Pessoa.zona_eleitoral)), key=_ordem_zona)
    categorias_todas = sorted(set(CATEGORIAS_PEDIDO_PADRAO) | set(distintos(models.Pedido.categoria)), key=lambda x: x.lower())
    return {
        "bairros": bairros_todos,
        "tipos": tipos_todos,
        "zonas": zonas_todas,
        "secoes": sorted(distintos(models.Pessoa.secao_eleitoral), key=_ordem_zona),
        "categorias": categorias_todas,
        "status_pedido": [{"valor": k, "nome": v} for k, v in STATUS_NOMES.items()],
        "meses": [
            {"valor": str(i), "nome": nome}
            for i, nome in enumerate(
                ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
                 "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"], 1
            )
        ],
    }


@r.get("/relatorio/catalogo", dependencies=[Depends(exigir_admin)])
def catalogo(db: Session = Depends(get_db)):
    return {"catalogo": CATALOGO, "opcoes": _opcoes(db)}


def _filtrar_pessoa(p: models.Pessoa, bairro: str | None, zona: str | None, secao: str | None) -> bool:
    if bairro and (p.bairro or "") != bairro:
        return False
    if zona and _norm_zona(p.zona_eleitoral) != _norm_zona(zona):
        return False
    if secao and _norm_zona(p.secao_eleitoral) != _norm_zona(secao):
        return False
    return True


def _filtrar_ajudas(ajudas, por_id, inicio, fim, bairro, tipo_ajuda, zona, secao):
    out = []
    for a in ajudas:
        p = por_id.get(a.pessoa_id)
        if not p:
            continue
        if inicio and a.data < inicio:
            continue
        if fim and a.data > fim:
            continue
        if tipo_ajuda and (a.tipo or "") != tipo_ajuda:
            continue
        if not _filtrar_pessoa(p, bairro, zona, secao):
            continue
        out.append((a, p))
    return out


@r.get("/relatorio/gerar/{slug}")
def gerar_relatorio(
    slug: str,
    inicio: date | None = None,
    fim: date | None = None,
    bairro: str | None = None,
    tipo_ajuda: str | None = Query(default=None),
    zona: str | None = None,
    secao: str | None = None,
    status_pedido: str | None = None,
    categoria_pedido: str | None = None,
    mes: int | None = Query(default=None, ge=1, le=12),
    u: models.Usuario = Depends(exigir_admin),
    ip: str = Depends(ip_cliente),
    db: Session = Depends(get_db),
):
    meta = CATALOGO_MAP.get(slug)
    if not meta:
        raise HTTPException(404, "Relatório não encontrado.")

    bairro = (bairro or "").strip() or None
    tipo_ajuda = (tipo_ajuda or "").strip() or None
    zona = (zona or "").strip() or None
    secao = (secao or "").strip() or None
    status_pedido = (status_pedido or "").strip() or None
    categoria_pedido = (categoria_pedido or "").strip() or None

    pessoas_all, por_id, vinculos, tot_ajudas, pedidos_abertos = _carregar_base(db)
    pessoas_filt = [p for p in pessoas_all if _filtrar_pessoa(p, bairro, zona, secao)]
    nomes_u = dict(db.execute(select(models.Usuario.id, models.Usuario.nome)).all())

    linhas: list[dict] = []
    colunas: list[dict] = []
    resumo: list[dict] = []
    totais: dict = {}

    # ------------------------------------------------------------ AJUDAS
    if slug in ("ajudas", "ajudas_por_idade", "ajudas_por_custo", "ajudas_por_bairro", "ajudas_por_tipo", "ajudas_por_mes", "top_atendidos"):
        ajudas_all = db.scalars(select(models.Ajuda).order_by(models.Ajuda.data, models.Ajuda.id)).all()
        pares = _filtrar_ajudas(ajudas_all, por_id, inicio, fim, bairro, tipo_ajuda, zona, secao)
        soma_valor = round(sum(float(a.valor or 0) for a, _ in pares), 2)
        pessoas_atend = {p.id for _, p in pares}

        if slug == "ajudas":
            colunas = [
                _col("data", "Data", "data", 11), _col("nome", "Pessoa", "link", 28),
                _col("cpf", "CPF", "cpf", 15), _col("zona_secao", "Zona/Seção", "texto", 11),
                _col("bairro", "Bairro", "texto", 18), _col("tipo", "Tipo", "texto", 18),
                _col("descricao", "Descrição", "texto", 36), _col("valor", "Valor", "moeda", 13),
                _col("registrado_por", "Registrado por", "texto", 18),
            ]
            for a, p in pares:
                linhas.append({
                    "pessoa_id": p.id, "data": _iso(a.data), "nome": p.nome, "cpf": p.cpf,
                    "titulo": p.titulo_eleitor, "zona": p.zona_eleitoral, "secao": p.secao_eleitoral,
                    "zona_secao": "/".join(x for x in (p.zona_eleitoral, p.secao_eleitoral) if x),
                    "bairro": p.bairro or "—", "tipo": a.tipo or "Sem tipo", "descricao": a.descricao,
                    "valor": round(float(a.valor or 0), 2),
                    "registrado_por": nomes_u.get(a.registrado_por_id) or "",
                })
            totais = {"valor": soma_valor}
            resumo = [
                {"rotulo": "Ajudas", "valor": str(len(pares))},
                {"rotulo": "Pessoas atendidas", "valor": str(len(pessoas_atend))},
                {"rotulo": "Custo total", "valor": soma_valor, "tipo": "moeda"},
                {"rotulo": "Ticket médio", "valor": round(soma_valor / len(pares), 2) if pares else 0, "tipo": "moeda"},
            ]

        elif slug in ("ajudas_por_idade", "ajudas_por_custo", "ajudas_por_bairro", "ajudas_por_tipo", "ajudas_por_mes"):
            grupos = defaultdict(lambda: {"pessoas": set(), "ajudas": 0, "valor": 0.0, "ordem": (0, "")})
            for a, p in pares:
                v = float(a.valor or 0)
                if slug == "ajudas_por_idade":
                    ord_i, rot = _faixa_etaria(_idade(p.data_nascimento))
                    k = rot
                    grupos[k]["ordem"] = (ord_i, rot)
                elif slug == "ajudas_por_custo":
                    ord_i, rot = _faixa_custo(v)
                    k = rot
                    grupos[k]["ordem"] = (ord_i, rot)
                elif slug == "ajudas_por_bairro":
                    k = p.bairro or "Sem bairro"
                elif slug == "ajudas_por_tipo":
                    k = a.tipo or "Sem tipo"
                else:
                    k = f"{a.data.year:04d}-{a.data.month:02d}"
                    grupos[k]["ordem"] = (a.data.year * 100 + a.data.month, k)
                g = grupos[k]
                g["pessoas"].add(p.id)
                g["ajudas"] += 1
                g["valor"] += v

            label_chave = {
                "ajudas_por_idade": "Faixa etária", "ajudas_por_custo": "Faixa de custo",
                "ajudas_por_bairro": "Bairro", "ajudas_por_tipo": "Tipo de ajuda", "ajudas_por_mes": "Mês",
            }[slug]
            colunas = [
                _col("grupo", label_chave, "texto", 28), _col("pessoas", "Pessoas", "int", 10),
                _col("ajudas", "Ajudas", "int", 10), _col("valor", "Custo total", "moeda", 14),
                _col("ticket_medio", "Ticket médio", "moeda", 14), _col("pct_valor", "% do custo", "pct", 11),
            ]
            itens = list(grupos.items())
            if slug in ("ajudas_por_idade", "ajudas_por_custo", "ajudas_por_mes"):
                itens.sort(key=lambda it: it[1]["ordem"])
            else:
                itens.sort(key=lambda it: (-it[1]["valor"], -it[1]["ajudas"], it[0]))
            for k, g in itens:
                val = round(g["valor"], 2)
                linhas.append({
                    "grupo": k, "pessoas": len(g["pessoas"]), "ajudas": g["ajudas"],
                    "valor": val, "ticket_medio": round(val / g["ajudas"], 2) if g["ajudas"] else 0,
                    "pct_valor": _pct(val, soma_valor),
                })
            totais = {"ajudas": len(pares), "valor": soma_valor}
            resumo = [
                {"rotulo": "Grupos", "valor": str(len(linhas))},
                {"rotulo": "Ajudas", "valor": str(len(pares))},
                {"rotulo": "Pessoas atendidas", "valor": str(len(pessoas_atend))},
                {"rotulo": "Custo total", "valor": soma_valor, "tipo": "moeda"},
            ]

        else:  # top_atendidos
            grupos = defaultdict(lambda: {"ajudas": 0, "valor": 0.0, "ultima": None})
            for a, p in pares:
                g = grupos[p.id]
                g["ajudas"] += 1
                g["valor"] += float(a.valor or 0)
                if not g["ultima"] or a.data > g["ultima"]:
                    g["ultima"] = a.data
            colunas = [
                _col("nome", "Pessoa", "link", 28), _col("bairro", "Bairro", "texto", 18),
                _col("zona_secao", "Zona/Seção", "texto", 11), _col("idade", "Idade", "int", 7),
                _col("ajudas", "Ajudas", "int", 9), _col("valor", "Valor total", "moeda", 14),
                _col("ticket_medio", "Média", "moeda", 13), _col("ultima", "Última ajuda", "data", 12),
            ]
            for pid, g in sorted(grupos.items(), key=lambda it: (-it[1]["valor"], -it[1]["ajudas"])):
                p = por_id[pid]
                val = round(g["valor"], 2)
                linhas.append({
                    "pessoa_id": pid, "nome": p.nome, "bairro": p.bairro or "—",
                    "zona_secao": "/".join(x for x in (p.zona_eleitoral, p.secao_eleitoral) if x),
                    "idade": _idade(p.data_nascimento), "ajudas": g["ajudas"], "valor": val,
                    "ticket_medio": round(val / g["ajudas"], 2), "ultima": _iso(g["ultima"]),
                })
            totais = {"ajudas": len(pares), "valor": soma_valor}
            resumo = [
                {"rotulo": "Pessoas no ranking", "valor": str(len(linhas))},
                {"rotulo": "Ajudas", "valor": str(len(pares))},
                {"rotulo": "Custo total", "valor": soma_valor, "tipo": "moeda"},
            ]

    # ------------------------------------------------------------ ELEITORES / ZONAS / BAIRROS
    elif slug == "pessoas":
        colunas = [
            _col("nome", "Nome", "link", 28), _col("cpf", "CPF", "cpf", 15),
            _col("titulo", "Título", "titulo", 15), _col("zona_secao", "Zona/Seção", "texto", 11),
            _col("idade", "Idade", "int", 7), _col("telefone", "Telefone", "tel", 15),
            _col("bairro", "Bairro", "texto", 18), _col("ajudas", "Ajudas", "int", 8),
            _col("valor", "Total", "moeda", 13), _col("ultima_ajuda", "Última ajuda", "data", 12),
        ]
        ultimas = dict(db.execute(select(models.Ajuda.pessoa_id, func.max(models.Ajuda.data)).group_by(models.Ajuda.pessoa_id)).all())
        soma_v = 0.0
        for p in pessoas_filt:
            n, v = tot_ajudas.get(p.id, (0, 0.0))
            soma_v += v
            linhas.append({
                "pessoa_id": p.id, "nome": p.nome, "cpf": p.cpf, "titulo": p.titulo_eleitor,
                "zona": p.zona_eleitoral, "secao": p.secao_eleitoral,
                "zona_secao": "/".join(x for x in (p.zona_eleitoral, p.secao_eleitoral) if x),
                "nascimento": _iso(p.data_nascimento), "idade": _idade(p.data_nascimento),
                "telefone": p.telefone, "endereco": ", ".join(x for x in (p.logradouro, p.numero) if x),
                "bairro": p.bairro or "—", "ajudas": n, "valor": round(v, 2),
                "ultima_ajuda": _iso(ultimas.get(p.id)),
            })
        totais = {"valor": round(soma_v, 2)}
        resumo = [
            {"rotulo": "Pessoas", "valor": str(len(linhas))},
            {"rotulo": "Com título", "valor": str(sum(1 for p in pessoas_filt if p.titulo_eleitor))},
            {"rotulo": "Total recebido", "valor": round(soma_v, 2), "tipo": "moeda"},
        ]

    elif slug in ("pessoas_por_bairro", "pessoas_por_idade", "por_secao"):
        nucleos, p_nucleo = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
        grupos = defaultdict(lambda: {"pessoas": 0, "titulos": 0, "em_fam": 0, "nucleos": set(), "ajudas": 0, "valor": 0.0, "ordem": (0, "")})
        for p in pessoas_filt:
            if slug == "pessoas_por_bairro":
                k = p.bairro or "Sem bairro"
            elif slug == "pessoas_por_idade":
                oi, k = _faixa_etaria(_idade(p.data_nascimento))
                grupos[k]["ordem"] = (oi, k)
            else:
                z, s = (p.zona_eleitoral or "").strip(), (p.secao_eleitoral or "").strip()
                k = f"Zona {z or '?'} · Seção {s or '?'}" if (z or s) else "Sem zona/seção"
                grupos[k]["ordem"] = (0 if (z or s) else 1, f"{z.zfill(6)}-{s.zfill(6)}")
            g = grupos[k]
            g["pessoas"] += 1
            if p.titulo_eleitor:
                g["titulos"] += 1
            if p.id in p_nucleo:
                g["em_fam"] += 1
                g["nucleos"].add(p_nucleo[p.id])
            n, v = tot_ajudas.get(p.id, (0, 0.0))
            g["ajudas"] += n
            g["valor"] += v

        tot_tit = sum(g["titulos"] for g in grupos.values())
        tot_v = round(sum(g["valor"] for g in grupos.values()), 2)
        rot_grp = {"pessoas_por_bairro": "Bairro", "pessoas_por_idade": "Faixa etária", "por_secao": "Zona / Seção"}[slug]
        colunas = [
            _col("grupo", rot_grp, "texto", 26), _col("pessoas", "Pessoas", "int", 9),
            _col("titulos", "Com título", "int", 10), _col("sem_titulo", "Sem título", "int", 10),
            _col("em_familia", "Em família", "int", 10), _col("nucleos", "Famílias", "int", 9),
            _col("pct_eleitores", "% eleitores", "pct", 11), _col("ajudas", "Ajudas", "int", 8),
            _col("valor", "Custo total", "moeda", 14),
        ]
        itens = list(grupos.items())
        if slug in ("pessoas_por_idade", "por_secao"):
            itens.sort(key=lambda it: it[1]["ordem"])
        else:
            itens.sort(key=lambda it: (-it[1]["titulos"], -it[1]["pessoas"], it[0]))
        for k, g in itens:
            linhas.append({
                "grupo": k, "pessoas": g["pessoas"], "titulos": g["titulos"],
                "sem_titulo": g["pessoas"] - g["titulos"], "em_familia": g["em_fam"],
                "nucleos": len(g["nucleos"]), "pct_eleitores": _pct(g["titulos"], tot_tit),
                "ajudas": g["ajudas"], "valor": round(g["valor"], 2),
            })
        totais = {"pessoas": len(pessoas_filt), "titulos": tot_tit, "valor": tot_v}
        resumo = [
            {"rotulo": "Grupos", "valor": str(len(linhas))},
            {"rotulo": "Pessoas", "valor": str(len(pessoas_filt))},
            {"rotulo": "Com título", "valor": str(tot_tit)},
            {"rotulo": "Custo total", "valor": tot_v, "tipo": "moeda"},
        ]

    elif slug == "por_zona":
        zonas_db = db.scalars(select(models.ZonaEleitoral)).all()
        nucleos, p_nucleo = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
        por_z = defaultdict(list)
        for p in pessoas_all:
            por_z[_norm_zona(p.zona_eleitoral)].append(p)
        mapa_cad = {_norm_zona(z.numero): z for z in zonas_db}
        todas_chaves = sorted(set(por_z) | set(mapa_cad), key=lambda k: (k == "", _ordem_zona(k)))
        colunas = [
            _col("zona", "Zona", "texto", 10), _col("nome", "Nome / identificação", "texto", 24),
            _col("status", "Cadastro", "texto", 13), _col("eleitores", "Eleitores", "int", 10),
            _col("pessoas", "Pessoas", "int", 9), _col("meta", "Meta", "int", 8),
            _col("pct_meta", "% Meta", "pct", 9), _col("secoes", "Seções", "int", 8),
            _col("nucleos", "Famílias", "int", 9), _col("valor", "Custo total", "moeda", 14),
        ]
        tot_el = 0
        tot_v = 0.0
        for nk in todas_chaves:
            z = mapa_cad.get(nk)
            ps = por_z.get(nk, [])
            el = sum(1 for p in ps if p.titulo_eleitor)
            tot_el += el
            val = round(sum(tot_ajudas.get(p.id, (0, 0.0))[1] for p in ps), 2)
            tot_v += val
            secoes_set = {(p.secao_eleitoral or "").strip() for p in ps if (p.secao_eleitoral or "").strip()}
            nuc_set = {p_nucleo[p.id] for p in ps if p.id in p_nucleo}
            meta_el = z.meta_eleitores if z else None
            linhas.append({
                "zona": z.numero if z else (ps[0].zona_eleitoral if ps and nk else "Sem zona"),
                "nome": (z.nome or z.local or "") if z else "",
                "status": "Cadastrada" if z else ("Sem zona" if nk == "" else "Não cadastrada"),
                "eleitores": el, "pessoas": len(ps), "meta": meta_el or "",
                "pct_meta": _pct(el, meta_el) if meta_el else 0.0,
                "secoes": len(secoes_set), "nucleos": len(nuc_set), "valor": val,
            })
        totais = {"eleitores": tot_el, "valor": round(tot_v, 2)}
        resumo = [
            {"rotulo": "Zonas cadastradas", "valor": str(len(zonas_db))},
            {"rotulo": "Eleitores totais", "valor": str(tot_el)},
            {"rotulo": "Custo total", "valor": round(tot_v, 2), "tipo": "moeda"},
        ]

    # ------------------------------------------------------------ FAMÍLIAS
    elif slug == "pessoas_por_familia":
        nucleos, _ = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
        colunas = [
            _col("familia", "Família", "texto", 20), _col("nome", "Pessoa", "link", 26),
            _col("parentescos", "Vínculo", "texto", 16), _col("idade", "Idade", "int", 7),
            _col("titulo", "Título", "titulo", 15), _col("zona_secao", "Zona/Seção", "texto", 11),
            _col("bairro", "Bairro", "texto", 16), _col("ajudas", "Ajudas", "int", 8),
            _col("valor", "Valor indiv.", "moeda", 13), _col("valor_familia", "Total família", "moeda", 14),
        ]
        for nuc in nucleos:
            if any((bairro, zona, secao)):
                if not any(_filtrar_pessoa(por_id[m["id"]], bairro, zona, secao) for m in nuc["membros"]):
                    continue
            for m in nuc["membros"]:
                p = por_id[m["id"]]
                linhas.append({
                    "familia": nuc["nome_familia"], "pessoa_id": p.id, "nome": m["nome"],
                    "parentescos": ", ".join(m["parentescos"]), "idade": m["idade"],
                    "titulo": m["titulo_eleitor"],
                    "zona_secao": "/".join(x for x in (m["zona_eleitoral"], m["secao_eleitoral"]) if x),
                    "bairro": m["bairro"] or "—", "ajudas": m["ajudas"], "valor": m["valor"],
                    "valor_familia": nuc["valor_total"],
                })
        soma_v = round(sum(l["valor"] for l in linhas), 2)
        totais = {"valor": soma_v}
        resumo = [
            {"rotulo": "Pessoas em famílias", "valor": str(len(linhas))},
            {"rotulo": "Com título", "valor": str(sum(1 for l in linhas if l["titulo"]))},
            {"rotulo": "Custo nas famílias", "valor": soma_v, "tipo": "moeda"},
        ]

    elif slug == "resumo_familias":
        nucleos, _ = _calcular_nucleos(por_id, vinculos, tot_ajudas, pedidos_abertos)
        colunas = [
            _col("familia", "Família", "texto", 22), _col("bairros", "Bairro(s)", "texto", 20),
            _col("membros", "Membros", "int", 9), _col("eleitores", "Eleitores", "int", 9),
            _col("secoes", "Seções", "texto", 24), _col("mesma_secao", "Mesma seção?", "texto", 12),
            _col("ajudas", "Ajudas", "int", 8), _col("valor", "Custo total", "moeda", 14),
            _col("pedidos_abertos", "Pedidos ab.", "int", 10),
        ]
        tot_v = 0.0
        for nuc in nucleos:
            if any((bairro, zona, secao)):
                if not any(_filtrar_pessoa(por_id[m["id"]], bairro, zona, secao) for m in nuc["membros"]):
                    continue
            tot_v += nuc["valor_total"]
            linhas.append({
                "familia": nuc["nome_familia"], "bairros": ", ".join(nuc["bairros"]) or "—",
                "membros": nuc["total_membros"], "eleitores": nuc["com_titulo"],
                "secoes": ", ".join(f"Z{s['zona'] or '?'}/S{s['secao'] or '?'} ({s['qtd']})" for s in nuc["secoes"]) or "—",
                "mesma_secao": "Sim" if nuc["mesma_secao"] else ("Não" if len(nuc["secoes"]) > 1 else "—"),
                "ajudas": nuc["total_ajudas"], "valor": nuc["valor_total"],
                "pedidos_abertos": nuc["pedidos_abertos"],
            })
        totais = {"valor": round(tot_v, 2)}
        resumo = [
            {"rotulo": "Núcleos familiares", "valor": str(len(linhas))},
            {"rotulo": "Total membros", "valor": str(sum(l["membros"] for l in linhas))},
            {"rotulo": "Eleitores com título", "valor": str(sum(l["eleitores"] for l in linhas))},
            {"rotulo": "Custo nas famílias", "valor": round(tot_v, 2), "tipo": "moeda"},
        ]

    # ------------------------------------------------------------ PEDIDOS
    elif slug in ("pedidos", "pedidos_resumo"):
        pedidos_all = db.scalars(select(models.Pedido).order_by(models.Pedido.data_pedido.desc(), models.Pedido.id.desc())).all()
        ped_filt = []
        for ped in pedidos_all:
            p = por_id.get(ped.pessoa_id)
            if not p or not _filtrar_pessoa(p, bairro, zona, secao):
                continue
            if inicio and ped.data_pedido < inicio:
                continue
            if fim and ped.data_pedido > fim:
                continue
            if slug == "pedidos":
                if status_pedido and ped.status != status_pedido:
                    continue
                if categoria_pedido and (ped.categoria or "") != categoria_pedido:
                    continue
            ped_filt.append((ped, p))

        if slug == "pedidos":
            colunas = [
                _col("data", "Data", "data", 11), _col("nome", "Pessoa", "link", 26),
                _col("bairro", "Bairro", "texto", 16), _col("categoria", "Categoria", "texto", 18),
                _col("prioridade", "Prioridade", "texto", 10), _col("status", "Status", "texto", 13),
                _col("responsavel", "Responsável", "texto", 16), _col("descricao", "Descrição", "texto", 34),
                _col("resolucao", "Resolução", "texto", 28),
            ]
            for ped, p in ped_filt:
                linhas.append({
                    "pessoa_id": p.id, "data": _iso(ped.data_pedido), "nome": p.nome,
                    "bairro": p.bairro or "—", "categoria": ped.categoria or "Sem categoria",
                    "prioridade": PRIORIDADE_NOMES.get(ped.prioridade, ped.prioridade),
                    "status": STATUS_NOMES.get(ped.status, ped.status),
                    "responsavel": nomes_u.get(ped.responsavel_id) or "—",
                    "descricao": ped.descricao, "resolucao": ped.resolucao or "",
                })
            resumo = [
                {"rotulo": "Total de pedidos", "valor": str(len(linhas))},
                {"rotulo": "Pendentes", "valor": str(sum(1 for ped, _ in ped_filt if ped.status == "pendente"))},
                {"rotulo": "Em andamento", "valor": str(sum(1 for ped, _ in ped_filt if ped.status == "andamento"))},
                {"rotulo": "Resolvidos", "valor": str(sum(1 for ped, _ in ped_filt if ped.status == "resolvido"))},
            ]
        else:
            grupos = defaultdict(lambda: {"pendente": 0, "andamento": 0, "resolvido": 0, "nao_atendido": 0, "total": 0})
            for ped, _ in ped_filt:
                g = grupos[ped.categoria or "Sem categoria"]
                g["total"] += 1
                if ped.status in g:
                    g[ped.status] += 1
            colunas = [
                _col("categoria", "Categoria", "texto", 24), _col("total", "Total", "int", 9),
                _col("pendente", "Pendentes", "int", 10), _col("andamento", "Andamento", "int", 10),
                _col("resolvido", "Resolvidos", "int", 10), _col("nao_atendido", "Não atend.", "int", 11),
                _col("taxa_resolucao", "% Resolvido", "pct", 11),
            ]
            for cat, g in sorted(grupos.items(), key=lambda it: (-it[1]["total"], it[0])):
                linhas.append({
                    "categoria": cat, **g,
                    "taxa_resolucao": _pct(g["resolvido"], g["total"]),
                })
            tot_res = sum(g["resolvido"] for g in grupos.values())
            resumo = [
                {"rotulo": "Categorias", "valor": str(len(linhas))},
                {"rotulo": "Total pedidos", "valor": str(len(ped_filt))},
                {"rotulo": "Resolvidos", "valor": str(tot_res)},
                {"rotulo": "Taxa de solução", "valor": f"{_pct(tot_res, len(ped_filt))}%"},
            ]

    # ------------------------------------------------------------ LIDERANÇAS
    elif slug == "liderancas":
        grupos = defaultdict(lambda: {"indicados": 0, "titulos": 0, "ajudas": 0, "valor": 0.0, "bairros": set()})
        for p in pessoas_filt:
            if p.indicado_por_id and p.indicado_por_id in por_id:
                g = grupos[p.indicado_por_id]
                g["indicados"] += 1
                if p.titulo_eleitor:
                    g["titulos"] += 1
                n, v = tot_ajudas.get(p.id, (0, 0.0))
                g["ajudas"] += n
                g["valor"] += v
                if p.bairro:
                    g["bairros"].add(p.bairro)
        colunas = [
            _col("nome", "Liderança", "link", 28), _col("telefone", "Telefone", "tel", 15),
            _col("indicados", "Indicados", "int", 10), _col("titulos", "Com título", "int", 10),
            _col("bairros", "Bairros", "texto", 22), _col("ajudas", "Ajudas indic.", "int", 11),
            _col("valor", "Valor indic.", "moeda", 14),
        ]
        tot_v = 0.0
        for lid, g in sorted(grupos.items(), key=lambda it: (-it[1]["indicados"], -it[1]["valor"])):
            lp = por_id[lid]
            val = round(g["valor"], 2)
            tot_v += val
            linhas.append({
                "pessoa_id": lid, "nome": lp.nome, "telefone": lp.telefone,
                "indicados": g["indicados"], "titulos": g["titulos"],
                "bairros": ", ".join(sorted(g["bairros"])) or "—",
                "ajudas": g["ajudas"], "valor": val,
            })
        totais = {"valor": round(tot_v, 2)}
        resumo = [
            {"rotulo": "Lideranças", "valor": str(len(linhas))},
            {"rotulo": "Indicados totais", "valor": str(sum(l["indicados"] for l in linhas))},
            {"rotulo": "Custo nos indicados", "valor": round(tot_v, 2), "tipo": "moeda"},
        ]

    # ------------------------------------------------------------ OPERAÇÃO E QUALIDADE
    elif slug == "aniversariantes_mes":
        mes_alvo = mes or date.today().month
        colunas = [
            _col("dia", "Dia", "int", 6), _col("nome", "Pessoa", "link", 28),
            _col("nascimento", "Nascimento", "data", 12), _col("idade", "Idade", "int", 7),
            _col("telefone", "Telefone", "tel", 15), _col("bairro", "Bairro", "texto", 18),
            _col("zona_secao", "Zona/Seção", "texto", 11), _col("ajudas", "Ajudas", "int", 8),
        ]
        candidatos = [p for p in pessoas_filt if p.data_nascimento and p.data_nascimento.month == mes_alvo]
        candidatos.sort(key=lambda p: (p.data_nascimento.day, p.nome))
        for p in candidatos:
            n, _ = tot_ajudas.get(p.id, (0, 0.0))
            linhas.append({
                "dia": p.data_nascimento.day, "pessoa_id": p.id, "nome": p.nome,
                "nascimento": _iso(p.data_nascimento), "idade": date.today().year - p.data_nascimento.year,
                "telefone": p.telefone, "bairro": p.bairro or "—",
                "zona_secao": "/".join(x for x in (p.zona_eleitoral, p.secao_eleitoral) if x),
                "ajudas": n,
            })
        resumo = [{"rotulo": "Aniversariantes", "valor": str(len(linhas))}, {"rotulo": "Mês", "valor": f"{mes_alvo:02d}"}]

    elif slug == "sem_ajuda":
        colunas = [
            _col("nome", "Pessoa", "link", 28), _col("cpf", "CPF", "cpf", 15),
            _col("titulo", "Título", "titulo", 15), _col("zona_secao", "Zona/Seção", "texto", 11),
            _col("telefone", "Telefone", "tel", 15), _col("bairro", "Bairro", "texto", 18),
            _col("criado_em", "Cadastrado em", "data", 13),
        ]
        for p in pessoas_filt:
            if tot_ajudas.get(p.id, (0, 0.0))[0] == 0:
                linhas.append({
                    "pessoa_id": p.id, "nome": p.nome, "cpf": p.cpf, "titulo": p.titulo_eleitor,
                    "zona_secao": "/".join(x for x in (p.zona_eleitoral, p.secao_eleitoral) if x),
                    "telefone": p.telefone, "bairro": p.bairro or "—",
                    "criado_em": _iso(p.criado_em.date()) if p.criado_em else None,
                })
        resumo = [
            {"rotulo": "Sem nenhuma ajuda", "valor": str(len(linhas))},
            {"rotulo": "Com título", "valor": str(sum(1 for l in linhas if l["titulo"]))},
        ]

    elif slug == "equipe_producao":
        usuarios = db.scalars(select(models.Usuario).order_by(models.Usuario.nome)).all()
        aj_por_u = defaultdict(lambda: {"ajudas": 0, "valor": 0.0})
        for a in db.scalars(select(models.Ajuda)).all():
            if inicio and a.data < inicio:
                continue
            if fim and a.data > fim:
                continue
            aj_por_u[a.registrado_por_id]["ajudas"] += 1
            aj_por_u[a.registrado_por_id]["valor"] += float(a.valor or 0)
        cad_por_u = Counter(
            p.criado_por_id for p in pessoas_all
            if (not inicio or (p.criado_em and p.criado_em.date() >= inicio))
            and (not fim or (p.criado_em and p.criado_em.date() <= fim))
        )
        ped_res_u = Counter(
            ped.responsavel_id for ped in db.scalars(select(models.Pedido)).all()
            if ped.status == "resolvido"
            and (not inicio or ped.data_pedido >= inicio)
            and (not fim or ped.data_pedido <= fim)
        )
        colunas = [
            _col("usuario", "Usuário", "texto", 24), _col("papel", "Perfil", "texto", 12),
            _col("cadastros", "Cadastros", "int", 10), _col("ajudas", "Ajudas reg.", "int", 11),
            _col("valor", "Valor movimentado", "moeda", 16), _col("pedidos_resolvidos", "Pedidos resolv.", "int", 13),
        ]
        tot_v = 0.0
        for usr in usuarios:
            aj = aj_por_u[usr.id]
            val = round(aj["valor"], 2)
            tot_v += val
            linhas.append({
                "usuario": usr.nome, "papel": "Admin" if usr.papel == "admin" else "Assessor",
                "cadastros": cad_por_u[usr.id], "ajudas": aj["ajudas"],
                "valor": val, "pedidos_resolvidos": ped_res_u[usr.id],
            })
        totais = {"valor": round(tot_v, 2)}
        resumo = [
            {"rotulo": "Usuários", "valor": str(len(linhas))},
            {"rotulo": "Cadastros", "valor": str(sum(l["cadastros"] for l in linhas))},
            {"rotulo": "Valor movimentado", "valor": round(tot_v, 2), "tipo": "moeda"},
        ]

    else:  # qualidade_cadastro
        colunas = [
            _col("nome", "Pessoa", "link", 28), _col("bairro", "Bairro", "texto", 16),
            _col("faltando", "O que falta", "texto", 36), _col("qtd_faltas", "Pendências", "int", 10),
        ]
        for p in pessoas_filt:
            faltas = []
            if not p.titulo_eleitor:
                faltas.append("Título")
            if not p.zona_eleitoral or not p.secao_eleitoral:
                faltas.append("Zona/Seção")
            if not p.data_nascimento:
                faltas.append("Nascimento")
            if not p.telefone:
                faltas.append("Telefone")
            if not p.bairro:
                faltas.append("Bairro")
            if p.latitude is None or p.longitude is None:
                faltas.append("Mapa")
            if faltas:
                linhas.append({
                    "pessoa_id": p.id, "nome": p.nome, "bairro": p.bairro or "—",
                    "faltando": ", ".join(faltas), "qtd_faltas": len(faltas),
                })
        linhas.sort(key=lambda x: (-x["qtd_faltas"], x["nome"]))
        resumo = [
            {"rotulo": "Cadastros incompletos", "valor": str(len(linhas))},
            {"rotulo": "Total analisado", "valor": str(len(pessoas_filt))},
            {"rotulo": "Completude", "valor": f"{_pct(len(pessoas_filt) - len(linhas), len(pessoas_filt))}%"},
        ]

    auditar(
        db, u, "gerou relatório", "relatorio", None,
        {"slug": slug, "linhas": len(linhas), "filtros": {
            "inicio": _iso(inicio), "fim": _iso(fim), "bairro": bairro, "tipo_ajuda": tipo_ajuda,
            "zona": zona, "secao": secao, "status_pedido": status_pedido, "categoria_pedido": categoria_pedido, "mes": mes,
        }}, ip,
    )
    db.commit()

    return {
        "meta": meta,
        "colunas": colunas,
        "linhas": linhas,
        "resumo": resumo,
        "totais": totais,
    }
