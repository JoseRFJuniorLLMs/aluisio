import { GoogleGenAI, Modality } from './vendor-genai.js';

const el = id => document.getElementById('ia-' + id);
const painel = el('painel');
if (painel) iniciarInterface();

function iniciarInterface() {
  const abrir = el('abrir'), falas = el('falas'), estado = el('estado');
  let sessao, conexao, mic, captura, saida, noCaptura, proximo = 0, partes = [], tamanho = 0;
  let telas = {}, ultimaFala, ultimaPessoa, geracao = 0, encerrado = true;
  const tocando = new Set();
  const csrf = document.querySelector('meta[name="ia-csrf"]')?.content || '';
  const aviso = texto => { estado.textContent = texto; };
  const mostrar = () => { painel.hidden = false; abrir.hidden = true; el('texto').focus(); };
  abrir.onclick = mostrar;
  el('fechar').onclick = () => { parar(); painel.hidden = true; abrir.hidden = false; };
  el('parar').onclick = parar;

  function registrar(pessoa, texto, novo = false) {
    if (!texto) return;
    falas.querySelector('.ia-dica')?.remove();
    if (novo || !ultimaFala || ultimaPessoa !== pessoa) {
      ultimaFala = document.createElement('p');
      ultimaFala.className = pessoa ? 'ia-voce' : 'ia-assistente';
      falas.append(ultimaFala); ultimaPessoa = pessoa;
    }
    ultimaFala.textContent += texto;
    falas.scrollTop = falas.scrollHeight;
  }
  function silenciar() {
    for (const fonte of tocando) { try { fonte.stop(); } catch {} }
    tocando.clear(); proximo = 0;
  }
  function desligarMic() {
    mic?.getTracks().forEach(t => t.stop()); mic = undefined;
    noCaptura?.disconnect(); noCaptura = undefined;
    if (captura) void captura.close().catch(() => {});
    captura = undefined; partes = []; tamanho = 0;
    el('mic').textContent = '🎙 Ativar voz';
  }
  function parar() {
    encerrado = true; geracao++; conexao = undefined;
    try { sessao?.close(); } catch {}
    sessao = undefined; desligarMic(); silenciar();
    if (saida) void saida.close().catch(() => {});
    saida = undefined; ultimaFala = undefined;
    aviso('Conversa encerrada. Você pode iniciar outra.');
  }
  async function conectar() {
    if (sessao) return sessao;
    if (conexao) return conexao;
    encerrado = false;
    const atual = ++geracao;
    aviso('Conectando ao Gemini…');
    if (!saida) { saida = new AudioContext({ sampleRate: 24000 }); void saida.resume().catch(() => {}); }
    conexao = (async () => {
      const r = await fetch('/assistente/sessao', { method: 'POST', headers: { 'X-CSRF': csrf } });
      if (!r.ok) {
        let erro = 'Não foi possível iniciar o assistente.';
        try { erro = (await r.json()).erro || erro; } catch {}
        throw new Error(erro);
      }
      const dados = await r.json();
      if (atual !== geracao) throw new Error('Conexão cancelada.');
      telas = dados.telas;
      const ai = new GoogleGenAI({ apiKey: dados.token, httpOptions: { apiVersion: 'v1beta' } });
      const aberta = await ai.live.connect({ model: dados.modelo, config: {
        responseModalities: [Modality.AUDIO], systemInstruction: dados.instrucoes,
        tools: dados.ferramentas.map(f => ({ functionDeclarations: f.function_declarations })),
        inputAudioTranscription: {}, outputAudioTranscription: {},
      }, callbacks: {
        onmessage: m => { if (atual === geracao) void mensagem(m); },
        onerror: () => { if (atual === geracao) falha('A conexão com o Gemini falhou. Tente novamente.'); },
        onclose: () => { if (atual === geracao && !encerrado) falha('A conversa foi encerrada pelo serviço.'); },
      }});
      if (atual !== geracao) { aberta.close(); throw new Error('Conexão cancelada.'); }
      sessao = aberta; aviso('Conectado. Digite ou ative a voz.'); return aberta;
    })();
    try { return await conexao; }
    finally { if (atual === geracao) conexao = undefined; }
  }
  function falha(msg) { parar(); aviso(msg); }
  function tocar(base64) {
    if (!saida) return;
    const bin = atob(base64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const pcm = new Int16Array(bytes.buffer, 0, Math.floor(bytes.length / 2));
    const buffer = saida.createBuffer(1, pcm.length, 24000), canal = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) canal[i] = pcm[i] / 32768;
    const fonte = saida.createBufferSource(); fonte.buffer = buffer; fonte.connect(saida.destination);
    proximo = Math.max(proximo, saida.currentTime + .05); fonte.start(proximo); proximo += buffer.duration;
    tocando.add(fonte); aviso('Assistente falando…');
    fonte.onended = () => { tocando.delete(fonte); if (!tocando.size && sessao) aviso(mic ? 'Ouvindo…' : 'Conectado.'); };
  }
  async function mensagem(m) {
    const c = m.serverContent;
    if (c?.interrupted) silenciar();
    registrar(true, c?.inputTranscription?.text);
    registrar(false, c?.outputTranscription?.text);
    for (const p of c?.modelTurn?.parts || []) {
      if (p.inlineData?.data && p.inlineData.mimeType?.startsWith('audio/')) tocar(p.inlineData.data);
    }
    if (c?.turnComplete) ultimaFala = undefined;
    const chamadas = m.toolCall?.functionCalls || [];
    if (!chamadas.length || !sessao) return;
    const respostas = await Promise.all(chamadas.map(async chamada => {
      const a = chamada.args || {}; let response;
      try {
        if (chamada.name === 'buscar_ajuda') {
          const r = await fetch('/assistente/ajuda?q=' + encodeURIComponent((a.pergunta || '').slice(0, 300)));
          if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) throw new Error('Guia indisponível.');
          response = await r.json();
          if (response.fontes?.length) registrar(false, 'Fontes consultadas: ' + response.fontes.map(f => f.titulo).join(', '), true);
        } else if (chamada.name === 'consultar_resumo') {
          const r = await fetch('/assistente/resumo');
          if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) throw new Error('Consulta indisponível.');
          response = { dados: await r.json() };
        } else if (chamada.name === 'abrir_tela' && Object.hasOwn(telas, a.tela)) {
          response = { ok: true, mensagem: 'Tela solicitada.' };
          sessionStorage.setItem('ia-abrir-apos-navegar', '1');
          setTimeout(() => { location.href = telas[a.tela]; }, 900);
        } else if (chamada.name === 'preparar_pessoa') {
          const dados = JSON.parse(a.dados_json || '{}'), rascunho = {};
          for (const k of ['nome','logradouro','numero','complemento','bairro','cidade','uf']) {
            if (typeof dados[k] === 'string') rascunho[k] = dados[k].slice(0, 200);
          }
          sessionStorage.setItem('ia-rascunho', JSON.stringify(rascunho));
          sessionStorage.setItem('ia-abrir-apos-navegar', '1');
          response = { ok: true, mensagem: 'Formulário será aberto para revisão e salvamento manual.' };
          setTimeout(() => { location.href = telas.nova_pessoa; }, 900);
        } else response = { erro: 'Ação indisponível.' };
      } catch (e) { response = { erro: e.message || 'Falha na consulta.' }; }
      return { id: chamada.id, name: chamada.name, response };
    }));
    sessao?.sendToolResponse({ functionResponses: respostas });
  }
  el('form').onsubmit = async e => {
    e.preventDefault(); const campo = el('texto'), texto = campo.value.trim();
    if (!texto) return;
    try {
      const s = await conectar(); registrar(true, texto, true); ultimaFala = undefined;
      s.sendRealtimeInput({ text: texto }); campo.value = ''; aviso('Aguardando resposta…');
    } catch (erro) { falha(erro.message); }
  };
  el('mic').onclick = async () => {
    if (mic) { desligarMic(); aviso('Microfone desligado.'); return; }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('O microfone exige HTTPS ou localhost.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
      mic = stream;
      const s = await conectar();
      if (!mic) return;
      captura = new AudioContext();
      const codigo = `class Captura extends AudioWorkletProcessor {process(e){const c=e[0]&&e[0][0];if(c)this.port.postMessage(c.slice());return true}}registerProcessor('ia-captura',Captura);`;
      const url = URL.createObjectURL(new Blob([codigo], { type: 'application/javascript' }));
      try { await captura.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      noCaptura = new AudioWorkletNode(captura, 'ia-captura');
      const taxa = captura.sampleRate;
      noCaptura.port.onmessage = e => {
        if (!sessao || !mic) return;
        partes.push(e.data); tamanho += e.data.length;
        if (tamanho < taxa / 10) return;
        const junto = new Float32Array(tamanho); let pos = 0;
        for (const p of partes) { junto.set(p, pos); pos += p.length; }
        partes = []; tamanho = 0;
        const razao = taxa / 16000, pcm = new Int16Array(Math.floor(junto.length / razao));
        for (let i = 0; i < pcm.length; i++) {
          const inicio = Math.floor(i * razao), fim = Math.min(junto.length, Math.floor((i + 1) * razao));
          let soma = 0; for (let j = inicio; j < fim; j++) soma += junto[j];
          const v = Math.max(-1, Math.min(1, soma / Math.max(1, fim - inicio)));
          pcm[i] = v < 0 ? v * 32768 : v * 32767;
        }
        const bytes = new Uint8Array(pcm.buffer); let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        s.sendRealtimeInput({ audio: { data: btoa(bin), mimeType: 'audio/pcm;rate=16000' } });
      };
      captura.createMediaStreamSource(mic).connect(noCaptura);
      await captura.resume(); el('mic').textContent = '🎙 Desligar voz'; aviso('Ouvindo…');
    } catch (e) { desligarMic(); aviso(e.name === 'NotAllowedError' ? 'Permita o microfone para conversar por voz.' : e.message); }
  };
  if (location.pathname === '/pessoas/nova') {
    const raw = sessionStorage.getItem('ia-rascunho');
    if (raw) {
      sessionStorage.removeItem('ia-rascunho');
      try {
        const dados = JSON.parse(raw), form = document.querySelector('form.formulario');
        for (const k of ['nome','logradouro','numero','complemento','bairro','cidade','uf']) {
          const campo = form?.elements.namedItem(k);
          if (campo && typeof dados[k] === 'string') { campo.value = dados[k]; campo.dispatchEvent(new Event('input', { bubbles: true })); }
        }
      } catch {}
    }
  }
  if (sessionStorage.getItem('ia-abrir-apos-navegar')) {
    sessionStorage.removeItem('ia-abrir-apos-navegar'); mostrar();
    aviso('Tela aberta. Inicie uma nova conversa quando quiser.');
  }
  window.addEventListener('pagehide', parar);
}
