// Busca de pessoa já cadastrada: <input data-autocompletar="nome_do_campo_oculto" data-excluir="id">
(function () {
  function esc(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  document.querySelectorAll('[data-autocompletar]').forEach(function (campo) {
    const caixa = campo.closest('.autocompletar') || campo.parentNode;
    const oculto = caixa.querySelector('input[type=hidden][name="' + campo.dataset.autocompletar + '"]');
    const lista = document.createElement('div');
    lista.className = 'sugestoes';
    lista.hidden = true;
    caixa.appendChild(lista);
    const chip = document.createElement('div');
    chip.className = 'escolhido';
    chip.hidden = true;
    caixa.appendChild(chip);
    let timer = null, ultimo = '';

    function escolher(id, nome) {
      oculto.value = id || '';
      lista.hidden = true;
      if (id) {
        chip.innerHTML = '<span>' + esc(nome) + '</span><button type="button" title="Tirar">×</button>';
        chip.hidden = false;
        campo.hidden = true;
        chip.querySelector('button').onclick = function () { escolher('', ''); campo.value = ''; campo.focus(); };
      } else {
        chip.hidden = true;
        campo.hidden = false;
      }
    }
    if (oculto.value && campo.dataset.nome) escolher(oculto.value, campo.dataset.nome);

    campo.addEventListener('input', function () {
      clearTimeout(timer);
      const q = campo.value.trim();
      if (q.length < 2) { lista.hidden = true; return; }
      timer = setTimeout(function () {
        ultimo = q;
        const url = '/busca-pessoas?q=' + encodeURIComponent(q) + (campo.dataset.excluir ? '&excluir=' + campo.dataset.excluir : '');
        fetch(url, { credentials: 'same-origin' }).then(r => r.json()).then(function (itens) {
          if (q !== ultimo) return;
          lista.innerHTML = itens.length ? itens.map(p =>
            '<button type="button" data-id="' + p.id + '" data-nome="' + esc(p.nome) + '">' + esc(p.nome) +
            (p.bairro ? ' <small>· ' + esc(p.bairro) + '</small>' : '') + '</button>').join('')
            : '<button type="button" disabled><small>Ninguém encontrado. Cadastre a pessoa primeiro.</small></button>';
          lista.hidden = false;
        }).catch(function () { lista.hidden = true; });
      }, 250);
    });
    lista.addEventListener('mousedown', function (e) {
      const b = e.target.closest('button[data-id]');
      if (b) { e.preventDefault(); escolher(b.dataset.id, b.dataset.nome); }
    });
    campo.addEventListener('blur', function () { setTimeout(function () { lista.hidden = true; }, 150); });
    campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); const b = lista.querySelector('button[data-id]'); if (b) escolher(b.dataset.id, b.dataset.nome); } });
  });
})();
