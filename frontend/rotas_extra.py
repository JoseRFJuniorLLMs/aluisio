"""Telas novas: pedidos, família/indicações, lideranças, painel, relatórios, usuários e histórico."""
import io
from datetime import date

from flask import Response, flash, jsonify, redirect, render_template, request, session, url_for

from app import (
    CATEGORIAS_PEDIDO, STATUS_PEDIDO, TIPOS_AJUDA, ErroAPI, admin_obrigatorio, api, app,
    fmt_cpf, fmt_data, fmt_reais, fmt_telefone, fmt_titulo, login_obrigatorio,
)


def _valor(texto):
    v = (texto or "0").strip().replace("R$", "").strip()
    if "," in v:
        v = v.replace(".", "").replace(",", ".")
    return v or "0"


def _voltar(pessoa_id, ancora=""):
    return redirect(url_for("detalhe", pessoa_id=pessoa_id) + ancora)


# ---------------------------------------------------------------- pedidos
@app.get("/pedidos")
@login_obrigatorio
def pedidos():
    status = request.args.get("status", "abertos")
    params = {"status": status, "q": request.args.get("q", ""), "pagina": request.args.get("pagina", 1, type=int)}
    if request.args.get("meus"):
        params["responsavel_id"] = session["usuario"]["id"]
    dados = api("GET", "/api/pedidos", params=params).json()
    return render_template("pedidos.html", dados=dados, status=status, q=params["q"], meus=bool(request.args.get("meus")),
                           status_nomes=STATUS_PEDIDO, equipe=api("GET", "/api/usuarios/nomes").json(), tipos=TIPOS_AJUDA)


@app.post("/pessoas/<int:pessoa_id>/pedidos")
@login_obrigatorio
def novo_pedido(pessoa_id):
    dados = {
        "data_pedido": request.form.get("data_pedido") or date.today().isoformat(),
        "categoria": request.form.get("categoria") or None,
        "descricao": (request.form.get("descricao") or "").strip(),
        "prioridade": request.form.get("prioridade") or "normal",
        "responsavel_id": request.form.get("responsavel_id") or None,
    }
    try:
        api("POST", f"/api/pessoas/{pessoa_id}/pedidos", json=dados)
        flash("Pedido registrado.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return _voltar(pessoa_id, "#pedidos")


@app.post("/pedidos/<int:pedido_id>/status")
@login_obrigatorio
def status_pedido(pedido_id):
    dados = {
        "status": request.form.get("status"),
        "resolucao": request.form.get("resolucao"),
        "responsavel_id": request.form.get("responsavel_id") or None,
        "registrar_ajuda": request.form.get("registrar_ajuda") == "1",
        "ajuda_tipo": request.form.get("ajuda_tipo") or None,
        "ajuda_valor": _valor(request.form.get("ajuda_valor")),
    }
    if dados["responsavel_id"] is None:
        dados.pop("responsavel_id")
    try:
        api("PUT", f"/api/pedidos/{pedido_id}/status", json=dados)
        flash("Pedido atualizado." + (" A ajuda foi registrada no histórico." if dados["registrar_ajuda"] and dados["status"] == "resolvido" else ""), "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    destino = request.form.get("voltar") or url_for("pedidos")
    return redirect(destino if destino.startswith("/") and not destino.startswith("//") else url_for("pedidos"))


@app.post("/pedidos/<int:pedido_id>/excluir")
@admin_obrigatorio
def excluir_pedido(pedido_id):
    try:
        api("DELETE", f"/api/pedidos/{pedido_id}")
        flash("Pedido excluído.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    destino = request.form.get("voltar") or url_for("pedidos")
    return redirect(destino if destino.startswith("/") and not destino.startswith("//") else url_for("pedidos"))


# ---------------------------------------------------------------- família e indicações
@app.get("/busca-pessoas")
@login_obrigatorio
def busca_pessoas():
    return jsonify(api("GET", "/api/pessoas-busca", params={"q": request.args.get("q", ""),
                                                            "excluir": request.args.get("excluir") or None}).json())


@app.post("/pessoas/<int:pessoa_id>/familia")
@login_obrigatorio
def adicionar_parente(pessoa_id):
    try:
        api("POST", f"/api/pessoas/{pessoa_id}/familia", json={
            "parente_id": int(request.form.get("parente_id") or 0), "parentesco": request.form.get("parentesco")})
        flash("Parente ligado.", "ok")
    except (ErroAPI, ValueError) as e:
        flash(getattr(e, "detalhe", "Escolha a pessoa na lista."), "erro")
    return _voltar(pessoa_id, "#familia")


@app.post("/vinculos/<int:vinculo_id>/excluir")
@login_obrigatorio
def remover_parente(vinculo_id):
    pessoa_id = request.form.get("pessoa_id", type=int)
    try:
        api("DELETE", f"/api/vinculos/{vinculo_id}")
        flash("Ligação removida.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return _voltar(pessoa_id, "#familia")


@app.get("/liderancas")
@login_obrigatorio
def liderancas():
    return render_template("liderancas.html", lista=api("GET", "/api/liderancas").json())


# ---------------------------------------------------------------- cruzamentos (família × eleitores)
@app.get("/cruzamentos")
@login_obrigatorio
def cruzamentos():
    aba = request.args.get("aba", "nucleos")
    if aba not in ("nucleos", "sugestoes", "secoes", "duplicados"):
        aba = "nucleos"
    params = {k: request.args.get(k, "").strip() for k in ("q", "bairro", "zona", "secao", "confianca")}
    dados = api("GET", "/api/cruzamentos", params={k: v for k, v in params.items() if v}).json()
    parentescos = api("GET", "/api/parentescos").json()
    return render_template(
        "cruzamentos.html",
        d=dados,
        aba=aba,
        f=params,
        parentescos=parentescos,
    )


@app.post("/cruzamentos/ligar")
@login_obrigatorio
def ligar_sugestao():
    pessoa_id = request.form.get("pessoa_id", type=int)
    parente_id = request.form.get("parente_id", type=int)
    parentesco = (request.form.get("parentesco") or "Outro").strip()
    try:
        api("POST", f"/api/pessoas/{pessoa_id}/familia", json={
            "parente_id": parente_id,
            "parentesco": parentesco,
        })
        flash("Parentes ligados! O núcleo familiar foi atualizado.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    voltar = request.form.get("voltar") or url_for("cruzamentos", aba="sugestoes")
    return redirect(voltar if voltar.startswith("/") and not voltar.startswith("//") else url_for("cruzamentos", aba="sugestoes"))


# ---------------------------------------------------------------- zonas eleitorais
def _zona_form():
    meta_raw = (request.form.get("meta_eleitores") or "").strip()
    meta = int(meta_raw) if meta_raw.isdigit() else None
    return {
        "numero": (request.form.get("numero") or "").strip(),
        "nome": (request.form.get("nome") or "").strip() or None,
        "local": (request.form.get("local") or "").strip() or None,
        "cidade": (request.form.get("cidade") or "").strip() or None,
        "uf": (request.form.get("uf") or "").strip() or None,
        "meta_eleitores": meta,
        "observacoes": (request.form.get("observacoes") or "").strip() or None,
    }


@app.get("/zonas")
@login_obrigatorio
def zonas():
    from app import CIDADE_PADRAO, UF_PADRAO
    dados = api("GET", "/api/zonas").json()
    return render_template("zonas.html", d=dados, cidade_padrao=CIDADE_PADRAO, uf_padrao=UF_PADRAO)


@app.post("/zonas")
@login_obrigatorio
def criar_zona():
    try:
        api("POST", "/api/zonas", json=_zona_form())
        flash("Zona eleitoral cadastrada.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("zonas"))


@app.post("/zonas/<int:zona_id>/editar")
@login_obrigatorio
def editar_zona(zona_id):
    try:
        api("PUT", f"/api/zonas/{zona_id}", json=_zona_form())
        flash("Zona eleitoral atualizada.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("zonas"))


@app.post("/zonas/<int:zona_id>/excluir")
@admin_obrigatorio
def excluir_zona(zona_id):
    try:
        api("DELETE", f"/api/zonas/{zona_id}")
        flash("Cadastro da zona removido (as pessoas continuam salvas).", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("zonas"))


# ---------------------------------------------------------------- painel
@app.get("/painel")
@admin_obrigatorio
def painel():
    params = {k: request.args.get(k) for k in ("inicio", "fim") if request.args.get(k)}
    dados = api("GET", "/api/painel", params=params).json()
    return render_template("painel.html", d=dados, status_nomes=STATUS_PEDIDO)


# ---------------------------------------------------------------- relatórios
FILTROS_AJUDAS = ("inicio", "fim", "bairro", "tipo", "zona", "secao")
FILTROS_PESSOAS = ("bairro", "zona", "secao")


def _filtros(nomes):
    # "tipo" na URL é o tipo do relatório; o tipo da ajuda vem em "tipo_ajuda"
    out = {k: request.args.get(k) for k in nomes if k != "tipo" and request.args.get(k)}
    if "tipo" in nomes and request.args.get("tipo_ajuda"):
        out["tipo"] = request.args["tipo_ajuda"]
    return out


@app.get("/relatorios")
@admin_obrigatorio
def relatorios():
    tipo = request.args.get("tipo", "ajudas")
    opcoes = api("GET", "/api/relatorio/opcoes").json()
    dados = None
    if request.args.get("ver"):
        dados = api("GET", f"/api/relatorio/{tipo}", params=_filtros(FILTROS_AJUDAS if tipo == "ajudas" else FILTROS_PESSOAS)).json()
    return render_template("relatorios.html", tipo=tipo, opcoes=opcoes, dados=dados, f=request.args)


def _descricao_filtros(f):
    partes = []
    if f.get("inicio") or f.get("fim"):
        partes.append(f"Período: {fmt_data(f.get('inicio')) or 'início'} a {fmt_data(f.get('fim')) or 'hoje'}")
    for k, rot in (("bairro", "Bairro"), ("tipo", "Tipo"), ("zona", "Zona"), ("secao", "Seção")):
        if f.get(k):
            partes.append(f"{rot}: {f[k]}")
    return " · ".join(partes) or "Sem filtros (tudo)"


def _colunas(tipo):
    if tipo == "ajudas":
        return [("Data", "data", 11), ("Nome", "nome", 30), ("CPF", "cpf", 15), ("Título", "titulo", 15),
                ("Zona", "zona", 7), ("Seção", "secao", 7), ("Bairro", "bairro", 18), ("Telefone", "telefone", 16),
                ("Tipo", "tipo", 18), ("Descrição", "descricao", 40), ("Valor (R$)", "valor", 13),
                ("Registrado por", "registrado_por", 18)]
    return [("Nome", "nome", 30), ("CPF", "cpf", 15), ("Título", "titulo", 15), ("Zona", "zona", 7),
            ("Seção", "secao", 7), ("Nascimento", "nascimento", 12), ("Telefone", "telefone", 16),
            ("Endereço", "endereco", 28), ("Bairro", "bairro", 18), ("Ajudas", "ajudas", 8),
            ("Total (R$)", "valor", 13), ("Última ajuda", "ultima_ajuda", 12)]


def _fmt(chave, v, para_pdf=False):
    if v is None:
        return ""
    if chave in ("data", "nascimento", "ultima_ajuda"):
        return fmt_data(v)
    if chave == "cpf":
        return fmt_cpf(v)
    if chave == "titulo":
        return fmt_titulo(v)
    if chave == "telefone":
        return fmt_telefone(v)
    if chave == "valor" and para_pdf:
        return fmt_reais(v)
    return v


@app.get("/relatorios/<tipo>.<formato>")
@admin_obrigatorio
def exportar(tipo, formato):
    if tipo not in ("ajudas", "pessoas") or formato not in ("xlsx", "pdf"):
        return redirect(url_for("relatorios"))
    filtros = _filtros(FILTROS_AJUDAS if tipo == "ajudas" else FILTROS_PESSOAS)
    dados = api("GET", f"/api/relatorio/{tipo}", params=filtros).json()
    titulo = "Relatório de ajudas" if tipo == "ajudas" else "Relatório de pessoas"
    nome_arq = f"{tipo}-{date.today().isoformat()}.{formato}"
    cols = _colunas(tipo)
    if formato == "xlsx":
        conteudo = _excel(titulo, filtros, cols, dados)
        mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        conteudo = _pdf(titulo, filtros, cols, dados, tipo)
        mime = "application/pdf"
    return Response(conteudo, mimetype=mime, headers={"Content-Disposition": f'attachment; filename="{nome_arq}"'})


def _excel(titulo, filtros, cols, dados):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    ws = wb.active
    ws.title = "Relatório"
    ws["A1"] = titulo
    ws["A1"].font = Font(size=14, bold=True)
    ws["A2"] = _descricao_filtros(filtros)
    ws["A3"] = f"Gerado em {date.today().strftime('%d/%m/%Y')} por {session['usuario']['nome']}"
    linha = 5
    cab = PatternFill("solid", fgColor="FF385C")
    for i, (rot, _, larg) in enumerate(cols, 1):
        c = ws.cell(row=linha, column=i, value=rot)
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = cab
        c.alignment = Alignment(vertical="center")
        ws.column_dimensions[get_column_letter(i)].width = larg
    for item in dados["linhas"]:
        linha += 1
        for i, (_, chave, _) in enumerate(cols, 1):
            c = ws.cell(row=linha, column=i, value=_fmt(chave, item.get(chave)))
            if chave == "valor":
                c.number_format = '"R$" #,##0.00'
    linha += 2
    ws.cell(row=linha, column=1, value="Total").font = Font(bold=True)
    col_valor = [i for i, (_, k, _) in enumerate(cols, 1) if k == "valor"][0]
    c = ws.cell(row=linha, column=col_valor, value=dados["total_valor"])
    c.font = Font(bold=True)
    c.number_format = '"R$" #,##0.00'
    ws.freeze_panes = "A6"
    ws.auto_filter.ref = f"A5:{get_column_letter(len(cols))}{max(5, linha - 2)}"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _pdf(titulo, filtros, cols, dados, tipo):
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    # No PDF, menos colunas para caber na página
    if tipo == "ajudas":
        chaves = ["data", "nome", "cpf", "bairro", "secao", "tipo", "descricao", "valor"]
        larguras = [20, 52, 30, 34, 16, 32, 70, 26]
    else:
        chaves = ["nome", "cpf", "titulo", "secao", "telefone", "bairro", "ajudas", "valor", "ultima_ajuda"]
        larguras = [58, 30, 30, 16, 30, 36, 16, 28, 22]
    rotulos = {k: r for r, k, _ in cols}
    rotulos["secao"] = "Zona/Seção"

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=12 * mm, rightMargin=12 * mm,
                            topMargin=12 * mm, bottomMargin=12 * mm, title=titulo)
    est = getSampleStyleSheet()
    pequeno = ParagraphStyle("p", parent=est["Normal"], fontSize=7.5, leading=9)
    cab = ParagraphStyle("c", parent=pequeno, textColor=colors.white, fontName="Helvetica-Bold")
    corpo = [Paragraph(titulo, est["Title"]),
             Paragraph(_descricao_filtros(filtros), est["Normal"]),
             Paragraph(f"Gerado em {date.today().strftime('%d/%m/%Y')} por {session['usuario']['nome']}", est["Normal"]),
             Spacer(1, 6)]
    linhas = [[Paragraph(rotulos[k], cab) for k in chaves]]
    for item in dados["linhas"]:
        celulas = []
        for k in chaves:
            if k == "secao":
                v = "/".join(x for x in (item.get("zona"), item.get("secao")) if x)
            else:
                v = _fmt(k, item.get(k), para_pdf=True)
            celulas.append(Paragraph(str(v).replace("&", "&amp;").replace("<", "&lt;"), pequeno))
        linhas.append(celulas)
    total = [Paragraph("<b>Total</b>", pequeno)] + [""] * (len(chaves) - 2) + [Paragraph(f"<b>{fmt_reais(dados['total_valor'])}</b>", pequeno)]
    if tipo == "pessoas":
        total = [Paragraph("<b>Total</b>", pequeno)] + [""] * (len(chaves) - 3) + [Paragraph(f"<b>{fmt_reais(dados['total_valor'])}</b>", pequeno), ""]
    linhas.append(total)
    t = Table(linhas, colWidths=[w * mm for w in larguras], repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#FF385C")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#F7F7F7")]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.HexColor("#DDDDDD")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEABOVE", (0, -1), (-1, -1), 1, colors.HexColor("#222222")),
    ]))
    corpo.append(t)
    resumo = (f"{dados.get('total_ajudas', 0)} ajuda(s) para {dados.get('pessoas', 0)} pessoa(s)" if tipo == "ajudas"
              else f"{dados.get('total_pessoas', 0)} pessoa(s)")
    corpo += [Spacer(1, 6), Paragraph(f"{resumo} · Total: {fmt_reais(dados['total_valor'])}", est["Normal"])]

    def rodape(canvas, doc_):
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(colors.grey)
        canvas.drawRightString(landscape(A4)[0] - 12 * mm, 7 * mm, f"Página {doc_.page}")

    doc.build(corpo, onFirstPage=rodape, onLaterPages=rodape)
    return buf.getvalue()


# ---------------------------------------------------------------- usuários (admin)
@app.route("/usuarios", methods=["GET", "POST"])
@admin_obrigatorio
def usuarios():
    if request.method == "POST":
        try:
            api("POST", "/api/usuarios", json={
                "nome": request.form.get("nome", "").strip(), "usuario": request.form.get("usuario", "").strip(),
                "senha": request.form.get("senha", ""), "papel": request.form.get("papel", "assessor")})
            flash("Usuário criado.", "ok")
            return redirect(url_for("usuarios"))
        except ErroAPI as e:
            flash(e.detalhe, "erro")
    return render_template("usuarios.html", lista=api("GET", "/api/usuarios").json())


@app.post("/usuarios/<int:usuario_id>")
@admin_obrigatorio
def editar_usuario(usuario_id):
    try:
        api("PUT", f"/api/usuarios/{usuario_id}", json={
            "nome": request.form.get("nome", "").strip(), "papel": request.form.get("papel"),
            "ativo": request.form.get("ativo") == "1", "nova_senha": request.form.get("nova_senha") or None})
        flash("Usuário atualizado.", "ok")
        if usuario_id == session["usuario"]["id"]:
            session["usuario"]["nome"] = request.form.get("nome", "").strip() or session["usuario"]["nome"]
            session.modified = True
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("usuarios"))


@app.get("/historico")
@admin_obrigatorio
def historico():
    params = {k: request.args.get(k) for k in ("usuario_id", "pessoa_id", "acao", "pagina") if request.args.get(k)}
    dados = api("GET", "/api/auditoria", params=params).json()
    return render_template("historico.html", dados=dados, equipe=api("GET", "/api/usuarios/nomes").json(), f=request.args)


@app.route("/conta", methods=["GET", "POST"])
@login_obrigatorio
def conta():
    if request.method == "POST":
        if request.form.get("nova_senha") != request.form.get("confirmar"):
            flash("A confirmação não confere com a nova senha.", "erro")
        else:
            try:
                api("POST", "/api/eu/senha", json={"senha_atual": request.form.get("senha_atual", ""),
                                                   "nova_senha": request.form.get("nova_senha", "")})
                flash("Senha alterada.", "ok")
                return redirect(url_for("lista"))
            except ErroAPI as e:
                flash(e.detalhe, "erro")
    return render_template("conta.html")
