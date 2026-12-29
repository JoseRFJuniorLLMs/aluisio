"""Frontend web (Flask) do cadastro de pessoas ajudadas.

Conversa com o backend FastAPI via HTTP usando a chave X-API-Key.
Cada pessoa da equipe entra com o seu usuário (vereador = admin, assessores = assessor).
"""
import os
import secrets
from datetime import date
from decimal import Decimal, InvalidOperation
from functools import wraps

import requests
from dotenv import load_dotenv
from flask import (
    Flask, Response, abort, flash, redirect, render_template, request, session, url_for,
)

load_dotenv()

API_URL = os.environ.get("API_URL", "http://127.0.0.1:8110").rstrip("/")
API_KEY = os.environ.get("API_KEY", "troque-esta-chave")

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SECURE", "0") == "1",
    MAX_CONTENT_LENGTH=8 * 1024 * 1024,
)

CIDADE_PADRAO = os.environ.get("CIDADE_PADRAO", "Eirunepé")
UF_PADRAO = os.environ.get("UF_PADRAO", "AM")
# Centro do mapa quando ainda não há pontos (Eirunepé/AM)
MAPA_CENTRO = [float(x) for x in os.environ.get("MAPA_CENTRO", "-6.6603,-69.8736").split(",")]
MAPA_ZOOM = int(os.environ.get("MAPA_ZOOM", "14"))

CATEGORIAS_PEDIDO = [
    "Saúde", "Remédio", "Exame / consulta", "Emprego", "Documentação", "Moradia / reforma", "Transporte",
    "Alimentação", "Educação", "Infraestrutura do bairro", "Auxílio financeiro", "Outro",
]
STATUS_PEDIDO = {"pendente": "Pendente", "andamento": "Em andamento", "resolvido": "Resolvido", "nao_atendido": "Não atendido"}

TIPOS_AJUDA = [
    "Cesta básica", "Remédio", "Consulta / exame", "Transporte", "Material de construção",
    "Auxílio financeiro", "Documentação", "Encaminhamento", "Outro",
]


# ---------------------------------------------------------------- utilidades
class ErroAPI(Exception):
    def __init__(self, status, detalhe):
        super().__init__(detalhe)
        self.status, self.detalhe = status, detalhe


def api(metodo, caminho, **kwargs):
    headers = kwargs.pop("headers", {}) | {"X-API-Key": API_KEY}
    u = session.get("usuario")
    if u:
        headers["X-Usuario-Id"] = str(u["id"])
    try:
        headers["X-Cliente-IP"] = (request.headers.get("X-Real-IP") or request.remote_addr or "")[:60]
    except RuntimeError:  # fora de uma requisição
        pass
    try:
        r = requests.request(metodo, f"{API_URL}{caminho}", headers=headers, timeout=20, **kwargs)
    except requests.RequestException:
        raise ErroAPI(503, "Não foi possível falar com o servidor da API.")
    if r.status_code >= 400:
        try:
            detalhe = r.json().get("detail")
        except ValueError:
            detalhe = r.text
        if isinstance(detalhe, list):  # erros de validação do FastAPI
            detalhe = "; ".join(
                f"{(e.get('loc') or ['?'])[-1]}: {e.get('msg', '').replace('Value error, ', '')}"
                for e in detalhe
            )
        raise ErroAPI(r.status_code, detalhe or "Erro na API")
    return r


def login_obrigatorio(f):
    @wraps(f)
    def wrapper(*a, **kw):
        if not session.get("usuario"):
            return redirect(url_for("login", next=request.path))
        return f(*a, **kw)
    return wrapper


def admin_obrigatorio(f):
    @wraps(f)
    def wrapper(*a, **kw):
        if not session.get("usuario"):
            return redirect(url_for("login", next=request.path))
        if session["usuario"].get("papel") != "admin":
            abort(403)
        return f(*a, **kw)
    return wrapper


@app.errorhandler(ErroAPI)
def erro_api(e):
    # Usuário desativado ou sessão inválida no backend: volta ao login
    if e.status == 401 and session.get("usuario"):
        session.clear()
        flash("Sua sessão terminou. Entre novamente.", "erro")
        return redirect(url_for("login"))
    if e.status == 403:
        return render_template("erro.html", msg=e.detalhe), 403
    return render_template("erro.html", msg=e.detalhe), e.status if e.status < 600 else 500


@app.before_request
def csrf():
    if request.method == "POST" and request.endpoint not in ("login", "static"):
        token = request.form.get("csrf") or request.headers.get("X-CSRF")
        if not token or token != session.get("csrf"):
            abort(400, "Formulário expirado. Recarregue a página.")


@app.context_processor
def contexto():
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(24)
    return {
        "csrf": session["csrf"], "hoje": date.today().isoformat(),
        "mapa_cfg": {"centro": MAPA_CENTRO, "zoom": MAPA_ZOOM},
        "pagina_atual": request.endpoint,
        "usuario": session.get("usuario"),
        "eh_admin": (session.get("usuario") or {}).get("papel") == "admin",
    }


@app.template_filter("grad")
def gradiente(v):
    """Classe de gradiente estável para o avatar de quem não tem foto."""
    return f"g{sum(map(ord, str(v or ''))) % 6}"


@app.template_filter("iniciais")
def iniciais(nome):
    todas = str(nome or "").split()
    partes = [p for p in todas if len(p) > 2] or todas  # ignora "da", "de", "dos"...
    if not partes:
        return "?"
    return (partes[0][0] + (partes[-1][0] if len(partes) > 1 else "")).upper()


@app.template_filter("cpf")
def fmt_cpf(v):
    v = v or ""
    return f"{v[:3]}.{v[3:6]}.{v[6:9]}-{v[9:]}" if len(v) == 11 else v


@app.template_filter("titulo")
def fmt_titulo(v):
    v = v or ""
    return f"{v[:4]} {v[4:8]} {v[8:]}" if len(v) == 12 else v


def _digitos(v):
    return "".join(c for c in str(v or "") if c.isdigit())


@app.template_filter("whatsapp")
def link_whatsapp(v):
    """Link wa.me para o telefone (acrescenta 55 se vier só DDD + número)."""
    d = _digitos(v).lstrip("0")
    if len(d) in (10, 11):
        d = "55" + d
    return f"https://wa.me/{d}" if len(d) >= 12 else ""


@app.template_filter("telefone")
def fmt_telefone(v):
    d = _digitos(v)
    if d.startswith("55") and len(d) in (12, 13):
        d = d[2:]
    if len(d) == 11:
        return f"({d[:2]}) {d[2:7]}-{d[7:]}"
    if len(d) == 10:
        return f"({d[:2]}) {d[2:6]}-{d[6:]}"
    return v or ""


@app.template_filter("reais")
def fmt_reais(v):
    try:
        v = Decimal(str(v or 0))
    except InvalidOperation:
        return v
    s = f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {s}"


@app.template_filter("data")
def fmt_data(v):
    if not v:
        return ""
    v = str(v)[:10]
    a, m, d = v.split("-")
    return f"{d}/{m}/{a}"


@app.template_filter("data_hora")
def fmt_data_hora(v):
    if not v:
        return ""
    try:
        from datetime import datetime, timezone
        from zoneinfo import ZoneInfo
        d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        return d.astimezone(ZoneInfo("America/Eirunepe")).strftime("%d/%m/%Y %H:%M")
    except Exception:
        return str(v)[:16].replace("T", " ")


ROTULOS_CAMPO = {"cpf": "CPF", "titulo_eleitor": "título", "zona_eleitoral": "zona", "secao_eleitoral": "seção",
                 "data_nascimento": "nascimento", "indicado_por_id": "indicado por", "observacoes": "observações",
                 "logradouro": "rua", "numero": "número"}


@app.template_filter("detalhe_auditoria")
def detalhe_auditoria(texto):
    """Transforma o JSON da auditoria em texto legível."""
    import json
    try:
        d = json.loads(texto)
    except (TypeError, ValueError):
        return texto
    if not isinstance(d, dict):
        return str(d)
    partes = []
    for k, v in d.items():
        rot = ROTULOS_CAMPO.get(k, k.replace("_", " "))
        if isinstance(v, dict) and set(v) >= {"de", "para"}:
            partes.append(f"{rot}: “{v['de'] or '—'}” → “{v['para'] or '—'}”")
        elif isinstance(v, list) and len(v) == 2:
            partes.append(f"{rot}: “{v[0] or '—'}” → “{v[1] or '—'}”")
        elif isinstance(v, dict):
            sub = ", ".join(f"{ROTULOS_CAMPO.get(a, a)}={b}" for a, b in v.items() if b not in (None, ""))
            partes.append(f"{rot}: {sub or 'sem filtros'}")
        elif v not in (None, ""):
            partes.append(f"{rot}: {v}")
    return " · ".join(partes)


@app.template_filter("idade")
def idade(v):
    if not v:
        return ""
    n = date.fromisoformat(str(v)[:10])
    h = date.today()
    return h.year - n.year - ((h.month, h.day) < (n.month, n.day))


CAMPOS_PESSOA = [
    "cpf", "nome", "titulo_eleitor", "zona_eleitoral", "secao_eleitoral", "data_nascimento",
    "telefone", "email", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf",
    "latitude", "longitude", "observacoes", "indicado_por_id",
]


def dados_formulario():
    dados = {c: (request.form.get(c) or "").strip() or None for c in CAMPOS_PESSOA}
    for c in ("latitude", "longitude"):
        if dados[c]:
            dados[c] = dados[c].replace(",", ".")
    return dados


def enviar_foto(pessoa_id):
    foto = request.files.get("foto")
    if foto and foto.filename:
        api("PUT", f"/api/pessoas/{pessoa_id}/foto",
            files={"foto": (foto.filename, foto.stream, foto.mimetype)})


# ---------------------------------------------------------------- rotas
@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        session.pop("usuario", None)
        try:
            u = api("POST", "/api/login", json={
                "usuario": request.form.get("usuario", ""), "senha": request.form.get("senha", "")}).json()
        except ErroAPI as e:
            flash(e.detalhe if e.status != 401 else "Usuário ou senha incorretos.", "erro")
            return render_template("login.html")
        session.clear()
        session["usuario"] = {"id": u["id"], "nome": u["nome"], "papel": u["papel"], "login": u["usuario"]}
        destino = request.args.get("next") or "/"
        return redirect(destino if destino.startswith("/") and not destino.startswith("//") else "/")
    return render_template("login.html")


@app.post("/sair")
def sair():
    session.clear()
    return redirect(url_for("login"))


@app.get("/")
@login_obrigatorio
def lista():
    q = request.args.get("q", "").strip()
    pagina = request.args.get("pagina", 1, type=int)
    # Modo de exibição (cards ou lista): lembrado na sessão
    if request.args.get("modo") in ("cards", "lista"):
        session["modo_lista"] = request.args["modo"]
    modo = session.get("modo_lista", "cards")
    try:
        dados = api("GET", "/api/pessoas", params={"q": q, "pagina": pagina, "tamanho": 24}).json()
        resumo = api("GET", "/api/resumo").json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        dados = {"itens": [], "total": 0, "pagina": 1, "paginas": 1}
        resumo = None
    try:
        aniv_hoje = api("GET", "/api/aniversariantes", params={"periodo": "hoje"}).json()
    except ErroAPI:
        aniv_hoje = []
    return render_template("lista.html", dados=dados, q=q, resumo=resumo, modo=modo, aniv_hoje=aniv_hoje)


def _zonas_opcoes():
    try:
        return api("GET", "/api/zonas").json().get("zonas", [])
    except ErroAPI:
        return []


def _bairros_opcoes():
    try:
        return api("GET", "/api/bairros").json().get("bairros", [])
    except ErroAPI:
        return []


@app.get("/verificar-titulo")
@login_obrigatorio
def verificar_titulo():
    from flask import jsonify
    params = {"titulo": request.args.get("titulo", "")}
    excluir = request.args.get("excluir", type=int)
    if excluir:
        params["excluir"] = excluir
    try:
        return jsonify(api("GET", "/api/pessoas/verificar-titulo", params=params).json())
    except ErroAPI:
        return jsonify({"existe": False, "nome": None})


@app.route("/pessoas/nova", methods=["GET", "POST"])
@login_obrigatorio
def nova_pessoa():
    pessoa = {"cidade": CIDADE_PADRAO, "uf": UF_PADRAO}
    if request.method == "POST":
        pessoa = dados_formulario()
        try:
            criada = api("POST", "/api/pessoas", json=pessoa).json()
            try:
                enviar_foto(criada["id"])
            except ErroAPI as e:
                flash(f"Pessoa salva, mas a foto não foi enviada: {e.detalhe}", "erro")
            flash("Pessoa cadastrada.", "ok")
            return redirect(url_for("detalhe", pessoa_id=criada["id"]))
        except ErroAPI as e:
            flash(e.detalhe, "erro")
    return render_template("form.html", pessoa=pessoa, novo=True, zonas_lista=_zonas_opcoes(), bairros_lista=_bairros_opcoes())


@app.get("/pessoas/<int:pessoa_id>")
@login_obrigatorio
def detalhe(pessoa_id):
    try:
        pessoa = api("GET", f"/api/pessoas/{pessoa_id}").json()
    except ErroAPI as e:
        if e.status == 404:
            abort(404)
        flash(e.detalhe, "erro")
        return redirect(url_for("lista"))
    pedidos = api("GET", f"/api/pessoas/{pessoa_id}/pedidos").json()
    familia = api("GET", f"/api/pessoas/{pessoa_id}/familia").json()
    indicados = api("GET", f"/api/pessoas/{pessoa_id}/indicados").json()
    equipe = api("GET", "/api/usuarios/nomes").json()
    parentescos = api("GET", "/api/parentescos").json()
    cruzamentos = api("GET", f"/api/pessoas/{pessoa_id}/cruzamentos").json()
    return render_template("detalhe.html", p=pessoa, tipos=TIPOS_AJUDA, pedidos=pedidos, familia=familia,
                           indicados=indicados, equipe=equipe, parentescos=parentescos,
                           cruzamentos=cruzamentos,
                           categorias=CATEGORIAS_PEDIDO, status_nomes=STATUS_PEDIDO)


@app.route("/pessoas/<int:pessoa_id>/editar", methods=["GET", "POST"])
@login_obrigatorio
def editar_pessoa(pessoa_id):
    try:
        pessoa = api("GET", f"/api/pessoas/{pessoa_id}").json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        return redirect(url_for("lista"))
    if request.method == "POST":
        dados = dados_formulario()
        try:
            api("PUT", f"/api/pessoas/{pessoa_id}", json=dados)
            enviar_foto(pessoa_id)
            flash("Cadastro atualizado.", "ok")
            return redirect(url_for("detalhe", pessoa_id=pessoa_id))
        except ErroAPI as e:
            flash(e.detalhe, "erro")
            pessoa |= dados
    return render_template("form.html", pessoa=pessoa, novo=False, zonas_lista=_zonas_opcoes(), bairros_lista=_bairros_opcoes())


@app.post("/pessoas/<int:pessoa_id>/excluir")
@admin_obrigatorio
def excluir_pessoa(pessoa_id):
    try:
        api("DELETE", f"/api/pessoas/{pessoa_id}")
        flash("Cadastro excluído.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        return redirect(url_for("detalhe", pessoa_id=pessoa_id))
    return redirect(url_for("lista"))


@app.get("/pessoas/<int:pessoa_id>/foto")
@login_obrigatorio
def foto(pessoa_id):
    try:
        r = api("GET", f"/api/pessoas/{pessoa_id}/foto")
    except ErroAPI:
        abort(404)
    return Response(r.content, mimetype=r.headers.get("content-type", "image/jpeg"),
                    headers={"Cache-Control": "private, max-age=300"})


@app.post("/pessoas/<int:pessoa_id>/ajudas")
@login_obrigatorio
def nova_ajuda(pessoa_id):
    valor = (request.form.get("valor") or "0").strip().replace("R$", "").strip()
    if "," in valor:
        valor = valor.replace(".", "").replace(",", ".")
    dados = {
        "data": request.form.get("data") or date.today().isoformat(),
        "tipo": request.form.get("tipo") or None,
        "descricao": (request.form.get("descricao") or "").strip(),
        "valor": valor or "0",
    }
    try:
        api("POST", f"/api/pessoas/{pessoa_id}/ajudas", json=dados)
        flash("Ajuda registrada.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("detalhe", pessoa_id=pessoa_id) + "#historico")


@app.post("/ajudas/<int:ajuda_id>/excluir")
@admin_obrigatorio
def excluir_ajuda(ajuda_id):
    pessoa_id = request.form.get("pessoa_id", type=int)
    try:
        api("DELETE", f"/api/ajudas/{ajuda_id}")
        flash("Registro de ajuda excluído.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("detalhe", pessoa_id=pessoa_id) + "#historico" if pessoa_id else url_for("lista"))


PERIODOS = {"hoje": "Hoje", "semana": "Próximos 7 dias", "mes": "Próximos 30 dias"}


@app.get("/aniversariantes")
@login_obrigatorio
def aniversariantes():
    periodo = request.args.get("periodo", "hoje")
    if periodo not in PERIODOS:
        periodo = "hoje"
    try:
        lista = api("GET", "/api/aniversariantes", params={"periodo": periodo}).json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        lista = []
    return render_template("aniversariantes.html", lista=lista, periodo=periodo, periodos=PERIODOS)


@app.get("/mapa")
@login_obrigatorio
def mapa():
    try:
        dados = api("GET", "/api/mapa").json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        dados = {"pontos": [], "sem_local": []}
    return render_template("mapa.html", pontos=dados["pontos"], sem_local=dados["sem_local"])


@app.errorhandler(404)
def nao_encontrado(e):
    return render_template("erro.html", msg="Página não encontrada."), 404


@app.errorhandler(400)
def requisicao_ruim(e):
    return render_template("erro.html", msg=getattr(e, "description", "Requisição inválida.")), 400




@app.errorhandler(403)
def proibido(e):
    return render_template("erro.html", msg="Só o administrador pode acessar esta parte."), 403


import rotas_extra  # noqa: E402,F401  (registra as telas novas)
import assistente  # noqa: E402

assistente.registrar(app, api, login_obrigatorio)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 8111)), debug=True)
