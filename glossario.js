/* DRAGON HUB · glossário: mostra em português os descritores das XML (Wyscout e afins).
   A XML e os dados gravados ficam como vieram; a tradução vale só para a exibição e a busca.
   Termos padrão abaixo; correções e termos novos ficam no Firestore (settings/glossario) e valem para todos. */
window.DragonGloss = (function () {
  const PADRAO = {
    /* ---- tipos de ação (XML individual) ---- */
    "pass": "Passe", "lateral pass": "Passe lateral", "short or medium pass": "Passe curto ou médio", "short/medium pass": "Passe curto ou médio",
    "long pass": "Passe longo", "back pass": "Passe para trás", "forward pass": "Passe para frente", "progressive pass": "Passe progressivo",
    "through pass": "Passe em profundidade", "smart pass": "Passe inteligente", "key pass": "Passe-chave", "head pass": "Passe de cabeça", "hand pass": "Passe com a mão",
    "pass to final third": "Passe para o terço final", "pass into final third": "Passe para o terço final",
    "pass to penalty area": "Passe para a área", "pass into penalty area": "Passe para a área",
    "deep completion": "Passe profundo completado", "deep completed cross": "Cruzamento profundo completado",
    "cross": "Cruzamento", "cross blocked": "Cruzamento bloqueado", "free kick cross": "Cruzamento de falta",
    "touch": "Toque", "touch in box": "Toque na área", "carry": "Condução", "progressive run": "Condução progressiva", "acceleration": "Aceleração",
    "dribble": "Drible", "dribbled past attempt": "Tentativa de drible sofrida", "dribble past": "Drible sofrido", "dribbled past": "Drible sofrido",
    "duel": "Duelo", "ground duel": "Duelo no chão", "aerial duel": "Duelo aéreo", "offensive duel": "Duelo ofensivo", "defensive duel": "Duelo defensivo",
    "loose ball duel": "Duelo por bola solta", "pressing duel": "Duelo de pressão", "sliding tackle": "Carrinho",
    "recovery": "Recuperação", "counterpressing recovery": "Recuperação em contrapressão", "interception": "Interceptação", "clearance": "Afastamento",
    "loss": "Perda de bola", "missed ball": "Bola não dominada", "under pressure": "Sob pressão",
    "shot": "Finalização", "head shot": "Finalização de cabeça", "shot after corner": "Finalização após escanteio", "free kick shot": "Finalização de falta",
    "shot block": "Bloqueio de finalização", "shot assist": "Assistência para finalização", "shot against": "Finalização sofrida", "shot against (save attempt)": "Finalização sofrida",
    "shot on goal": "Finalização no gol", "opportunity": "Chance de gol", "goal": "Gol", "own goal": "Gol contra", "goal conceded": "Gol sofrido",
    "assist": "Assistência", "second assist": "Segunda assistência", "third assist": "Terceira assistência",
    "linkup play": "Jogo de apoio", "link-up play": "Jogo de apoio", "link up play": "Jogo de apoio", "off the ball movement": "Movimentação sem bola",
    "goalkeeper action": "Ação do goleiro", "save": "Defesa", "save with reflex": "Defesa de reflexo", "reflexes save": "Defesa de reflexo",
    "goalkeeper exit": "Saída do gol", "goalkeeper leaving line": "Saída do gol", "goal kick": "Tiro de meta",
    "free kick": "Cobrança de falta", "corner": "Escanteio", "corner kick": "Escanteio", "throw in": "Arremesso lateral", "penalty": "Pênalti", "penalty kick": "Pênalti",
    "foul": "Falta cometida", "foul suffered": "Falta sofrida", "infraction": "Infração", "hand ball": "Mão na bola", "offside": "Impedimento",
    "yellow card": "Cartão amarelo", "red card": "Cartão vermelho", "penalty foul": "Pênalti cometido", "violent foul": "Falta violenta",
    "late card foul": "Falta tardia com cartão", "out of play foul": "Falta com a bola fora de jogo", "protest foul": "Falta por reclamação",
    "simulation foul": "Simulação", "time lost foul": "Falta por retardar o jogo", "fairplay": "Fair play",
    "ball out": "Bola fora", "game interruption": "Interrupção do jogo", "covering teammate": "Cobertura", "defensive positioning": "Posicionamento defensivo",
    /* ---- categorias coletivas ---- */
    "corners": "Escanteios", "counterattacks": "Contra-ataques", "counterattack": "Contra-ataque", "crosses": "Cruzamentos", "free kicks": "Faltas",
    "goalkeeper distributions": "Reposições do goleiro", "goals": "Gols", "highlights": "Melhores momentos", "open play attacks": "Ataques com bola rolando",
    "positional attacks": "Ataques posicionais", "possessions": "Posses de bola", "ball possession": "Posse de bola", "set pieces": "Bolas paradas",
    "shots": "Finalizações", "shots against": "Finalizações sofridas", "throw ins": "Arremessos laterais", "penalties": "Pênaltis",
    "ball in play": "Bola em jogo", "periods": "Períodos", "passes": "Passes", "duels": "Duelos", "dribbles": "Dribles", "recoveries": "Recuperações",
    "losses": "Perdas de bola", "interceptions": "Interceptações", "clearances": "Afastamentos", "fouls": "Faltas", "offsides": "Impedimentos",
    "saves": "Defesas", "goals conceded": "Gols sofridos", "pressing": "Pressão", "transition": "Transição", "transitions": "Transições", "attack": "Ataque",
    /* ---- grupos de descritores ---- */
    "type": "Tipo", "players": "Jogadores", "outcome": "Desfecho", "length": "Extensão", "duration": "Duração", "formation": "Formação",
    "location third": "Terço de início", "location flank": "Corredor de início", "end location third": "Terço de término", "end location flank": "Corredor de término",
    "number of team events": "Nº de ações da equipe", "start location x": "Posição inicial X", "start location y": "Posição inicial Y",
    "end location x": "Posição final X", "end location y": "Posição final Y",
    /* ---- valores ---- */
    "own third": "Terço defensivo", "middle third": "Terço médio", "final third": "Terço final", "center": "Centro", "left flank": "Corredor esquerdo", "right flank": "Corredor direito",
    "short": "Curta", "medium": "Média", "long": "Longa", "very long": "Muito longa", "low": "Baixa", "high": "Alta",
  };
  /* valores com números: "15 or more", "less than 0.1", "from 0.1 to 0.35" */
  const num = (n) => String(n).replace(".", ",");
  const REGRAS = [
    [/^(\d+(?:\.\d+)?) or more$/i, (m) => num(m[1]) + " ou mais"], [/^(\d+(?:\.\d+)?) or less$/i, (m) => num(m[1]) + " ou menos"],
    [/^less than (\d+(?:\.\d+)?)$/i, (m) => "menos de " + num(m[1])], [/^more than (\d+(?:\.\d+)?)$/i, (m) => "mais de " + num(m[1])],
    [/^from (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)$/i, (m) => "de " + num(m[1]) + " a " + num(m[2])],
  ];
  const chave = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const K_LIGADO = "dragon-hub-glossario";
  let proprio = {}, ligado = true, podeEditar = false, parar = null;
  try { ligado = localStorage.getItem(K_LIGADO) !== "off"; } catch (e) {}

  function buscar(s) { const k = chave(s); if (!k) return null; if (proprio[k]) return proprio[k]; if (PADRAO[k]) return PADRAO[k]; for (const [re, f] of REGRAS) { const m = String(s).trim().match(re); if (m) return f(m); } return null; }
  /* Tradução para exibir. "Atlético GO - Possessions" vira "Atlético GO - Posses de bola". Sem tradução, devolve o original. */
  function t(s) {
    if (!ligado || s == null || s === "") return s;
    const direto = buscar(s); if (direto) return direto;
    const m = String(s).match(/^(.*?)\s+-\s+(.+)$/);
    if (m) { const r = buscar(m[2]); if (r) return m[1] + " - " + r; }
    return s;
  }
  const esc = (x) => String(x == null ? "" : x).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
  const redesenhar = () => { try { if (window.DragonPlayer && window.DragonPlayer.redraw) window.DragonPlayer.redraw(); } catch (e) {} };
  /* termos que não se traduzem: números, jogadores ("18. João Pedro"), formações ("4-2-3-1"), faixas ("5-9") */
  const ignorar = (x) => !x || /^[-\d.,\s]+$/.test(x) || /^\d+\.\s/.test(x) || /^\d+(-\d+)+$/.test(x) || x.length > 60;

  /* ---- sessão: lê o glossário da comissão (settings/glossario) e acompanha as mudanças ---- */
  function sessao(m, staff) {
    podeEditar = !!(m && staff);
    const b = document.getElementById("glossBtn"); if (b) b.hidden = !m;
    if (parar) { parar(); parar = null; }
    if (!m) { proprio = {}; return; }
    parar = firebase.firestore().collection("settings").doc("glossario").onSnapshot((s) => {
      const d = s.exists ? s.data().map || {} : {}; proprio = {};
      for (const k of Object.keys(d)) if (d[k]) proprio[chave(k)] = String(d[k]);
      redesenhar();
    }, () => {});
  }

  /* ---- janela do glossário ---- */
  function abrir() {
    let caixa = document.getElementById("glossModal");
    if (!caixa) { caixa = document.createElement("div"); caixa.className = "modal"; caixa.id = "glossModal"; document.body.appendChild(caixa); caixa.addEventListener("click", (e) => { if (e.target === caixa) caixa.hidden = true; }); }
    const daXml = (window.DragonPlayer && window.DragonPlayer.terms ? window.DragonPlayer.terms() : []).filter((x) => !ignorar(x));
    const vistos = new Set(), linhas = [];
    const por = (orig, origem) => { const k = chave(orig); if (!k || vistos.has(k)) return; vistos.add(k); linhas.push({ k, orig, origem, padrao: PADRAO[k] || (buscarRegra(orig)), meu: proprio[k] || "" }); };
    daXml.forEach((x) => por(x, "xml"));
    Object.keys(proprio).forEach((k) => por(k, "meu"));
    Object.keys(PADRAO).forEach((k) => por(k.charAt(0).toUpperCase() + k.slice(1), "padrao"));
    const semTraducao = linhas.filter((l) => l.origem === "xml" && !l.padrao && !l.meu).length;
    const linha = (l) => '<tr data-k="' + esc(l.k) + '" data-o="' + esc(l.origem) + '"' + (l.origem === "xml" && !l.padrao && !l.meu ? ' class="falta"' : "") + "><td>" + esc(l.orig) + (l.origem === "xml" ? ' <small>nesta XML</small>' : "") + "</td><td>" +
      (podeEditar ? '<input type="text" value="' + esc(l.meu) + '" placeholder="' + esc(l.padrao || "sem tradução") + '" maxlength="80" autocomplete="off">' : esc(l.meu || l.padrao || "—")) + "</td></tr>";
    caixa.innerHTML = '<div class="box gloss"><form id="glossForm" autocomplete="off"><h3>Glossário dos descritores</h3>' +
      '<p class="pwnote" style="margin:0">Os termos das XML aparecem em português na lista de lances, nos filtros e na busca. A XML não é alterada.' + (podeEditar ? " Escreva na coluna da direita para trocar uma tradução; em branco vale a sugestão em cinza. Vale para todos os usuários." : "") + "</p>" +
      '<label class="glossliga"><input type="checkbox" id="glossOn"' + (ligado ? " checked" : "") + "> Mostrar em português neste aparelho</label>" +
      '<input type="search" id="glossBusca" placeholder="Buscar termo…" aria-label="Buscar termo">' +
      (semTraducao ? '<p class="pwnote" style="margin:0;color:var(--accent-text)">' + semTraducao + " termo" + (semTraducao > 1 ? "s" : "") + " desta XML ainda sem tradução (no topo da lista).</p>" : "") +
      '<div class="glosslista"><table><thead><tr><th>Original (XML)</th><th>Português</th></tr></thead><tbody>' +
      linhas.filter((l) => l.origem === "xml" && !l.padrao && !l.meu).map(linha).join("") + linhas.filter((l) => !(l.origem === "xml" && !l.padrao && !l.meu)).map(linha).join("") + "</tbody></table></div>" +
      (podeEditar ? '<div class="glossnovo"><input type="text" id="glossNovoO" placeholder="Novo termo (como vem na XML)" maxlength="80"><input type="text" id="glossNovoT" placeholder="Tradução" maxlength="80"></div>' : "") +
      '<span class="ferr" id="glossErr" hidden></span><div class="actions"><button type="button" class="btn" id="glossFechar">Fechar</button>' + (podeEditar ? '<button type="submit" class="btn primary" id="glossSalvar">Salvar</button>' : "") + "</div></form></div>";
    caixa.hidden = false;
    document.getElementById("glossFechar").onclick = () => { caixa.hidden = true; };
    document.getElementById("glossOn").onchange = (e) => { ligado = e.target.checked; try { localStorage.setItem(K_LIGADO, ligado ? "on" : "off"); } catch (x) {} redesenhar(); };
    document.getElementById("glossBusca").oninput = (e) => { const q = chave(e.target.value); caixa.querySelectorAll("tbody tr").forEach((tr) => { tr.hidden = !!q && !chave(tr.textContent + " " + ((tr.querySelector("input") || {}).value || "") + " " + ((tr.querySelector("input") || {}).placeholder || "")).includes(q); }); };
    document.getElementById("glossForm").onsubmit = async (ev) => {
      ev.preventDefault(); if (!podeEditar) return;
      const erro = document.getElementById("glossErr"), b = document.getElementById("glossSalvar"); erro.hidden = true;
      const map = {};
      caixa.querySelectorAll("tbody tr").forEach((tr) => { const v = tr.querySelector("input").value.trim(); if (v) map[tr.dataset.k] = v; });
      const no = chave(document.getElementById("glossNovoO").value), nt = document.getElementById("glossNovoT").value.trim();
      if (no && nt) map[no] = nt; else if (no || nt) { erro.textContent = "Para incluir um termo novo, preencha o original e a tradução."; erro.hidden = false; return; }
      b.disabled = true;
      try {
        await firebase.firestore().collection("settings").doc("glossario").set({ map, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), by: (firebase.auth().currentUser || {}).email || "" });
        caixa.hidden = true;
      } catch (e) { erro.textContent = "Não salvou: " + (e.code || e.message); erro.hidden = false; }
      b.disabled = false;
    };
  }
  function buscarRegra(s) { for (const [re, f] of REGRAS) { const m = String(s).trim().match(re); if (m) return f(m); } return ""; }
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#glossBtn")) abrir(); });

  return { t, sessao, abrir, ligado: () => ligado, PADRAO };
})();
