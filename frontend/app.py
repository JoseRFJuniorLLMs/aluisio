"""Frontend web (Flask) do cadastro de pessoas ajudadas.

Conversa com o backend FastAPI via HTTP usando a chave X-API-Key.
O login é de um único usuário (o gabinete), configurado por variáveis de ambiente.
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
from werkzeug.security import check_password_hash

load_dotenv()

API_URL = os.environ.get("API_URL", "http://127.0.0.1:8110").rstrip("/")
API_KEY = os.environ.get("API_KEY", "troque-esta-chave")
LOGIN_USUARIO = os.environ.get("LOGIN_USUARIO", "gabinete")
# Gere com: python -c "from werkzeug.security import generate_password_hash as g; print(g('sua-senha'))"
LOGIN_SENHA_HASH = os.environ.get("LOGIN_SENHA_HASH", "")
LOGIN_SENHA = os.environ.get("LOGIN_SENHA", "")  # só para desenvolvimento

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
        if not session.get("logado"):
            return redirect(url_for("login", next=request.path))
        return f(*a, **kw)
    return wrapper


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
    "latitude", "longitude", "observacoes",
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
        usuario = request.form.get("usuario", "")
        senha = request.form.get("senha", "")
        ok_usuario = secrets.compare_digest(usuario, LOGIN_USUARIO)
        if LOGIN_SENHA_HASH:
            ok_senha = check_password_hash(LOGIN_SENHA_HASH, senha)
        else:
            ok_senha = bool(LOGIN_SENHA) and secrets.compare_digest(senha, LOGIN_SENHA)
        if ok_usuario and ok_senha:
            session.clear()
            session["logado"] = True
            destino = request.args.get("next") or "/"
            return redirect(destino if destino.startswith("/") and not destino.startswith("//") else "/")
        flash("Usuário ou senha incorretos.", "erro")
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
    return render_template("form.html", pessoa=pessoa, novo=True)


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
    return render_template("detalhe.html", p=pessoa, tipos=TIPOS_AJUDA)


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
    return render_template("form.html", pessoa=pessoa, novo=False)


@app.post("/pessoas/<int:pessoa_id>/excluir")
@login_obrigatorio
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
@login_obrigatorio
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


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 8111)), debug=True)
