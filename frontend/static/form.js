(function () {
  const $ = (id) => document.getElementById(id);
  const lat = $("latitude"), lng = $("longitude"), status = $("status-geo");
  const temPonto = lat.value && lng.value;
  // Centro padrão: Brasil. Ajuste para a cidade do gabinete se quiser.
  const centro = temPonto ? [parseFloat(lat.value), parseFloat(lng.value)] : [-14.2, -51.9];
  const mapa = L.map("mapa-form").setView(centro, temPonto ? 17 : 4);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: "&copy; OpenStreetMap",
  }).addTo(mapa);
  let marcador = null;

  function marcar(la, lo, zoom) {
    lat.value = la.toFixed(6);
    lng.value = lo.toFixed(6);
    if (marcador) marcador.setLatLng([la, lo]);
    else {
      marcador = L.marker([la, lo], { draggable: true }).addTo(mapa);
      marcador.on("dragend", (e) => {
        const p = e.target.getLatLng();
        marcar(p.lat, p.lng);
      });
    }
    if (zoom) mapa.setView([la, lo], zoom);
  }
  if (temPonto) marcar(centro[0], centro[1]);
  mapa.on("click", (e) => marcar(e.latlng.lat, e.latlng.lng));

  $("limpar-local").onclick = () => {
    lat.value = lng.value = "";
    if (marcador) { mapa.removeLayer(marcador); marcador = null; }
  };

  $("minha-posicao").onclick = () => {
    if (!navigator.geolocation) return (status.textContent = "Navegador sem GPS.");
    status.textContent = "Obtendo posição...";
    navigator.geolocation.getCurrentPosition(
      (p) => { marcar(p.coords.latitude, p.coords.longitude, 17); status.textContent = ""; },
      () => (status.textContent = "Não foi possível obter a posição."),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // Preenche o endereço pelo CEP (ViaCEP)
  $("cep").addEventListener("blur", async (e) => {
    const cep = e.target.value.replace(/\D/g, "");
    if (cep.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const d = await r.json();
      if (d.erro) return;
      if (!$("logradouro").value) $("logradouro").value = d.logradouro || "";
      if (!$("bairro").value) $("bairro").value = d.bairro || "";
      if (!$("cidade").value) $("cidade").value = d.localidade || "";
      if (!$("uf").value) $("uf").value = d.uf || "";
    } catch (_) {}
  });

  // Localiza pelo endereço (OpenStreetMap Nominatim)
  $("geocodificar").onclick = async () => {
    const partes = [
      [$("logradouro").value, $("numero").value].filter(Boolean).join(", "),
      $("bairro").value, $("cidade").value, $("uf").value, "Brasil",
    ].filter(Boolean);
    if (partes.length < 3) return (status.textContent = "Preencha rua, cidade e UF primeiro.");
    status.textContent = "Procurando...";
    try {
      const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=" +
        encodeURIComponent(partes.join(", "));
      const r = await fetch(url, { headers: { "Accept-Language": "pt-BR" } });
      const d = await r.json();
      if (!d.length) return (status.textContent = "Endereço não encontrado. Marque no mapa.");
      marcar(parseFloat(d[0].lat), parseFloat(d[0].lon), 17);
      status.textContent = "Confira se o ponto está certo; arraste se precisar.";
    } catch (_) {
      status.textContent = "Falha na busca. Marque no mapa.";
    }
  };

  // Máscara simples de CPF
  document.querySelectorAll('[data-mascara="cpf"]').forEach((el) =>
    el.addEventListener("input", () => {
      const d = el.value.replace(/\D/g, "").slice(0, 11);
      el.value = d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    })
  );
})();
