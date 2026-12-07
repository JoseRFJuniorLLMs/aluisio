(function () {
  const todos = JSON.parse(document.getElementById("dados-mapa").textContent).map((p) => ({
    ...p, valor: Number(p.valor_total) || 0,
  }));
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dataBR = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");
  const diasDesde = (d) => (d ? Math.floor((Date.now() - new Date(d + "T12:00:00")) / 864e5) : null);

  // ---------------------------------------------------------------- escalas de cor
  // Sequencial (claro -> escuro) para intensidade; cinza = sem ajuda.
  const SEQ = ["#ffb3c1", "#ff7a93", "#ff385c", "#a50e3a"];
  const CINZA = "#b0b0b0";
  const zap = (tel) => {
    let d = String(tel || "").replace(/\D/g, "").replace(/^0+/, "");
    if (d.length === 10 || d.length === 11) d = "55" + d;
    return d.length >= 12 ? `https://wa.me/${d}` : "";
  };
  const iniciais = (n) => {
    const t = String(n || "").split(/\s+/).filter(Boolean);
    const p = t.filter((x) => x.length > 2).length ? t.filter((x) => x.length > 2) : t;
    return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  };
  const grad = (n) => "g" + ([...String(n || "")].reduce((s, c) => s + c.charCodeAt(0), 0) % 6);
  const ZAP_SVG = '<svg viewBox="0 0 24 24" width="15" height="15"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2m5.4 13.9c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.6-.6-2.7-1.2-4.5-3.9-4.6-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.1 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.1"/></svg>';
  const ESCALAS = {
    valor: {
      titulo: "Valor total recebido",
      faixas: [
        { rotulo: "Nenhuma ajuda", cor: CINZA, testa: (p) => p.valor <= 0 },
        { rotulo: "Até R$ 200", cor: SEQ[0], testa: (p) => p.valor <= 200 },
        { rotulo: "R$ 200 a R$ 500", cor: SEQ[1], testa: (p) => p.valor <= 500 },
        { rotulo: "R$ 500 a R$ 1.000", cor: SEQ[2], testa: (p) => p.valor <= 1000 },
        { rotulo: "Acima de R$ 1.000", cor: SEQ[3], testa: () => true },
      ],
    },
    qtd: {
      titulo: "Quantidade de ajudas",
      faixas: [
        { rotulo: "Nenhuma", cor: CINZA, testa: (p) => p.total_ajudas === 0 },
        { rotulo: "1 ajuda", cor: SEQ[0], testa: (p) => p.total_ajudas === 1 },
        { rotulo: "2 a 3", cor: SEQ[1], testa: (p) => p.total_ajudas <= 3 },
        { rotulo: "4 a 9", cor: SEQ[2], testa: (p) => p.total_ajudas <= 9 },
        { rotulo: "10 ou mais", cor: SEQ[3], testa: () => true },
      ],
    },
    recencia: {
      titulo: "Última ajuda",
      faixas: [
        { rotulo: "Nunca recebeu", cor: CINZA, testa: (p) => !p.ultima_ajuda },
        { rotulo: "Nos últimos 30 dias", cor: SEQ[3], testa: (p) => diasDesde(p.ultima_ajuda) <= 30 },
        { rotulo: "De 1 a 6 meses", cor: SEQ[2], testa: (p) => diasDesde(p.ultima_ajuda) <= 180 },
        { rotulo: "De 6 meses a 1 ano", cor: SEQ[1], testa: (p) => diasDesde(p.ultima_ajuda) <= 365 },
        { rotulo: "Há mais de 1 ano", cor: SEQ[0], testa: () => true },
      ],
    },
  };
  const faixaDe = (p, escala) => ESCALAS[escala].faixas.find((f) => f.testa(p));

  // ---------------------------------------------------------------- mapa base
  const ruas = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: "&copy; OpenStreetMap",
  });
  // Todos sem chave de API (OpenStreetMap e Esri).
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  const claro = L.layerGroup([
    L.tileLayer(ESRI + "Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 16, attribution: "&copy; Esri" }),
    L.tileLayer(ESRI + "Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 16 }),
  ]);
  const satelite = L.layerGroup([
    L.tileLayer(ESRI + "World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 18, attribution: "Imagens &copy; Esri" }),
    L.tileLayer(ESRI + "Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 18 }),
  ]);
  const mapa = L.map("mapa-geral", {
    layers: [ruas], fullscreenControl: true,
    fullscreenControlOptions: { title: "Tela cheia", titleCancel: "Sair da tela cheia" },
  });
  const elMapa = document.getElementById("mapa-geral");
  const CENTRO = (elMapa.dataset.centro || "-6.6603,-69.8736").split(",").map(Number);
  const ZOOM = Number(elMapa.dataset.zoom || 14);
  mapa.setView(CENTRO, ZOOM);
  // Botão para voltar à visão da cidade
  const btnCidade = L.control({ position: "topleft" });
  btnCidade.onAdd = () => {
    const b = L.DomUtil.create("a", "leaflet-bar botao-cidade");
    b.href = "#"; b.title = "Voltar para a cidade"; b.innerHTML = "⌂";
    L.DomEvent.on(b, "click", (e) => { L.DomEvent.preventDefault(e); mapa.setView(CENTRO, ZOOM); });
    return b;
  };
  btnCidade.addTo(mapa);
  L.control.layers({ "Ruas": ruas, "Claro": claro, "Satélite": satelite }, null, { position: "topright" }).addTo(mapa);
  L.control.scale({ imperial: false }).addTo(mapa);

  // Legenda também dentro do mapa (aparece em tela cheia)
  const legendaMapa = L.control({ position: "bottomright" });
  legendaMapa.onAdd = () => L.DomUtil.create("div", "legenda-mapa");
  legendaMapa.addTo(mapa);

  // ---------------------------------------------------------------- estado
  let modo = "grupos", escala = "valor", camada = null;
  const $ = (id) => document.getElementById(id);

  // Zona/seção eleitoral: cada seção (as 9 com mais gente) ganha uma cor própria
  const secaoDe = (p) => (p.zona_eleitoral || p.secao_eleitoral)
    ? `Zona ${p.zona_eleitoral || "?"} · Seção ${p.secao_eleitoral || "?"}` : "Sem seção";
  const CATEG = ["#ff385c", "#00a699", "#fc642d", "#7b0051", "#ffb400", "#007a87", "#484848", "#8ce071", "#b4a76c"];
  const contSec = {};
  todos.forEach((p) => { const s = secaoDe(p); contSec[s] = (contSec[s] || 0) + 1; });
  const secoes = Object.keys(contSec).filter((s) => s !== "Sem seção").sort((a, b) => contSec[b] - contSec[a] || a.localeCompare(b, "pt-BR", { numeric: true }));
  const principais = secoes.slice(0, CATEG.length);
  ESCALAS.secao = {
    titulo: "Zona / seção eleitoral",
    faixas: [
      ...principais.map((s, i) => ({ rotulo: s, cor: CATEG[i], testa: (p) => secaoDe(p) === s })),
      ...(secoes.length > principais.length ? [{ rotulo: "Outras seções", cor: "#9a9a9a", testa: (p) => secaoDe(p) !== "Sem seção" }] : []),
      { rotulo: "Sem seção", cor: CINZA, testa: () => true },
    ],
  };
  [...secoes].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })).concat(contSec["Sem seção"] ? ["Sem seção"] : [])
    .forEach((s) => $("filtro-secao").insertAdjacentHTML("beforeend", `<option>${esc(s)}</option>`));

  const bairros = [...new Set(todos.map((p) => p.bairro || "Sem bairro"))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  bairros.forEach((b) => $("filtro-bairro").insertAdjacentHTML("beforeend", `<option>${esc(b)}</option>`));

  function filtrados() {
    const b = $("filtro-bairro").value;
    const s = $("filtro-secao").value;
    const n = $("filtro-nome").value.trim().toLowerCase();
    return todos.filter((p) =>
      (!b || (p.bairro || "Sem bairro") === b) && (!s || secaoDe(p) === s) && (!n || p.nome.toLowerCase().includes(n)));
  }

  function icone(cor) {
    return L.divIcon({
      className: "pino", iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -8],
      html: `<span style="background:${cor}"></span>`,
    });
  }

  function popup(p) {
    const foto = p.tem_foto
      ? `<img src="/pessoas/${p.id}/foto" alt="" class="popup-foto">`
      : `<span class="iniciais ${grad(p.nome)}">${esc(iniciais(p.nome))}</span>`;
    const w = zap(p.telefone);
    return `<div class="popup">${foto}<div>
      <strong>${esc(p.nome)}</strong><br>
      <span class="mudo">${esc([p.bairro, p.cidade].filter(Boolean).join(" · "))}</span><br>
      ${secaoDe(p) !== "Sem seção" ? `<span class="mudo">${esc(secaoDe(p))}</span><br>` : ""}
      ${p.total_ajudas} ajuda(s) · <strong>${brl.format(p.valor)}</strong><br>
      <span class="mudo">Última: ${dataBR(p.ultima_ajuda)}</span>
      <div class="popup-acoes"><a class="abrir" href="/pessoas/${p.id}">Abrir ficha</a>
      ${w ? `<a class="whats" href="${w}" target="_blank" rel="noopener" title="WhatsApp">${ZAP_SVG}</a>` : ""}</div>
      </div></div>`;
  }

  // Cor do grupo = cor da faixa mais alta entre as pessoas do grupo
  function iconeGrupo(cluster) {
    const filhos = cluster.getAllChildMarkers();
    const faixas = ESCALAS[escala].faixas;
    let maior = 0;
    if (escala === "secao") { // categoria: cor da seção mais comum no grupo
      const cont = {};
      filhos.forEach((m) => { const i = faixas.indexOf(faixaDe(m.options.pessoa, escala)); cont[i] = (cont[i] || 0) + 1; });
      maior = +Object.keys(cont).sort((x, y) => cont[y] - cont[x])[0];
    } else filhos.forEach((m) => { maior = Math.max(maior, faixas.indexOf(faixaDe(m.options.pessoa, escala))); });
    const n = cluster.getChildCount();
    const tam = n < 10 ? 34 : n < 50 ? 42 : 52;
    return L.divIcon({
      className: "grupo", iconSize: [tam, tam],
      html: `<span style="background:${faixas[maior].cor}">${n}</span>`,
    });
  }

  function desenhar(enquadrar) {
    if (camada) mapa.removeLayer(camada);
    const lista = filtrados();
    if (modo === "calor") {
      const max = Math.max(1, ...lista.map((p) => (escala === "qtd" ? p.total_ajudas : p.valor)));
      camada = L.heatLayer(
        lista.map((p) => [p.latitude, p.longitude, 0.25 + 0.75 * ((escala === "qtd" ? p.total_ajudas : p.valor) / max)]),
        { radius: 28, blur: 22, maxZoom: 15, minOpacity: 0.35 });
    } else {
      camada = modo === "grupos"
        ? L.markerClusterGroup({ iconCreateFunction: iconeGrupo, showCoverageOnHover: false, maxClusterRadius: 50 })
        : L.featureGroup();
      lista.forEach((p) => {
        const f = faixaDe(p, escala);
        L.marker([p.latitude, p.longitude], { icon: icone(f.cor), pessoa: p, title: p.nome })
          .bindPopup(popup(p), { maxWidth: 280 }).addTo(camada);
      });
    }
    mapa.addLayer(camada);
    if (enquadrar && !lista.length) mapa.setView(CENTRO, ZOOM);
    if (enquadrar && lista.length) {
      mapa.fitBounds(L.latLngBounds(lista.map((p) => [p.latitude, p.longitude])), { padding: [40, 40], maxZoom: 16 });
    }
    atualizarPainel(lista);
  }

  function atualizarPainel(lista) {
    $("ind-pessoas").textContent = lista.length;
    $("ind-ajudas").textContent = lista.reduce((s, p) => s + p.total_ajudas, 0);
    $("ind-valor").textContent = brl.format(lista.reduce((s, p) => s + p.valor, 0));

    // legenda com contagem por faixa
    const e = ESCALAS[escala];
    let html;
    if (modo === "calor") {
      html = `<li class="legenda-calor"><span></span>${escala === "qtd" ? "Mais ajudas" : "Mais valor"} = mais quente</li>` +
        `<li class="mudo">Mostra onde há mais pessoas atendidas.</li>`;
    } else {
      html = e.faixas.map((f) => {
        const n = lista.filter((p) => faixaDe(p, escala) === f).length;
        return `<li><span class="bolinha" style="background:${f.cor}"></span>${f.rotulo}<em>${n}</em></li>`;
      }).join("");
      if (modo === "grupos") html += `<li class="mudo">Círculos com número = grupo de pessoas próximas (cor da faixa mais alta). Aproxime para separar.</li>`;
    }
    $("legenda").innerHTML = html;
    document.querySelector(".legenda-mapa").innerHTML =
      `<strong>${modo === "calor" ? "Concentração" : e.titulo}</strong><ul>${html.replace(/<li class="mudo">.*?<\/li>/, "")}</ul>`;

    // tabela por bairro
    const porBairro = {};
    lista.forEach((p) => {
      const b = p.bairro || "Sem bairro";
      porBairro[b] ??= { n: 0, valor: 0 };
      porBairro[b].n++; porBairro[b].valor += p.valor;
    });
    const linhas = Object.entries(porBairro).sort((a, b) => b[1].n - a[1].n || b[1].valor - a[1].valor);
    $("tabela-bairros").querySelector("tbody").innerHTML = linhas.length
      ? linhas.map(([b, d]) => `<tr data-bairro="${esc(b)}"><td>${esc(b)}</td><td class="num">${d.n}</td><td class="num">${brl.format(d.valor)}</td></tr>`).join("")
      : `<tr><td colspan="3" class="vazio">Nenhuma pessoa no mapa.</td></tr>`;

    // tabela por seção eleitoral
    const porSecao = {};
    lista.forEach((p) => {
      const s = secaoDe(p);
      porSecao[s] ??= { n: 0, valor: 0 };
      porSecao[s].n++; porSecao[s].valor += p.valor;
    });
    const ls = Object.entries(porSecao).sort((a, b) => (a[0] === "Sem seção") - (b[0] === "Sem seção") || b[1].n - a[1].n);
    $("tabela-secoes").querySelector("tbody").innerHTML = ls.length
      ? ls.map(([s, d]) => `<tr data-secao="${esc(s)}"><td>${esc(s)}</td><td class="num">${d.n}</td><td class="num">${brl.format(d.valor)}</td></tr>`).join("")
      : `<tr><td colspan="3" class="vazio">Nenhuma pessoa no mapa.</td></tr>`;
  }

  // ---------------------------------------------------------------- eventos
  $("modo").addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    modo = b.dataset.modo;
    $("modo").querySelectorAll("button").forEach((x) => x.classList.toggle("ativo", x === b));
    desenhar(false);
  });
  $("cor-por").addEventListener("change", (ev) => { escala = ev.target.value; desenhar(false); });
  $("filtro-bairro").addEventListener("change", () => desenhar(true));
  $("filtro-secao").addEventListener("change", () => desenhar(true));
  $("tabela-secoes").addEventListener("click", (ev) => {
    const tr = ev.target.closest("tr[data-secao]"); if (!tr) return;
    const sel = $("filtro-secao");
    sel.value = sel.value === tr.dataset.secao ? "" : tr.dataset.secao;
    desenhar(true);
  });
  let t; $("filtro-nome").addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => desenhar(true), 250); });
  $("tabela-bairros").addEventListener("click", (ev) => {
    const tr = ev.target.closest("tr[data-bairro]"); if (!tr) return;
    const sel = $("filtro-bairro");
    sel.value = sel.value === tr.dataset.bairro ? "" : tr.dataset.bairro;
    desenhar(true);
  });

  desenhar(true);
})();
