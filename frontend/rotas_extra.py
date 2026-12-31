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
    if aba not in ("nucleos", "sugestoes", "secoes"):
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


# ---------------------------------------------------------------- bairros
@app.get("/bairros")
@login_obrigatorio
def bairros():
    from app import CIDADE_PADRAO, UF_PADRAO
    dados = api("GET", "/api/bairros").json()
    return render_template("bairros.html", d=dados, cidade_padrao=CIDADE_PADRAO, uf_padrao=UF_PADRAO)


@app.post("/bairros")
@login_obrigatorio
def criar_bairro():
    try:
        api("POST", "/api/bairros", json={
            "nome": (request.form.get("nome") or "").strip(),
            "tipo": request.form.get("tipo") or "urbano",
            "cidade": (request.form.get("cidade") or "").strip() or None,
            "uf": (request.form.get("uf") or "").strip() or None,
        })
        flash("Bairro cadastrado.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("bairros"))


@app.post("/bairros/<int:bairro_id>/editar")
@login_obrigatorio
def editar_bairro(bairro_id):
    try:
        api("PUT", f"/api/bairros/{bairro_id}", json={
            "nome": (request.form.get("nome") or "").strip(),
            "tipo": request.form.get("tipo") or "urbano",
            "cidade": (request.form.get("cidade") or "").strip() or None,
            "uf": (request.form.get("uf") or "").strip() or None,
        })
        flash("Bairro atualizado.", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("bairros"))


@app.post("/bairros/<int:bairro_id>/excluir")
@admin_obrigatorio
def excluir_bairro(bairro_id):
    try:
        api("DELETE", f"/api/bairros/{bairro_id}")
        flash("Bairro removido da lista (as pessoas continuam salvas).", "ok")
    except ErroAPI as e:
        flash(e.detalhe, "erro")
    return redirect(url_for("bairros"))


# ---------------------------------------------------------------- painel
@app.get("/painel")
@admin_obrigatorio
def painel():
    params = {k: request.args.get(k) for k in ("inicio", "fim") if request.args.get(k)}
    dados = api("GET", "/api/painel", params=params).json()
    return render_template("painel.html", d=dados, status_nomes=STATUS_PEDIDO)


# ---------------------------------------------------------------- relatórios (central com 21 relatórios)
FILTROS_RELATORIO = (
    "inicio", "fim", "bairro", "tipo_ajuda", "zona", "secao",
    "status_pedido", "categoria_pedido", "mes",
)


def _filtros_dinamicos():
    out = {}
    for k in FILTROS_RELATORIO:
        v = (request.args.get(k) or "").strip()
        if v:
            out[k] = v
    return out


def _agrupar_catalogo(catalogo):
    ordem = []
    grupos = {}
    for item in catalogo:
        cat = item["categoria"]
        if cat not in grupos:
            grupos[cat] = []
            ordem.append(cat)
        grupos[cat].append(item)
    return [(cat, grupos[cat]) for cat in ordem]


@app.get("/relatorios")
@admin_obrigatorio
def relatorios():
    cat_resp = api("GET", "/api/relatorio/catalogo").json()
    catalogo = cat_resp["catalogo"]
    opcoes = cat_resp["opcoes"]
    slugs = {c["slug"] for c in catalogo}
    tipo = (request.args.get("tipo") or "").strip()
    if tipo and tipo not in slugs:
        tipo = ""
    dados = None
    if tipo and request.args.get("ver"):
        params = _filtros_dinamicos()
        dados = api("GET", f"/api/relatorio/gerar/{tipo}", params=params).json()
    elif tipo:
        # Mostra direto ao clicar no card se não tiver filtros obrigatórios
        params = _filtros_dinamicos()
        dados = api("GET", f"/api/relatorio/gerar/{tipo}", params=params).json()
    meta_atual = next((c for c in catalogo if c["slug"] == tipo), None) if tipo else None
    return render_template(
        "relatorios.html",
        grupos=_agrupar_catalogo(catalogo),
        meta=meta_atual,
        tipo=tipo,
        opcoes=opcoes,
        dados=dados,
        f=request.args,
        mes_atual=str(date.today().month),
    )


def _descricao_filtros(f):
    partes = []
    if f.get("inicio") or f.get("fim"):
        partes.append(f"Período: {fmt_data(f.get('inicio')) or 'início'} a {fmt_data(f.get('fim')) or 'hoje'}")
    for k, rot in (
        ("bairro", "Bairro"), ("tipo_ajuda", "Tipo"), ("zona", "Zona"),
        ("secao", "Seção"), ("status_pedido", "Status"), ("categoria_pedido", "Categoria"),
        ("mes", "Mês"),
    ):
        if f.get(k):
            partes.append(f"{rot}: {f[k]}")
    return " · ".join(partes) or "Sem filtros (tudo)"


def _fmt_din(tipo_col, v, para_pdf=False):
    if v is None or v == "":
        return ""
    if tipo_col == "data":
        return fmt_data(v)
    if tipo_col == "cpf":
        return fmt_cpf(v)
    if tipo_col == "titulo":
        return fmt_titulo(v)
    if tipo_col == "tel":
        return fmt_telefone(v)
    if tipo_col == "moeda" and para_pdf:
        return fmt_reais(v)
    if tipo_col == "pct":
        return f"{v:.1f}%" if para_pdf else (float(v) / 100.0)
    return v


@app.get("/relatorios/<tipo>.<formato>")
@admin_obrigatorio
def exportar(tipo, formato):
    if formato not in ("xlsx", "pdf"):
        return redirect(url_for("relatorios"))
    filtros = _filtros_dinamicos()
    try:
        dados = api("GET", f"/api/relatorio/gerar/{tipo}", params=filtros).json()
    except ErroAPI as e:
        flash(e.detalhe, "erro")
        return redirect(url_for("relatorios"))
    titulo = dados["meta"]["titulo"]
    nome_arq = f"{tipo}-{date.today().isoformat()}.{formato}"
    if formato == "xlsx":
        conteudo = _excel_din(titulo, filtros, dados)
        mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        conteudo = _pdf_din(titulo, filtros, dados)
        mime = "application/pdf"
    return Response(conteudo, mimetype=mime, headers={"Content-Disposition": f'attachment; filename="{nome_arq}"'})


def _excel_din(titulo, filtros, dados):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    cols = dados["colunas"]
    wb = Workbook()
    ws = wb.active
    ws.title = "Relatório"
    ws["A1"] = titulo
    ws["A1"].font = Font(size=14, bold=True)
    ws["A2"] = _descricao_filtros(filtros)
    ws["A3"] = f"Gerado em {date.today().strftime('%d/%m/%Y')} por {session['usuario']['nome']}"
    linha = 5
    cab = PatternFill("solid", fgColor="FF385C")
    for i, col in enumerate(cols, 1):
        c = ws.cell(row=linha, column=i, value=col["rotulo"])
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = cab
        c.alignment = Alignment(vertical="center")
        ws.column_dimensions[get_column_letter(i)].width = col.get("larg", 18)
    for item in dados["linhas"]:
        linha += 1
        for i, col in enumerate(cols, 1):
            val = _fmt_din(col["tipo"], item.get(col["chave"]))
            c = ws.cell(row=linha, column=i, value=val)
            if col["tipo"] == "moeda" and isinstance(val, (int, float)):
                c.number_format = '"R$" #,##0.00'
            elif col["tipo"] == "pct" and isinstance(val, (int, float)):
                c.number_format = "0.0%"
    totais = dados.get("totais") or {}
    if totais:
        linha += 2
        ws.cell(row=linha, column=1, value="Total").font = Font(bold=True)
        for i, col in enumerate(cols, 1):
            if col["chave"] in totais:
                c = ws.cell(row=linha, column=i, value=totais[col["chave"]])
                c.font = Font(bold=True)
                if col["tipo"] == "moeda":
                    c.number_format = '"R$" #,##0.00'
    ws.freeze_panes = "A6"
    ws.auto_filter.ref = f"A5:{get_column_letter(len(cols))}{max(5, 5 + len(dados['linhas']))}"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _pdf_din(titulo, filtros, dados):
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    cols = dados["colunas"]
    larg_util = 273.0  # A4 paisagem (297 - 24mm margens)
    soma_larg = sum(c.get("larg", 16) for c in cols) or 1
    col_widths = [(c.get("larg", 16) / soma_larg) * larg_util * mm for c in cols]

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=12 * mm, rightMargin=12 * mm,
                            topMargin=12 * mm, bottomMargin=12 * mm, title=titulo)
    est = getSampleStyleSheet()
    pequeno = ParagraphStyle("p", parent=est["Normal"], fontSize=7.2, leading=9)
    cab = ParagraphStyle("c", parent=pequeno, textColor=colors.white, fontName="Helvetica-Bold")
    corpo = [
        Paragraph(titulo, est["Title"]),
        Paragraph(dados["meta"]["descricao"], est["Normal"]),
        Paragraph(f"Filtros: {_descricao_filtros(filtros)} · Gerado em {date.today().strftime('%d/%m/%Y')} por {session['usuario']['nome']}", est["Normal"]),
        Spacer(1, 6),
    ]
    linhas_pdf = [[Paragraph(c["rotulo"], cab) for c in cols]]
    for item in dados["linhas"]:
        celulas = []
        for c in cols:
            v = _fmt_din(c["tipo"], item.get(c["chave"]), para_pdf=True)
            txt = str(v).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            celulas.append(Paragraph(txt, pequeno))
        linhas_pdf.append(celulas)

    totais = dados.get("totais") or {}
    if totais:
        linha_tot = []
        for i, c in enumerate(cols):
            if c["chave"] in totais:
                v = fmt_reais(totais[c["chave"]]) if c["tipo"] == "moeda" else totais[c["chave"]]
                linha_tot.append(Paragraph(f"<b>{v}</b>", pequeno))
            elif i == 0:
                linha_tot.append(Paragraph("<b>Total</b>", pequeno))
            else:
                linha_tot.append("")
        linhas_pdf.append(linha_tot)

    t = Table(linhas_pdf, colWidths=col_widths, repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#FF385C")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1 if not totais else -2), [colors.white, colors.HexColor("#F7F7F7")]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.HexColor("#DDDDDD")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]
    if totais:
        estilo.append(("LINEABOVE", (0, -1), (-1, -1), 1, colors.HexColor("#222222")))
    t.setStyle(TableStyle(estilo))
    corpo.append(t)

    resumo_txt = " · ".join(
        f"{x['rotulo']}: {fmt_reais(x['valor']) if x.get('tipo') == 'moeda' else x['valor']}"
        for x in dados.get("resumo", [])
    )
    if resumo_txt:
        corpo += [Spacer(1, 6), Paragraph(resumo_txt, est["Normal"])]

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



# ---------------------------------------------------------------- grafo operacional de indicações
@app.get("/grafo-indicacoes")
@login_obrigatorio
def grafo_indicacoes():
    dados = api("GET", "/api/grafo-indicacoes").json()
    return render_template("grafo_indicacoes.html", dados=dados)
