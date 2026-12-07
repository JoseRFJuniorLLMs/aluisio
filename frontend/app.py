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
    return {"csrf": session["csrf"], "hoje": date.today().isoformat()}


@app.template_filter("cpf")
def fmt_cpf(v):
    v = v or ""
    return f"{v[:3]}.{v[3:6]}.{v[6:9]}-{v[9:]}" if len(v) == 11 else v


@app.template_filter("titulo")
def fmt_titulo(v):
    v = v or ""
    return f"{v[:4]} {v[4:8]} {v[8:]}" if len(v) == 12 else v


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
    try:
        dados = api("GET", "/api/pessoas", params={"q": q, "pagina": pagina, "tamanho": 20}).json()
        resumo = api("GET", "/api/resumo").json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        dados = {"itens": [], "total": 0, "pagina": 1, "paginas": 1}
        resumo = None
    return render_template("lista.html", dados=dados, q=q, resumo=resumo)


@app.route("/pessoas/nova", methods=["GET", "POST"])
@login_obrigatorio
def nova_pessoa():
    pessoa = {}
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


@app.get("/mapa")
@login_obrigatorio
def mapa():
    try:
        pontos = api("GET", "/api/mapa").json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        pontos = []
    return render_template("mapa.html", pontos=pontos)


@app.errorhandler(404)
def nao_encontrado(e):
    return render_template("erro.html", msg="Página não encontrada."), 404


@app.errorhandler(400)
def requisicao_ruim(e):
    return render_template("erro.html", msg=getattr(e, "description", "Requisição inválida.")), 400


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 8111)), debug=True)
