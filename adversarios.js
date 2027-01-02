/* DRAGÃO HUB · aba Adversários (análise de adversários: competições, equipes, elencos e fichas dos atletas).
   Gerado a partir do app DRAGON Adversários. Os dados ficam no Firestore do HUB, na coleção "adversarios". */
(function () {
/* Núcleo compartilhado entre o app (index.html) e o painel (admin.html):
   base online (Firebase), normalização dos dados, mídia e importação de elencos. */
const DRAGON = (function () {
  const CHAVES = { dados: "dragonhub.adv.dados" };

  const guarda = {
    ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    gravar(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    apagar(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  /* ---------- texto ---------- */
  const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const chave = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const slug = (s) => chave(s).replace(/ /g, "-");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- mídia ---------- */
  function driveId(url) {
    const s = String(url || "");
    if (!/google\.com|googleusercontent\.com/.test(s)) return "";
    const m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/);
    return m ? m[1] : "";
  }
  function youtubeId(url) {
    const m = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? m[1] : "";
  }
  /* Imagem: links do Drive viram miniatura pública; outros links são usados como estão. */
  function imagem(url, largura) {
    const id = driveId(url);
    if (id) return "https://lh3.googleusercontent.com/d/" + id + "=w" + (largura || 400);
    return /^https?:\/\//.test(String(url || "")) ? String(url) : "";
  }
  /* Vídeo ou documento: devolve como tocar/abrir dentro do app. */
  function midia(url) {
    const u = String(url || "").trim();
    if (!u) return null;
    const yt = youtubeId(u);
    if (yt) return { tipo: "youtube", capa: "https://i.ytimg.com/vi/" + yt + "/hqdefault.jpg", embed: "https://www.youtube-nocookie.com/embed/" + yt + "?rel=0&playsinline=1", externo: u };
    const id = driveId(u);
    if (id) return { tipo: "drive", capa: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1280", embed: "https://drive.google.com/file/d/" + id + "/preview", externo: "https://drive.google.com/file/d/" + id + "/view" };
    return /^https?:\/\//.test(u) ? { tipo: "link", embed: "", externo: u } : null;
  }

  /* ---------- funções em campo ---------- */
  const ORDEM = { "Goleiro": 1, "Lateral": 2, "Zagueiro": 3, "Volante": 4, "Meio-campista": 4.5, "Meia": 5, "Extremo": 6, "Atacante": 7 };
  const FUNCOES = Object.keys(ORDEM);
  const ordemDa = (funcao) => { const k = FUNCOES.find((f) => chave(f) === chave(funcao)); return k ? ORDEM[k] : 9; };

  /* ---------- normalização ---------- */
  function leitor(linha) {
    const mapa = {};
    for (const k of Object.keys(linha || {})) mapa[chave(k)] = String(linha[k] == null ? "" : linha[k]).trim();
    return (...nomes) => { for (const n of nomes) { const v = mapa[chave(n)]; if (v) return v; } return ""; };
  }
  function estatura(v) {
    const n = parseFloat(String(v).replace(",", "."));
    if (!n) return { cm: 0, texto: "" };
    const cm = n < 3 ? Math.round(n * 100) : Math.round(n);
    return { cm, texto: (cm / 100).toFixed(2).replace(".", ",") + " m" };
  }
  /* "25/03/1998" -> idade hoje */
  function idadeDe(nascimento) {
    const m = String(nascimento || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return 0;
    const hoje = new Date(); let idade = hoje.getFullYear() - Number(m[3]);
    if (hoje.getMonth() + 1 < Number(m[2]) || (hoje.getMonth() + 1 === Number(m[2]) && hoje.getDate() < Number(m[1]))) idade--;
    return idade > 0 && idade < 70 ? idade : 0;
  }

  function normalizar(pacote) {
    const abas = (pacote && pacote.abas) || {};
    const aba = (...nomes) => { for (const k of Object.keys(abas)) if (nomes.some((n) => chave(n) === chave(k))) return abas[k] || []; return []; };

    const competicoes = aba("CAMPEONATOS", "COMPETIÇÕES").map((l) => {
      const c = leitor(l); const nome = c("Competições", "Competição", "Campeonato");
      return { id: slug(nome), nome, imagem: c("Imagem Competições", "Imagem Competição", "Imagem") };
    }).filter((c) => c.nome);

    const equipes = aba("EQUIPES", "TIMES").map((l) => {
      const c = leitor(l); const nome = c("Time", "Equipe"); const competicao = c("Competição", "Competições");
      const elenco = c("Elenco") || nome; // nome do elenco: permite elencos diferentes da mesma equipe por competição
      return {
        id: slug(competicao) + "--" + slug(nome), nome, competicao, competicaoId: slug(competicao), elenco, elencoChave: chave(elenco),
        imagem: c("Time Imagem", "Imagem", "Escudo"),
        relatorio: c("Relatório de Adversário", "Relatório adversário", "Relatório"),
        preJogo: c("Material de Pré-jogo 1", "Material de Pré-jogo", "Análise do Adversário", "Vídeo"),
        escalacao: c("Escalação"), bolasParadas: c("Bolas paradas"),
      };
    }).filter((e) => e.nome);

    const atletas = aba("ADVERSÁRIOS", "ATLETAS").map((l, i) => {
      const c = leitor(l); const nome = c("Atleta", "Nome"); const equipe = c("Adversário", "Time", "Equipe");
      const est = estatura(c("Estatura", "Altura"));
      const funcao = c("Função", "Posição") || "Sem função";
      return {
        id: slug(equipe) + "--" + slug(nome), nome, equipe, equipeChave: chave(equipe), funcao,
        idade: idadeDe(c("Nascimento")) || parseInt(c("Idade"), 10) || 0, nascimento: c("Nascimento"),
        estaturaCm: est.cm, estatura: est.texto,
        pe: c("Pé dominante", "Pé"), caracteristicas: c("Características"), analise: c("Análise Individual", "Características Individuais"),
        forte: c("Ponto forte", "Pontos Fortes"), vulneravel: c("Ponto vulnerável", "Pontos Vulneráveis"),
        ogol: c("Histórico (site oGol)", "Histórico", "oGol"), video: c("Video", "Vídeo"), sofa: c("SofaScore"),
        imagem: c("Imagem", "Foto"), imagemQuadrada: c("Imagem quadrada"), ordem: parseFloat(c("Ordem")) || ordemDa(funcao), linha: i,
      };
    }).filter((a) => a.nome && a.equipe);

    return { publicadoEm: (pacote && pacote.publicadoEm) || "", origem: (pacote && pacote.origem) || "", competicoes, equipes, atletas };
  }

  /* ---------- base online: Firestore do DRAGÃO HUB, coleção "adversarios" (um documento por pacote, em JSON) ---------- */
  const colecao = () => firebase.firestore().collection("adversarios");
  const ERROS = { "permission-denied": "Sua conta não tem permissão para isso.", unavailable: "Failed to fetch", "resource-exhausted": "O documento passou do limite de tamanho da base." };
  function erroBase(e) { const n = new Error(ERROS[e.code] || e.message || String(e)); n.codigo = e.code === "permission-denied" ? "PERMISSION_DENIED" : e.code || ""; return n; }
  async function lerDoc(nome) {
    let s; try { s = await colecao().doc(nome).get(); } catch (e) { throw erroBase(e); }
    if (!s.exists) {
      if (nome === "publicado") return { publicadoEm: "", origem: "hub", abas: {} }; // base ainda vazia
      const e = new Error("Nada publicado ainda."); e.codigo = "NOT_FOUND"; throw e;
    }
    const txt = s.data().json;
    if (!txt) throw new Error("Documento vazio.");
    return JSON.parse(txt);
  }
  async function gravarDoc(nome, pacote) {
    try { await colecao().doc(nome).set({ json: JSON.stringify(pacote), atualizadoEm: firebase.firestore.FieldValue.serverTimestamp() }); }
    catch (e) { throw erroBase(e); }
  }
  const conectado = () => true;
  const sessao = () => true;

  /* ---------- confirmação na própria página (alguns navegadores e apps instalados bloqueiam o confirm() nativo) ---------- */
  function confirmar(mensagem, rotuloOk) {
    return new Promise((resolver) => {
      const d = document.createElement("dialog");
      d.className = "confirmacao";
      d.innerHTML = '<form method="dialog"><p></p><div class="confirmacao-botoes"><button type="button" class="botao contorno" value="nao">Cancelar</button><button type="submit" class="botao" value="sim"></button></div></form>';
      d.querySelector("p").textContent = mensagem;
      d.querySelector('[value="sim"]').textContent = rotuloOk || "Confirmar";
      let resposta = false;
      d.querySelector('[value="nao"]').onclick = () => d.close();
      d.querySelector("form").onsubmit = (ev) => { ev.preventDefault(); resposta = true; d.close(); };
      d.addEventListener("close", () => { d.remove(); resolver(resposta); });
      document.getElementById("adv-camadas").appendChild(d); d.showModal(); d.querySelector('[value="sim"]').focus();
    });
  }

  /* ---------- carga no app ---------- */
  function pacoteLocal() {
    const txt = guarda.ler(CHAVES.dados);
    if (txt) { try { const p = JSON.parse(txt); if (p && p.abas) return p; } catch (e) {} }
    return window.DRAGON_INSTANTANEO || { publicadoEm: "", origem: "vazio", abas: {} };
  }
  async function buscarPublicado() {
    const p = await lerDoc("publicado");
    if (!p || !p.abas) throw new Error("Resposta inesperada da base.");
    guarda.gravar(CHAVES.dados, JSON.stringify(p));
    return p;
  }

  function dataHora(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d)) return "—";
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) + " às " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  return { CHAVES, guarda, chave, slug, esc, semAcento, driveId, youtubeId, imagem, midia, FUNCOES, ordemDa, idadeDe, normalizar,
    conectado, sessao, lerDoc, gravarDoc, pacoteLocal, buscarPublicado, dataHora, confirmar };
})();

  const { esc, imagem, midia, chave, dataHora } = DRAGON;
  const $ = (s, r) => (r || document).querySelector(s);
  const tela = $("#adv-tela");
  let dados = DRAGON.normalizar(DRAGON.pacoteLocal());
  const estado = { equipeNaTela: "", filtro: "", sub23: false, atleta: null, equipe: null };
  const HUB = () => window.DragonHub || {};
  const ehAdmin = () => !!(HUB().isAdmin && HUB().isAdmin()); // administrador do DRAGÃO HUB
  const soAdmin = ehAdmin;
  const ehEditor = () => ehAdmin() || !!(HUB().advEditor && HUB().advEditor()); // administrador ou editor de Adversários
  let ativo = false; // a aba Adversários está na tela
  const IC_LAPIS = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>';
  const IC_BUSCA_G = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  const IC_COLAR = '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/></svg>';
  const IC_ARQUIVO = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>';
  const IC_CORTE = '<svg viewBox="0 0 24 24"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg>';
  const IC_MAIS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  const IC_VISTAS = '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
  const IC_USUARIOS = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>';
  const IC_MOVER = '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>';

  const SETA = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  const IC_VIDEO = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.500v5l4.500-2.500z"/></svg>';
  const IC_DOC = '<svg viewBox="0 0 24 24"><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M9 13h6M9 17h6"/></svg>';
  const IC_TEXTO = '<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h9"/></svg>';
  const IC_LINK = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  /* O Google às vezes recusa miniaturas quando muitas são pedidas juntas: tenta de novo antes de desistir. */
  // capa do vídeo que não carregou: tenta o outro endereço do Drive e, se também falhar, sai (fica o fundo padrão)
  window.advCapaFalhou = (img) => { const m = img.src.match(/drive\.google\.com\/thumbnail\?id=([\w-]+)/); if (m && !img.dataset.outra) { img.dataset.outra = "1"; img.src = "https://lh3.googleusercontent.com/d/" + m[1] + "=w1280"; } else img.remove(); };
  window.imgFalhou = function (img) {
    const n = Number(img.dataset.tentativa || 0), id = DRAGON.driveId(img.src) || img.dataset.id;
    if (!id || n >= 3) { if (img.dataset.reserva) img.outerHTML = img.dataset.reserva; else img.remove(); return; }
    img.dataset.tentativa = n + 1; img.dataset.id = id;
    const largura = (img.src.match(/=w(\d+)/) || img.src.match(/sz=w(\d+)/) || [0, 300])[1];
    setTimeout(() => { img.src = n % 2 === 0 ? "https://drive.google.com/thumbnail?id=" + id + "&sz=w" + largura : "https://lh3.googleusercontent.com/d/" + id + "=w" + largura; }, 500 + n * 900);
  };

  /* ---------- peças ---------- */
  const iniciais = (nome) => String(nome).trim().split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  function avatar(a, largura) {
    if (/^foto:/.test(a.imagem || "")) return '<span class="avatar">' + esc(iniciais(a.nome)) + '<img alt="" hidden data-foto="' + esc(a.imagem.slice(5)) + '" data-doc="' + esc("fotos-" + DRAGON.slug(a.equipe)) + '"></span>';
    const src = imagem(a.imagem, largura || 160);
    return '<span class="avatar">' + esc(iniciais(a.nome)) + (src ? '<img loading="lazy" alt="" src="' + esc(src) + '" onerror="imgFalhou(this)">' : "") + "</span>";
  }
  function arte(url, nome, largura) {
    const sigla = '<span class="sigla">' + esc(iniciais(nome)) + "</span>";
    if (/^escudo:/.test(url || "")) return '<img alt="" hidden data-foto="' + esc(String(url).slice(7)) + '" data-doc="fotos-escudos">' + sigla; // escudo guardado na base
    const src = imagem(url, largura || 300);
    return src ? '<img loading="lazy" alt="" src="' + esc(src) + '" onerror="imgFalhou(this)" data-reserva="' + esc(sigla) + '">' : sigla;
  }
  const atletasDa = (equipe) => dados.atletas.filter((a) => a.equipeChave === equipe.elencoChave).sort((a, b) => a.ordem - b.ordem || a.linha - b.linha);
  const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);
  const linhaAtleta = (a) => [a.idade ? a.idade + " anos" : "", a.estatura, a.pe].filter(Boolean).join(" · ");

  /* ---------- telas ---------- */
  function telaInicio() {
    const cartoes = dados.competicoes.map((c) => {
      const n = dados.equipes.filter((e) => e.competicaoId === c.id).length;
      return '<a class="cartao" href="#/adv/c/' + encodeURIComponent(c.id) + '">' + (ehEditor() ? '<span class="cartao-x" role="button" tabindex="0" data-acao="excluir-competicao" data-id="' + esc(c.id) + '" aria-label="Excluir ' + esc(c.nome) + '" title="Excluir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></span>' : "") + '<span class="arte">' + arte(c.imagem, c.nome, 400) + "</span><strong>" + esc(c.nome) + "</strong><small>" + (n ? plural(n, "equipe", "equipes") : "Sem equipes") + "</small></a>";
    }).join("");
    tela.innerHTML = '<div class="cabecalho"><h1 class="titulo">Competições</h1>' + (ehEditor() ? '<span class="cabecalho-lado"><button type="button" class="botao contorno mini" data-acao="importar-base">' + IC_ARQUIVO + 'Importar do DRAGON Adversários</button><button type="button" class="botao contorno mini" data-acao="importar-planilha">' + IC_ARQUIVO + 'Importar planilha</button><button type="button" class="botao contorno mini" data-acao="incluir-competicao">' + IC_MAIS + "Incluir competição</button></span>" : "") + "</div>" +
      (cartoes ? '<div class="grade">' + cartoes + "</div>" : '<div class="vazio">' + (estado.carregando ? "Carregando dados…" : "Nenhuma competição cadastrada ainda.") + "</div>");
  }

  function telaCompeticao(id) {
    const c = dados.competicoes.find((x) => x.id === id);
    if (!c) return telaInicio();
    const equipes = dados.equipes.filter((e) => e.competicaoId === id);
    const cartoes = equipes.map((e) => {
      const n = atletasDa(e).length;
      return '<a class="cartao" data-equipe="' + esc(e.id) + '" href="#/adv/e/' + encodeURIComponent(e.id) + '">' + (ehEditor() ? '<span class="cartao-x" role="button" tabindex="0" data-acao="excluir-equipe" data-id="' + esc(e.id) + '" aria-label="Excluir ' + esc(e.nome) + '" title="Excluir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></span>' : "") + '<span class="arte">' + arte(e.imagem, e.nome, 200) + "</span><strong>" + esc(e.nome) + "</strong>" + (n ? "<small>" + plural(n, "atleta", "atletas") + "</small>" : "") + "</a>";
    }).join("");
    const organizar = ehEditor() && equipes.length > 1
      ? '<button class="botao contorno organizar" id="adv-organizar" type="button">' + IC_MOVER + "<span>Organizar</span></button>" : "";
    const admin = ehEditor() ? '<div class="acoes-admin"><button type="button" class="botao contorno mini" data-acao="incluir-equipe" data-id="' + esc(c.id) + '">' + IC_MAIS + "Incluir equipe</button>" +
      '<button type="button" class="botao contorno mini" data-acao="editar-competicao" data-id="' + esc(c.id) + '">' + IC_LAPIS + "Editar competição</button></div>" : "";
    tela.innerHTML = '<div class="cabecalho"><h1 class="titulo">' + esc(c.nome) + '</h1><div class="cabecalho-lado"><small>' + plural(equipes.length, "equipe", "equipes") + "</small>" + organizar + "</div></div>" + admin +
      (organizar ? '<p class="dica-organizar" hidden>Arraste os clubes para mudar a ordem e toque em Concluir.</p>' : "") +
      (cartoes ? '<div class="grade equipes">' + cartoes + "</div>" : '<div class="vazio">Nenhuma equipe cadastrada nesta competição.</div>');
    if (organizar) $("#adv-organizar").onclick = () => alternarOrganizar(c);
  }

  /* ---------- organizar clubes (só administrador): arrastar os cartões e gravar a ordem ---------- */
  function alternarOrganizar(c) {
    const grade = tela.querySelector(".grade.equipes"), botao = $("#adv-organizar"), dica = tela.querySelector(".dica-organizar");
    if (!grade.classList.contains("organizando")) {
      grade.classList.add("organizando"); dica.hidden = false;
      botao.classList.remove("contorno"); botao.querySelector("span").textContent = "Concluir";
      grade.dataset.inicial = ordemNaTela(grade).join("|");
      return;
    }
    const nova = ordemNaTela(grade);
    grade.classList.remove("organizando"); dica.hidden = true;
    botao.classList.add("contorno"); botao.querySelector("span").textContent = "Organizar";
    if (nova.join("|") !== grade.dataset.inicial) salvarOrdem(c, nova, botao);
  }
  const ordemNaTela = (grade) => [...grade.querySelectorAll("[data-equipe]")].map((el) => el.dataset.equipe);

  let arrasto = null;
  tela.addEventListener("pointerdown", (ev) => {
    const cartao = ev.target.closest(".organizando [data-equipe]");
    if (!cartao || ev.button > 0) return;
    ev.preventDefault();
    arrasto = { cartao, id: ev.pointerId };
    cartao.classList.add("arrastando");
    cartao.setPointerCapture(ev.pointerId);
  });
  tela.addEventListener("pointermove", (ev) => {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    ev.preventDefault();
    const baixo = document.elementFromPoint(ev.clientX, ev.clientY);
    const alvo = baixo && baixo.closest(".organizando [data-equipe]");
    if (!alvo || alvo === arrasto.cartao) return;
    const r = alvo.getBoundingClientRect(), grade = alvo.parentElement;
    const depois = ev.clientX > r.left + r.width / 2;
    grade.insertBefore(arrasto.cartao, depois ? alvo.nextSibling : alvo);
  });
  const soltar = (ev) => { if (!arrasto || ev.pointerId !== arrasto.id) return; arrasto.cartao.classList.remove("arrastando"); arrasto = null; };
  tela.addEventListener("pointerup", soltar);
  tela.addEventListener("pointercancel", soltar);
  tela.addEventListener("click", (ev) => { if (ev.target.closest(".organizando [data-equipe]")) ev.preventDefault(); }, true);

  async function salvarOrdem(c, ids, botao) {
    // Reordena só as linhas desta competição na aba EQUIPES, mantendo as demais onde estão.
    const aplicar = (pacote) => {
      const linhas = (pacote.abas || {})["EQUIPES"] || [];
      const comp = (l) => DRAGON.slug(l["Competição"] || l["Competições"] || "") === c.id;
      const idDe = (l) => c.id + "--" + DRAGON.slug(l.Time || l.Equipe || "");
      const posicoes = [], dela = [];
      linhas.forEach((l, i) => { if (comp(l)) { posicoes.push(i); dela.push(l); } });
      const peso = (l) => { const p = ids.indexOf(idDe(l)); return p < 0 ? ids.length : p; };
      const ordenadas = dela.slice().sort((a, b) => peso(a) - peso(b));
      posicoes.forEach((p, k) => { linhas[p] = ordenadas[k]; });
      return dela.length > 0;
    };
    botao.disabled = true;
    try {
      const publicado = await DRAGON.lerDoc("publicado", true);
      if (!aplicar(publicado)) throw new Error("competição não encontrada na base");
      publicado.publicadoEm = new Date().toISOString();
      await DRAGON.gravarDoc("publicado", publicado);
      try { const rascunho = await DRAGON.lerDoc("rascunho", true); if (aplicar(rascunho) === true) await DRAGON.gravarDoc("rascunho", rascunho); } catch (e) {}
      DRAGON.guarda.gravar(DRAGON.CHAVES.dados, JSON.stringify(publicado));
      dados = DRAGON.normalizar(publicado);
      aviso("Nova ordem dos clubes publicada.");
    } catch (e) {
      aviso(e.message === "Failed to fetch" ? "Sem internet. A nova ordem não foi salva." : "Não foi possível salvar a ordem: " + e.message);
      redesenhar();
    } finally { botao.disabled = false; }
  }

  function numeros(lista) {
    const media = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);
    const idade = media(lista.map((a) => a.idade).filter(Boolean));
    const alt = media(lista.map((a) => a.estaturaCm).filter(Boolean));
    const sub23 = lista.filter((a) => a.idade && a.idade < 23).length; // atletas com até 22 anos
    const item = (v, r) => "<div><b>" + v + "</b><span>" + r + "</span></div>";
    return '<div class="numeros">' + item(lista.length, "Atletas") + item(idade ? idade.toFixed(1).replace(".", ",") : "—", "Idade média") +
      item(alt ? (alt / 100).toFixed(2).replace(".", ",") : "—", "Altura média") + (sub23 ? '<button type="button" class="filtro-sub23" data-sub23 aria-pressed="' + (estado.sub23 ? "true" : "false") + '" title="Mostrar só os atletas sub-23"><b>' + sub23 + "</b><span>Sub-23</span></button>" : item(sub23, "Sub-23")) + "</div>";
  }

  // Título da seção no plural: Goleiros, Laterais, Zagueiros, Volantes, Meias, Extremos, Atacantes…
  const plural_funcao = (f) => /^sem /i.test(f) ? f : /al$/i.test(f) ? f.slice(0, -2) + "ais" : /or$/i.test(f) ? f + "es" : /[aeiou]$/i.test(f) ? f + "s" : f;
  function htmlElenco(equipe, lista, atletaId) {
    const grupos = [];
    for (const a of lista) {
      if (estado.filtro && a.funcao !== estado.filtro) continue;
      if (estado.sub23 && !(a.idade && a.idade < 23)) continue;
      let g = grupos.find((x) => x.nome === a.funcao);
      if (!g) grupos.push((g = { nome: a.funcao, itens: [] }));
      g.itens.push(a);
    }
    if (!grupos.length && lista.length) return '<div class="vazio">Nenhum atleta com esse filtro.</div>';
    return grupos.map((g) => '<h3 class="secao">' + esc(plural_funcao(g.nome)) + "<span>" + g.itens.length + '</span></h3><div class="lista">' + g.itens.map((a) => {
      const marcas = (a.video ? IC_VIDEO : "") + (a.analise || a.forte || a.vulneravel ? IC_TEXTO : "");
      return '<a class="atleta" href="#/adv/e/' + encodeURIComponent(equipe.id) + "/" + encodeURIComponent(a.id) + '"' + (a.id === atletaId ? ' aria-current="true"' : "") + ">" +
        avatar(a, 120) + '<span class="txt"><b>' + esc(a.nome) + "</b><span>" + esc(linhaAtleta(a)) + "</span></span>" +
        (marcas ? '<span class="marcas">' + marcas + "</span>" : "") + SETA + "</a>";
    }).join("") + "</div>").join("");
  }

  function htmlFicha(equipe, lista, a) {
    if (!a) {
      return '<div class="escolha"><div><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><p>' +
        (lista.length ? "Selecione um atleta para ver a ficha." : "O elenco desta equipe ainda não foi cadastrado.") + "</p></div></div>";
    }
    const itens = (t) => t.split(/\n|;/).map((x) => x.replace(/^[\s\-•·]+/, "").trim()).filter(Boolean);
    const bloco = (titulo, texto, classe) => {
      if (!texto) return "";
      const li = itens(texto);
      return '<section class="bloco ' + (classe || "") + '"><h3>' + titulo + "</h3>" + (classe ? '<ul class="topicos">' + li.map((x) => "<li>" + esc(x.charAt(0).toUpperCase() + x.slice(1).replace(/\.$/, "")) + "</li>").join("") + "</ul>" : "<p>" + esc(texto) + "</p>") + "</section>";
    };
    const v = midia(a.video);
    let video = "";
    if (v && v.embed) video = '<section class="bloco"><h3>Vídeo</h3><div class="video"><button data-tocar="' + esc(v.embed) + '">' + (v.capa ? '<img class="capa-video" src="' + esc(v.capa) + '" alt="" referrerpolicy="no-referrer" onerror="advCapaFalhou(this)">' : "") + '<i><svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500z"/></svg></i>Assistir vídeo</button></div></section>';
    else if (v) video = '<section class="bloco"><h3>Vídeo</h3><div class="video-vazio"><a class="botao" target="_blank" rel="noopener" href="' + esc(v.externo) + '">' + IC_VIDEO + "Abrir vídeo</a></div></section>";
    else video = '<section class="bloco"><h3>Vídeo</h3><div class="video-vazio"><span>Nenhum vídeo cadastrado.</span>' + (ehEditor() ? '<button class="botao contorno" data-editar="Video">' + IC_VIDEO + "Adicionar vídeo</button>" : "") + "</div></section>";
    estado.atleta = a; estado.equipe = equipe;
    const ogol = midia(a.ogol);
    const pontos = bloco("Pontos fortes", a.forte, "forte") + bloco("Pontos vulneráveis", a.vulneravel, "fraco");
    const textos = bloco("Características individuais", a.analise) + (pontos ? '<div class="pontos">' + pontos + "</div>" : "");
    const conteudo = video + (textos || '<div class="sem-analise">Análise individual ainda não cadastrada.' + (ehEditor() ? ' <button class="link" data-editar="Análise Individual">Cadastrar agora</button>' : "") + "</div>");
    const IC_DADO = {
      idade: '<circle cx="12" cy="4.500" r="2.500"/><path d="M9.500 21v-5.500H8.500V12a3.500 3.500 0 0 1 7 0v3.500h-1V21M12 15.500V21"/>',
      estatura: '<circle cx="8" cy="5" r="2.300"/><path d="M5.800 21v-5H5v-3a3 3 0 0 1 6 0v3h-.800v5M8 16v5M17 3v18M17 3h3M17 7.500h2M17 12h3M17 16.500h2M17 21h3"/>',
      pe: '<path d="M8 14a4 4 0 0 1 8 0v3.500a4 4 0 0 1-8 0z"/><circle cx="7.600" cy="8.600" r="1"/><circle cx="10.500" cy="6.800" r="1.100"/><circle cx="13.500" cy="6.800" r="1.100"/><circle cx="16.400" cy="8.600" r="1"/>',
      caract: '<circle cx="13.500" cy="4" r="2"/><path d="M13 7.500l-1.500 6 3 2.500V21M11.500 13.500L8.500 15l-1 3M8.500 10l4.500-2.500 4 2.500"/><circle cx="6" cy="20.300" r="1.700"/>',
    };
    const dado = (r, val, ic, extra) => '<div' + (extra ? ' class="' + extra + '"' : "") + '><svg class="dado-icone" viewBox="0 0 24 24" aria-hidden="true">' + IC_DADO[ic] + "</svg><span>" + r + "</span><b>" + esc(val || "—") + "</b></div>";
    const acoes = (ogol ? '<a class="botao contorno mini" target="_blank" rel="noopener" href="' + esc(ogol.externo) + '">' + IC_LINK + "Histórico</a>" : "") +
      (ehEditor() ? '<button class="botao contorno mini editar-atleta" data-editar="Atleta" title="Editar atleta">' + IC_LAPIS + "Editar</button>" : "");
    return '<div class="ficha-topo">' + avatar(a, 400) + '<div class="ficha-id"><h2 class="titulo">' + esc(a.nome) + '</h2><p><span class="etiqueta">' + esc(a.funcao) + "</span><span>" + esc(equipe.nome) + "</span></p>" +
      (acoes ? '<div class="ficha-acoes">' + acoes + "</div>" : "") + "</div></div>" +
      '<div class="tres quatro">' + dado("Idade", a.idade ? a.idade + " anos" : "", "idade") + dado("Estatura", a.estatura, "estatura") + dado("Pé dominante", a.pe, "pe") +
        dado("Característica", lerCaracteristicas(a.caracteristicas).map((x) => rotuloCaracteristica(x, a.funcao)).join(" · "), "caract", "dado-caract") + "</div>" +
      conteudo;
  }

  function telaEquipe(equipeId, atletaId) {
    const equipe = dados.equipes.find((e) => e.id === equipeId);
    if (!equipe) return telaInicio();
    const lista = atletasDa(equipe);
    const a = lista.find((x) => x.id === atletaId) || null;

    if (estado.equipeNaTela === equipeId && $(".equipe")) {
      // mesma equipe: troca só a ficha, preservando a rolagem do elenco
      $(".equipe").classList.toggle("com-atleta", !!a);
      $(".col-ficha").innerHTML = htmlFicha(equipe, lista, a);
      $(".col-ficha").scrollTop = 0;
      tela.querySelectorAll(".atleta").forEach((el) => el.toggleAttribute("aria-current", !!a && el.getAttribute("href").endsWith("/" + encodeURIComponent(a.id))));
      tela.querySelectorAll('.atleta[aria-current]').forEach((el) => el.setAttribute("aria-current", "true"));
      if (a && window.matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
      return;
    }
    estado.equipeNaTela = equipeId; estado.filtro = ""; estado.sub23 = false;
    const rel = midia(equipe.relatorio), pre = midia(equipe.preJogo);
    const acao = (m, rotulo, icone, principal) => !m ? "" : m.embed
      ? '<button class="botao' + (principal ? "" : " contorno") + '" data-abrir="' + esc(m.embed) + '" data-externo="' + esc(m.externo) + '" data-titulo="' + esc(rotulo + " — " + equipe.nome) + '">' + icone + rotulo + "</button>"
      : '<a class="botao' + (principal ? "" : " contorno") + '" target="_blank" rel="noopener" href="' + esc(m.externo) + '">' + icone + rotulo + "</a>";
    const funcoes = [...new Set(lista.map((x) => x.funcao))];
    const filtros = funcoes.length > 1 ? '<label class="filtro-funcao"><span>Função</span><select id="adv-filtro-funcao" aria-label="Filtrar por função"><option value="">Todas as funções</option>' +
      funcoes.map((f) => '<option value="' + esc(f) + '">' + esc(f) + "</option>").join("") + "</select></label>" : "";
    tela.innerHTML = '<div class="equipe' + (a ? " com-atleta" : "") + '"><section class="col-lista">' +
      '<div class="heroi"><span class="escudo">' + arte(equipe.imagem, equipe.nome, 300) + '</span><h1 class="titulo">' + esc(equipe.nome) + "</h1><p>" + esc(equipe.competicao) + "</p>" + (ehEditor() ? '<button type="button" class="botao contorno mini" data-acao="editar-equipe" data-id="' + esc(equipe.id) + '">' + IC_LAPIS + "Editar equipe</button>" : "") + "</div>" +
      (rel || pre || lista.length ? '<div class="acoes">' + acao(rel, "Relatório do adversário", IC_DOC, true) + acao(pre, "Análise do adversário", IC_VIDEO, !rel) + (lista.length ? '<button type="button" class="botao contorno" data-escalacao="' + esc(equipe.id) + '">' + IC_CAMPO + "Provável escalação</button>" : "") + (lista.length && !(HUB().isAthlete && HUB().isAthlete()) ? '<button type="button" class="botao contorno" data-bolas="' + esc(equipe.id) + '">' + IC_CAMPO + "Bolas paradas</button>" : "") + "</div>" : "") +
      (lista.length ? numeros(lista) : "") +
      ((filtros || ehEditor()) ? '<div class="linha-elenco">' + filtros + (ehEditor() ? (lista.length ? '<button type="button" class="botao contorno mini" data-fotos="' + esc(equipe.id) + '">' + IC_ARQUIVO + "Importar fotos</button>" : "") + '<button type="button" class="botao contorno mini incluir-atleta" data-incluir="' + esc(equipe.id) + '">' + IC_MAIS + "Incluir atleta</button>" : "") + "</div>" : "") +
      (lista.length ? '<div id="adv-elenco">' + htmlElenco(equipe, lista, atletaId) + "</div>" : '<div class="vazio so-celular">O elenco desta equipe ainda não foi cadastrado.</div>') +
      '</section><section class="col-ficha">' + htmlFicha(equipe, lista, a) + "</section></div>";
    window.scrollTo(0, 0);
  }

  /* ---------- rotas ---------- */
  function rota() {
    if (!ativo) return; // só desenha com a aba aberta
    const partes = location.hash.replace(/^#\/adv\/?/, "").split("/").map(decodeURIComponent);
    const voltar = $("#adv-voltar");
    fecharCamadas();
    if (partes[0] === "c" && partes[1]) {
      estado.equipeNaTela = ""; telaCompeticao(partes[1]); voltar.hidden = false; voltar.href = "#/adv";
    } else if (partes[0] === "e" && partes[1]) {
      telaEquipe(partes[1], partes[2] || "");
      const eq = dados.equipes.find((e) => e.id === partes[1]);
      const estreito = window.matchMedia("(max-width: 899px)").matches;
      voltar.hidden = false;
      voltar.href = partes[2] && estreito ? "#/adv/e/" + encodeURIComponent(partes[1]) : eq ? "#/adv/c/" + encodeURIComponent(eq.competicaoId) : "#/adv";
    } else {
      estado.equipeNaTela = ""; telaInicio(); voltar.hidden = true;
    }
    if (partes[0] !== "e") window.scrollTo(0, 0);
  }
  function redesenhar() { estado.equipeNaTela = ""; rota(); }

  /* ---------- camadas: mídia e busca ---------- */
  function abrirJanela(embed, externo, titulo) {
    $("#adv-janela-titulo").textContent = titulo; $("#adv-janela-externo").href = externo || embed;
    $("#adv-janela-quadro").src = embed; $("#adv-janela").classList.add("aberta");
  }
  function fecharCamadas() {
    document.querySelectorAll(".camada.aberta").forEach((c) => c.classList.remove("aberta"));
    $("#adv-janela-quadro").src = "about:blank";
  }
  function buscar(termo) {
    const t = chave(termo), caixa = $("#adv-resultados");
    if (t.length < 2) { caixa.innerHTML = '<p class="suave" style="text-align:center;margin-top:32px">Digite ao menos 2 letras.</p>'; return; }
    const equipes = dados.equipes.filter((e) => chave(e.nome).includes(t)).slice(0, 8);
    const atletas = dados.atletas.filter((a) => chave(a.nome).includes(t) || chave(a.funcao) === t).slice(0, 40);
    const linhaE = (e) => '<a class="atleta" href="#/adv/e/' + encodeURIComponent(e.id) + '"><span class="avatar" style="border-radius:8px;background:none">' + arte(e.imagem, e.nome, 120) + '</span><span class="txt"><b>' + esc(e.nome) + "</b><span>" + esc(e.competicao) + "</span></span>" + SETA + "</a>";
    const linhaA = (a) => {
      const e = dados.equipes.find((x) => x.elencoChave === a.equipeChave);
      return e ? '<a class="atleta" href="#/adv/e/' + encodeURIComponent(e.id) + "/" + encodeURIComponent(a.id) + '">' + avatar(a, 120) + '<span class="txt"><b>' + esc(a.nome) + "</b><span>" + esc(a.funcao + " · " + a.equipe) + "</span></span>" + SETA + "</a>" : "";
    };
    caixa.innerHTML = (equipes.length ? '<h3 class="secao">Equipes</h3><div class="lista">' + equipes.map(linhaE).join("") + "</div>" : "") +
      (atletas.length ? '<h3 class="secao">Atletas</h3><div class="lista">' + atletas.map(linhaA).join("") + "</div>" : "") ||
      '<p class="suave" style="text-align:center;margin-top:32px">Nada encontrado para “' + esc(termo) + "”.</p>";
  }

  /* ---------- atualização ---------- */
  let avisoT;
  function aviso(msg) {
    const el = $("#adv-aviso"); el.textContent = msg; el.classList.add("visivel");
    clearTimeout(avisoT); avisoT = setTimeout(() => el.classList.remove("visivel"), 3200);
  }
  let ultimaChecagem = 0;
  async function atualizar(manual) {
    const botao = $("#adv-atualizar");
    if (!DRAGON.conectado()) { if (manual) aviso("Base online ainda não conectada. Mostrando os dados deste aparelho."); return; }
    botao.classList.add("girando");
    const semDados = !dados.competicoes.length;
    if (semDados) { estado.carregando = true; redesenhar(); }
    try {
      const antes = dados.publicadoEm;
      const novo = DRAGON.normalizar(await DRAGON.buscarPublicado());
      ultimaChecagem = Date.now();
      if (novo.publicadoEm !== antes) { dados = novo; redesenhar(); aviso("Dados atualizados."); }
      else if (manual) aviso("Você já está com a versão mais recente.");
    } catch (e) {
      if (manual) aviso(navigator.onLine === false ? "Sem internet. Mostrando os dados salvos." : "Não foi possível atualizar agora.");
      if (e.codigo === "PERMISSION_DENIED") aviso("Seu acesso não está liberado. Fale com a análise de desempenho.");
      else if (semDados) aviso(navigator.onLine === false ? "Sem internet. Conecte-se para baixar os dados." : "Não foi possível baixar os dados. Toque em atualizar para tentar de novo.");
    } finally { botao.classList.remove("girando"); if (estado.carregando) { estado.carregando = false; redesenhar(); } }
  }

  /* ---------- fotos importadas (guardadas na base, um documento por elenco) ---------- */
  const fotosPorElenco = {};
  // Uma imagem pode ter versão para o tema claro, guardada com a mesma chave seguida de "-claro".
  const temaClaro = () => { const t = document.documentElement.getAttribute("data-theme"); return t ? t === "light" : !window.matchMedia("(prefers-color-scheme: dark)").matches; };
  const fotoDoTema = (fotos, k) => (temaClaro() && fotos[k + "-claro"]) || fotos[k];
  const repintarTema = () => {
    document.querySelectorAll(".adv img[data-foto]:not([hidden])").forEach((img) => {
      const p = fotosPorElenco[img.dataset.doc]; if (p) p.then((fotos) => { if (fotos[img.dataset.foto + "-claro"]) img.src = fotoDoTema(fotos, img.dataset.foto); });
    });
  };
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", repintarTema);
  window.addEventListener("dragon-tema", repintarTema); // botão de tema do HUB
  function pintarFotos() {
    const pendentes = [...document.querySelectorAll("img[data-foto][hidden]")];
    for (const doc of new Set(pendentes.map((i) => i.dataset.doc))) {
      if (!doc) continue;
      if (!fotosPorElenco[doc]) fotosPorElenco[doc] = DRAGON.lerDoc(doc, true).then((d) => (d && d.fotos) || {}).catch(() => { delete fotosPorElenco[doc]; return {}; });
      fotosPorElenco[doc].then((fotos) => {
        document.querySelectorAll("img[data-foto][hidden]").forEach((img) => {
          if (img.dataset.doc !== doc || !fotos[img.dataset.foto]) return;
          img.src = fotoDoTema(fotos, img.dataset.foto); img.hidden = false;
          const prox = img.nextElementSibling; if (prox && prox.classList.contains("sigla")) prox.remove();
        });
      });
    }
  }
  let fotosT; const observarFotos = new MutationObserver(() => { clearTimeout(fotosT); fotosT = setTimeout(pintarFotos, 60); });
  observarFotos.observe(tela, { childList: true, subtree: true }); observarFotos.observe($("#adv-resultados"), { childList: true, subtree: true });

  /* ---------- características do atleta (perfil por função; guardadas como "Grupo: Característica; …") ---------- */
  const CARACTERISTICAS = [
    ["Goleiro", ["Reativo", "Intermediário", "Arrojado", "Pró ativo", "Líbero", "Construtor"]],
    ["Zagueiro", ["De área", "Duelador", "Cobertura", "Controlador", "Construtor"]],
    ["Lateral", ["Defensivo", "Ofensivo", "Construtor", "Físico", "Completo"]],
    ["Volante/Médio", ["Posicional", "Marcador", "Box to box", "Mobilidade", "Dinâmico", "Organizador"]],
    ["Meia", ["Articulador", "Armador", "Clássico", "Meia atacante"]],
    ["Extremo", ["Associativo", "Driblador", "Força", "Finalizador", "Profundidade"]],
    ["Atacante", ["Finalizador", "Referência", "Profundidade", "Mobilidade", "Pressionante", "Completo"]],
  ];
  const grupoDaFuncao = (f) => (/^(volante|meio)/i.test(f || "") ? "Volante/Médio" : f || "");
  const lerCaracteristicas = (v) => String(v || "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(":"); return i < 0 ? ["", x] : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
  // Na ficha: só o nome quando é da função do atleta; com o grupo entre parênteses quando é de outra função.
  const rotuloCaracteristica = ([g, c], funcao) => (g && g !== grupoDaFuncao(funcao) ? c + " (" + g + ")" : c);
  function campoCaracteristicasHtml(id, nome, valor, funcao) {
    const marcadas = new Set(lerCaracteristicas(valor).map(([g, c]) => g + ": " + c));
    const meu = grupoDaFuncao(funcao), grupos = CARACTERISTICAS.filter((g) => g[0] === meu).concat(CARACTERISTICAS.filter((g) => g[0] !== meu));
    return '<details class="caract"><summary><span class="caract-resumo"></span></summary><div class="caract-lista">' +
      grupos.map(([g, itens]) => '<fieldset><legend>' + esc(g) + "</legend>" + itens.map((c) => {
        const v = g + ": " + c;
        return '<label class="caract-item"><input type="checkbox" value="' + esc(v) + '"' + (marcadas.has(v) ? " checked" : "") + "><span>" + esc(c) + "</span></label>";
      }).join("") + "</fieldset>").join("") +
      '</div></details><input type="hidden" id="' + id + '" data-campo="' + esc(nome) + '" value="' + esc(valor) + '">';
  }
  function ligarCaracteristicas(caixa) {
    const det = caixa.querySelector(".caract"); if (!det) return;
    const oculto = caixa.querySelector('[data-campo="Características"]'), resumo = det.querySelector(".caract-resumo");
    const atualizar = () => {
      const sel = [...det.querySelectorAll("input:checked")].map((i) => i.value);
      oculto.value = sel.join("; ");
      const funcao = (caixa.querySelector('[data-campo="Função"]') || {}).value || "";
      resumo.textContent = sel.length ? lerCaracteristicas(oculto.value).map((x) => rotuloCaracteristica(x, funcao)).join(", ") : "Selecionar…";
      resumo.classList.toggle("sem-selecao", !sel.length);
    };
    det.addEventListener("change", atualizar);
    const f = caixa.querySelector('[data-campo="Função"]'); if (f) f.addEventListener("change", atualizar);
    atualizar();
  }
  /* ---------- edição do atleta (só administradores) ---------- */
  const CAMPOS_EDICAO = [
    ["Atleta", "Nome", "texto"], ["Função", "Função", "funcao"], ["Pé dominante", "Pé dominante", "pe"], ["Nascimento", "Nascimento (dd/mm/aaaa)", "texto"],
    ["Estatura", "Estatura (cm)", "texto"], ["Características", "Características (uma ou mais)", "caract"], ["Imagem", "Foto do atleta", "foto", "larga"],
    ["Video", "Vídeo (link do YouTube ou do Google Drive)", "texto", "larga"], ["Histórico (site oGol)", "Histórico no oGol (link)", "texto", "larga"],
    ["Análise Individual", "Características individuais", "area", "larga"], ["Ponto forte", "Pontos fortes (um por linha)", "area"], ["Ponto vulnerável", "Pontos vulneráveis (um por linha)", "area"],
  ];
  const acharLinha = (pacote, a) => ((pacote.abas || {})["ADVERSÁRIOS"] || []).find((l) => chave(l["Adversário"]) === a.equipeChave && chave(l.Atleta) === chave(a.nome));
  function abrirEditor(foco) {
    const a = estado.atleta, equipe = estado.equipe;
    if (!a || !ehEditor()) return;
    const atual = a.novo ? { "Adversário": a.equipe } : acharLinha(DRAGON.pacoteLocal(), a) || {};
    let caixa = $("#adv-editor");
    if (!caixa) { caixa = document.createElement("dialog"); caixa.id = "adv-editor"; caixa.className = "editor"; $("#adv-camadas").appendChild(caixa); }
    const opcoes = (lista, v) => (v && !lista.some((x) => chave(x) === chave(v)) ? [v] : []).concat(lista).map((x) => "<option" + (chave(x) === chave(v) ? " selected" : "") + ">" + esc(x) + "</option>").join("");
    const campo = ([nome, rotulo, tipo, classe], k) => {
      const v = atual[nome] || "", id = "adv-ed" + k;
      let entrada;
      if (tipo === "area") entrada = '<textarea id="' + id + '" data-campo="' + esc(nome) + '" rows="4">' + esc(v) + "</textarea>";
      else if (tipo === "funcao") entrada = '<select id="' + id + '" data-campo="' + esc(nome) + '"><option value="">—</option>' + opcoes(DRAGON.FUNCOES, v === "Sem função" ? "" : v) + "</select>";
      else if (tipo === "pe") entrada = '<select id="' + id + '" data-campo="' + esc(nome) + '"><option value="">—</option>' + opcoes(["Destro", "Canhoto", "Ambidestro"], v) + "</select>";
      else if (tipo === "caract") entrada = campoCaracteristicasHtml(id, nome, v, atual["Função"] || a.funcao);
      else if (tipo === "foto") entrada = campoImagemHtml({ id, nome, valor: v, doc: "fotos-" + DRAGON.slug(a.equipe), prefixo: "foto:", sigla: iniciais(a.nome || "?"), quadrada: atual["Imagem quadrada"] || "" });
      else entrada = '<input type="text" id="' + id + '" data-campo="' + esc(nome) + '" value="' + esc(v) + '" autocomplete="off">';
      return '<div class="' + (classe || "") + '"><label for="' + id + '">' + esc(rotulo) + "</label>" + entrada + "</div>";
    };
    caixa.innerHTML = '<form method="dialog" id="adv-form-editor"><h2 class="titulo">' + (a.novo ? "Incluir atleta" : "Editar atleta") + '</h2><p class="suave">' + esc(equipe.nome + " · " + equipe.competicao) + '</p><div class="editor-grade">' + CAMPOS_EDICAO.map(campo).join("") +
      '</div><p class="entrada-erro" id="adv-editor-erro" role="alert"></p><div class="editor-rodape">' + (a.novo ? "" : '<button type="button" class="botao contorno perigo" id="adv-editor-excluir">Excluir atleta</button>') + '<button type="button" class="botao contorno" id="adv-editor-cancelar">Cancelar</button><button type="submit" class="botao" id="adv-editor-salvar">Salvar e publicar</button></div></form>';
    $("#adv-editor-cancelar").onclick = () => caixa.close();
    ligarFoto(caixa, () => (caixa.querySelector('[data-campo="Atleta"]').value + " " + equipe.nome + " jogador"));
    ligarCaracteristicas(caixa);
    if ($("#adv-editor-excluir")) $("#adv-editor-excluir").onclick = () => excluirAtleta(a, equipe);
    $("#adv-form-editor").onsubmit = (ev) => { ev.preventDefault(); salvarEdicao(a, equipe); };
    caixa.showModal();
    pintarFotos();
    const alvo = foco && caixa.querySelector('[data-campo="' + foco + '"]');
    if (alvo) { alvo.focus(); alvo.scrollIntoView({ block: "center" }); }
  }
  /* ---------- foto do atleta no editor: link, colar, arquivo ---------- */
  const fotoEditor = { dados: "", removida: false, fonte: null, z: 1, x: 0, y: 0, modo: "foto", lado: "r", g: {} }; // lado: recorte na tela ("r" redondo, "q" quadrado); g: o recorte guardado de cada lado
  const FUNDOS = [["#262626", "Escuro"], ["#ffffff", "Branco"], ["#e6e6e6", "Cinza claro"], ["#9a9a9a", "Cinza"], ["#c8281a", "Vermelho"]];
  const fundoGuardado = () => { try { const c = localStorage.getItem("dragon-adv-fundo") || ""; return /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : "#262626"; } catch (e) { return "#262626"; } };
  const fundosHtml = (atual) => '<div class="foto-fundos" data-fundos><span>Fundo</span>' + FUNDOS.map(([c, n]) => '<button type="button" data-fundo="' + c + '" title="' + n + '" aria-label="Fundo ' + n.toLowerCase() + '" style="background:' + c + '"' + (c === atual ? ' class="ativa"' : "") + "></button>").join("") + '<label title="Outra cor">Outra<input type="color" value="' + atual + '" data-fundo-cor aria-label="Outra cor de fundo"></label></div>';
  function ligarFundos(caixa, mudar) {
    const d = caixa.querySelector("[data-fundos]"); if (!d) return;
    const aplicar = (c) => { d.querySelectorAll("[data-fundo]").forEach((b) => b.classList.toggle("ativa", b.dataset.fundo === c)); d.querySelector("[data-fundo-cor]").value = c; try { localStorage.setItem("dragon-adv-fundo", c); } catch (e) {} mudar(c); };
    d.addEventListener("click", (ev) => { const b = ev.target.closest("[data-fundo]"); if (b) aplicar(b.dataset.fundo); });
    d.querySelector("[data-fundo-cor]").addEventListener("input", (ev) => aplicar(ev.target.value.toLowerCase()));
  }
  const guardarLado = () => { fotoEditor.g[fotoEditor.lado] = { fonte: fotoEditor.fonte, z: fotoEditor.z, x: fotoEditor.x, y: fotoEditor.y, dados: fotoEditor.dados }; };
  function trocarLado(l) { guardarLado(); fotoEditor.lado = l; Object.assign(fotoEditor, fotoEditor.g[l] || { fonte: null, z: 1, x: 0, y: 0, dados: "" }); }
  // Campo de imagem do editor: link, colar, arquivo, Google, corte. prefixo "foto:" (atleta) ou "escudo:" (equipe/competição).
  function campoImagemHtml({ id, nome, valor, doc, prefixo, sigla, quadrada }) {
    const guardada = valor && valor.startsWith(prefixo) ? valor : "";
    const previa = guardada ? '<img alt="" hidden data-foto="' + esc(guardada.slice(prefixo.length)) + '" data-doc="' + esc(doc) + '">' : (imagem(valor, 200) ? '<img alt="" src="' + esc(imagem(valor, 200)) + '">' : "");
    return '<div class="foto-editor' + (prefixo === "escudo:" ? " escudo" : "") + '"><div class="foto-previa" id="adv-foto-previa">' + previa + "<span>" + esc(sigla) + "</span></div>" +
      '<div class="foto-campos"><input type="text" id="' + id + '" data-campo="' + esc(nome) + '" data-imagem="1" data-prefixo="' + prefixo + '" data-doc="' + esc(doc) + '" data-original="' + esc(valor || "") + '" data-guardada="' + esc(guardada) + '" data-quadrada="' + esc(quadrada || "") + '" value="' + esc(guardada ? "" : valor || "") + '" placeholder="' + (guardada ? "Imagem guardada. Cole um link ou uma imagem para trocar" : "Cole o link ou a imagem aqui") + '" autocomplete="off">' +
      '<div class="foto-botoes"><a class="botao contorno mini" target="_blank" rel="noopener" href="https://www.google.com/imghp">' + IC_BUSCA_G + "Buscar no Google</a>" +
      '<button type="button" class="botao contorno mini" id="adv-foto-colar">' + IC_COLAR + "Colar imagem</button>" +
      '<button type="button" class="botao contorno mini" id="adv-foto-arquivo-botao">' + IC_ARQUIVO + 'Arquivo</button><input type="file" accept="image/*" id="adv-foto-arquivo" hidden>' +
      '<button type="button" class="botao contorno mini" id="adv-foto-ajustar">' + IC_CORTE + "Ajustar corte</button>" +
      '<button type="button" class="botao contorno mini" id="adv-foto-remover">Remover</button></div><small id="adv-foto-aviso"></small>' +
      '<div class="foto-corte" id="adv-foto-corte" hidden>' + (prefixo === "foto:" ? '<div class="foto-corte-abas"><button type="button" data-lado="r" class="ativa"><b>Redondo</b><small>lista e ficha</small></button><button type="button" data-lado="q"><b>Quadrado</b><small>escalação</small></button></div>' : "") + '<canvas id="adv-foto-corte-tela" width="480" height="480" aria-label="Arraste para posicionar a imagem"></canvas>' +
      (prefixo === "foto:" ? fundosHtml(fundoGuardado()) + '<button type="button" class="botao contorno mini foto-semfundo" data-semfundo>Remover fundo da foto</button>' : "") + '<div class="foto-corte-controles"><span>Zoom</span><input type="range" id="adv-foto-zoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom da imagem"><button type="button" class="botao mini" id="adv-foto-corte-ok">Concluir corte</button></div></div></div></div>';
  }
  // Posição inicial: foto de atleta cobre o quadro (rosto no topo); escudo cabe inteiro no quadro.
  function posicaoInicial(centralizar) {
    const w = fotoEditor.fonte.naturalWidth, h = fotoEditor.fonte.naturalHeight;
    fotoEditor.z = fotoEditor.modo === "escudo" ? Math.min(w, h) / Math.max(w, h) : 1;
    const k = fotoEditor.z / Math.min(w, h), dw = w * k, dh = h * k; // tamanho relativo ao quadro (1 = lado)
    fotoEditor.x = (1 - dw) / 2;
    fotoEditor.y = fotoEditor.modo === "escudo" || centralizar || w >= h ? (1 - dh) / 2 : 0;
  }
  // Carrega a imagem (arquivo colado ou link). Link só serve para recorte se o site permitir cópia.
  async function carregarImagem(fonte) {
    const img = new Image();
    if (typeof fonte === "string" && !/^data:/.test(fonte)) img.crossOrigin = "anonymous";
    img.src = typeof fonte === "string" ? fonte : URL.createObjectURL(fonte);
    await img.decode();
    return img;
  }
  // Desenha o recorte quadrado atual: z = zoom (1 = imagem cobrindo o quadro), x/y = deslocamento em fração do quadro.
  function desenharCorte(canvas) {
    const img = fotoEditor.fonte, lado = canvas.width, ctx = canvas.getContext("2d");
    const w = img.naturalWidth, h = img.naturalHeight, esc0 = lado / Math.min(w, h), k = esc0 * fotoEditor.z;
    const dw = w * k, dh = h * k;
    const prender = (p, d) => (d <= lado ? (lado - d) / 2 / lado : Math.min(0, Math.max((lado - d) / lado, p)));
    fotoEditor.x = prender(fotoEditor.x, dw); fotoEditor.y = prender(fotoEditor.y, dh);
    if (fotoEditor.modo === "escudo" || fotoEditor.lado === "q") ctx.clearRect(0, 0, lado, lado); // escudo e recorte quadrado: fundo transparente
    else { ctx.fillStyle = fotoEditor.fundo || "#262626"; ctx.fillRect(0, 0, lado, lado); }
    ctx.drawImage(img, fotoEditor.x * lado, fotoEditor.y * lado, dw, dh);
  }
  function fotoFinal() {
    const escudo = fotoEditor.modo === "escudo", quad = !escudo && fotoEditor.lado === "q", c = document.createElement("canvas"); c.width = c.height = escudo ? 320 : quad ? 400 : 480;
    desenharCorte(c);
    if (!escudo && !quad) return c.toDataURL("image/jpeg", 0.86); // falha se o site da imagem não permitir cópia
    const webp = c.toDataURL("image/webp", 0.9);
    return /^data:image\/webp/.test(webp) ? webp : c.toDataURL("image/png");
  }
  async function prepararFoto(fonte) { // usada ao salvar um link sem passar pelo recorte
    fotoEditor.fonte = await carregarImagem(fonte); posicaoInicial(false);
    return fotoFinal();
  }
  function ligarFoto(caixa, buscar) {
    const campo = caixa.querySelector("[data-imagem]"); if (!campo) return;
    Object.assign(fotoEditor, { dados: "", removida: false, fonte: null, z: 1, x: 0, y: 0, lado: "r", g: {}, fundo: fundoGuardado(), modo: campo.dataset.prefixo === "escudo:" ? "escudo" : "foto" });
    const previa = $("#adv-foto-previa"), aviso = $("#adv-foto-aviso"), corte = $("#adv-foto-corte"), tela2 = $("#adv-foto-corte-tela"), zoom = $("#adv-foto-zoom");
    const mostrar = (src, msg) => { previa.querySelectorAll("img").forEach((i) => i.remove()); if (src) previa.insertAdjacentHTML("afterbegin", '<img alt="" src="' + esc(src) + '">'); aviso.textContent = msg || ""; };
    const atualizar = () => { desenharCorte(tela2); try { fotoEditor.dados = fotoFinal(); if (fotoEditor.lado === "q") aviso.textContent = "Recorte quadrado (escalação): arraste a imagem e use o zoom."; else mostrar(fotoEditor.dados, "Arraste a imagem e use o zoom para acertar o corte."); } catch (e) { fotoEditor.dados = ""; aviso.textContent = "O site dessa imagem não permite recortar. Copie a imagem e use Colar imagem."; } };
    const marcarLado = () => { corte.querySelectorAll("[data-lado]").forEach((b) => b.classList.toggle("ativa", b.dataset.lado === fotoEditor.lado)); tela2.classList.toggle("redondo", fotoEditor.modo === "foto" && fotoEditor.lado === "r"); tela2.classList.toggle("quadrado", fotoEditor.lado === "q"); const fd = corte.querySelector("[data-fundos]"); if (fd) fd.hidden = fotoEditor.lado === "q"; };
    ligarFundos(corte, (c) => { fotoEditor.fundo = c; if (fotoEditor.fonte && fotoEditor.lado === "r") atualizar(); });
    const abrirCorte = () => { marcarLado(); zoom.value = fotoEditor.z; corte.hidden = false; atualizar(); };
    // soEste: a imagem vale só para o recorte na tela (ao reajustar uma foto já guardada); sem ele, a imagem nova entra nos dois recortes
    const usarImagem = async (fonte, centralizar, soEste) => {
      aviso.textContent = "Preparando a imagem…";
      try {
        fotoEditor.fonte = await carregarImagem(fonte); fotoEditor.removida = false;
        posicaoInicial(centralizar);
        if (fotoEditor.modo === "foto" && !soEste) { // imagem nova: prepara os dois recortes, cada um com sua posição e zoom
          const img = fotoEditor.fonte, de = fotoEditor.lado;
          ["r", "q"].forEach((l) => { fotoEditor.lado = l; fotoEditor.fonte = img; posicaoInicial(centralizar); try { fotoEditor.dados = fotoFinal(); } catch (e) { fotoEditor.dados = ""; } guardarLado(); });
          fotoEditor.lado = de; Object.assign(fotoEditor, fotoEditor.g[de]);
        }
        zoom.min = fotoEditor.modo === "foto" ? "0.5" : Math.min(1, fotoEditor.z).toFixed(2);
        if (typeof fonte !== "string" || /^data:/.test(fonte)) campo.value = "";
        abrirCorte();
        if (soEste) fotoEditor.dados = "";
      } catch (e) { aviso.textContent = typeof fonte === "string" ? "Não foi possível abrir esse link para recorte. Copie a imagem e use Colar imagem." : "Não foi possível ler essa imagem."; }
    };
    campo.addEventListener("paste", (ev) => {
      const item = [...(ev.clipboardData ? ev.clipboardData.items : [])].find((i) => /^image\//.test(i.type));
      if (item) { ev.preventDefault(); usarImagem(item.getAsFile()); }
    });
    campo.addEventListener("input", () => {
      fotoEditor.dados = ""; fotoEditor.fonte = null; fotoEditor.g = {}; corte.hidden = true;
      const u = campo.value.trim(); if (/^https?:\/\//.test(u)) mostrar(imagem(u, 200), "Link da imagem. Toque em Ajustar corte para enquadrar (se o site permitir).");
    });
    $("#adv-foto-colar").onclick = async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.read) {
          for (const item of await navigator.clipboard.read()) {
            const tipo = item.types.find((t) => /^image\//.test(t));
            if (tipo) return usarImagem(await item.getType(tipo));
          }
        }
        const texto = navigator.clipboard && navigator.clipboard.readText ? (await navigator.clipboard.readText()).trim() : "";
        if (/^https?:\/\//.test(texto)) { campo.value = texto; campo.dispatchEvent(new Event("input")); return; }
        aviso.textContent = "Nada para colar. Copie uma imagem (ou o link dela) e tente de novo.";
      } catch (e) { aviso.textContent = "O aparelho não liberou a área de transferência. Toque no campo acima e use Colar."; }
    };
    const google = caixa.querySelector(".foto-botoes a");
    if (google && buscar) google.addEventListener("click", () => { google.href = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(buscar().trim()); });
    $("#adv-foto-arquivo-botao").onclick = () => $("#adv-foto-arquivo").click();
    $("#adv-foto-arquivo").onchange = (ev) => { const f = ev.target.files && ev.target.files[0]; if (f) usarImagem(f); };
    $("#adv-foto-remover").onclick = () => { Object.assign(fotoEditor, { dados: "", removida: true, fonte: null, g: {} }); corte.hidden = true; campo.value = ""; campo.dataset.guardada = ""; mostrar("", "A foto será removida ao salvar."); };
    // Ajustar corte: usa a imagem nova, o link digitado ou a foto já guardada.
    $("#adv-foto-ajustar").onclick = async () => {
      if (fotoEditor.fonte) return abrirCorte();
      const u = campo.value.trim(), atual = previa.querySelector("img");
      if (fotoEditor.lado === "q" && /^fotoq:/.test(campo.dataset.quadrada || "")) { // reajusta a foto quadrada já guardada
        const f = await docDeFotos(campo.dataset.doc.replace(/^fotos-/, "fotosq-")), src = f[campo.dataset.quadrada.slice(6)];
        if (src) return usarImagem(src, true, true);
      }
      const so = fotoEditor.modo === "foto";
      if (/^https?:\/\//.test(u)) return usarImagem(u, true);
      if (atual && atual.src && !atual.hidden) return usarImagem(atual.src, true, so);
      if (so) { marcarLado(); corte.hidden = false; tela2.getContext("2d").clearRect(0, 0, tela2.width, tela2.height); }
      aviso.textContent = "Escolha uma imagem primeiro.";
    };
    corte.querySelectorAll("[data-lado]").forEach((b) => { b.onclick = () => {
      if (b.dataset.lado === fotoEditor.lado) return;
      trocarLado(b.dataset.lado); marcarLado();
      if (fotoEditor.fonte) { zoom.value = fotoEditor.z; desenharCorte(tela2); } else $("#adv-foto-ajustar").onclick();
    }; });
    const semFundo = corte.querySelector("[data-semfundo]");
    if (semFundo) semFundo.onclick = async () => {
      const de = fotoEditor.fonte; if (!de) return;
      aviso.textContent = "Removendo o fundo…";
      const nova = await removerFundo(de);
      if (nova === de) { aviso.textContent = "Esta foto já é transparente ou o fundo não é liso (branco ou de uma cor só)."; return; }
      guardarLado(); const at = fotoEditor.lado; // vale para os recortes que usam esta mesma imagem
      ["r", "q"].forEach((l) => { const g = fotoEditor.g[l]; if (!g || g.fonte !== de) return; fotoEditor.lado = l; Object.assign(fotoEditor, g); fotoEditor.fonte = nova; try { fotoEditor.dados = fotoFinal(); } catch (e) { fotoEditor.dados = ""; } guardarLado(); });
      fotoEditor.lado = at; Object.assign(fotoEditor, fotoEditor.g[at]); atualizar();
      aviso.textContent = "Fundo removido" + (at === "r" ? ". Escolha a cor do fundo do recorte redondo." : " nos dois recortes.");
    };
    $("#adv-foto-corte-ok").onclick = () => { corte.hidden = true; if (fotoEditor.dados) aviso.textContent = "Corte pronto. Toque em Salvar e publicar."; };
    zoom.oninput = () => {
      // mantém o centro do quadro no mesmo ponto da imagem ao mudar o zoom
      const z0 = fotoEditor.z, z1 = parseFloat(zoom.value), f = z1 / z0;
      fotoEditor.x = 0.5 - (0.5 - fotoEditor.x) * f; fotoEditor.y = 0.5 - (0.5 - fotoEditor.y) * f; fotoEditor.z = z1;
      atualizar();
    };
    let arrasto = null;
    tela2.onpointerdown = (ev) => { if (!fotoEditor.fonte) return; ev.preventDefault(); tela2.setPointerCapture(ev.pointerId); arrasto = { id: ev.pointerId, px: ev.clientX, py: ev.clientY }; };
    tela2.onpointermove = (ev) => {
      if (!arrasto || ev.pointerId !== arrasto.id) return;
      const lado = tela2.getBoundingClientRect().width;
      fotoEditor.x += (ev.clientX - arrasto.px) / lado; fotoEditor.y += (ev.clientY - arrasto.py) / lado;
      arrasto.px = ev.clientX; arrasto.py = ev.clientY;
      desenharCorte(tela2);
    };
    tela2.onpointerup = tela2.onpointercancel = () => { if (arrasto) { arrasto = null; atualizar(); } };
    tela2.onwheel = (ev) => { if (!fotoEditor.fonte) return; ev.preventDefault(); zoom.value = Math.min(4, Math.max(parseFloat(zoom.min), fotoEditor.z * (ev.deltaY < 0 ? 1.08 : 1 / 1.08))); zoom.oninput(); };
  }
  // Grava a imagem no documento indicado pelo campo (fotos-<elenco> ou fotos-escudos) e devolve "foto:chave"/"escudo:chave".
  async function guardarImagem(campo, base, dadosImg, antiga) {
    const doc = campo.dataset.doc, prefixo = campo.dataset.prefixo;
    let pacote; try { pacote = await DRAGON.lerDoc(doc, true); } catch (e) { pacote = {}; }
    pacote.fotos = pacote.fotos || {};
    if (antiga && antiga.startsWith(prefixo)) delete pacote.fotos[antiga.slice(prefixo.length)];
    const chaveImg = DRAGON.slug(base || "imagem") + "-" + Date.now().toString(36);
    pacote.fotos[chaveImg] = dadosImg;
    await DRAGON.gravarDoc(doc, pacote);
    delete fotosPorElenco[doc];
    return prefixo + chaveImg;
  }
  // Valor final do campo de imagem ao salvar: imagem nova guardada na base, link digitado, a guardada de antes ou vazio.
  async function resolverImagem(campo, valor, base) {
    if (!campo) return valor;
    const guardada = campo.dataset.guardada || "";
    let dadosImg = fotoEditor.dados;
    if (!dadosImg && /^https?:\/\//.test(valor) && !DRAGON.driveId(valor) && valor !== campo.dataset.original) { try { dadosImg = await prepararFoto(valor); } catch (e) {} } // copia o link para a base quando o site deixa
    if (dadosImg) return guardarImagem(campo, base, dadosImg, guardada || campo.dataset.original);
    if (!valor && guardada && !fotoEditor.removida) return guardada;
    return valor;
  }
  // Exclui o atleta do elenco (app publicado e rascunho do painel) e apaga a foto guardada dele.
  async function excluirAtleta(a, equipe) {
    if (!(await DRAGON.confirmar("Excluir " + a.nome + " do elenco do " + equipe.nome + "? A ficha, a análise e a foto dele serão apagadas.", "Excluir"))) return;
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-excluir");
    botao.disabled = true; botao.textContent = "Excluindo…"; erro.textContent = "";
    const tirar = (pacote) => { const lista = (pacote.abas || {})["ADVERSÁRIOS"] || []; const l = acharLinha(pacote, a); if (!l) return null; lista.splice(lista.indexOf(l), 1); return l; };
    try {
      const publicado = await DRAGON.lerDoc("publicado", true);
      const linha = tirar(publicado);
      if (!linha) throw new Error("Este atleta não está mais na base. Atualize o app.");
      publicado.publicadoEm = new Date().toISOString();
      await DRAGON.gravarDoc("publicado", publicado);
      try { const rascunho = await DRAGON.lerDoc("rascunho", true); if (tirar(rascunho)) await DRAGON.gravarDoc("rascunho", rascunho); } catch (e) {}
      if (/^foto:/.test(linha.Imagem || "")) {
        try { const doc = "fotos-" + DRAGON.slug(a.equipe), f = await DRAGON.lerDoc(doc, true); if (f.fotos) { delete f.fotos[linha.Imagem.slice(5)]; await DRAGON.gravarDoc(doc, f); delete fotosPorElenco[doc]; } } catch (e) {}
      }
      DRAGON.guarda.gravar(DRAGON.CHAVES.dados, JSON.stringify(publicado));
      dados = DRAGON.normalizar(publicado);
      $("#adv-editor").close();
      estado.equipeNaTela = "";
      const destino = "#/adv/e/" + encodeURIComponent(equipe.id);
      if (location.hash === destino) rota(); else location.hash = destino;
      aviso(a.nome + " foi excluído do elenco.");
    } catch (e) {
      erro.textContent = e.message === "Failed to fetch" ? "Sem internet. Nada foi excluído." : "Não foi possível excluir: " + e.message;
      botao.disabled = false; botao.textContent = "Excluir atleta";
    }
  }
  async function salvarEdicao(a, equipe) {
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-salvar"), novos = {};
    document.querySelectorAll("#adv-form-editor [data-campo]").forEach((el) => { novos[el.dataset.campo] = el.value.trim(); });
    if (!novos.Atleta) { erro.textContent = "Informe o nome."; return; }
    if (novos.Nascimento && !DRAGON.idadeDe(novos.Nascimento)) { erro.textContent = "Nascimento deve estar no formato dd/mm/aaaa."; return; }
    if (novos.Video && !midia(novos.Video)) { erro.textContent = "O link do vídeo não parece válido. Use um link do YouTube ou do Google Drive."; return; }
    if (novos.Nascimento) novos.Idade = DRAGON.idadeDe(novos.Nascimento) + " Anos";
    novos.Ordem = String(DRAGON.ordemDa(novos["Função"]));
    if (a.novo) { a.nome = novos.Atleta; novos["Adversário"] = a.equipe; }
    const aplicar = (pacote) => {
      if (a.novo) {
        const lista = ((pacote.abas = pacote.abas || {})["ADVERSÁRIOS"] = pacote.abas["ADVERSÁRIOS"] || []);
        if (acharLinha(pacote, a)) return "existe";
        const linha = Object.fromEntries(Object.keys(lista[0] || {}).map((k) => [k, ""]));
        lista.push(Object.assign(linha, novos)); return true;
      }
      const l = acharLinha(pacote, a); if (!l) return false; Object.assign(l, novos); return true;
    };
    if (a.novo && acharLinha(DRAGON.pacoteLocal(), a)) { erro.textContent = "Já existe um atleta com esse nome neste elenco."; return; }
    erro.textContent = ""; botao.disabled = true; botao.textContent = "Salvando…";
    try {
      const campoImg = document.querySelector("#adv-form-editor [data-imagem]"), antigaQ = (campoImg && campoImg.dataset.quadrada) || "", docQ = "fotosq-" + DRAGON.slug(a.equipe);
      trocarLado("r");
      novos.Imagem = await resolverImagem(campoImg, novos.Imagem, novos.Atleta);
      const dq = fotoEditor.g.q && fotoEditor.g.q.dados;
      if (dq) novos["Imagem quadrada"] = await guardarImagem({ dataset: { doc: docQ, prefixo: "fotoq:" } }, novos.Atleta, dq, antigaQ);
      else if (fotoEditor.removida && /^fotoq:/.test(antigaQ)) {
        try { const f = await DRAGON.lerDoc(docQ, true); if (f.fotos) { delete f.fotos[antigaQ.slice(6)]; await DRAGON.gravarDoc(docQ, f); delete fotosPorElenco[docQ]; } } catch (e) {}
        novos["Imagem quadrada"] = "";
      }
      const publicado = await DRAGON.lerDoc("publicado", true); // parte sempre da versão mais recente
      const ok = aplicar(publicado);
      if (ok === "existe") throw new Error("já existe um atleta com esse nome neste elenco.");
      if (!ok) throw new Error("Este atleta não está mais na base. Atualize o app e tente de novo.");
      publicado.publicadoEm = new Date().toISOString();
      await DRAGON.gravarDoc("publicado", publicado);
      try { const rascunho = await DRAGON.lerDoc("rascunho", true); if (aplicar(rascunho)) await DRAGON.gravarDoc("rascunho", rascunho); } catch (e) {} // mantém o painel em dia
      DRAGON.guarda.gravar(DRAGON.CHAVES.dados, JSON.stringify(publicado));
      dados = DRAGON.normalizar(publicado);
      $("#adv-editor").close();
      const novoId = DRAGON.slug(a.equipe) + "--" + DRAGON.slug(novos.Atleta);
      estado.equipeNaTela = "";
      const destino = "#/adv/e/" + encodeURIComponent(equipe.id) + "/" + encodeURIComponent(novoId);
      if (location.hash === destino) rota(); else location.hash = destino;
      aviso(a.novo ? "Atleta incluído e publicado." : "Atleta atualizado e publicado.");
    } catch (e) {
      erro.textContent = e.message === "Failed to fetch" ? "Sem internet. A edição não foi salva." : "Não foi possível salvar: " + e.message;
    } finally { botao.disabled = false; botao.textContent = "Salvar e publicar"; }
  }

  /* ---------- competições e equipes: incluir, editar e excluir (só administradores) ---------- */
  // Formulário simples no mesmo diálogo do editor de atleta.
  function abrirFormulario({ titulo, subtitulo, campos, buscar, salvar, excluir, rotuloExcluir }) {
    let caixa = $("#adv-editor");
    if (!caixa) { caixa = document.createElement("dialog"); caixa.id = "adv-editor"; caixa.className = "editor"; $("#adv-camadas").appendChild(caixa); }
    const campo = (c, k) => {
      const id = "adv-fm" + k;
      const entrada = c.tipo === "imagem"
        ? campoImagemHtml({ id, nome: c.nome, valor: c.valor || "", doc: "fotos-escudos", prefixo: "escudo:", sigla: iniciais(c.sigla || "?") })
        : '<input type="text" id="' + id + '" data-campo="' + esc(c.nome) + '" value="' + esc(c.valor || "") + '" placeholder="' + esc(c.dica || "") + '" autocomplete="off">';
      return '<div class="larga"><label for="' + id + '">' + esc(c.rotulo) + "</label>" + entrada + "</div>";
    };
    caixa.innerHTML = '<form method="dialog" id="adv-form-editor"><h2 class="titulo">' + esc(titulo) + "</h2>" + (subtitulo ? '<p class="suave">' + esc(subtitulo) + "</p>" : "") +
      '<div class="editor-grade">' + campos.map(campo).join("") + '</div><p class="entrada-erro" id="adv-editor-erro" role="alert"></p><div class="editor-rodape">' +
      (excluir ? '<button type="button" class="botao contorno perigo" id="adv-editor-excluir">' + esc(rotuloExcluir || "Excluir") + "</button>" : "") +
      '<button type="button" class="botao contorno" id="adv-editor-cancelar">Cancelar</button><button type="submit" class="botao" id="adv-editor-salvar">Salvar e publicar</button></div></form>';
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-salvar");
    $("#adv-editor-cancelar").onclick = () => caixa.close();
    ligarFoto(caixa, buscar);
    const falhou = (e, acao) => { erro.textContent = e.message === "Failed to fetch" ? "Sem internet. Nada foi " + acao + "." : "Não foi possível: " + e.message; };
    $("#adv-form-editor").onsubmit = async (ev) => {
      ev.preventDefault();
      const v = {}; caixa.querySelectorAll("[data-campo]").forEach((el) => { v[el.dataset.campo] = el.value.trim(); });
      erro.textContent = ""; botao.disabled = true; botao.textContent = "Salvando…";
      try { await salvar(v, caixa); caixa.close(); } catch (e) { falhou(e, "salvo"); } finally { botao.disabled = false; botao.textContent = "Salvar e publicar"; }
    };
    if (excluir) $("#adv-editor-excluir").onclick = async () => {
      const b = $("#adv-editor-excluir"); erro.textContent = "";
      try { b.disabled = true; if (await excluir()) caixa.close(); } catch (e) { falhou(e, "excluído"); } finally { b.disabled = false; }
    };
    caixa.showModal();
    pintarFotos();
    const primeiro = caixa.querySelector("[data-campo]"); if (primeiro) primeiro.focus();
  }
  // Aplica uma mudança no app publicado e no rascunho do painel e atualiza a tela.
  async function mudarBase(mudar) {
    const publicado = await DRAGON.lerDoc("publicado", true);
    publicado.abas = publicado.abas || {};
    mudar(publicado);
    publicado.publicadoEm = new Date().toISOString();
    await DRAGON.gravarDoc("publicado", publicado);
    try { const rascunho = await DRAGON.lerDoc("rascunho", true); rascunho.abas = rascunho.abas || {}; mudar(rascunho); await DRAGON.gravarDoc("rascunho", rascunho); } catch (e) {} // mantém o painel em dia
    DRAGON.guarda.gravar(DRAGON.CHAVES.dados, JSON.stringify(publicado));
    dados = DRAGON.normalizar(publicado);
    estado.equipeNaTela = "";
  }
  const aba = (pacote, nome) => (pacote.abas[nome] = pacote.abas[nome] || []);
  const nomeComp = (l) => l["Competições"] || l["Competição"] || l["Campeonato"] || "";
  const compDaEquipe = (l) => l["Competição"] || l["Competições"] || "";
  const nomeTime = (l) => l.Time || l.Equipe || "";
  const elencoDe = (l) => l.Elenco || nomeTime(l);
  const ir = (destino) => { if (location.hash === destino) rota(); else location.hash = destino; };
  // Tira as equipes indicadas e o elenco delas (se nenhuma outra equipe usar o mesmo elenco).
  function tirarEquipes(pacote, remover) {
    const equipes = aba(pacote, "EQUIPES"), saem = equipes.filter(remover), ficam = equipes.filter((l) => !remover(l));
    pacote.abas["EQUIPES"] = ficam;
    const emUso = new Set(ficam.map((l) => chave(elencoDe(l))));
    const elencos = new Set(saem.map((l) => chave(elencoDe(l))).filter((k) => !emUso.has(k)));
    const atletas = aba(pacote, "ADVERSÁRIOS");
    pacote.abas["ADVERSÁRIOS"] = atletas.filter((a) => !elencos.has(chave(a["Adversário"] || "")));
    return { equipes: saem.length, atletas: atletas.length - pacote.abas["ADVERSÁRIOS"].length };
  }

  // Apaga do documento de escudos as imagens guardadas ("escudo:chave") que não são mais usadas.
  async function apagarEscudos(valores) {
    const chaves = valores.filter((v) => /^escudo:/.test(v || "")).map((v) => v.slice(7)); if (!chaves.length) return;
    try { const f = await DRAGON.lerDoc("fotos-escudos", true); chaves.forEach((k) => delete (f.fotos || {})[k]); await DRAGON.gravarDoc("fotos-escudos", f); delete fotosPorElenco["fotos-escudos"]; } catch (e) {}
  }
  async function excluirCompeticao(c) {
    const linha = aba(DRAGON.pacoteLocal(), "CAMPEONATOS").find((l) => DRAGON.slug(nomeComp(l)) === c.id) || {};
    const nEquipes = dados.equipes.filter((e) => e.competicaoId === c.id).length;
    const nAtletas = dados.atletas.filter((a) => dados.equipes.some((e) => e.competicaoId === c.id && e.elencoChave === a.equipeChave)).length;
    if (!(await DRAGON.confirmar("Excluir a competição " + c.nome + "? Saem também " + plural(nEquipes, "equipe", "equipes") + " e os elencos delas (até " + plural(nAtletas, "atleta", "atletas") + "). Não dá para desfazer.", "Excluir"))) return false;
    const imagens = [linha["Imagem Competições"]].concat(aba(DRAGON.pacoteLocal(), "EQUIPES").filter((l) => DRAGON.slug(compDaEquipe(l)) === c.id).map((l) => l["Time Imagem"]));
    await mudarBase((p) => {
      p.abas["CAMPEONATOS"] = aba(p, "CAMPEONATOS").filter((l) => DRAGON.slug(nomeComp(l)) !== c.id);
      tirarEquipes(p, (l) => DRAGON.slug(compDaEquipe(l)) === c.id);
    });
    await apagarEscudos(imagens);
    if (location.hash.replace(/^#\/adv\/?/, "")) ir("#/adv"); else redesenhar();
    aviso("Competição " + c.nome + " excluída.");
    return true;
  }
  async function excluirEquipe(comp, e) {
    const linha = aba(DRAGON.pacoteLocal(), "EQUIPES").find((l) => DRAGON.slug(compDaEquipe(l)) === e.competicaoId && DRAGON.slug(nomeTime(l)) === DRAGON.slug(e.nome)) || {};
    const n = dados.atletas.filter((a) => a.equipeChave === e.elencoChave).length;
    const compartilhado = dados.equipes.some((x) => x.id !== e.id && x.elencoChave === e.elencoChave);
    if (!(await DRAGON.confirmar("Excluir " + e.nome + " de " + comp.nome + "?" + (n && !compartilhado ? " Sai também o elenco (" + plural(n, "atleta", "atletas") + ")." : "") + " Não dá para desfazer.", "Excluir"))) return false;
    await mudarBase((p) => { tirarEquipes(p, (l) => DRAGON.slug(compDaEquipe(l)) === e.competicaoId && DRAGON.slug(nomeTime(l)) === DRAGON.slug(e.nome)); });
    await apagarEscudos([linha["Time Imagem"]]);
    const destino = "#/adv/c/" + encodeURIComponent(comp.id);
    if (location.hash !== destino) ir(destino); else redesenhar();
    aviso(e.nome + " excluída de " + comp.nome + ".");
    return true;
  }
  // X do cartão: não segue o link do cartão; Enter ou espaço também acionam.
  document.addEventListener("click", (ev) => { if (ev.target.closest && ev.target.closest(".cartao-x")) ev.preventDefault(); }, true);
  document.addEventListener("keydown", (ev) => {
    const b = ev.target.closest && ev.target.closest(".cartao-x");
    if (b && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); ev.stopPropagation(); b.click(); }
  }, true);
  async function excluirPeloCartao(acao, id) {
    try {
      if (acao === "excluir-competicao") { const c = dados.competicoes.find((x) => x.id === id); if (c) await excluirCompeticao(c); }
      else { const e = dados.equipes.find((x) => x.id === id); if (e) await excluirEquipe(dados.competicoes.find((c) => c.id === e.competicaoId) || { id: e.competicaoId, nome: e.competicao }, e); }
    } catch (e) { aviso(e.message === "Failed to fetch" ? "Sem internet. Nada foi excluído." : "Não foi possível excluir: " + e.message); }
  }
  function formCompeticao(c) {
    const linha = c ? (aba(DRAGON.pacoteLocal(), "CAMPEONATOS").find((l) => DRAGON.slug(nomeComp(l)) === c.id) || {}) : {};
    const nEquipes = c ? dados.equipes.filter((e) => e.competicaoId === c.id).length : 0;
    abrirFormulario({
      titulo: c ? "Editar competição" : "Incluir competição",
      campos: [
        { nome: "Competições", rotulo: "Nome da competição", valor: c ? c.nome : "", dica: "Ex.: Goiano Série A 2027" },
        { nome: "Imagem Competições", rotulo: "Imagem da competição", tipo: "imagem", valor: linha["Imagem Competições"] || linha["Imagem"] || "", sigla: c ? c.nome : "?" },
      ],
      buscar: () => $("#adv-fm0").value + " logo",
      salvar: async (v, caixa) => {
        const nome = v["Competições"]; if (!nome) throw new Error("informe o nome da competição.");
        const novoId = DRAGON.slug(nome);
        if (dados.competicoes.some((x) => x.id === novoId && (!c || x.id !== c.id))) throw new Error("já existe uma competição com esse nome.");
        const img = await resolverImagem(caixa.querySelector("[data-imagem]"), v["Imagem Competições"], nome);
        await mudarBase((p) => {
          const lista = aba(p, "CAMPEONATOS");
          if (!c) { lista.push({ "Competições": nome, "Imagem Competições": img }); return; }
          const l = lista.find((x) => DRAGON.slug(nomeComp(x)) === c.id); if (!l) return;
          const chaveNome = "Competições" in l ? "Competições" : "Competição" in l ? "Competição" : "Campeonato";
          l[chaveNome] = nome; l["Imagem Competições"] = img; delete l["Imagem"];
          if (nome !== c.nome) aba(p, "EQUIPES").forEach((e) => { if (DRAGON.slug(compDaEquipe(e)) === c.id) { if (!e.Elenco) e.Elenco = nomeTime(e); e["Competição"] = nome; } });
        });
        ir("#/adv/c/" + encodeURIComponent(novoId));
        aviso(c ? "Competição atualizada e publicada." : "Competição incluída. Agora inclua as equipes.");
      },
      rotuloExcluir: "Excluir competição",
      excluir: c && (() => excluirCompeticao(c)),
    });
  }

  function formEquipe(comp, e) {
    const linha = e ? (aba(DRAGON.pacoteLocal(), "EQUIPES").find((l) => DRAGON.slug(compDaEquipe(l)) === e.competicaoId && DRAGON.slug(nomeTime(l)) === DRAGON.slug(e.nome)) || {}) : {};
    abrirFormulario({
      titulo: e ? "Editar equipe" : "Incluir equipe",
      subtitulo: comp.nome,
      campos: [
        { nome: "Time", rotulo: "Nome da equipe", valor: e ? e.nome : "", dica: "Ex.: Vila Nova" },
        { nome: "Time Imagem", rotulo: "Escudo", tipo: "imagem", valor: linha["Time Imagem"] || "", sigla: e ? e.nome : "?" },
        { nome: "Relatório de Adversário", rotulo: "Relatório do adversário (link do Google Drive)", valor: linha["Relatório de Adversário"] || "" },
        { nome: "Material de Pré-jogo 1", rotulo: "Análise do adversário (link do YouTube ou do Google Drive)", valor: linha["Material de Pré-jogo 1"] || "" },
      ],
      buscar: () => $("#adv-fm0").value + " escudo",
      salvar: async (v, caixa) => {
        const nome = v.Time; if (!nome) throw new Error("informe o nome da equipe.");
        const novoId = comp.id + "--" + DRAGON.slug(nome);
        if (dados.equipes.some((x) => x.id === novoId && (!e || x.id !== e.id))) throw new Error("essa equipe já está nesta competição.");
        const img = await resolverImagem(caixa.querySelector("[data-imagem]"), v["Time Imagem"], nome);
        const campos = { Time: nome, "Time Imagem": img, "Relatório de Adversário": v["Relatório de Adversário"], "Material de Pré-jogo 1": v["Material de Pré-jogo 1"] };
        await mudarBase((p) => {
          const lista = aba(p, "EQUIPES");
          if (!e) { lista.push(Object.assign({ "Competição": comp.nome, Elenco: nome + " · " + comp.nome }, campos)); return; }
          const l = lista.find((x) => DRAGON.slug(compDaEquipe(x)) === e.competicaoId && DRAGON.slug(nomeTime(x)) === DRAGON.slug(e.nome)); if (!l) return;
          if (!l.Elenco) l.Elenco = nomeTime(l); // mantém o elenco ligado à equipe ao trocar o nome
          if ("Equipe" in l && !("Time" in l)) delete l.Equipe;
          Object.assign(l, campos);
        });
        ir("#/adv/e/" + encodeURIComponent(novoId));
        aviso(e ? "Equipe atualizada e publicada." : "Equipe incluída. Agora inclua os atletas.");
      },
      rotuloExcluir: "Excluir equipe",
      excluir: e && (() => excluirEquipe(comp, e)),
    });
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-abrir],[data-tocar],[data-fechar],[data-editar],[data-incluir],[data-acao],[data-escalacao],[data-fotos],[data-bolas]");
    if (!el) return;
    if (el.dataset.bolas) { abrirBolas(el.dataset.bolas); return; }
    if (el.dataset.fotos) { importarFotos(el.dataset.fotos); return; }
    if (el.dataset.escalacao) { abrirEscalacao(el.dataset.escalacao); return; }
    if (el.dataset.editar) { abrirEditor(el.dataset.editar); return; }
    if (el.dataset.acao) {
      if (!ehEditor()) return;
      const acao = el.dataset.acao, id = el.dataset.id;
      if (acao === "excluir-competicao" || acao === "excluir-equipe") { if (!el.closest(".organizando")) excluirPeloCartao(acao, id); }
      else if (acao === "importar-base") importarBase();
      else if (acao === "importar-planilha") importarPlanilha();
      else if (acao === "incluir-competicao") formCompeticao(null);
      else if (acao === "editar-competicao") formCompeticao(dados.competicoes.find((c) => c.id === id));
      else if (acao === "incluir-equipe") formEquipe(dados.competicoes.find((c) => c.id === id), null);
      else if (acao === "editar-equipe") { const e = dados.equipes.find((x) => x.id === id); if (e) formEquipe(dados.competicoes.find((c) => c.id === e.competicaoId) || { id: e.competicaoId, nome: e.competicao }, e); }
      return;
    }
    if (el.dataset.incluir) {
      const equipe = dados.equipes.find((e) => e.id === el.dataset.incluir); if (!equipe) return;
      estado.equipe = equipe; estado.atleta = { novo: true, nome: "", equipe: equipe.elenco, equipeChave: equipe.elencoChave };
      abrirEditor("Atleta"); return;
    }
    if (el.dataset.abrir) abrirJanela(el.dataset.abrir, el.dataset.externo, el.dataset.titulo);
    else if (el.dataset.tocar) el.parentElement.innerHTML = '<iframe src="' + esc(el.dataset.tocar) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    else if (el.hasAttribute("data-fechar")) fecharCamadas();
  });
  tela.addEventListener("click", (ev) => {
    const bt = ev.target.closest && ev.target.closest("[data-sub23]");
    if (!bt) return;
    estado.sub23 = !estado.sub23; bt.setAttribute("aria-pressed", estado.sub23 ? "true" : "false");
    const partes = location.hash.replace(/^#\/adv\/?/, "").split("/").map(decodeURIComponent);
    const equipe = dados.equipes.find((e) => e.id === partes[1]);
    if (equipe) { $("#adv-elenco").innerHTML = htmlElenco(equipe, atletasDa(equipe), partes[2] || ""); pintarFotos(); }
  });
  tela.addEventListener("change", (ev) => {
    if (ev.target.id !== "adv-filtro-funcao") return;
    estado.filtro = ev.target.value;
    const partes = location.hash.replace(/^#\/adv\/?/, "").split("/").map(decodeURIComponent);
    const equipe = dados.equipes.find((e) => e.id === partes[1]);
    if (equipe) $("#adv-elenco").innerHTML = htmlElenco(equipe, atletasDa(equipe), partes[2] || "");
  });
  $("#adv-abrir-busca").addEventListener("click", () => { $("#adv-busca").classList.add("aberta"); const c = $("#adv-campo-busca"); c.value = ""; buscar(""); c.focus(); });
  $("#adv-campo-busca").addEventListener("input", (e) => buscar(e.target.value));
  $("#adv-atualizar").addEventListener("click", () => atualizar(true));
  document.addEventListener("keydown", (e) => { if (ativo && e.key === "Escape") fecharCamadas(); });
  window.addEventListener("hashchange", () => {
    const naAba = /^#\/adv/.test(location.hash);
    if (naAba && !ativo) { if (HUB().show) HUB().show("adv"); return; }   // link direto ou "avançar" do navegador
    if (!naAba && ativo) { if (HUB().show) HUB().show("home"); return; }  // "voltar" do navegador para fora da aba
    rota();
  });
  document.addEventListener("visibilitychange", () => { if (ativo && !document.hidden && Date.now() - ultimaChecagem > 5 * 60 * 1000) atualizar(false); });
  let larguraEstreita = window.matchMedia("(max-width: 899px)");
  larguraEstreita.addEventListener("change", rota);

  /* ---------- importar a base do app DRAGON Adversários (só administradores) ----------
     Lê o que está publicado no projeto antigo (com a conta de lá) e grava na base do DRAGÃO HUB. */
  const BASE_ANTIGA = { apiKey: "AIzaSyCxQMYsVApJ7qDW9rdRrl3cHmJk5JwyZBA", projectId: "dragon-adversarios" };
  function importarBase() {
    if (!ehEditor()) return;
    let caixa = $("#adv-editor");
    if (!caixa) { caixa = document.createElement("dialog"); caixa.id = "adv-editor"; caixa.className = "editor"; $("#adv-camadas").appendChild(caixa); }
    caixa.innerHTML = '<form method="dialog" id="adv-form-editor" autocomplete="off"><h2 class="titulo">Importar do DRAGON Adversários</h2>' +
      '<p class="suave">Copia competições, equipes, elencos, fichas, escudos e fotos do app DRAGON Adversários para esta aba. Entre com a conta de administrador daquele app.' + (dados.competicoes.length ? " O que já está cadastrado aqui será substituído." : "") + "</p>" +
      '<div class="editor-grade"><div><label for="adv-imp-email">E-mail (DRAGON Adversários)</label><input type="email" id="adv-imp-email" autocapitalize="none" spellcheck="false" required></div>' +
      '<div><label for="adv-imp-senha">Senha (DRAGON Adversários)</label><input type="password" id="adv-imp-senha" autocomplete="off" required></div></div>' +
      '<p class="entrada-erro" id="adv-editor-erro" role="alert"></p><div class="editor-rodape"><button type="button" class="botao contorno" id="adv-editor-cancelar">Cancelar</button><button type="submit" class="botao" id="adv-editor-salvar">Importar</button></div></form>';
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-salvar");
    $("#adv-editor-cancelar").onclick = () => caixa.close();
    $("#adv-form-editor").onsubmit = async (ev) => {
      ev.preventDefault();
      const email = $("#adv-imp-email").value.trim(), senha = $("#adv-imp-senha").value;
      if (!email || !senha) { erro.textContent = "Informe o e-mail e a senha."; return; }
      erro.textContent = ""; botao.disabled = true; botao.textContent = "Entrando…";
      const pedir = async (url, opcoes) => { const r = await fetch(url, opcoes), j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && (j.error.status || j.error.message)) || "HTTP " + r.status); e.codigo = e.message; throw e; } return j; };
      try {
        const login = await pedir("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + BASE_ANTIGA.apiKey, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: senha, returnSecureToken: true }) });
        $("#adv-imp-senha").value = "";
        const ler = async (nome) => {
          const j = await pedir("https://firestore.googleapis.com/v1/projects/" + BASE_ANTIGA.projectId + "/databases/(default)/documents/dragon/" + nome + "?key=" + BASE_ANTIGA.apiKey, { headers: { Authorization: "Bearer " + login.idToken } });
          const txt = j.fields && j.fields.json && j.fields.json.stringValue; if (!txt) throw new Error("Documento vazio."); return JSON.parse(txt);
        };
        botao.textContent = "Lendo a base…";
        const publicado = await ler("publicado");
        if (!publicado || !publicado.abas) throw new Error("a base do DRAGON Adversários está vazia.");
        const elencos = [...new Set(((publicado.abas["ADVERSÁRIOS"] || []).map((l) => DRAGON.slug(l["Adversário"] || l.Time || l.Equipe || ""))).filter(Boolean))];
        const docs = ["fotos-escudos"].concat(elencos.map((e) => "fotos-" + e));
        let fotos = 0;
        for (const [i, nome] of docs.entries()) {
          botao.textContent = "Copiando imagens " + (i + 1) + " de " + docs.length + "…";
          let pacote; try { pacote = await ler(nome); } catch (e) { if (e.codigo === "NOT_FOUND" || e.message === "Documento vazio.") continue; throw e; }
          await DRAGON.gravarDoc(nome, pacote); fotos += Object.keys(pacote.fotos || {}).length; delete fotosPorElenco[nome];
        }
        botao.textContent = "Publicando…";
        publicado.publicadoEm = new Date().toISOString(); publicado.origem = "dragon-adversarios";
        await DRAGON.gravarDoc("publicado", publicado);
        DRAGON.guarda.gravar(DRAGON.CHAVES.dados, JSON.stringify(publicado));
        dados = DRAGON.normalizar(publicado);
        caixa.close(); estado.equipeNaTela = ""; ir("#/adv"); redesenhar();
        aviso("Base importada: " + plural(dados.competicoes.length, "competição", "competições") + ", " + plural(dados.equipes.length, "equipe", "equipes") + ", " + plural(dados.atletas.length, "atleta", "atletas") + " e " + plural(fotos, "imagem", "imagens") + ".");
      } catch (e) {
        const msg = { INVALID_LOGIN_CREDENTIALS: "E-mail ou senha incorretos.", INVALID_PASSWORD: "E-mail ou senha incorretos.", EMAIL_NOT_FOUND: "E-mail ou senha incorretos.", PERMISSION_DENIED: "Essa conta não é administradora do DRAGON Adversários.", TOO_MANY_ATTEMPTS_TRY_LATER: "Muitas tentativas. Tente de novo em alguns minutos.", "Failed to fetch": "Sem internet. Nada foi importado." }[e.message];
        erro.textContent = msg || "Não foi possível importar: " + e.message;
      } finally { botao.disabled = false; botao.textContent = "Importar"; }
    };
    caixa.showModal();
    $("#adv-imp-email").focus();
  }

  /* ---------- provável escalação (tela + PDF) ----------
     Fica guardada na linha da equipe (coluna "Escalação", em JSON). Qualquer usuário monta e baixa o PDF;
     só administradores salvam para todos. No PDF, clicar no atleta abre o vídeo dele. */
  const FORMACOES = { "4-3-3": [4, 3, 3], "4-4-2": [4, 4, 2], "4-2-3-1": [4, 2, 3, 1], "4-1-4-1": [4, 1, 4, 1], "4-3-1-2": [4, 3, 1, 2], "4-5-1": [4, 5, 1], "3-5-2": [3, 5, 2], "3-4-3": [3, 4, 3], "3-4-2-1": [3, 4, 2, 1], "5-3-2": [5, 3, 2], "5-4-1": [5, 4, 1] };
  // Posições no campo (x e y de 0 a 1): goleiro em cima, ataque embaixo, como no relatório.
  function posicoesDaFormacao(f) {
    const linhas = [1].concat(FORMACOES[f] || FORMACOES["4-3-3"]), n = linhas.length, out = [];
    const XS = { 4: [0.14, 0.36, 0.64, 0.86], 5: [0.12, 0.31, 0.5, 0.69, 0.88] }; // linhas cheias: pontas abertas, como na referência
    linhas.forEach((q, i) => {
      const y = 0.005 + i * (0.795 / (n - 1));
      for (let k = 0; k < q; k++) {
        const ponta = k === 0 || k === q - 1, ultima = i === n - 1;
        const x = XS[q] ? XS[q][k] : 0.5 + (k - (q - 1) / 2) * 0.27;
        // as etiquetas vizinhas não podem se encostar: as pontas (linha de 4) e os alternados (linha de 5) descem um pouco
        const desce = q === 4 ? (ponta && !ultima ? 0.1 : 0) : q === 5 ? (k % 2 === 0 ? (ultima ? 0 : 0.05) : -0.05) : 0;
        out.push({ x, y: Math.max(0.005, y + desce) });
      }
    });
    return out;
  }
  const IC_CAMPO = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="2.500"/></svg>';
  const IC_PDF = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  const escal = { equipe: null, lista: [], f: "4-3-3", t: [], p: [], d: [], tec: "", tf: "", tfSrc: null, alvo: null, xy: {}, z: {}, sel: null, arrastou: false, tfIm: null, tfC: null, tfAberto: false }; // tfIm/tfC: imagem e corte (zoom, posição) da foto do técnico em ajuste // xy: posições arrastadas à mão (por vaga); z: tamanho da foto (por vaga) // tf: foto do técnico guardada ("fotoq:chave"); tfSrc: foto nova ainda não salva
  const atletaDe = (id) => escal.lista.find((a) => a.id === id) || null;
  const linhaEscal = (a) => [a.estatura ? a.estatura.replace(" m", "") : "", a.idade ? a.idade + " anos" : "", /^canhot/i.test(a.pe) ? "E" : /^ambi/i.test(a.pe) ? "A" : ""].filter(Boolean).join(" · ");
  const Y_MIN = -0.1; // ao arrastar, o atleta (o goleiro, por exemplo) pode passar um pouco da linha de cima do campo
  const limite = (v, a, b) => Math.min(b, Math.max(a, v));
  // Posição de cada vaga: a da formação, a não ser que tenha sido arrastada à mão.
  const posicoesDaEscalacao = () => posicoesDaFormacao(escal.f).map((p, i) => escal.xy[i] || p);
  function lerEscalacao(equipe) {
    let g = {}; try { g = JSON.parse(equipe.escalacao || "{}") || {}; } catch (e) {}
    escal.f = FORMACOES[g.f] ? g.f : "4-3-3";
    escal.t = Array.from({ length: 11 }, (_, i) => (g.t && atletaDe(g.t[i]) ? g.t[i] : null));
    escal.p = (g.p || []).filter(atletaDe);
    escal.d = (g.d || []).filter((x) => x && atletaDe(x.id)).map((x) => ({ id: x.id, m: String(x.m || "") }));
    escal.tec = String(g.tec || "");
    escal.tf = /^fotoq:/.test(g.tf || "") ? g.tf : ""; escal.tfSrc = null;
    escal.xy = {}; escal.z = {}; escal.sel = null; escal.tfIm = null; escal.tfC = null; escal.tfAberto = false;
    for (let i = 0; i < 11; i++) {
      const p = g.xy && g.xy[i], z = g.z && +g.z[i];
      if (p && isFinite(+p.x) && isFinite(+p.y)) escal.xy[i] = { x: limite(+p.x, 0.1, 0.9), y: limite(+p.y, Y_MIN, 0.84) };
      if (z && z !== 1) escal.z[i] = limite(z, 0.6, 1.6);
    }
  }
  // Na escalação vale a foto de recorte quadrado; sem ela, a redonda.
  const fotoEscalHtml = (a) => /^fotoq:/.test(a.imagemQuadrada || "") ? '<span class="avatar quadrada">' + esc(iniciais(a.nome)) + '<img alt="" hidden data-foto="' + esc(a.imagemQuadrada.slice(6)) + '" data-doc="' + esc("fotosq-" + DRAGON.slug(a.equipe)) + '"></span>' : avatar(a, 160);
  const pacoteEscalacao = () => JSON.stringify({ f: escal.f, t: escal.t, p: escal.p, d: escal.d, tec: escal.tec, tf: escal.tf, xy: escal.xy, z: escal.z });
  // A tela segue o tema do app (claro ou escuro); o PDF sai sempre na versão clara.
  const temaEscalacao = () => { const c = $("#adv-escalacao"), t = window.DragonTema ? window.DragonTema.atual() : "dark"; if (c) c.classList.toggle("clara", t === "light"); };
  const IC_TEMA = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/></svg>';
  function abrirEscalacao(equipeId) {
    const equipe = dados.equipes.find((e) => e.id === equipeId); if (!equipe) return;
    escal.equipe = equipe; escal.lista = atletasDa(equipe); lerEscalacao(equipe);
    let c = $("#adv-escalacao");
    if (!c) {
      c = document.createElement("div"); c.className = "camada escalacao"; c.id = "adv-escalacao"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Provável escalação");
      $("#adv-camadas").appendChild(c);
      c.addEventListener("click", cliqueEscalacao); c.addEventListener("pointerdown", arrastarEscalacao); c.addEventListener("input", digitouEscalacao); c.addEventListener("change", digitouEscalacao);
    }
    temaEscalacao(); desenharEscalacao(); fecharCamadas(); c.classList.add("aberta");
  }
  function desenharEscalacao() {
    const c = $("#adv-escalacao"), e = escal.equipe, pos = posicoesDaEscalacao(), adm = soAdmin(); // quem não é administrador só vê a escalação e baixa o PDF
    const vaga = (id, i) => { const a = atletaDe(id); if (!a && !adm) return "";
      return '<button type="button" class="esc-vaga' + (a ? "" : " vazia") + (adm ? "" : " fixa") + (escal.sel === i ? " sel" : "") + '" style="left:' + (pos[i].x * 100).toFixed(2) + "%;top:" + (pos[i].y * 100).toFixed(2) + "%;--z:" + (escal.z[i] || 1) + '" data-vaga="' + i + '">' +
        (a ? fotoEscalHtml(a) : '<span class="avatar">+</span>') + '<span class="esc-rotulo"><b>' + esc(a ? a.nome : i === 0 ? "Goleiro" : "Escolher") + "</b>" + (a ? "<small>" + esc(linhaEscal(a)) + (midia(a.video) ? " · ▶" : "") + "</small>" : "") + "</span></button>"; };
    const cartao = (id, k) => { const a = atletaDe(id); return '<div class="esc-cartao">' + avatar(a, 120) + "<span><b>" + esc(a.nome) + "</b><small>" + esc([a.funcao, linhaEscal(a)].filter(Boolean).join(" · ")) + '</small></span>' + (adm ? '<button type="button" class="icone" data-tirar-p="' + k + '" aria-label="Tirar">×</button>' : "") + "</div>"; };
    const duvida = (x, k) => { const a = atletaDe(x.id); return '<div class="esc-cartao">' + avatar(a, 120) + "<span><b>" + esc(a.nome) + "</b>" + (adm ? '<input type="text" data-motivo="' + k + '" value="' + esc(x.m) + '" placeholder="Motivo (lesão, suspensão, dúvida…)" maxlength="60">' : "<small>" + esc(x.m) + "</small>") + "</span>" + (adm ? '<button type="button" class="icone" data-tirar-d="' + k + '" aria-label="Tirar">×</button>' : "") + "</div>"; };
    c.innerHTML = "<header><b>Provável escalação — " + esc(e.nome) + '</b><button type="button" class="icone esc-tema" data-esc-tema title="Alternar tema claro ou escuro" aria-label="Alternar tema claro ou escuro">' + IC_TEMA + '</button><button type="button" class="icone" data-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="esc-corpo"><aside class="esc-lado"><span class="escudo">' + arte(e.imagem, e.nome, 300) + '</span><h2 class="titulo">' + esc(e.nome) + '</h2><p class="suave">' + esc(e.competicao) + "</p>" +
      (adm ? '<label>Formação<select id="adv-esc-formacao">' + Object.keys(FORMACOES).map((f) => "<option" + (f === escal.f ? " selected" : "") + ">" + f + "</option>").join("") + "</select></label>" +
      '<label>Técnico<input type="text" id="adv-esc-tecnico" value="' + esc(escal.tec) + '" placeholder="Nome do técnico" maxlength="40"></label>' +
      '<div class="esc-tec-foto"><span class="avatar quadrada">' + (escal.tfSrc ? '<img alt="" src="' + escal.tfSrc + '">' : escal.tf ? '<img alt="" hidden data-foto="' + esc(escal.tf.slice(6)) + '" data-doc="' + esc("fotosq-" + DRAGON.slug(e.elenco)) + '">' : "") + '</span>' +
      '<label class="botao contorno mini" for="adv-esc-tec-arq">' + (escal.tfSrc || escal.tf ? "Trocar foto do técnico" : "Foto do técnico") + '<input type="file" id="adv-esc-tec-arq" accept="image/*" hidden></label>' +
      (escal.tfSrc || escal.tf ? '<button type="button" class="icone" data-tirar-tec aria-label="Tirar a foto do técnico">×</button>' : "") + "</div>" +
      (escal.tfIm && escal.tfAberto ? '<div class="esc-tec-corte"><canvas id="adv-esc-tec-tela" width="300" height="300" aria-label="Arraste para posicionar a foto do técnico"></canvas><label>Zoom<input type="range" id="adv-esc-tec-zoom" min="0.5" max="4" step="0.01" value="' + escal.tfC.z + '"></label><button type="button" class="botao contorno mini" data-tec-ok>Concluir corte</button></div>'
        : escal.tfSrc || escal.tf ? '<button type="button" class="botao contorno mini esc-tec-ajustar" data-tec-ajustar>Ajustar corte da foto</button>' : "")
        : '<p class="esc-formacao">' + esc(escal.f.split("-").join(" - ")) + "</p>" + (escal.tec || escal.tf ? '<div class="esc-tec-foto so-ver">' + (escal.tf ? '<span class="avatar quadrada"><img alt="" hidden data-foto="' + esc(escal.tf.slice(6)) + '" data-doc="' + esc("fotosq-" + DRAGON.slug(e.elenco)) + '"></span>' : "") + "<span><small>Técnico</small><b>" + esc(escal.tec) + "</b></span></div>" : "")) +
      '<div class="esc-botoes"><button type="button" class="botao" id="adv-esc-pdf">' + IC_PDF + "Baixar PDF</button>" +
      (adm ? '<button type="button" class="botao contorno" id="adv-esc-salvar">Salvar escalação</button><button type="button" class="botao contorno" id="adv-esc-limpar">Limpar</button>' : "") + '</div><p class="entrada-erro" id="adv-esc-erro" role="alert"></p></aside>' +
      '<div class="esc-campo-caixa"><div class="esc-campo"><i class="l-meio"></i><i class="l-circulo"></i><i class="l-area a1"></i><i class="l-area a2"></i><i class="l-peq p1"></i><i class="l-peq p2"></i>' + escal.t.map(vaga).join("") + "</div>" + (adm ? ajusteHtml() : "") + "</div>" +
      '<aside class="esc-listas"><h3>Possibilidades</h3>' + (escal.p.map(cartao).join("") || '<p class="suave">Nenhuma opção indicada.</p>') + (adm ? '<button type="button" class="botao contorno mini" data-somar="p">+ Adicionar</button>' : "") +
      "<h3>Dúvidas e ausências</h3>" + (escal.d.map(duvida).join("") || '<p class="suave">Nenhuma dúvida ou ausência registrada.</p>') + (adm ? '<button type="button" class="botao contorno mini" data-somar="d">+ Adicionar</button>' : "") + "</aside></div>";
    pintarFotos();
    const tc = $("#adv-esc-tec-tela");
    if (tc && escal.tfIm) { // arrastar a foto do técnico dentro do quadro
      desenharCorteTec(tc); let ar = null;
      tc.onpointerdown = (ev) => { ev.preventDefault(); try { tc.setPointerCapture(ev.pointerId); } catch (x) {} ar = { px: ev.clientX, py: ev.clientY }; };
      tc.onpointermove = (ev) => { if (!ar) return; const L = tc.getBoundingClientRect().width; escal.tfC.x += (ev.clientX - ar.px) / L; escal.tfC.y += (ev.clientY - ar.py) / L; ar.px = ev.clientX; ar.py = ev.clientY; desenharCorteTec(tc); };
      tc.onpointerup = tc.onpointercancel = () => { if (ar) { ar = null; aplicarCorteTec(); } };
    }
  }
  // Corte da foto do técnico: z = zoom (1 = a imagem cobre o quadro); x/y = deslocamento em fração do quadro. Fundo transparente.
  function desenharCorteTec(c) {
    const im = escal.tfIm, t = escal.tfC, L = c.width, x = c.getContext("2d"), k = (L / Math.min(im.naturalWidth, im.naturalHeight)) * t.z, dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    const prender = (p, d) => (d <= L ? (L - d) / 2 / L : Math.min(0, Math.max((L - d) / L, p)));
    t.x = prender(t.x, dw); t.y = prender(t.y, dh);
    x.clearRect(0, 0, L, L); x.drawImage(im, t.x * L, t.y * L, dw, dh);
  }
  function aplicarCorteTec() {
    const c = document.createElement("canvas"); c.width = c.height = 400; desenharCorteTec(c);
    const webp = c.toDataURL("image/webp", 0.86); escal.tfSrc = /^data:image\/webp/.test(webp) ? webp : c.toDataURL("image/png");
    const m = $("#adv-escalacao .esc-tec-foto .avatar"); if (m) m.innerHTML = '<img alt="" src="' + escal.tfSrc + '">';
  }
  function abrirCorteTec(im, novo) {
    escal.tfIm = im; escal.tfC = { z: 1, x: (1 - im.naturalWidth / Math.min(im.naturalWidth, im.naturalHeight)) / 2, y: 0 }; escal.tfAberto = true;
    if (novo) aplicarCorteTec(); desenharEscalacao();
  }
  // Barra abaixo do campo: ajustes do atleta tocado (tamanho da foto, troca, posição).
  function ajusteHtml() {
    const i = escal.sel, a = i == null ? null : atletaDe(escal.t[i]), mexido = Object.keys(escal.xy).length || Object.keys(escal.z).length;
    if (!a) return mexido ? '<div class="esc-ajuste so-botao"><button type="button" class="botao contorno mini" data-restaurar>Restaurar tudo</button></div>' : "";
    const z = Math.round((escal.z[i] || 1) * 100);
    return '<div class="esc-ajuste"><b>' + esc(a.nome) + '</b><label>Tamanho da foto<input type="range" min="60" max="160" step="5" value="' + z + '" data-zoom><output>' + z + '%</output></label>' +
      '<span class="esc-ajuste-botoes"><button type="button" class="botao contorno mini" data-trocar>Trocar atleta</button>' +
      (escal.xy[i] || escal.z[i] ? '<button type="button" class="botao contorno mini" data-original>Posição e tamanho originais</button>' : "") +
      '<button type="button" class="botao contorno mini" data-pronto>Concluir</button></span></div>';
  }
  // Arrastar um atleta no campo: a posição nova vale na tela e no PDF.
  function arrastarEscalacao(ev) {
    const v = ev.target.closest("[data-vaga]"), campo = v && v.closest(".esc-campo"); if (!v || ev.button > 0 || !soAdmin()) return;
    const i = +v.dataset.vaga, cx = campo.getBoundingClientRect(), vx = v.getBoundingClientRect();
    const dx = ev.clientX - (vx.left + vx.width / 2), dy = ev.clientY - vx.top, x0 = ev.clientX, y0 = ev.clientY; let moveu = false, p = null;
    const mover = (e) => {
      if (!moveu && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
      if (!moveu) { moveu = true; v.classList.add("arrastando"); try { v.setPointerCapture(ev.pointerId); } catch (x) {} }
      p = { x: +limite((e.clientX - dx - cx.left) / cx.width, 0.1, 0.9).toFixed(4), y: +limite((e.clientY - dy - cx.top) / cx.height, Y_MIN, 0.84).toFixed(4) };
      v.style.left = (p.x * 100).toFixed(2) + "%"; v.style.top = (p.y * 100).toFixed(2) + "%"; e.preventDefault();
    };
    const soltar = () => {
      v.removeEventListener("pointermove", mover); v.removeEventListener("pointerup", soltar); v.removeEventListener("pointercancel", soltar);
      if (!moveu) return;
      escal.arrastou = true; setTimeout(() => { escal.arrastou = false; }, 0);
      if (p) escal.xy[i] = p; if (escal.t[i]) escal.sel = i; desenharEscalacao();
    };
    v.addEventListener("pointermove", mover); v.addEventListener("pointerup", soltar); v.addEventListener("pointercancel", soltar);
  }
  // Janela para escolher o atleta de uma vaga, de "possibilidades" ou de "dúvidas".
  function escolherAtleta(alvo) {
    escal.alvo = alvo;
    let d = $("#adv-esc-escolha");
    if (!d) { d = document.createElement("dialog"); d.id = "adv-esc-escolha"; d.className = "editor esc-escolha"; $("#adv-camadas").appendChild(d);
      d.addEventListener("click", (ev) => { const b = ev.target.closest("[data-escolha]"); if (ev.target === d || ev.target.closest("[data-cancelar]")) { d.close(); return; } if (!b) return; aplicarEscolha(b.dataset.escolha); d.close(); });
      d.addEventListener("input", (ev) => { if (ev.target.type !== "search") return; const q = chave(ev.target.value); d.querySelectorAll("[data-escolha]").forEach((b) => { if (b.dataset.escolha) b.hidden = !!q && !chave(b.textContent).includes(q); }); }); }
    const usados = new Set(alvo.tipo === "t" ? escal.t.filter((x, i) => x && i !== alvo.i) : alvo.tipo === "p" ? escal.p : escal.d.map((x) => x.id));
    const grupos = []; escal.lista.forEach((a) => { let g = grupos.find((x) => x[0] === a.funcao); if (!g) grupos.push(g = [a.funcao, []]); g[1].push(a); });
    d.innerHTML = '<h2 class="titulo">' + (alvo.tipo === "t" ? "Escolher atleta" : alvo.tipo === "p" ? "Adicionar possibilidade" : "Adicionar dúvida ou ausência") + '</h2><input type="search" placeholder="Buscar atleta" autocomplete="off">' +
      '<div class="esc-opcoes">' + (alvo.tipo === "t" && escal.t[alvo.i] ? '<button type="button" class="esc-opcao" data-escolha="">Deixar a posição vazia</button>' : "") +
      grupos.map(([g, as]) => '<p class="secao">' + esc(plural_funcao(g)) + "</p>" + as.map((a) => '<button type="button" class="esc-opcao" data-escolha="' + esc(a.id) + '"' + (usados.has(a.id) ? " disabled" : "") + ">" + avatar(a, 80) + "<span><b>" + esc(a.nome) + "</b><small>" + esc(linhaEscal(a)) + "</small></span></button>").join("")).join("") +
      '</div><div class="editor-rodape"><button type="button" class="botao contorno" data-cancelar>Cancelar</button></div>';
    d.showModal(); pintarFotos();
  }
  function aplicarEscolha(id) {
    const al = escal.alvo; if (!al) return;
    if (al.tipo === "t") { escal.t[al.i] = id || null; if (!id) { delete escal.z[al.i]; escal.sel = null; } }
    else if (id && al.tipo === "p") escal.p.push(id);
    else if (id && al.tipo === "d") escal.d.push({ id, m: "" });
    desenharEscalacao();
  }
  function cliqueEscalacao(ev) {
    const q = (s) => ev.target.closest(s);
    if (escal.arrastou) { ev.preventDefault(); return; }
    if (q("[data-esc-tema]")) { if (window.DragonTema) window.DragonTema.alternar(); temaEscalacao(); }
    else if (q("#adv-esc-pdf")) baixarPdfEscalacao();
    else if (!soAdmin()) return;
    else if (q("[data-vaga]")) { const i = +q("[data-vaga]").dataset.vaga; if (escal.t[i]) { escal.sel = escal.sel === i ? null : i; desenharEscalacao(); } else escolherAtleta({ tipo: "t", i }); }
    else if (q("[data-trocar]")) { if (escal.sel != null) escolherAtleta({ tipo: "t", i: escal.sel }); }
    else if (q("[data-original]")) { delete escal.xy[escal.sel]; delete escal.z[escal.sel]; desenharEscalacao(); }
    else if (q("[data-pronto]")) { escal.sel = null; desenharEscalacao(); }
    else if (q("[data-restaurar]")) { escal.xy = {}; escal.z = {}; desenharEscalacao(); }
    else if (q("[data-somar]")) escolherAtleta({ tipo: q("[data-somar]").dataset.somar });
    else if (q("[data-tirar-p]")) { escal.p.splice(+q("[data-tirar-p]").dataset.tirarP, 1); desenharEscalacao(); }
    else if (q("[data-tirar-d]")) { escal.d.splice(+q("[data-tirar-d]").dataset.tirarD, 1); desenharEscalacao(); }
    else if (q("[data-tirar-tec]")) { escal.tfSrc = null; escal.tf = ""; escal.tfIm = null; escal.tfAberto = false; desenharEscalacao(); }
    else if (q("[data-tec-ok]")) { escal.tfAberto = false; desenharEscalacao(); }
    else if (q("[data-tec-ajustar]")) {
      if (escal.tfIm) { escal.tfAberto = true; desenharEscalacao(); }
      else if (escal.tf) docDeFotos("fotosq-" + DRAGON.slug(escal.equipe.elenco)).then((f) => imagemPdf(f[escal.tf.slice(6)])).then((im) => { if (im) abrirCorteTec(im, false); }).catch(() => {});
    }
    else if (q("#adv-esc-limpar")) { escal.t = Array(11).fill(null); escal.p = []; escal.d = []; escal.xy = {}; escal.z = {}; escal.sel = null; desenharEscalacao(); }
    else if (q("#adv-esc-salvar")) salvarEscalacao();
  }
  function digitouEscalacao(ev) {
    const el = ev.target; if (!soAdmin()) return;
    if (el.id === "adv-esc-formacao" && ev.type === "change") { escal.f = el.value; escal.xy = {}; escal.sel = null; desenharEscalacao(); } // formação nova: voltam as posições dela
    else if (el.dataset.zoom != null && escal.sel != null) {
      const z = limite(+el.value / 100, 0.6, 1.6), v = $('#adv-escalacao [data-vaga="' + escal.sel + '"]');
      if (z === 1) delete escal.z[escal.sel]; else escal.z[escal.sel] = z;
      if (v) v.style.setProperty("--z", z); if (el.nextElementSibling) el.nextElementSibling.textContent = Math.round(z * 100) + "%";
    }
    else if (el.id === "adv-esc-tecnico") escal.tec = el.value.trim();
    else if (el.id === "adv-esc-tec-arq" && ev.type === "change") {
      const arq = el.files[0]; el.value = ""; if (!arq) return;
      lerArquivo(arq).then(imagemPdf).then((im) => { if (!im) throw new Error("imagem inválida"); abrirCorteTec(im, true); })
        .catch(() => { $("#adv-esc-erro").textContent = "Não foi possível ler a foto do técnico."; });
    }
    else if (el.id === "adv-esc-tec-zoom" && escal.tfIm) {
      const t = escal.tfC, z1 = limite(+el.value, 0.5, 4), f = z1 / t.z; t.x = 0.5 - (0.5 - t.x) * f; t.y = 0.5 - (0.5 - t.y) * f; t.z = z1; // mantém o centro do quadro
      desenharCorteTec($("#adv-esc-tec-tela")); aplicarCorteTec();
    }
    else if (el.dataset.motivo != null && escal.d[+el.dataset.motivo]) escal.d[+el.dataset.motivo].m = el.value.trim();
  }
  async function salvarEscalacao() {
    const b = $("#adv-esc-salvar"), erro = $("#adv-esc-erro"), e = escal.equipe; if (!b || !soAdmin()) return;
    erro.textContent = ""; b.disabled = true; b.textContent = "Salvando…";
    try {
      let antes = ""; try { antes = (JSON.parse(e.escalacao || "{}") || {}).tf || ""; } catch (x) {}
      if (escal.tfSrc || (antes && !escal.tf)) {
        const doc = "fotosq-" + DRAGON.slug(e.elenco), k = "tecnico-" + DRAGON.slug(e.id);
        let pacote; try { pacote = await DRAGON.lerDoc(doc, true); } catch (x) { pacote = {}; }
        pacote.fotos = pacote.fotos || {};
        if (/^fotoq:/.test(antes)) delete pacote.fotos[antes.slice(6)];
        if (escal.tfSrc) { pacote.fotos[k] = escal.tfSrc; if (JSON.stringify(pacote).length > LIMITE_DOC) throw new Error("as fotos desta equipe passam do limite de 1 MB."); escal.tf = "fotoq:" + k; }
        await DRAGON.gravarDoc(doc, pacote); delete fotosPorElenco[doc]; escal.tfSrc = null;
      }
      const txt = pacoteEscalacao();
      await mudarBase((p) => { const l = aba(p, "EQUIPES").find((x) => DRAGON.chave(compDaEquipe(x)) === DRAGON.chave(e.competicao) && DRAGON.chave(nomeTime(x)) === DRAGON.chave(e.nome)); if (l) l["Escalação"] = txt; });
      escal.equipe = dados.equipes.find((x) => x.id === e.id) || e;
      desenharEscalacao(); aviso("Escalação salva.");
    } catch (x) { erro.textContent = x.message === "Failed to fetch" ? "Sem internet. A escalação não foi salva." : "Não foi possível salvar: " + x.message; }
    b.disabled = false; b.textContent = "Salvar escalação";
  }

  /* ----- PDF ----- */
  const scriptPdf = (src) => new Promise((ok, falha) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => falha(new Error("não foi possível carregar " + src)); document.head.appendChild(s); });
  const blobEmDataUrl = (blob) => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = falha; r.readAsDataURL(blob); });
  const imagemPdf = (src) => new Promise((ok) => { if (!src) return ok(null); const im = new Image(); if (!/^data:/.test(src)) im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  // Desenha a imagem num quadrado (PNG): "cobrir" recorta em círculo (fotos); "caber" mantém inteira com fundo transparente (escudos).
  async function quadro(src, lado, modo) {
    const im = await imagemPdf(src); if (!im) return null;
    const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d");
    try {
      if (modo === "cobrir") {
        x.beginPath(); x.arc(lado / 2, lado / 2, lado / 2, 0, Math.PI * 2); x.clip(); x.fillStyle = "#262626"; x.fillRect(0, 0, lado, lado);
        const k = lado / Math.min(im.naturalWidth, im.naturalHeight); x.drawImage(im, (lado - im.naturalWidth * k) / 2, 0, im.naturalWidth * k, im.naturalHeight * k);
      } else if (modo === "quadrado") { const k = lado / Math.min(im.naturalWidth, im.naturalHeight); x.drawImage(im, (lado - im.naturalWidth * k) / 2, 0, im.naturalWidth * k, im.naturalHeight * k);
      } else { const k = lado / Math.max(im.naturalWidth, im.naturalHeight); x.drawImage(im, (lado - im.naturalWidth * k) / 2, (lado - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); }
      return c.toDataURL("image/png");
    } catch (e) { return null; } // imagem de outro site sem permissão de leitura
  }
  const docDeFotos = (nome) => (fotosPorElenco[nome] = fotosPorElenco[nome] || DRAGON.lerDoc(nome, true).then((d) => (d && d.fotos) || {}).catch(() => { delete fotosPorElenco[nome]; return {}; }));
  async function fotoDoAtleta(a, lado) {
    if (/^fotoq:/.test(a.imagemQuadrada || "")) { const f = await docDeFotos("fotosq-" + DRAGON.slug(a.equipe)), q = await quadro(f[a.imagemQuadrada.slice(6)], lado, "quadrado"); if (q) return { src: q, quadrada: true }; }
    const r = await fotoRedonda(a, lado); return r ? { src: r, quadrada: false } : null;
  }
  async function fotoRedonda(a, lado) {
    if (/^foto:/.test(a.imagem || "")) { const f = await docDeFotos("fotos-" + DRAGON.slug(a.equipe)); return quadro(f[a.imagem.slice(5)], lado, "cobrir"); }
    return quadro(DRAGON.imagem(a.imagem, 300), lado, "cobrir");
  }
  async function escudoDaEquipe(e, lado) {
    if (/^escudo:/.test(e.imagem || "")) { const f = await docDeFotos("fotos-escudos"); return quadro(f[e.imagem.slice(7) + "-claro"] || f[e.imagem.slice(7)], lado, "caber"); }
    return quadro(DRAGON.imagem(e.imagem, 400), lado, "caber");
  }
  let recursosPdf = null; // biblioteca, fonte e fundo: carregados uma vez
  function prepararPdf() {
    if (!recursosPdf) recursosPdf = (async () => {
      if (!(window.jspdf && window.jspdf.jsPDF)) await scriptPdf("assets/jspdf.umd.min.js");
      const [fonte, fundo] = await Promise.all([fetch("assets/saira-condensed-800.ttf").then((r) => r.blob()).then(blobEmDataUrl), fetch("assets/relatorio-fundo.jpg").then((r) => r.blob()).then(blobEmDataUrl)]);
      return { fonte: fonte.split(",")[1], fundo };
    })().catch((e) => { recursosPdf = null; throw e; });
    return recursosPdf;
  }
  async function baixarPdfEscalacao() {
    const b = $("#adv-esc-pdf"), erro = $("#adv-esc-erro"), e = escal.equipe;
    erro.textContent = ""; b.disabled = true; const rotulo = b.innerHTML; b.textContent = "Gerando PDF…";
    try {
      const rec = await prepararPdf();
      const ids = [...new Set(escal.t.filter(Boolean).concat(escal.p, escal.d.map((x) => x.id)))];
      const fotos = {}; await Promise.all(ids.map(async (id) => { fotos[id] = await fotoDoAtleta(atletaDe(id), 220); }));
      const escudo = await escudoDaEquipe(e, 420);
      let fotoTec = null;
      if (escal.tfSrc) fotoTec = await quadro(escal.tfSrc, 300, "quadrado");
      else if (escal.tf) { const f = await docDeFotos("fotosq-" + DRAGON.slug(e.elenco)); fotoTec = await quadro(f[escal.tf.slice(6)], 300, "quadrado"); }
      const W = 1280, H = 723, doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "pt", format: [W, H], compress: true });
      doc.addFileToVFS("Saira800.ttf", rec.fonte); doc.addFont("Saira800.ttf", "Saira", "normal");
      const cor = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const texto = (t, x, y, o) => { doc.setFont(o.fonte || "helvetica", o.fonte === "Saira" ? "normal" : o.negrito ? "bold" : "normal"); doc.setFontSize(o.tam); doc.setTextColor(...cor(o.cor || "#141414")); doc.text(String(t), x, y, { align: o.alinhar || "left", charSpace: o.espaco || 0 }); };
      // texto que encolhe até caber na largura
      const caber = (t, x, y, larg, o) => { let tam = o.tam; doc.setFont(o.fonte || "helvetica", o.fonte === "Saira" ? "normal" : o.negrito ? "bold" : "normal"); doc.setFontSize(tam); while (tam > 6 && doc.getTextWidth(String(t)) > larg) { tam -= 0.5; doc.setFontSize(tam); } texto(t, x, y, Object.assign({}, o, { tam })); };
      const opaco = (v) => doc.setGState(new doc.GState({ opacity: v, "stroke-opacity": v }));
      const video = (a) => { const m = midia(a.video); return m ? m.externo : ""; };
      const iniciaisPdf = (a, x, y, r) => { doc.setFillColor(...cor("#262626")); doc.circle(x, y, r, "F"); texto(iniciais(a.nome), x, y + r * 0.28, { tam: r * 0.8, negrito: true, cor: "#ff8f7d", alinhar: "center" }); };
      const marcaVideo = (x, y) => { doc.setFillColor(...cor("#c8281a")); doc.circle(x, y, 7.5, "F"); doc.setFillColor(255, 255, 255); doc.triangle(x - 2.4, y - 3.6, x - 2.4, y + 3.6, x + 3.8, y, "F"); };

      doc.addImage(rec.fundo, "JPEG", 0, 0, W, H);
      texto("PROVÁVEL ESCALAÇÃO", 41, 54, { tam: 36, negrito: true });
      texto((e.nome + "  |  " + e.competicao).toUpperCase(), 41.5, 80, { tam: 14, cor: "#6b6b6b" });

      /* coluna da esquerda: equipe, formação e técnico */
      const cx = 172;
      if (escudo) doc.addImage(escudo, "PNG", cx - 80, 150, 160, 160);
      caber(e.nome.toUpperCase(), cx, 356, 250, { fonte: "Saira", tam: 40, alinhar: "center" });
      texto(escal.f.split("-").join(" - "), cx, 384, { tam: 18, cor: "#6b6b6b", alinhar: "center" });
      if (fotoTec) {
        doc.setFillColor(...cor("#f1f1f3")); doc.roundedRect(41, 566, 262, 94, 10, 10, "F");
        doc.setFillColor(...cor("#e1e1e6")); doc.roundedRect(51, 576, 74, 74, 8, 8, "F"); doc.addImage(fotoTec, "PNG", 51, 576, 74, 74);
        texto("TÉCNICO", 138, 606, { tam: 9.5, cor: "#6b6b6b", espaco: 2.2 });
        caber((escal.tec || "").toUpperCase(), 138, 634, 154, { fonte: "Saira", tam: 24 });
      } else if (escal.tec) {
        doc.setFillColor(...cor("#f1f1f3")); doc.roundedRect(41, 590, 262, 70, 10, 10, "F");
        texto("TÉCNICO", 60, 617, { tam: 9.5, cor: "#6b6b6b", espaco: 2.2 });
        caber(escal.tec.toUpperCase(), 60, 645, 226, { fonte: "Saira", tam: 24 });
      }

      /* campo */
      const fx = 390, fy = 128, fw = 436, fh = 539; // campo mais baixo: sobra espaço em cima para o goleiro passar da linha // mesma proporção do campo da referência
      doc.setFillColor(...cor("#e9e9ec")); doc.roundedRect(fx, fy, fw, fh, 14, 14, "F"); // campo monocromático (cinza)
      doc.setFillColor(...cor("#f2f2f4")); for (let i = 0; i < 8; i += 2) doc.rect(fx + 14, fy + 14 + i * (fh - 28) / 8, fw - 28, (fh - 28) / 8, "F");
      doc.setDrawColor(...cor("#b4b4bc")); doc.setLineWidth(1.3);
      doc.rect(fx + 14, fy + 14, fw - 28, fh - 28, "S"); doc.line(fx + 14, fy + fh / 2, fx + fw - 14, fy + fh / 2); doc.circle(fx + fw / 2, fy + fh / 2, 46, "S");
      [[fy + 14, 1], [fy + fh - 14, -1]].forEach(([y, s]) => { doc.rect(fx + fw / 2 - 138, Math.min(y, y + s * 84), 276, 84, "S"); doc.rect(fx + fw / 2 - 66, Math.min(y, y + s * 30), 132, 30, "S"); });
      const pos = posicoesDaEscalacao(), Q0 = 0.175 * fw, R0 = 0.072 * fw, LW = 0.235 * fw, LH = 31; // foto quadrada: 17,5% da largura do campo, como na referência
      escal.t.forEach((id, i) => {
        const x = fx + pos[i].x * fw, y = fy + 10 + pos[i].y * (fh - 20), a = atletaDe(id), z = escal.z[i] || 1, Q = Q0 * z, R = R0 * z;
        if (!a) { doc.setDrawColor(...cor("#b4b4bc")); doc.setLineWidth(1.2); doc.circle(x, y + Q0 - R0 - 2, R0 - 2, "S"); return; }
        const base = y + Q0; // a etiqueta fica sempre na mesma altura; a foto termina atrás dela
        if (fotos[id] && fotos[id].quadrada) doc.addImage(fotos[id].src, "PNG", x - Q / 2, base - Q, Q, Q);
        else if (fotos[id]) doc.addImage(fotos[id].src, "PNG", x - R, base - 2 * R - 2, R * 2, R * 2);
        else iniciaisPdf(a, x, base - R - 2, R);
        doc.setFillColor(...cor("#141414")); doc.roundedRect(x - LW / 2, base - 6, LW, LH, 4, 4, "F");
        caber(a.nome.toUpperCase(), x, base + 8.500, LW - 10, { fonte: "Saira", tam: 13.5, cor: "#ffffff", alinhar: "center" });
        texto(linhaEscal(a), x, base + 19.500, { tam: 7.5, cor: "#c4c4c4", alinhar: "center" });
        const url = video(a);
        if (url) { marcaVideo(x + LW / 2 - 9, base - 6); doc.link(x - LW / 2, base - Q, LW, Q + LH - 6, { url }); }
      });

      /* coluna da direita: possibilidades, dúvidas e ausências */
      const rx = 906, rw = 334; let y = 126;
      texto("POSSIBILIDADES", rx, y, { tam: 11, negrito: true, cor: "#c8281a", espaco: 2.6 }); y += 14;
      if (!escal.p.length) { texto("Nenhuma opção indicada.", rx, y + 14, { tam: 11, cor: "#6b6b6b" }); y += 34; }
      escal.p.slice(0, 8).forEach((id, k) => {
        const a = atletaDe(id), cw = (rw - 10) / 2, x = rx + (k % 2) * (cw + 10), cy = y + Math.floor(k / 2) * 66;
        doc.setFillColor(...cor("#f4f4f6")); doc.setDrawColor(...cor("#dcdce2")); doc.setLineWidth(0.8); doc.roundedRect(x, cy, cw, 58, 8, 8, "FD");
        if (fotos[id]) doc.addImage(fotos[id].src, "PNG", x + 7, cy + 7, 44, 44); else iniciaisPdf(a, x + 29, cy + 29, 22);
        caber(a.nome.toUpperCase(), x + 58, cy + 23, cw - 66, { fonte: "Saira", tam: 15 });
        texto(a.funcao, x + 58, cy + 35, { tam: 8.5, cor: "#6b6b6b" });
        caber([a.estatura, a.idade ? a.idade + " anos" : ""].filter(Boolean).join(" – "), x + 58, cy + 46, cw - 66, { tam: 8.5, cor: "#6b6b6b" });
        const url = video(a); if (url) { marcaVideo(x + 46, cy + 46); doc.link(x, cy, cw, 58, { url }); }
      });
      if (escal.p.length) y += Math.ceil(Math.min(8, escal.p.length) / 2) * 66 + 8;
      y = Math.max(y + 16, 330);
      texto("DÚVIDAS E AUSÊNCIAS", rx, y, { tam: 11, negrito: true, cor: "#3a3a3a", espaco: 2.6 }); y += 14;
      if (!escal.d.length) texto("Nenhuma dúvida ou ausência registrada.", rx, y + 14, { tam: 11, cor: "#6b6b6b" });
      escal.d.slice(0, 8).forEach((d) => {
        const a = atletaDe(d.id); if (y > 630) return;
        if (fotos[d.id]) doc.addImage(fotos[d.id].src, "PNG", rx, y, 30, 30); else iniciaisPdf(a, rx + 15, y + 15, 15);
        caber(a.nome.toUpperCase(), rx + 38, y + 14, 130, { fonte: "Saira", tam: 14 });
        texto(a.funcao, rx + 38, y + 25, { tam: 8, cor: "#6b6b6b" });
        if (d.m) caber(d.m, rx + rw, y + 19, 150, { tam: 10, cor: "#3a3a3a", alinhar: "right" });
        const url = video(a); if (url) doc.link(rx, y, rw, 30, { url });
        y += 38;
      });
      if (ids.some((id) => video(atletaDe(id)))) { marcaVideo(rx + 7.5, 655); texto("Clique no atleta para abrir o vídeo.", rx + 20, 658.500, { tam: 9, cor: "#6b6b6b" }); }
      doc.setProperties({ title: "Provável escalação - " + e.nome, subject: e.competicao, author: "Atlético Clube Goianiense" });
      doc.save("escalacao-" + DRAGON.slug(e.nome) + ".pdf");
    } catch (x) { erro.textContent = "Não foi possível gerar o PDF: " + (x.message || x); }
    b.disabled = false; b.innerHTML = rotulo;
  }

  /* ---------- importar fotos em massa (só administradores) ----------
     Vários arquivos de uma vez; cada arquivo é ligado ao atleta pelo nome do arquivo (ex.: "João Felipe.png").
     Dois recortes: redondo (lista e ficha; documento fotos-<elenco>, coluna "Imagem") e
     quadrado (provável escalação; documento fotosq-<elenco>, coluna "Imagem quadrada"). */
  const LIMITE_DOC = 980000; // o documento de fotos da equipe precisa caber em 1 MB
  const lerArquivo = (arq) => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => falha(new Error("não foi possível ler " + arq.name)); r.readAsDataURL(arq); });
  // Recorta em quadrado a partir do topo (rosto e busto) e reduz. Quadrada mantém o fundo transparente.
  function recortarFoto(im, lado, qualidade, quadrada, fundo) {
    const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d");
    const k = lado / Math.min(im.naturalWidth, im.naturalHeight);
    if (!quadrada) { x.fillStyle = fundo || "#262626"; x.fillRect(0, 0, lado, lado); }
    x.drawImage(im, (lado - im.naturalWidth * k) / 2, 0, im.naturalWidth * k, im.naturalHeight * k);
    if (!quadrada) return c.toDataURL("image/jpeg", qualidade);
    const webp = c.toDataURL("image/webp", qualidade);
    return /^data:image\/webp/.test(webp) ? webp : c.toDataURL("image/png");
  }
  // Tira o fundo liso (branco ou de uma cor só) de uma foto que não é transparente: apaga, a partir das bordas,
  // tudo o que tem a cor do fundo. Devolve a própria imagem se ela já for transparente ou se o fundo não for liso.
  async function removerFundo(im) {
    try {
      const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(2, Math.round(im.naturalWidth * k)), h = Math.max(2, Math.round(im.naturalHeight * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
      const px = x.getImageData(0, 0, w, h), d = px.data, borda = [];
      for (let i = 0; i < w; i++) borda.push(i, (h - 1) * w + i);
      for (let j = 1; j < h - 1; j++) borda.push(j * w, j * w + w - 1);
      if (borda.filter((p) => d[p * 4 + 3] < 250).length > borda.length * 0.05) return im; // já é transparente
      const cantos = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cantos.push(j * w + i, j * w + w - 1 - i); // cor do fundo: os dois cantos de cima
      const ref = [0, 1, 2].map((q) => cantos.reduce((s, p) => s + d[p * 4 + q], 0) / cantos.length);
      const dist = (p) => Math.max(Math.abs(d[p * 4] - ref[0]), Math.abs(d[p * 4 + 1] - ref[1]), Math.abs(d[p * 4 + 2] - ref[2]));
      const TOL = 30, topo = borda.filter((p) => p < w || p % w === 0 || p % w === w - 1);
      if (topo.filter((p) => dist(p) <= TOL).length < topo.length * 0.6) return im; // o fundo não é liso
      const fora = new Uint8Array(w * h), fila = new Int32Array(w * h); let a = 0, b = 0;
      borda.forEach((p) => { if (!fora[p] && dist(p) <= TOL) { fora[p] = 1; fila[b++] = p; } });
      while (a < b) {
        const p = fila[a++], i = p % w;
        for (const v of [i > 0 ? p - 1 : -1, i < w - 1 ? p + 1 : -1, p - w, p + w]) if (v >= 0 && v < w * h && !fora[v] && dist(v) <= TOL) { fora[v] = 1; fila[b++] = v; }
      }
      if (b > w * h * 0.97) return im; // sobraria quase nada
      for (let p = 0; p < w * h; p++) {
        if (fora[p]) { d[p * 4 + 3] = 0; continue; }
        const i = p % w; // contorno do atleta: suaviza para não ficar um fio da cor do fundo
        if ((i > 0 && fora[p - 1]) || (i < w - 1 && fora[p + 1]) || (p >= w && fora[p - w]) || (p + w < w * h && fora[p + w])) d[p * 4 + 3] = Math.min(255, Math.round(dist(p) * 255 / 90));
      }
      x.putImageData(px, 0, 0);
      const nova = await imagemPdf(c.toDataURL("image/png")); return nova || im;
    } catch (e) { return im; }
  }
  const nomeDoArquivo = (n) => DRAGON.chave(String(n).replace(/\.[a-z0-9]+$/i, "").replace(/^\d+[\s._-]+/, ""));
  // Acha o atleta pelo nome do arquivo: igual; depois, todas as palavras do nome do atleta dentro do nome do arquivo (ou o contrário).
  function atletaDoArquivo(nome, lista) {
    const k = nomeDoArquivo(nome); if (!k) return null;
    const igual = lista.find((a) => DRAGON.chave(a.nome) === k); if (igual) return igual;
    const palavras = k.split(" ");
    const cabem = lista.filter((a) => { const p = DRAGON.chave(a.nome).split(" "); return p.every((w) => palavras.includes(w)) || palavras.every((w) => p.includes(w)); });
    return cabem.length === 1 ? cabem[0] : null;
  }
  function importarFotos(equipeId) {
    const equipe = dados.equipes.find((e) => e.id === equipeId); if (!equipe || !ehEditor()) return;
    const lista = atletasDa(equipe);
    let caixa = $("#adv-editor");
    if (!caixa) { caixa = document.createElement("dialog"); caixa.id = "adv-editor"; caixa.className = "editor"; $("#adv-camadas").appendChild(caixa); }
    caixa.innerHTML = '<form method="dialog" id="adv-form-editor" autocomplete="off"><h2 class="titulo">Importar fotos — ' + esc(equipe.nome) + "</h2>" +
      '<p class="suave">Escolha várias fotos de uma vez. O app liga cada arquivo ao atleta pelo nome do arquivo (ex.: <b>João Felipe.png</b>); o que não achar, você indica na lista.</p>' +
      '<fieldset class="fotos-tipo"><legend>Recorte</legend>' +
      '<label><input type="radio" name="adv-fotos-tipo" value="r" checked><span><b>Redondo</b> — lista do elenco e ficha do atleta</span></label>' +
      '<label><input type="radio" name="adv-fotos-tipo" value="q"><span><b>Quadrado</b> — provável escalação (mantém fundo transparente)</span></label>' +
      '<label><input type="radio" name="adv-fotos-tipo" value="rq"><span><b>Os dois</b> — a mesma foto nos dois recortes</span></label>' + fundosHtml(fundoGuardado()) + '<small class="suave">O fundo vale para o recorte redondo, em fotos com fundo transparente.</small>' +
      '<label><input type="checkbox" id="adv-fotos-semfundo" checked><span><b>Remover o fundo liso das fotos</b> — para fotos com fundo branco ou de uma cor só; as que já são transparentes ficam como estão</span></label></fieldset>' +
      '<div class="editor-rodape" style="justify-content:flex-start"><label class="botao" for="adv-fotos-arquivos">Escolher fotos<input type="file" id="adv-fotos-arquivos" accept="image/*" multiple hidden></label><span class="suave" id="adv-fotos-conta"></span></div>' +
      '<div class="fotos-lista" id="adv-fotos-lista" hidden></div>' +
      '<p class="entrada-erro" id="adv-editor-erro" role="alert"></p><div class="editor-rodape"><button type="button" class="botao contorno" id="adv-editor-cancelar">Fechar</button><button type="submit" class="botao" id="adv-editor-salvar" disabled>Importar</button></div></form>';
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-salvar"), caixaLista = $("#adv-fotos-lista"), conta = $("#adv-fotos-conta");
    let itens = [], fundo = fundoGuardado(); // itens: { arq, im, src, atletaId }
    ligarFundos(caixa, (c) => { fundo = c; });
    const opcoes = (sel) => '<option value="">— não importar —</option>' + lista.map((a) => '<option value="' + esc(a.id) + '"' + (a.id === sel ? " selected" : "") + ">" + esc(a.nome) + "</option>").join("");
    const pintar = () => {
      caixaLista.hidden = !itens.length;
      caixaLista.innerHTML = itens.map((it, i) => '<div class="fotos-item' + (it.atletaId ? "" : " sem") + '"><img alt="" src="' + it.src + '"><span>' + esc(it.arq.name) + '</span><select data-item="' + i + '" aria-label="Atleta desta foto">' + opcoes(it.atletaId) + "</select></div>").join("");
      const n = itens.filter((it) => it.atletaId).length;
      conta.textContent = itens.length ? plural(n, "foto ligada", "fotos ligadas") + " de " + itens.length : "";
      botao.disabled = !n;
    };
    $("#adv-editor-cancelar").onclick = () => caixa.close();
    caixaLista.onchange = (ev) => { const s = ev.target.closest("select[data-item]"); if (!s) return; itens[+s.dataset.item].atletaId = s.value; pintar(); };
    $("#adv-fotos-arquivos").onchange = async (ev) => {
      const arquivos = [...ev.target.files]; ev.target.value = ""; if (!arquivos.length) return;
      erro.textContent = ""; conta.textContent = "Lendo as fotos…";
      const usados = new Set(itens.map((it) => it.atletaId).filter(Boolean)), falhas = [];
      for (const arq of arquivos) {
        try {
          const src = await lerArquivo(arq), im = await imagemPdf(src); if (!im) throw new Error("imagem inválida");
          const a = atletaDoArquivo(arq.name, lista), id = a && !usados.has(a.id) ? a.id : ""; if (id) usados.add(id);
          itens.push({ arq, im, src, atletaId: id });
        } catch (e) { falhas.push(arq.name); }
      }
      itens.sort((x, y) => (x.atletaId ? 1 : 0) - (y.atletaId ? 1 : 0)); // as sem atleta ficam no topo
      if (falhas.length) erro.textContent = "Não foi possível ler: " + falhas.join(", ") + ".";
      pintar();
    };
    $("#adv-form-editor").onsubmit = async (ev) => {
      ev.preventDefault();
      const tipo = (caixa.querySelector('input[name="adv-fotos-tipo"]:checked') || {}).value || "r";
      const porAtleta = new Map(); itens.forEach((it) => { if (it.atletaId) porAtleta.set(it.atletaId, it); }); // repetido: vale a última foto
      if (!porAtleta.size) return;
      erro.textContent = ""; botao.disabled = true; botao.textContent = "Importando…";
      try {
        const tirar = $("#adv-fotos-semfundo").checked;
        for (const [, it] of porAtleta) it.usar = tirar ? it.limpa || (it.limpa = await removerFundo(it.im)) : it.im;
        const elenco = DRAGON.slug(equipe.elenco), mudancas = []; // [atleta, coluna, valor]
        const gravar = async (quadrada) => {
          const doc = (quadrada ? "fotosq-" : "fotos-") + elenco, prefixo = quadrada ? "fotoq:" : "foto:", atual = (a) => (quadrada ? a.imagemQuadrada : a.imagem) || "";
          let pacote; try { pacote = await DRAGON.lerDoc(doc, true); } catch (e) { pacote = {}; }
          pacote.fotos = pacote.fotos || {};
          for (const [id] of porAtleta) { const a = lista.find((x) => x.id === id), v = atual(a); if (v.startsWith(prefixo)) delete pacote.fotos[v.slice(prefixo.length)]; }
          const base = JSON.parse(JSON.stringify(pacote.fotos)); let coube = false, novas;
          for (const [lado, q] of quadrada ? [[400, 0.86], [320, 0.8], [260, 0.72]] : [[480, 0.82], [400, 0.72], [320, 0.62]]) { // encolhe até o documento caber
            pacote.fotos = Object.assign({}, base); novas = [];
            for (const [id, it] of porAtleta) { const a = lista.find((x) => x.id === id), k = DRAGON.slug(a.nome) + "-" + Date.now().toString(36); pacote.fotos[k] = recortarFoto(it.usar || it.im, lado, q, quadrada, fundo); novas.push([a, quadrada ? "Imagem quadrada" : "Imagem", prefixo + k]); }
            if (JSON.stringify(pacote).length <= LIMITE_DOC) { coube = true; break; }
          }
          if (!coube) throw new Error("as fotos " + (quadrada ? "quadradas" : "redondas") + " desta equipe passam do limite de 1 MB. Envie menos fotos por vez ou arquivos menores.");
          await DRAGON.gravarDoc(doc, pacote); delete fotosPorElenco[doc]; mudancas.push(...novas);
        };
        if (tipo !== "q") await gravar(false);
        if (tipo !== "r") await gravar(true);
        await mudarBase((p) => { const atl = aba(p, "ADVERSÁRIOS"); mudancas.forEach(([a, coluna, valor]) => { const l = atl.find((x) => DRAGON.chave(x["Adversário"]) === a.equipeChave && DRAGON.chave(x.Atleta) === DRAGON.chave(a.nome)); if (l) l[coluna] = valor; }); });
        caixa.close(); redesenhar();
        aviso(plural(porAtleta.size, "foto importada", "fotos importadas") + " (" + (tipo === "r" ? "recorte redondo" : tipo === "q" ? "recorte quadrado" : "os dois recortes") + ").");
      } catch (e) { erro.textContent = e.message === "Failed to fetch" ? "Sem internet. Nada foi importado." : "Não foi possível importar: " + e.message; botao.disabled = false; }
      botao.textContent = "Importar";
    };
    caixa.showModal();
  }

  /* ---------- bolas paradas: prancheta por lance (atletas, adversários, setas) + PDF ---------- */
  // Campo em metros: x de 0 a 68 (largura), y a partir da linha de fundo. Cada lance é um desenho parado.
  const BP_F = { z: ["Zona", "zona", "zona"], i: ["Individual", "individual", "individuais"], q: ["Bloqueio", "bloqueio", "bloqueios"], r: ["Rebote", "rebote", "rebotes"], b: ["Barreira", "", ""], g: ["Goleiro", "", ""], s: ["Sem função", "", ""] };
  const BP_TIPOS = { esc: "Escanteio", lat: "Falta lateral", dir: "Falta direta", arr: "Arremesso lateral" };
  const BP_TERCOS = { p: "Primeiro terço", m: "Terço intermediário", u: "Último terço" }; // altura do campo mostrada no arremesso lateral
  const BP_CORES = [["#c8281a", "Vermelho"], ["auto", "Preto ou branco"], ["#f5b301", "Amarelo"], ["#2f7df6", "Azul"], ["#19a05a", "Verde"]];
  // Campos da análise escrita de cada lance (aparecem na tela e no PDF).
  const BP_ANS = { ofe: [["est", "Estrutura"], ["mov", "Movimentações"], ["zon", "Zona de ataque"], ["reb", "Rebote"], ["tra", "Comportamento em transições"], ["obs", "Observação"]],
    def: [["est", "Estrutura"], ["ref", "Referências de marcação"], ["reb", "Rebote"], ["seg", "Segunda bola"], ["obs", "Observação"]] }; // os campos mudam com a fase do lance
  const bpAn = (l) => BP_ANS[l.fase] || BP_ANS.def;
  // Papéis no lance, com os atletas vinculados: uns para a bola parada ofensiva, outros para a defensiva.
  const BP_PAP = { ofe: [["bat", "Batedor"], ["fin", "Finalizador"], ["blo", "Bloqueadores"], ["reb", "Rebotes"]], def: [["lin", "Linha de defensores"], ["blo", "Bloqueios"], ["reb", "Rebotes"]] };
  const BP_BATIDAS = { a: "Batida aberta", f: "Batida fechada", c: "Batida curta" };
  const BP_H = 42, BP_TOPO = 30, BP_MAX = 12;
  // Marcações prontas (lado direito; no esquerdo, espelha): função + posição dos dez de linha.
  const BP_PRONTAS = {
    "6-2-2": "z25,6.4 z30,6.4 z35,6.4 z40,6.4 z29.5,11 z37.5,11 i45.4,6.6 i43.4,12.2 r29.5,20.5 r45.5,19.5",
    "5-3-2": "z26,6.2 z30.5,6.2 z35,6.2 z39.5,6.2 z34,10.8 i44.5,7 i41,12.4 i28.5,12.2 r30,20.5 r45,19.5",
    "4-4-2": "z27.5,6.2 z32.5,6.2 z37.5,6.2 z42.5,6.2 i46,9 i40.5,12.6 i34,13 i28,12.4 r30,20.5 r45,19.5",
    "Individual": "i26,7 i30.5,9.5 i35,7 i39.5,9.5 i44,7 i28,13 i34,13.4 i40.5,13 r30,20.5 r45,19.5",
    "Zona": "z24,6.2 z28.5,6.2 z33,6.2 z37.5,6.2 z42,6.2 z28.5,10.8 z34,10.8 z39.5,10.8 r30,20.5 r45,19.5",
    "Barreira": "z19,9.5 z25.5,9.5 z46.5,9.5 z52.5,9.5 b35.7,17.1 b37.6,16.8 b39.5,16.5 b41.4,16.2 i30,14 r26.5,22.5"
  };
  const BP_ADV = { esc: "31.4,2.3 27,15.8 33.5,16 40,15.8 46.2,13.2 48.4,7.4 55,4.6 66.2,2.6 35,25 35,36", dir: "22.3,13.2 28.8,13.2 33.6,11.6 49.6,13.2 55.6,13.2 30.6,18.2 39.2,28 43,28.2 22,26.5 34,38", lat: "31.4,2.3 27,15.8 33.5,16 40,15.8 46.2,13.2 48.4,7.4 52,12 61.2,22.6 35,25 35,36", arr: "31.4,6 27,15.8 33.5,16 40,15.8 46.2,13.2 50,18 56,14 69.5,21 58,24 35,33" };
  const BP_BOLA = { esc: [67.6, 0.4], dir: [41, 25.5], lat: [62.5, 21], arr: [68, 20] };
  const bp = { equipe: null, lista: [], lances: [], i: 0, sel: null, ferr: "mover", cor: "#c8281a", traco: 0 }; // ferr: mover | seta | quad | circ; traco: 0 contínuo, 1 tracejado
  const bpAtleta = (id) => bp.lista.find((a) => a.id === id) || null;
  const bpCurto = (nome) => { const p = String(nome).trim().split(/\s+/); const n = nome.length <= 9 || p.length < 2 ? nome : p[p.length - 1]; return n.length > 9 ? n.slice(0, 8) + "." : n; };
  const bpNum = (v, a, b, padrao) => (isFinite(+v) ? +limite(+v, a, b).toFixed(2) : padrao);
  const bpXY = (p, padrao) => (Array.isArray(p) ? [bpNum(p[0], -1.5, 69.5, padrao[0]), bpNum(p[1], -2.5, BP_H - 0.5, padrao[1])] : padrao.slice());

  const bpHex = (v, padrao) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v.toLowerCase() : padrao);
  function bpCamLer(c) {
    const um = (q, modos, cor) => (q && modos.includes(q.m) ? { m: q.m, c1: bpHex(q.c1, cor), c2: bpHex(q.c2, "#ffffff") } : null), out = {};
    const t = um(c && c.t, ["f", "l", "v"], "#1d4ed8"), a = um(c && c.a, ["l", "v"], "#c8281a"); if (t) out.t = t; if (a) out.a = a; return out;
  }
  function bpLer(equipe) {
    let g = []; try { g = JSON.parse(equipe.bolasParadas || "[]") || []; } catch (e) {}
    const c = (!Array.isArray(g) && g.capa) || {}; bp.capa = { rod: String(c.rod || "").slice(0, 40), est: String(c.est || "").slice(0, 80), data: String(c.data || "").slice(0, 40) };
    return (Array.isArray(g) ? g : Array.isArray(g.lances) ? g.lances : []).slice(0, BP_MAX).map((l) => {
      const tipo = BP_TIPOS[l.tipo] ? l.tipo : "esc";
      return { n: String(l.n || ""), tipo, fase: l.fase === "ofe" ? "ofe" : "def", lado: l.lado === "e" ? "e" : "d", bola: bpXY(l.bola, BP_BOLA[tipo]),
        at: (l.at || []).filter((a) => a && bpAtleta(a.id)).map((a) => ({ id: a.id, f: BP_F[a.f] ? a.f : "s", x: bpNum(a.x, -1.5, 69.5, 34), y: bpNum(a.y, -2.5, BP_H - 0.5, 20), d: a.d ? 1 : 0, g: bpNum(a.g, -180, 180, 0), n: String(a.n || "").replace(/[^0-9A-Za-z]/g, "").slice(0, 2) })),
        adv: (l.adv || []).map((a, k) => ({ n: String(a.n == null ? k + 1 : a.n).slice(0, 2), x: bpNum(a.x, -1.5, 69.5, 34), y: bpNum(a.y, -2.5, BP_H - 0.5, 28), g: bpNum(a.g, -180, 180, 0) })),
        setas: (l.setas || []).map((t) => ({ a: bpXY(t.a, [30, 20]), b: bpXY(t.b, [36, 14]), c: bpXY(t.c, [33, 17]), cor: /^#[0-9a-f]{6}$/i.test(t.cor || "") ? t.cor : "auto", tr: t.tr ? 1 : 0, e: bpNum(t.e, 1, 8, 3), sp: t.sp ? 1 : 0 })),
        formas: (l.formas || []).map((t) => ({ t: t.t === "c" ? "c" : "q", a: bpXY(t.a, [28, 18]), b: bpXY(t.b, [36, 24]), cor: /^#[0-9a-f]{6}$/i.test(t.cor || "") ? t.cor : "auto", tr: t.tr ? 1 : 0, ch: t.ch ? 1 : 0, e: bpNum(t.e, 1, 8, 2.5), op: bpNum(t.op, 0.05, 1, 0.18) })),
        obs: String(l.obs || ""), an: Object.fromEntries(["est", "mov", "zon", "reb", "tra", "ref", "seg"].map((k) => [k, String((l.an && l.an[k]) || "").slice(0, 400)])), pap: Object.fromEntries(["bat", "fin", "blo", "reb", "lin"].map((k) => [k, [...new Set((l.pap && Array.isArray(l.pap[k]) ? l.pap[k] : []).filter(bpAtleta))]])), tobs: String(l.tobs || "").slice(0, 120), est: l.est === "a" || l.est === "b" ? l.est : "", terco: l.terco === "p" || l.terco === "m" ? l.terco : "u", bat: BP_BATIDAS[l.bat] ? l.bat : "", video: String(l.video || ""), cone: l.cone ? 1 : 0, circ: l.circ ? 1 : 0, fig: l.fig === 2 ? 2 : l.fig ? 1 : 0, so: l.so ? 1 : 0, cam: bpCamLer(l.cam) };
    });
  }
  const bpPontos = (txt) => txt.split(" ").map((p) => { const f = /^[a-z]/.test(p) ? p[0] : "", n = p.slice(f ? 1 : 0).split(","); return { f, x: +n[0], y: +n[1] }; });
  // Aplica uma marcação pronta aos atletas de linha do lance (o goleiro vai para o gol).
  function bpPronta(l, nome) {
    const pts = bpPontos(BP_PRONTAS[nome]), esp = (x) => (l.lado === "e" ? 68 - x : x); let k = 0;
    l.at.forEach((a) => {
      if (a.f === "g") { a.x = esp(nome === "Barreira" ? 32.6 : 34.6); a.y = 1.2; return; }
      const p = pts[k++]; a.d = 0;
      if (p) { a.f = p.f; a.x = esp(p.x); a.y = p.y; } else { a.f = "s"; a.x = esp(20 + k * 2.5); a.y = 30; }
    });
  }
  function bpNomeNovo(tipo, fase) {
    const base = BP_TIPOS[tipo] + (fase === "ofe" ? (/^(esc|arr)$/.test(tipo) ? " ofensivo" : " ofensiva") : /^(esc|arr)$/.test(tipo) ? " defensivo" : " defensiva");
    return base + " " + (bp.lances.filter((l) => l.tipo === tipo && l.fase === fase).length + 1);
  }
  function bpNovo(tipo) {
    const l = { n: bpNomeNovo(tipo, "def"), tipo, fase: "def", lado: "d", bola: BP_BOLA[tipo].slice(), at: [], adv: [], setas: [], formas: [], obs: "", an: {}, pap: {}, video: "", cone: tipo === "dir" ? 1 : 0, circ: tipo === "dir" ? 1 : 0 };
    // atletas: os onze da provável escalação salva; sem ela, um goleiro e os primeiros do elenco
    let ids = []; try { ids = ((JSON.parse(bp.equipe.escalacao || "{}") || {}).t || []).filter(bpAtleta); } catch (e) {}
    if (ids.length < 11) { const gol = bp.lista.filter((a) => /goleir/i.test(a.funcao)), linha = bp.lista.filter((a) => !/goleir/i.test(a.funcao)); ids = gol.slice(0, 1).concat(linha).slice(0, 11).map((a) => a.id); }
    l.at = ids.map((id, k) => ({ id, f: k ? "s" : "g", x: 34, y: 20, d: 0 }));
    bpPronta(l, tipo === "dir" ? "Barreira" : "6-2-2");
    l.adv = bpPontos(BP_ADV[tipo]).map((p, k) => ({ n: String(k + 2), x: p.x, y: p.y }));
    return l;
  }
  function bpEspelhar(l) {
    const e = (p) => { p[0] = +(68 - p[0]).toFixed(2); };
    e(l.bola); l.at.concat(l.adv).forEach((a) => { a.x = +(68 - a.x).toFixed(2); if (a.g) a.g = -a.g; }); l.setas.forEach((t) => { e(t.a); e(t.b); e(t.c); }); (l.formas || []).forEach((t) => { e(t.a); e(t.b); });
  }
  // Atletas em zona na mesma altura aparecem ligados por uma linha.
  function bpElos(l) {
    const filas = [];
    l.at.filter((a) => a.f === "z").sort((p, q) => p.y - q.y).forEach((a) => { const f = filas.find((x) => Math.abs(x[0].y - a.y) < 2.4); if (f) f.push(a); else filas.push([a]); });
    return filas.filter((f) => f.length > 1).map((f) => f.sort((p, q) => p.x - q.x));
  }
  // Quanto do gol (7,32 m) a barreira cobre, visto da bola.
  function bpCobertura(l) {
    const bx = l.bola[0], by = l.bola[1], ints = [];
    l.at.forEach((a) => {
      if (a.f !== "b" || a.d || a.y >= by - 0.5) return;
      const k = by / (by - a.y), lo = bx + (a.x - 0.4 - bx) * k, hi = bx + (a.x + 0.4 - bx) * k;
      if (hi > 30.34 && lo < 37.66) ints.push([Math.max(lo, 30.34), Math.min(hi, 37.66)]);
    });
    ints.sort((p, q) => p[0] - q[0]); let soma = 0, fim = -1;
    ints.forEach(([a, b]) => { if (b > fim) { soma += b - Math.max(a, fim); fim = b; } });
    return Math.round((soma / 7.32) * 100);
  }
  const bpTexto = (l, k) => (k === "obs" ? l.obs : (l.an && l.an[k]) || "") || "";
  const bpPap = (l, k) => (l.pap && l.pap[k]) || [];
  // Linhas da análise que têm conteúdo: primeiro os papéis (com os nomes dos atletas), depois os textos.
  const bpLinhas = (l) => BP_PAP[l.fase].map(([k, n]) => [n, bpPap(l, k).map((id) => (bpAtleta(id) || {}).nome).filter(Boolean).join(", ")]).concat(bpAn(l).map(([k, n]) => [n, bpTexto(l, k).trim()])).filter((x) => x[1]);
  // Estatura média dos atletas de linha do lance (o goleiro não entra) e a classificação escolhida: "Estatura nas bolas paradas: 175 cm - Alta".
  function bpEstatura(l) {
    const cm = l.at.filter((a) => a.f !== "g").map((a) => (bpAtleta(a.id) || {}).estaturaCm).filter(Boolean);
    return cm.length ? { cm: Math.round(cm.reduce((s, v) => s + v, 0) / cm.length), cls: l.est === "a" ? "Alta" : l.est === "b" ? "Baixa" : "" } : null;
  }
  function bpContagem(l) { const n = {}; l.at.forEach((a) => { n[a.f] = (n[a.f] || 0) + 1; }); n.dt = l.at.filter((a) => a.f === "b" && a.d).length; n.bar = (n.b || 0) - n.dt; return n; }
  // Título automático: "6 zona · 2 individuais · 2 rebotes" e a linha de apoio.
  function bpTitulo(l) {
    const n = bpContagem(l), em = (k) => (n[k] ? n[k] + " " + BP_F[k][n[k] > 1 ? 2 : 1] : "");
    const tipo = (BP_TIPOS[l.tipo] + (l.fase === "ofe" ? (/^(esc|arr)$/.test(l.tipo) ? " ofensivo" : " ofensiva") : /^(esc|arr)$/.test(l.tipo) ? " defensivo" : " defensiva") + " · lado " + (l.lado === "e" ? "esquerdo" : "direito")) + (l.tipo === "arr" ? " · " + BP_TERCOS[l.terco || "u"].toLowerCase() : "") + (l.bat ? " · " + BP_BATIDAS[l.bat].toLowerCase() : "");
    const nomeTipo = BP_TIPOS[l.tipo] + (l.fase === "ofe" ? (/^(esc|arr)$/.test(l.tipo) ? " ofensivo" : " ofensiva") : /^(esc|arr)$/.test(l.tipo) ? " defensivo" : " defensiva");
    if (l.fase === "ofe") return { t: "", s: "", tipo, nomeTipo };
    const t = [em("z"), em("i"), em("q"), em("r"), n.bar ? n.bar + " na barreira" : "", n.dt ? n.dt + (n.dt > 1 ? " deitados" : " deitado") : ""].filter(Boolean).join(" · ");
    const s = [n.z && n.i ? "Marcação mista · base " + (n.z >= n.i ? "zonal" : "individual") : n.z ? "Marcação por zona" : n.i ? "Marcação individual" : "", n.bar ? "barreira cobre " + bpCobertura(l) + "% do gol" : "", l.tipo === "arr" ? BP_TERCOS[l.terco || "u"].toLowerCase() : ""].filter(Boolean).join(" · ");
    return { t, s: s ? s[0].toUpperCase() + s.slice(1) : "", tipo, nomeTipo };
  }

  // Desenho do lance em SVG. o.claro: versão clara (PDF); o.mini: miniatura (sem nomes); o.editar: mostra as alças da seta escolhida.
  function bpSvg(l, o) {
    o = o || {}; const cl = !!o.claro, m = 10, H = BP_H * m, topo = o.topo == null ? BP_TOPO : o.topo, R = o.mini ? 17 : 13;
    const ln = cl ? "#b4b4bc" : "rgba(255,255,255,.22)", f1 = cl ? "#f2f2f4" : "#1f1f1f", f2 = cl ? "#e9e9ec" : "#181818", neutro = cl ? "#141414" : "#ffffff";
    const X = (v) => (v * m).toFixed(1), P = (p) => X(p[0]) + " " + X(p[1]);
    let s = '<svg class="bp-svg" viewBox="-20 ' + -topo + " 720 " + (H + topo) + '"' + (o.px ? ' width="' + o.px + '" height="' + Math.round((o.px * (H + topo)) / 720) + '"' : "") + ' xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle">';
    for (let i = -2; i < H / 55; i++) s += '<rect x="-20" y="' + i * 55 + '" width="720" height="55" fill="' + (i % 2 ? f1 : f2) + '"/>';
    const L = (d) => '<path d="' + d + '" fill="none" stroke="' + ln + '" stroke-width="2"/>';
    const terco = l.tipo === "arr" ? l.terco || "u" : "u"; // arremesso lateral: primeiro terço (gol embaixo), intermediário (meio-campo) ou último (gol em cima)
    const area = L("M0 " + H + "V0H680V" + H) + L("M138.4 0V165H541.6V0") + L("M248.4 0V55H431.6V0") + L("M303.4 0V-16H376.6V0") + L("M266.9 165A91.5 91.5 0 0 0 413.1 165") + L("M0 10A10 10 0 0 0 10 0") + L("M670 0A10 10 0 0 0 680 10") + '<circle cx="340" cy="110" r="2.5" fill="' + ln + '"/>';
    s += terco === "m" ? L("M0 " + -topo + "V" + H) + L("M680 " + -topo + "V" + H) + L("M0 " + H / 2 + "H680") + '<circle cx="340" cy="' + H / 2 + '" r="91.5" fill="none" stroke="' + ln + '" stroke-width="2"/><circle cx="340" cy="' + H / 2 + '" r="2.5" fill="' + ln + '"/>'
      : terco === "p" ? '<g transform="translate(0 ' + H + ') scale(1 -1)">' + area + "</g>" : area;
    if (l.cone && terco === "u") s += '<path d="M' + P(l.bola) + 'L303.4 0H376.6Z" fill="' + (cl ? "rgba(200,40,26,.10)" : "rgba(255,255,255,.07)") + '"/><path d="M' + P(l.bola) + "L303.4 0M" + P(l.bola) + 'L376.6 0" stroke="' + ln + '" stroke-dasharray="5 5" fill="none"/>';
    if (l.circ) s += '<circle cx="' + X(l.bola[0]) + '" cy="' + X(l.bola[1]) + '" r="91.5" fill="none" stroke="#c8281a" stroke-width="2" stroke-dasharray="7 6"/>' + (o.mini ? "" : '<text x="' + X(l.bola[0]) + '" y="' + (l.bola[1] * m + 108).toFixed(1) + '" font-size="13" fill="#c8281a">9,15 m</text>');
    const PRETO = cl ? "#141414" : "#ffffff", AMAR = "#f5b301", VERM = "#c8281a", CINZA = "#8a8a8a"; // no tema escuro o "preto" vira branco, para aparecer
    const T = { z: [cl ? "#141414" : "#111", "#fff", PRETO, ""], i: ["#fff", "#141414", AMAR, ""], q: ["#fff", "#141414", AMAR, ""], r: ["#8a8a8a", "#fff", VERM, ""], b: ["#3a3a3a", "#fff", AMAR, ""], g: [cl ? "#fff" : "#111", cl ? "#141414" : "#fff", CINZA, ""], s: [cl ? "#c9c9cf" : "#555", cl ? "#141414" : "#fff", cl ? "#c9c9cf" : "#555", ""] };
    // Marcador em forma de jogador visto de cima (camisa na cor da função); o time analisado olha para fora do gol que defende.
    const boneco = (k, x, y, c, txt, sel, vira, giro) => '<g data-k="' + k + '" class="bp-pega">' + (sel ? '<circle cx="' + X(x) + '" cy="' + X(y) + '" r="21" fill="none" stroke="#c8281a" stroke-width="2.5"/>' : "") +
      '<g transform="translate(' + X(x) + " " + X(y) + ")" + (giro ? " rotate(" + giro + ")" : "") + " scale(1 " + (vira ? -1 : 1) + ')"><ellipse cx="-5" cy="9" rx="3.2" ry="5.5" fill="#1a1a1a"/><ellipse cx="5" cy="9" rx="3.2" ry="5.5" fill="#1a1a1a"/><ellipse cx="-13.5" cy="3" rx="4" ry="6.5" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="1.2"/><ellipse cx="13.5" cy="3" rx="4" ry="6.5" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="1.2"/>' +
      '<ellipse cx="0" cy="0" rx="14" ry="8.5" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="1.5" stroke-dasharray="' + c[3] + '"/><circle cx="0" cy="0.5" r="7.2" fill="#262626" stroke="#fff" stroke-width="1"/></g><text x="' + X(x) + '" y="' + (y * m + 3.6).toFixed(1) + '" font-size="8.5" fill="#fff">' + esc(txt) + "</text></g>";
    const fig = l.fig === 1 && !o.mini, comFoto = l.fig === 2 && !o.mini, ofe = l.fase === "ofe";
    // Camisas: a da equipe pode seguir a cor da função ou ser escolhida (lisa ou listrada); a da oposição é sempre escolhida.
    const cT = bpCam(l, "t"), cA = bpCam(l, "a");
    const luz = (h) => (parseInt(h.slice(1, 3), 16) * 0.299 + parseInt(h.slice(3, 5), 16) * 0.587 + parseInt(h.slice(5, 7), 16) * 0.114) / 255;
    const tinta = (q, id) => (fig && q.m === "v" ? "url(#" + id + ")" : q.c1), borda = (h) => (cl ? (luz(h) > 0.75 ? "#141414" : h) : luz(h) < 0.25 ? "#ffffff" : h);
    if (fig) s += "<defs>" + [[cT, "adv-bp-cam-t"], [cA, "adv-bp-cam-a"]].filter((x) => x[0].m === "v").map(([q, id]) => '<pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="' + q.c1 + '"/><rect width="3.5" height="7" fill="' + q.c2 + '"/></pattern>').join("") + "</defs>";
    const corAdv = [tinta(cA, "adv-bp-cam-a"), luz(cA.c1) > 0.6 ? "#141414" : "#fff", borda(cA.c1), ""];
    const ANEL = { z: [PRETO, ""], i: [AMAR, ""], q: [AMAR, ""], r: [VERM, ""], b: [AMAR, ""], g: [CINZA, ""], s: [cl ? "#c9c9cf" : "#555555", ""] };
    const corAt = (c) => (!fig && cT.m !== "f" ? [c[0], c[1], cT.c1, ""] : fig && cT.m !== "f" ? [tinta(cT, "adv-bp-cam-t"), c[1], c[2] === AMAR || c[2] === VERM || c[2] === CINZA ? c[2] : borda(cT.c1), c[3]] : c);
    // Foto redonda do atleta com um anel em volta (cor da função ou a cor escolhida).
    const retrato = (k, x, y, src, anel, sel, num) => '<g data-k="' + k + '" class="bp-pega">' + (sel ? '<circle cx="' + X(x) + '" cy="' + X(y) + '" r="23" fill="none" stroke="#c8281a" stroke-width="2.5"/>' : "") +
      '<image href="' + src + '" x="' + (x * m - 16).toFixed(1) + '" y="' + (y * m - 16).toFixed(1) + '" width="32" height="32"/><circle cx="' + X(x) + '" cy="' + X(y) + '" r="16.4" fill="none" stroke="' + anel[0] + '" stroke-width="2.2" stroke-dasharray="' + anel[1] + '"/>' +
      (num ? '<circle cx="' + (x * m + 12.5).toFixed(1) + '" cy="' + (y * m + 12.5).toFixed(1) + '" r="7.2" fill="#141414" stroke="#fff" stroke-width="1.2"/><text x="' + (x * m + 12.5).toFixed(1) + '" y="' + (y * m + 15.4).toFixed(1) + '" font-size="8" fill="#fff">' + esc(num) + "</text>" : "") + "</g>";
    const ficha = (k, x, y, c, txt, sel, giro) => fig ? boneco(k, x, y, c, txt, sel, /^adv/.test(k) !== ofe, giro) : '<g data-k="' + k + '" class="bp-pega">' + (sel ? '<circle cx="' + X(x) + '" cy="' + X(y) + '" r="' + (R + 5) + '" fill="none" stroke="#c8281a" stroke-width="2.5"/>' : "") +
      '<circle cx="' + X(x) + '" cy="' + X(y) + '" r="' + R + '" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="' + (o.mini ? 2.5 : 1.8) + '" stroke-dasharray="' + c[3] + '"/>' + (o.mini ? "" : '<text x="' + X(x) + '" y="' + (y * m + 4.4).toFixed(1) + '" font-size="11.5" fill="' + c[1] + '">' + esc(txt) + "</text>") + "</g>";
    let alcas = "";
    (l.formas || []).forEach((t, k) => { // quadrado (retângulo) ou círculo (elipse) dentro da caixa a–b
      const x0 = Math.min(t.a[0], t.b[0]) * m, y0 = Math.min(t.a[1], t.b[1]) * m, w = Math.abs(t.b[0] - t.a[0]) * m, h = Math.abs(t.b[1] - t.a[1]) * m, cor = t.cor === "auto" ? neutro : t.cor;
      const geo = t.t === "c" ? 'ellipse cx="' + (x0 + w / 2).toFixed(1) + '" cy="' + (y0 + h / 2).toFixed(1) + '" rx="' + (w / 2).toFixed(1) + '" ry="' + (h / 2).toFixed(1) + '"' : 'rect x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"';
      s += '<g data-k="forma:' + k + '"><' + geo + ' fill="' + (t.ch ? cor : "none") + '" fill-opacity="' + (t.op || 0.18) + '" stroke="' + cor + '" stroke-width="' + (t.e || 2.5) + '"' + (t.tr ? ' stroke-dasharray="9 7"' : "") + '/><' + geo + ' class="bp-pega" fill="' + (t.ch ? "transparent" : "none") + '" stroke="transparent" stroke-width="16"/></g>';
      if (o.editar && bp.sel === "forma:" + k) alcas += '<circle class="bp-pega" data-k="h:a" cx="' + X(t.a[0]) + '" cy="' + X(t.a[1]) + '" r="7" fill="#fff" stroke="#141414" stroke-width="2"/><circle class="bp-pega" data-k="h:b" cx="' + X(t.b[0]) + '" cy="' + X(t.b[1]) + '" r="7" fill="#fff" stroke="#141414" stroke-width="2"/>';
    });
    l.setas.forEach((t, k) => { // curva: "c" é o ponto por onde a seta passa no meio
      const q = [2 * t.c[0] - (t.a[0] + t.b[0]) / 2, 2 * t.c[1] - (t.a[1] + t.b[1]) / 2], cor = t.cor === "auto" ? neutro : t.cor;
      const dx = t.b[0] - q[0], dy = t.b[1] - q[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, bx = t.b[0] * m, by = t.b[1] * m, esp = t.e || 3, cp = t.sp ? 0 : Math.max(9, esp * 3.8), lp = Math.max(5, esp * 2.1), px = bx - ux * cp, py = by - uy * cp;
      const d = "M" + P(t.a) + "Q" + P(q) + " " + px.toFixed(1) + " " + py.toFixed(1);
      s += '<g data-k="seta:' + k + '"><path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="' + esp + '" stroke-linecap="round"' + (t.tr ? ' stroke-dasharray="' + (esp * 3).toFixed(1) + " " + (esp * 2.3).toFixed(1) + '"' : "") + "/>" + (t.sp ? "" : '<polygon points="' + bx.toFixed(1) + "," + by.toFixed(1) + " " + (px - uy * lp).toFixed(1) + "," + (py + ux * lp).toFixed(1) + " " + (px + uy * lp).toFixed(1) + "," + (py - ux * lp).toFixed(1) + '" fill="' + cor + '"/>') + '<path class="bp-pega" d="' + d + '" fill="none" stroke="transparent" stroke-width="18"/></g>';
      if (o.editar && bp.sel === "seta:" + k) alcas += '<circle class="bp-pega" data-k="h:a" cx="' + X(t.a[0]) + '" cy="' + X(t.a[1]) + '" r="7" fill="#fff" stroke="#141414" stroke-width="2"/><circle class="bp-pega" data-k="h:b" cx="' + X(t.b[0]) + '" cy="' + X(t.b[1]) + '" r="7" fill="#fff" stroke="#141414" stroke-width="2"/><circle class="bp-pega" data-k="h:c" cx="' + X(t.c[0]) + '" cy="' + X(t.c[1]) + '" r="8" fill="#c8281a" stroke="#fff" stroke-width="2"/>';
    });
    if (!l.so) l.adv.forEach((a, k) => { s += ficha("adv:" + k, a.x, a.y, corAdv, a.n, o.editar && bp.sel === "adv:" + k, a.g); });
    l.at.forEach((a, k) => {
      const at = bpAtleta(a.id); if (!at) return;
      const ret = comFoto && bp.fotos && bp.fotos[a.id];
      s += ret ? retrato("at:" + k, a.x, a.y, ret, cT.m !== "f" ? [cT.c1, ""] : ANEL[a.f] || ANEL.s, o.editar && bp.sel === "at:" + k, a.n) : ficha("at:" + k, a.x, a.y, corAt(T[a.f] || T.s), a.n || iniciais(at.nome), o.editar && bp.sel === "at:" + k, a.g);
      if (o.mini || (a.f === "b" && !a.d)) return; // na barreira, só as iniciais (os nomes se sobrepõem)
      const nome = (bpCurto(at.nome) + (a.d ? " · deitado" : "")).toUpperCase(), w = nome.length * 5.7 + 9, ry = a.d ? a.y * m - (fig || ret ? 35 : 31) : a.y * m + (fig ? 18 : ret ? 20 : 16);
      s += '<g pointer-events="none"><rect x="' + (a.x * m - w / 2).toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + w.toFixed(1) + '" height="15" rx="3" fill="#000"/><text x="' + X(a.x) + '" y="' + (ry + 11.2).toFixed(1) + '" font-size="9.5" fill="#fff">' + esc(nome) + "</text></g>";
    });
    { // a bola: pentágono no meio, gomos na borda
      const bx = l.bola[0] * m, by = l.bola[1] * m, r = 5.1, pol = (ang, raio) => (bx + raio * Math.cos((ang * Math.PI) / 180)).toFixed(1) + "," + (by + raio * Math.sin((ang * Math.PI) / 180)).toFixed(1); let g = "";
      for (let i = 0; i < 5; i++) { const an = -90 + i * 72; g += '<path d="M' + pol(an, r * 0.42) + "L" + pol(an, r) + '" stroke="#141414" stroke-width="0.7"/><polygon points="' + pol(an + 36 - 15, r) + " " + pol(an + 36, r * 0.66) + " " + pol(an + 36 + 15, r) + '" fill="#141414"/>'; }
      s += alcas + '<g data-k="bola" class="bp-pega"><circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="' + r + '" fill="#fff" stroke="#141414" stroke-width="1"/>' + g + '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="11" fill="transparent"/>' + '<polygon points="' + [0, 1, 2, 3, 4].map((i) => pol(-90 + i * 72, r * 0.42)).join(" ") + '" fill="#141414"/></g>';
    }
    return s + "</svg>";
  }

  async function bpCarregarFotos() {
    bp.fotos = bp.fotos || {};
    const falta = bp.lista.filter((a) => !(a.id in bp.fotos) && a.imagem); if (!falta.length) return bp.carga;
    falta.forEach((a) => { bp.fotos[a.id] = ""; });
    bp.carga = Promise.all(falta.map(async (a) => { try { bp.fotos[a.id] = (await fotoRedonda(a, 128)) || ""; } catch (e) {} })).then(bpPintarCampo);
    return bp.carga;
  }
  function abrirBolas(equipeId) {
    const equipe = dados.equipes.find((e) => e.id === equipeId); if (!equipe || (HUB().isAthlete && HUB().isAthlete())) return; // atletas não veem as bolas paradas
    bp.equipe = equipe; bp.lista = atletasDa(equipe); bp.lances = bpLer(equipe); bp.i = 0; bp.sel = null; bp.ferr = "mover"; bp.fotos = {};
    if (bp.lances.some((l) => l.fig === 2)) bpCarregarFotos();
    let c = $("#adv-bolas");
    if (!c) {
      c = document.createElement("div"); c.className = "camada escalacao bolas"; c.id = "adv-bolas"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Bolas paradas");
      $("#adv-camadas").appendChild(c);
      c.addEventListener("click", bpClique); c.addEventListener("pointerdown", bpAperta); c.addEventListener("input", bpDigitou); c.addEventListener("change", bpDigitou);
    }
    bpTema(); bpDesenhar(); fecharCamadas(); c.classList.add("aberta");
  }
  const bpTema = () => { const c = $("#adv-bolas"), t = window.DragonTema ? window.DragonTema.atual() : "dark"; if (c) c.classList.toggle("clara", t === "light"); };
  const bpClaro = () => { const c = $("#adv-bolas"); return !!c && c.classList.contains("clara"); };
  const bpCoresHtml = (atual) => '<div class="bp-cores">' + BP_CORES.map(([c, n]) => '<button type="button" data-bp-cor="' + c + '" title="' + n + '" aria-label="Cor ' + n.toLowerCase() + '" class="' + (c === "auto" ? "auto" : "") + (c === atual ? " ativa" : "") + '"' + (c === "auto" ? "" : ' style="background:' + c + '"') + "></button>").join("") +
    '<label title="Outra cor">Outra<input type="color" data-bp-outra value="' + (/^#/.test(atual) ? atual : "#c8281a") + '" aria-label="Outra cor da seta"></label></div>';
  // Só o campo e o título (usado enquanto se arrasta).
  // Cartão da estatura média, no alto à direita do título, com o ícone da classificação (seta para cima: alta; para baixo: baixa).
  function bpEstCartao(l) {
    const e = bpEstatura(l); if (!e) return "";
    return '<div class="bp-est-cartao"><span><small>Estatura nas bolas paradas</small><b>' + e.cm + " cm</b></span>" + (e.cls ? '<i class="' + (e.cls === "Alta" ? "alta" : "baixa") + '"><svg viewBox="0 0 24 24"><path d="' + (e.cls === "Alta" ? "M12 19V5M5 12l7-7 7 7" : "M12 5v14M5 12l7 7 7-7") + '"/></svg>' + e.cls + "</i>" : "") + "</div>";
  }
  function bpPintarCampo() {
    const l = bp.lances[bp.i], q = $("#adv-bolas .bp-quadro"); if (!l || !q) return;
    const t = bpTitulo(l);
    q.innerHTML = '<div class="bp-cab"><div class="bp-titulo"><b>' + esc(t.t || l.n) + "</b><small>" + esc(t.s || t.tipo) + "</small>" + (l.tobs ? "<em>" + esc(l.tobs) + "</em>" : "") + "</div>" + bpEstCartao(l) + "</div>" + bpSvg(l, { claro: bpClaro(), topo: 24, editar: soAdmin() }); // o título fica acima do campo (não por cima), para nada se sobrepor // mais espaço em cima quando o título tem mais linhas
  }
  const bpGiroHtml = (l, a) => (l.fig === 1 ? '<label class="bp-giro">Girar<input type="range" min="-180" max="180" step="5" value="' + (a.g || 0) + '" data-bp-giro><output>' + (a.g || 0) + "°</output></label>" : "");
  const bpFaixa = (rotulo, chave, v, min, max, passo, un) => '<label class="bp-giro">' + rotulo + '<input type="range" min="' + min + '" max="' + max + '" step="' + passo + '" value="' + v + '" data-bp-faixa="' + chave + '" data-un="' + un + '"><output>' + v + un + "</output></label>";
  function bpSelHtml(l) {
    const [tp, ix] = (bp.sel || "").split(":"), k = +ix;
    if (tp === "at" && l.at[k]) { const a = l.at[k], at = bpAtleta(a.id);
      return '<div class="esc-ajuste"><b>' + esc(at.nome) + '</b><span class="bp-chips">' + Object.keys(BP_F).map((f) => '<button type="button" class="bp-chip' + (a.f === f ? " ativa" : "") + '" data-bp-f="' + f + '">' + BP_F[f][0] + "</button>").join("") + "</span>" + '<label>Número<input type="text" inputmode="numeric" maxlength="2" data-bp-num value="' + esc(a.n || "") + '"></label>' + bpGiroHtml(l, a) +
        '<span class="esc-ajuste-botoes">' + (a.f === "b" ? '<button type="button" class="botao contorno mini" data-bp-deitar>' + (a.d ? "Em pé" : "Deitado atrás da barreira") + "</button>" : "") + '<button type="button" class="botao contorno mini" data-bp-tirar>Tirar do lance</button></span></div>'; }
    if (tp === "adv" && l.adv[k]) return '<div class="esc-ajuste"><b>Adversário</b><label>Número<input type="text" inputmode="numeric" maxlength="2" data-bp-num value="' + esc(l.adv[k].n) + '"></label>' + bpGiroHtml(l, l.adv[k]) + '<span class="esc-ajuste-botoes"><button type="button" class="botao contorno mini" data-bp-tirar>Tirar do lance</button></span></div>';
    if (tp === "seta" && l.setas[k]) { const t = l.setas[k];
      return '<div class="esc-ajuste"><b>' + (t.sp ? "Linha" : "Seta") + "</b>" + bpCoresHtml(t.cor) + bpFaixa("Espessura", "esp", t.e || 3, 1, 8, 0.5, "") + '<span class="esc-ajuste-botoes"><button type="button" class="botao contorno mini" data-bp-ponta>' + (t.sp ? "Pôr a ponta" : "Tirar a ponta") + "</button>" + '<button type="button" class="botao contorno mini" data-bp-traco>' + (t.tr ? "Deixar contínua" : "Deixar tracejada") + '</button><button type="button" class="botao contorno mini" data-bp-reta>Deixar reta</button><button type="button" class="botao contorno mini" data-bp-tirar>Apagar seta</button></span><small class="suave">Arraste o ponto vermelho para curvar; os brancos mudam o início e o fim.</small></div>'; }
    if (tp === "forma" && l.formas[k]) { const t = l.formas[k];
      return '<div class="esc-ajuste"><b>' + (t.t === "c" ? "Círculo" : "Quadrado") + "</b>" + bpCoresHtml(t.cor) + bpFaixa("Espessura", "esp", t.e || 2.5, 1, 8, 0.5, "") + (t.ch ? bpFaixa("Transparência", "op", Math.round((1 - (t.op || 0.18)) * 100), 0, 95, 5, "%") : "") + '<span class="esc-ajuste-botoes"><button type="button" class="botao contorno mini" data-bp-traco>' + (t.tr ? "Deixar contínuo" : "Deixar tracejado") + '</button><button type="button" class="botao contorno mini" data-bp-cheio>' + (t.ch ? "Tirar preenchimento" : "Preencher") + '</button><button type="button" class="botao contorno mini" data-bp-tirar>Apagar</button></span><small class="suave">Arraste os pontos brancos para mudar o tamanho; arraste a borda para mover.</small></div>'; }
    return "";
  }
  const bpCam = (l, q) => { const c = bpCam0(l, q); return l.fig !== 1 && c.m === "v" ? Object.assign({}, c, { m: "l" }) : c; };
  const bpCam0 = (l, q) => (l.cam && l.cam[q]) || (q === "t" ? { m: "f", c1: "#1d4ed8", c2: "#ffffff" } : { m: "l", c1: "#c8281a", c2: "#ffffff" });
  // Camisas: equipe (só no marcador "Jogador") e oposição. Cor principal e, na listrada, a segunda cor.
  // Lista suspensa do painel: data-bp-lista diz o que ela muda.
  const bpLista = (chave, rotulo, ops, atual) => "<label>" + rotulo + '<select data-bp-lista="' + chave + '">' + ops.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? " selected" : "") + ">" + esc(r) + "</option>").join("") + "</select></label>";
  function bpCamHtml(l) {
    const linha = (q, nome, ops) => { const c = bpCam(l, q);
      return '<div class="bp-cam">' + (ops.length > 1 ? bpLista("cam" + q, nome, ops, c.m) : "<span>" + nome + "</span>") +
        (c.m === "f" ? "" : '<div class="bp-cam-cores"><label>Cor<input type="color" data-bp-camcor="' + q + '1" value="' + c.c1 + '"></label>' + (c.m === "v" ? '<label>Listra<input type="color" data-bp-camcor="' + q + '2" value="' + c.c2 + '"></label>' : "") + "</div>") + "</div>"; };
    if (l.fig === 1) return linha("t", "Equipe", [["f", "Função"], ["l", "Lisa"], ["v", "Listrada"]]) + linha("a", "Oposição", [["l", "Lisa"], ["v", "Listrada"]]);
    // círculo e foto: o contorno da equipe segue a função ou tem uma cor escolhida; a oposição tem uma cor
    return linha("t", l.fig === 2 ? "Contorno das fotos" : "Contorno dos círculos", [["f", "Por função"], ["l", "Cor única"]]) + linha("a", "Oposição", [["l", "Cor"]]);
  }
  function bpDesenhar() {
    const c = $("#adv-bolas"), e = bp.equipe, adm = soAdmin(), l = bp.lances[bp.i], claro = bpClaro();
    const novos = adm && bp.lances.length < BP_MAX ? '<div class="bp-novos">' + Object.keys(BP_TIPOS).map((t) => '<button type="button" class="botao contorno mini" data-bp-novo="' + t + '">+ ' + BP_TIPOS[t] + "</button>").join("") + "</div>" : "";
    let lado = "", meio = "";
    if (l && adm) {
      lado = '<label>Nome do lance<input type="text" id="adv-bp-nome" maxlength="60" value="' + esc(l.n) + '"></label>' + '<label>Observação no título do campo<input type="text" id="adv-bp-tobs" maxlength="120" placeholder="Aparece abaixo da marcação" value="' + esc(l.tobs || "") + '"></label>' +
        "<h3>Bola parada</h3>" + bpLista("tipo", "Tipo", Object.entries(BP_TIPOS), l.tipo) + bpLista("fase", "Fase", [["def", "Defensiva"], ["ofe", "Ofensiva"]], l.fase) + bpLista("lado", "Lado", [["e", "Lado esquerdo"], ["d", "Lado direito"]], l.lado) + bpLista("bat", "Batida", [["", "Não informar"]].concat(Object.entries(BP_BATIDAS)), l.bat || "") + (l.tipo === "arr" ? bpLista("terco", "Altura do campo", Object.entries(BP_TERCOS), l.terco || "u") : "") +
        bpLista("pronta", "Marcação pronta", [["", "Aplicar uma marcação…"]].concat(Object.keys(BP_PRONTAS).map((n) => [n, n])), "") +
        bpLista("est", "Estatura da equipe", [["", "Sem classificação"], ["a", "Alta"], ["b", "Baixa"]], l.est || "") +
        "<h3>Elementos</h3>" + bpLista("fig", "Marcador dos atletas", [["0", "Círculo"], ["1", "Jogador"], ["2", "Foto"]], String(l.fig || 0)) +
        '<label class="bp-marca"><input type="checkbox" data-bp-el="cone"' + (l.cone ? " checked" : "") + '>Cone da bola até o gol</label><label class="bp-marca"><input type="checkbox" data-bp-el="circ"' + (l.circ ? " checked" : "") + ">Círculo de 9,15 m</label>" + '<label class="bp-marca"><input type="checkbox" data-bp-opo' + (l.so ? "" : " checked") + ">Mostrar a oposição</label>" +
        '<div class="bp-seg n2"><button type="button" data-bp-mais="at">+ Atleta</button><button type="button" data-bp-mais="adv">+ Adversário</button></div>' +
        "<h3>" + (l.fig === 1 ? "Camisas" : "Cores") + "</h3>" + bpCamHtml(l) +
        "<h3>Desenho</h3>" + bpLista("ferr", "Elemento", [["mover", "Mover (nenhum)"], ["seta", "Seta"], ["quad", "Quadrado"], ["circ", "Círculo"]], bp.ferr) + bpCoresHtml(bp.cor) +
        (bp.ferr === "mover" ? "" : '<small class="suave">Arraste no campo para desenhar. Depois toque no desenho para ajustar traço, espessura e cor.</small>');
    } else if (l) { const t = bpTitulo(l); lado = '<p class="esc-formacao bp-tipo">' + esc(t.tipo) + "</p>"; }
    const botoes = '<div class="esc-botoes">' + (l ? '<button type="button" class="botao" id="adv-bp-pdf">' + IC_PDF + "Baixar PDF</button>" + '<button type="button" class="botao contorno" id="adv-bp-png">' + IC_PDF + "Baixar PNG (slide 16:9)</button>" : "") +
      (adm && (l || (e.bolasParadas && e.bolasParadas !== "[]")) ? '<button type="button" class="botao contorno" id="adv-bp-salvar">Salvar bolas paradas</button>' : "") + (adm && l ? '<button type="button" class="botao contorno" data-bp-capa>Capa do PDF</button>' : "") + (adm && l ? '<button type="button" class="botao contorno" data-bp-excluir>Excluir este lance</button>' : "") + '</div><p class="erro" id="adv-bp-erro" role="alert"></p>';
    if (l) meio = '<div class="bp-quadro' + (adm && bp.ferr !== "mover" ? " desenhando" : "") + (adm ? "" : " ler") + '"></div>' + (adm ? bpSelHtml(l) : "");
    else meio = '<p class="suave bp-vazio">' + (adm ? "Nenhum lance registrado. Crie o primeiro:" : "Nenhuma bola parada registrada para esta equipe.") + "</p>" + (bp.lances.length ? "" : novos);
    // Na coluna da direita fica a versão escrita; o administrador edita numa janela.
    const linhas = l ? bpLinhas(l) : [];
    const analise = !l ? "" : (adm || linhas.length ? "<h3>Análise técnica</h3>" : "") + (linhas.length ? '<div class="bp-analise ler">' + linhas.map(([n, t]) => "<p><b>" + n + ":</b> " + esc(t) + "</p>").join("") + "</div>" : adm ? '<p class="suave">Nenhuma análise registrada.</p>' : "") +
      (adm ? '<button type="button" class="botao contorno bp-editar-an" data-bp-janela>' + IC_LAPIS + "Editar análise</button>" : "");
    const lista = bp.lances.map((x, k) => { const t = bpTitulo(x); return '<div class="bp-item"><button type="button" class="esc-cartao bp-lance' + (k === bp.i ? " ativa" : "") + '" data-bp-ir="' + k + '"><span class="bp-mini">' + bpSvg(x, { claro, mini: true, topo: 20 }) + "</span><span><b>" + esc(x.n || BP_TIPOS[x.tipo]) + "</b><small>" + esc((t.t || t.tipo) + (x.video ? " · ▶" : "")) + "</small></span></button>" + (adm ? '<button type="button" class="icone" data-bp-apagar="' + k + '" title="Excluir esta variação" aria-label="Excluir ' + esc(x.n || BP_TIPOS[x.tipo]) + '">×</button>' : "") + "</div>"; }).join("");
    const video = !l ? "" : adm ? '<h3>Vídeos</h3><input type="url" id="adv-bp-video" class="bp-video" placeholder="Cole o link do vídeo (Drive, YouTube…)" value="' + esc(l.video) + '">'
      : l.video && midia(l.video) ? '<h3>Vídeos</h3><a class="botao contorno" target="_blank" rel="noopener" href="' + esc(midia(l.video).externo) + '">▶ Ver vídeo do lance</a>' : "";
    c.innerHTML = "<header><b>Bolas paradas — " + esc(e.nome) + '</b><button type="button" class="icone esc-tema" data-bp-claro title="Alternar tema claro ou escuro" aria-label="Alternar tema claro ou escuro">' + IC_TEMA + '</button><button type="button" class="icone" data-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="esc-corpo bp-corpo"><aside class="esc-lado bp-lado">' + lado + botoes + '</aside><div class="esc-campo-caixa bp-meio">' + meio + '</div><aside class="esc-listas">' + (bp.lances.length ? "<h3>Variações</h3>" + lista + novos : "") + video + analise + "</aside></div>";
    const jan = $("#adv-bp-analise"); if (jan && jan.open) bpJanela(true);
    bpPintarCampo();
  }
  function bpPonto(ev) {
    const sv = $("#adv-bolas .bp-quadro svg"), r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal;
    return [+limite((((ev.clientX - r.left) / r.width) * vb.width + vb.x) / 10, -1.5, 69.5).toFixed(2), +limite((((ev.clientY - r.top) / r.height) * vb.height + vb.y) / 10, -2.5, BP_H - 0.5).toFixed(2)];
  }
  // Arrastar fichas, a bola e as setas; com a ferramenta de seta, desenhar uma nova.
  function bpAperta(ev) {
    const l = bp.lances[bp.i]; if (!l || !soAdmin() || ev.button > 0 || !ev.target.closest || !ev.target.closest(".bp-quadro svg")) return;
    const g = ev.target.closest("[data-k]"), k = g ? g.getAttribute("data-k") : "", p0 = bpPonto(ev), tp = k.split(":")[0], ix = k.split(":")[1]; let alvo = null, moveu = false, marcar = null;
    if (bp.ferr === "seta" && tp !== "h") { const t = { a: p0, b: p0.slice(), c: p0.slice(), cor: bp.cor, tr: bp.traco }; l.setas.push(t); bp.sel = "seta:" + (l.setas.length - 1); alvo = { seta: t, nova: true }; }
    else if (bp.ferr !== "mover" && tp !== "h") { const t = { t: bp.ferr === "circ" ? "c" : "q", a: p0, b: p0.slice(), cor: bp.cor, tr: bp.traco, ch: 0 }; l.formas = l.formas || []; l.formas.push(t); bp.sel = "forma:" + (l.formas.length - 1); alvo = { seta: t, nova: true, forma: true }; }
    else if (!k) { if (bp.sel) { bp.sel = null; bpDesenhar(); } return; }
    else if (tp === "h") alvo = { seta: bpDesenho(l), ponta: ix, forma: /^forma/.test(bp.sel || "") };
    else if (tp === "forma") { alvo = { seta: l.formas[+ix], toda: true, de: p0, forma: true }; marcar = k; }
    else if (tp === "bola") alvo = { bola: true };
    else if (tp === "seta") { alvo = { seta: l.setas[+ix], toda: true, de: p0 }; marcar = k; }
    else { alvo = { o: (tp === "at" ? l.at : l.adv)[+ix] }; marcar = k; }
    if (!alvo.bola && !alvo.seta && !alvo.o) return;
    ev.preventDefault();
    const mover = (e) => {
      if (!moveu && Math.hypot(e.clientX - ev.clientX, e.clientY - ev.clientY) < 4) return;
      moveu = true; const p = bpPonto(e), t = alvo.seta;
      if (alvo.forma && (alvo.nova || alvo.ponta)) t[alvo.nova ? "b" : alvo.ponta] = p;
      else if (alvo.forma) { const dx = p[0] - alvo.de[0], dy = p[1] - alvo.de[1]; ["a", "b"].forEach((q) => { t[q] = [+(t[q][0] + dx).toFixed(2), +(t[q][1] + dy).toFixed(2)]; }); alvo.de = p; }
      else if (alvo.nova) { t.b = p; t.c = [+((t.a[0] + p[0]) / 2).toFixed(2), +((t.a[1] + p[1]) / 2).toFixed(2)]; }
      else if (alvo.ponta === "c") t.c = p;
      else if (alvo.ponta) { const ant = t[alvo.ponta]; t.c = [+(t.c[0] + (p[0] - ant[0]) / 2).toFixed(2), +(t.c[1] + (p[1] - ant[1]) / 2).toFixed(2)]; t[alvo.ponta] = p; } // a curva acompanha a ponta
      else if (alvo.toda) { const dx = p[0] - alvo.de[0], dy = p[1] - alvo.de[1]; ["a", "b", "c"].forEach((q) => { t[q] = [+(t[q][0] + dx).toFixed(2), +(t[q][1] + dy).toFixed(2)]; }); alvo.de = p; }
      else if (alvo.bola) l.bola = p;
      else { alvo.o.x = p[0]; alvo.o.y = p[1]; }
      bpPintarCampo();
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar); window.removeEventListener("pointercancel", soltar);
      if (alvo.nova && !moveu) { (alvo.forma ? l.formas : l.setas).pop(); bp.sel = null; }
      else if (marcar) bp.sel = !moveu && bp.sel === marcar ? null : marcar;
      bpDesenhar();
    };
    window.addEventListener("pointermove", mover); window.addEventListener("pointerup", soltar); window.addEventListener("pointercancel", soltar);
  }
  // Janela com os dados do jogo que aparecem na capa do PDF.
  function bpCapaJanela() {
    let d = $("#adv-bp-capa"); if (!soAdmin()) return;
    if (!d) { d = document.createElement("dialog"); d.id = "adv-bp-capa"; d.className = "editor bp-janela"; $("#adv-camadas").appendChild(d);
      d.addEventListener("click", (ev) => { if (ev.target === d || ev.target.closest("[data-bp-fecha]")) d.close(); });
      d.addEventListener("input", (ev) => { const k = ev.target.dataset.bpCapaCampo; if (k) bp.capa[k] = ev.target.value; }); }
    const campo = (k, rotulo, dica) => "<label>" + rotulo + '<input type="text" class="bp-obs" maxlength="80" data-bp-capa-campo="' + k + '" placeholder="' + dica + '" value="' + esc(bp.capa[k] || "") + '"></label>';
    d.innerHTML = '<h2 class="titulo">Capa do PDF</h2><p class="suave">' + esc(bp.equipe.nome + " · " + bp.equipe.competicao) + '</p><div class="bp-analise">' + campo("rod", "Rodada", "1ª rodada") + campo("data", "Data e hora", "06/01/2027 • 21h15") + campo("est", "Estádio", "Estádio Antônio Accioly (Goiânia)") + "</div>" +
      '<button type="button" class="botao bp-fecha" data-bp-fecha>Concluir</button><p class="suave bp-lembrete">Para gravar, use Salvar bolas paradas.</p>';
    d.showModal();
  }
  // Janela de edição da análise do lance: funções com atletas vinculados e os textos.
  function bpJanela(soPintar) {
    const l = bp.lances[bp.i]; let d = $("#adv-bp-analise"); if (!l || !soAdmin()) return;
    if (!d) { d = document.createElement("dialog"); d.id = "adv-bp-analise"; d.className = "editor bp-janela"; $("#adv-camadas").appendChild(d);
      d.addEventListener("click", (ev) => { const x = bp.lances[bp.i], q = (s) => ev.target.closest(s);
        if (q("[data-bp-vinc]")) return bpEscolher(q("[data-bp-vinc]").dataset.bpVinc);
        if (q("[data-bp-solta]")) { const [pk, id] = q("[data-bp-solta]").dataset.bpSolta.split(/:(.*)/); x.pap[pk] = bpPap(x, pk).filter((v) => v !== id); return bpJanela(true); }
        if (ev.target === d || q("[data-bp-fecha]")) d.close(); });
      d.addEventListener("input", (ev) => { const x = bp.lances[bp.i], k = ev.target.dataset.bpAn; if (!k) return; if (k === "obs") x.obs = ev.target.value; else { x.an = x.an || {}; x.an[k] = ev.target.value; } });
      d.addEventListener("close", bpDesenhar); }
    if (soPintar) { d.querySelector(".bp-papeis").outerHTML = bpPapeisHtml(l); return; } // mantém o que está sendo digitado
    d.innerHTML = '<h2 class="titulo">Análise técnica</h2><p class="suave">' + esc(l.n || BP_TIPOS[l.tipo]) + "</p>" + bpPapeisHtml(l) +
      '<div class="bp-analise"><h3>Texto da análise</h3>' + bpAn(l).map(([k, n]) => "<label>" + n + '<textarea class="bp-obs" rows="2" maxlength="400" data-bp-an="' + k + '">' + esc(bpTexto(l, k)) + "</textarea></label>").join("") + "</div>" +
      '<button type="button" class="botao bp-fecha" data-bp-fecha>Concluir</button><p class="suave bp-lembrete">Para gravar, use Salvar bolas paradas.</p>';
    d.showModal();
  }
  const bpPapeisHtml = (l) => '<div class="bp-papeis"><h3>Funções no lance</h3>' + BP_PAP[l.fase].map(([k, n]) => '<div class="bp-papel"><span>' + n + '</span><div class="bp-chips">' +
    bpPap(l, k).map((id) => '<button type="button" class="bp-chip bp-vinc" data-bp-solta="' + k + ":" + esc(id) + '" title="Desvincular">' + esc(bpAtleta(id).nome) + " ×</button>").join("") + '<button type="button" class="bp-chip" data-bp-vinc="' + k + '">+ Vincular</button></div></div>').join("") + "</div>";
  // Titulares da provável escalação salva da equipe, na ordem do campo.
  function bpTitulares() { try { return ((JSON.parse(bp.equipe.escalacao || "{}") || {}).t || []).map(bpAtleta).filter(Boolean); } catch (e) { return []; } }
  // Janela de atletas: sem papel, inclui o atleta no lance; com papel ("bat", "blo"…), vincula o atleta a essa função.
  function bpEscolher(papel) {
    const l = bp.lances[bp.i]; let d = $("#adv-bp-escolha"); bp.vinc = papel || null;
    if (!d) { d = document.createElement("dialog"); d.id = "adv-bp-escolha"; d.className = "editor esc-escolha"; $("#adv-camadas").appendChild(d);
      d.addEventListener("click", (ev) => { const b = ev.target.closest("[data-bp-pega]"); if (ev.target === d || ev.target.closest("[data-bp-fecha]")) return d.close(); if (!b) return;
        const x = bp.lances[bp.i], id = b.dataset.bpPega;
        if (bp.vinc) { x.pap = x.pap || {}; x.pap[bp.vinc] = bpPap(x, bp.vinc).concat(id); b.disabled = true; bpDesenhar(); return; } // fica aberta para vincular mais de um
        x.at.push({ id, f: "s", x: 34, y: 24, d: 0 }); bp.sel = "at:" + (x.at.length - 1); d.close(); bpDesenhar(); }); }
    const nome = papel ? (BP_PAP[l.fase].find((x) => x[0] === papel) || ["", ""])[1] : "", usados = papel ? bpPap(l, papel) : l.at.map((x) => x.id);
    const noLance = (a) => l.at.some((x) => x.id === a.id), tit = papel ? bpTitulares() : [];
    // para vincular a uma função: só os titulares da provável escalação salva (sem ela, o elenco todo)
    const lista = papel ? (tit.length ? tit : bp.lista.slice().sort((p, q) => noLance(q) - noLance(p))) : bp.lista.filter((a) => !usados.includes(a.id));
    d.innerHTML = '<h2 class="titulo">' + (papel ? "Vincular atletas — " + esc(nome) : "Incluir atleta no lance") + "</h2>" + (papel ? '<p class="suave">' + (tit.length ? "Titulares da provável escalação." : "Sem provável escalação salva: aparece o elenco todo.") + "</p>" : "") + '<div class="esc-opcoes">' + (lista.length ? lista.map((a) => '<button type="button" class="esc-opcao" data-bp-pega="' + esc(a.id) + '"' + (papel && usados.includes(a.id) ? " disabled" : "") + ">" + avatar(a, 80) + "<span><b>" + esc(a.nome) + "</b><small>" + esc((a.funcao || "") + (papel && noLance(a) ? " · no lance" : "")) + "</small></span></button>").join("") : '<p class="suave">Todos os atletas do elenco já estão no lance.</p>') +
      '</div><button type="button" class="botao contorno bp-fecha" data-bp-fecha>' + (papel ? "Concluir" : "Fechar") + "</button>";
    d.showModal(); pintarFotos();
  }
  function bpClique(ev) {
    const q = (s) => ev.target.closest(s), l = bp.lances[bp.i], d = (s) => q(s).dataset;
    if (q("[data-bp-claro]")) { if (window.DragonTema) window.DragonTema.alternar(); bpTema(); bpDesenhar(); return; }
    if (q("#adv-bp-pdf")) return bpPdf();
    if (q("#adv-bp-png")) return bpPng();
    if (q("[data-bp-ir]")) { bp.i = +d("[data-bp-ir]").bpIr; bp.sel = null; return bpDesenhar(); }
    if (!soAdmin()) return;
    if (q("[data-bp-novo]")) { if (bp.lances.length >= BP_MAX) return; bp.lances.push(bpNovo(d("[data-bp-novo]").bpNovo)); bp.i = bp.lances.length - 1; bp.sel = null; return bpDesenhar(); }
    if (q("#adv-bp-salvar")) return bpSalvar();
    if (q("[data-bp-apagar]")) { const k = +d("[data-bp-apagar]").bpApagar, x = bp.lances[k]; if (!x || !confirm('Excluir "' + (x.n || BP_TIPOS[x.tipo]) + '"? Vale ao salvar.')) return;
      bp.lances.splice(k, 1); bp.i = Math.max(0, Math.min(bp.lances.length - 1, bp.i > k ? bp.i - 1 : bp.i)); bp.sel = null; return bpDesenhar(); }
    if (!l) return;
    const [tp, ix] = (bp.sel || "").split(":"), k = +ix;
    if (q("[data-bp-janela]")) return bpJanela();
    if (q("[data-bp-capa]")) return bpCapaJanela();
    else if (q("[data-bp-mais]")) { if (d("[data-bp-mais]").bpMais === "at") return bpEscolher(); if (l.so) l.adv = []; const n = l.adv.reduce((m, a) => Math.max(m, +a.n || 0), 0) + 1; l.adv.push({ n: String(n).slice(0, 2), x: 22 + (l.adv.length % 9) * 3, y: 30 + Math.floor(l.adv.length / 9) * 3 }); /* lado a lado, para não ficarem um sobre o outro */ l.so = 0; bp.sel = "adv:" + (l.adv.length - 1); }
    else if (q("[data-bp-cor]")) { bp.cor = d("[data-bp-cor]").bpCor; const des = bpDesenho(l); if (des) des.cor = bp.cor; }
    else if (q("[data-bp-f]")) { if (tp === "at" && l.at[k]) { l.at[k].f = d("[data-bp-f]").bpF; l.at[k].d = 0; } }
    else if (q("[data-bp-deitar]")) { if (tp === "at" && l.at[k]) l.at[k].d = l.at[k].d ? 0 : 1; }
    else if (q("[data-bp-traco]")) { const des = bpDesenho(l); if (des) des.tr = des.tr ? 0 : 1; }
    else if (q("[data-bp-cheio]")) { const des = bpDesenho(l); if (des) des.ch = des.ch ? 0 : 1; }
    else if (q("[data-bp-ponta]")) { if (tp === "seta" && l.setas[k]) l.setas[k].sp = l.setas[k].sp ? 0 : 1; }
    else if (q("[data-bp-reta]")) { if (tp === "seta" && l.setas[k]) { const t = l.setas[k]; t.c = [+((t.a[0] + t.b[0]) / 2).toFixed(2), +((t.a[1] + t.b[1]) / 2).toFixed(2)]; } }
    else if (q("[data-bp-tirar]")) { const lista = tp === "at" ? l.at : tp === "adv" ? l.adv : tp === "seta" ? l.setas : tp === "forma" ? l.formas : null; if (lista && lista[k]) lista.splice(k, 1); bp.sel = null; }
    else if (q("[data-bp-excluir]")) { if (!confirm('Excluir o lance "' + (l.n || BP_TIPOS[l.tipo]) + '"? Vale ao salvar.')) return; bp.lances.splice(bp.i, 1); bp.i = Math.max(0, bp.i - 1); bp.sel = null; }
    else return;
    bpDesenhar();
  }
  // Nome automático do lance na posição dele (para saber se o nome ainda é o automático).
  function bpNomeAtual(l) {
    const base = BP_TIPOS[l.tipo] + (l.fase === "ofe" ? (/^(esc|arr)$/.test(l.tipo) ? " ofensivo" : " ofensiva") : /^(esc|arr)$/.test(l.tipo) ? " defensivo" : " defensiva");
    return base + " " + (bp.lances.filter((x) => x.tipo === l.tipo && x.fase === l.fase).indexOf(l) + 1);
  }
  // A seta ou a forma escolhida no campo (ou nada).
  const bpDesenho = (l) => { const [tp, ix] = (bp.sel || "").split(":"); return tp === "seta" ? l.setas[+ix] : tp === "forma" ? (l.formas || [])[+ix] : null; };
  // Uma lista suspensa do painel mudou.
  function bpListaMudou(l, chave, v) {
    if (chave === "tipo") { if (v !== l.tipo && BP_TIPOS[v]) { const auto = l.n === bpNomeAtual(l); l.tipo = v; l.bola = BP_BOLA[v].slice(); if (l.lado === "e") l.bola[0] = 68 - l.bola[0]; l.cone = l.circ = v === "dir" ? 1 : 0; if (auto) l.n = bpNomeAtual(l); } }
    else if (chave === "fase") { const auto = l.n === bpNomeAtual(l); l.fase = v === "ofe" ? "ofe" : "def"; if (auto) l.n = bpNomeAtual(l); }
    else if (chave === "lado") { if (v !== l.lado) { l.lado = v === "e" ? "e" : "d"; bpEspelhar(l); } }
    else if (chave === "bat") l.bat = BP_BATIDAS[v] ? v : "";
    else if (chave === "terco") l.terco = v === "p" || v === "m" ? v : "u";
    else if (chave === "est") l.est = v === "a" || v === "b" ? v : "";
    else if (chave === "pronta") { if (BP_PRONTAS[v]) bpPronta(l, v); }
    else if (chave === "fig") { l.fig = +v || 0; if (l.fig === 2) bpCarregarFotos(); }
    else if (chave === "camt" || chave === "cama") { const qn = chave[3]; l.cam = l.cam || {}; l.cam[qn] = Object.assign({}, bpCam(l, qn), { m: v }); }
    else if (chave === "ferr") { bp.ferr = v; if (v !== "mover") bp.sel = null; }
    else if (chave === "traco") bp.traco = v === "1" ? 1 : 0;
  }
  function bpDigitou(ev) {
    const el = ev.target, l = bp.lances[bp.i]; if (!l || !soAdmin()) return;
    const [tp, ix] = (bp.sel || "").split(":"), k = +ix;
    if (el.id === "adv-bp-tobs") { l.tobs = el.value; bpPintarCampo(); }
    else if (el.id === "adv-bp-nome") { l.n = el.value; if (ev.type === "change") bpDesenhar(); else bpPintarCampo(); }
    else if (el.id === "adv-bp-video") { l.video = el.value.trim(); if (ev.type === "change") bpDesenhar(); }
    else if (el.dataset.bpFaixa) { const des = bpDesenho(l); if (des) { if (el.dataset.bpFaixa === "esp") des.e = +el.value; else des.op = +(1 - el.value / 100).toFixed(2); if (el.nextElementSibling) el.nextElementSibling.textContent = el.value + el.dataset.un; bpPintarCampo(); } }
    else if (el.dataset.bpGiro != null) { const o = tp === "at" ? l.at[k] : tp === "adv" ? l.adv[k] : null; if (o) { o.g = +el.value || 0; if (el.nextElementSibling) el.nextElementSibling.textContent = o.g + "°"; bpPintarCampo(); } }
    else if (el.dataset.bpOpo != null) { l.so = el.checked ? 0 : 1; if (l.so && /^adv/.test(bp.sel || "")) bp.sel = null; bpDesenhar(); }
    else if (el.dataset.bpCamcor) { const v = el.dataset.bpCamcor, qn = v[0]; l.cam = l.cam || {}; l.cam[qn] = Object.assign({}, bpCam(l, qn)); l.cam[qn]["c" + v[1]] = el.value.toLowerCase(); if (ev.type === "change") bpDesenhar(); else bpPintarCampo(); }
    else if (el.dataset.bpEl) { l[el.dataset.bpEl] = el.checked ? 1 : 0; bpDesenhar(); }
    else if (el.dataset.bpNum != null) { const v = el.value.replace(/[^0-9A-Za-z]/g, "").slice(0, 2);
      if (tp === "adv" && l.adv[k]) l.adv[k].n = v;
      else if (tp === "at" && l.at[k]) bp.lances.forEach((x) => x.at.forEach((a) => { if (a.id === l.at[k].id) a.n = v; })); // o número vale para o atleta em todos os lances
      bpPintarCampo(); }
    else if (el.dataset.bpOutra != null) { bp.cor = el.value.toLowerCase(); const des = bpDesenho(l); if (des) { des.cor = bp.cor; bpPintarCampo(); } if (ev.type === "change") bpDesenhar(); }
    else if (el.dataset.bpLista && ev.type === "change") { bpListaMudou(l, el.dataset.bpLista, el.value); bpDesenhar(); }
  }
  async function bpSalvar() {
    const b = $("#adv-bp-salvar"), erro = $("#adv-bp-erro"), e = bp.equipe; if (!b || !soAdmin()) return;
    erro.textContent = ""; b.disabled = true; b.textContent = "Salvando…";
    try {
      const txt = JSON.stringify({ capa: bp.capa, lances: bp.lances });
      if (txt.length > 60000) throw new Error("os lances desta equipe ficaram grandes demais; apague setas ou lances.");
      await mudarBase((p) => { const x = aba(p, "EQUIPES").find((r) => DRAGON.chave(compDaEquipe(r)) === DRAGON.chave(e.competicao) && DRAGON.chave(nomeTime(r)) === DRAGON.chave(e.nome)); if (x) x["Bolas paradas"] = txt; });
      bp.equipe = dados.equipes.find((x) => x.id === e.id) || e;
      bpDesenhar(); aviso("Bolas paradas salvas.");
    } catch (x) { erro.textContent = x.message === "Failed to fetch" ? "Sem internet. As bolas paradas não foram salvas." : "Não foi possível salvar: " + x.message; b.disabled = false; b.textContent = "Salvar bolas paradas"; }
  }
  // PDF: sempre na versão clara, uma página por lance, com o link do vídeo.
  // Imagem PNG da variação na tela, no tamanho de um slide 16:9 (1920 × 1080), no tema em uso (claro ou escuro).
  async function bpPng() {
    const b = $("#adv-bp-png"), erro = $("#adv-bp-erro"), l = bp.lances[bp.i], e = bp.equipe; if (!l) return;
    erro.textContent = ""; b.disabled = true; const rotulo = b.innerHTML; b.textContent = "Gerando imagem…";
    try {
      if (l.fig === 2) await bpCarregarFotos();
      try { await Promise.all([document.fonts.load('800 60px "Saira Condensed"'), document.fonts.load('700 20px "Saira Condensed"')]); } catch (x) {}
      const cl = bpClaro(), W = 1920, H = 1080, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
      const tinta = cl ? "#141414" : "#ffffff", suave = cl ? "#6b6b6b" : "#a3a3a3", marca = cl ? "#c8281a" : "#ff8f7d", SAIRA = '"Saira Condensed", "Arial Narrow", Arial, sans-serif';
      c.fillStyle = cl ? "#f2f2f4" : "#141414"; c.fillRect(0, 0, W, H);
      const caber = (txt, larg) => { let t = String(txt); if (c.measureText(t).width <= larg) return t; while (t.length > 1 && c.measureText(t + "…").width > larg) t = t.slice(0, -1); return t + "…"; };
      const t = bpTitulo(l), est = bpEstatura(l), largTit = est ? 1330 : 1780;
      // título (marcação ou, na ofensiva, o tipo), linha de apoio e observação
      c.textBaseline = "alphabetic"; c.fillStyle = tinta; c.font = "800 66px " + SAIRA; c.fillText(caber((t.t || t.nomeTipo).toUpperCase(), largTit), 70, 92);
      c.fillStyle = suave; c.font = "700 24px " + SAIRA; c.fillText(caber([e.nome, t.nomeTipo, t.s, l.bat ? BP_BATIDAS[l.bat] : ""].filter(Boolean).join("  ·  ").toUpperCase(), largTit), 72, 132);
      if (l.tobs) { c.fillStyle = cl ? "#3a3a3a" : "#e2e2e2"; c.font = "400 27px Arial, Helvetica, sans-serif"; c.fillText(caber(l.tobs, largTit), 72, 174); }
      if (est) { // cartão da estatura, no alto à direita
        const cw = est.cls ? 430 : 330, x0 = W - 70 - cw, y0 = 34; c.fillStyle = cl ? "#ffffff" : "#1f1f1f"; c.strokeStyle = cl ? "#d6d6dc" : "#333333"; c.lineWidth = 2; c.beginPath(); c.roundRect(x0, y0, cw, 124, 18); c.fill(); c.stroke();
        c.fillStyle = marca; c.font = "700 17px Arial, Helvetica, sans-serif"; c.fillText("ESTATURA NAS BOLAS PARADAS", x0 + 24, y0 + 42);
        c.fillStyle = tinta; c.font = "800 58px " + SAIRA; c.fillText(est.cm + " cm", x0 + 24, y0 + 100);
        if (est.cls) { const bx = x0 + cw - 150, by = y0 + 58, alta = est.cls === "Alta"; c.fillStyle = cl ? "#141414" : "#ffffff"; c.beginPath(); c.roundRect(bx, by, 126, 46, 23); c.fill();
          c.strokeStyle = cl ? "#ffffff" : "#141414"; c.lineWidth = 3.4; c.lineCap = "round"; c.lineJoin = "round"; const ax = bx + 28, a1 = by + (alta ? 34 : 12), a2 = by + (alta ? 12 : 34), d = alta ? 9 : -9;
          c.beginPath(); c.moveTo(ax, a1); c.lineTo(ax, a2); c.moveTo(ax - 9, a2 + d); c.lineTo(ax, a2); c.lineTo(ax + 9, a2 + d); c.stroke();
          c.fillStyle = cl ? "#ffffff" : "#141414"; c.font = "700 19px Arial, Helvetica, sans-serif"; c.fillText(est.cls.toUpperCase(), bx + 48, by + 30); } }
      // o campo: o mesmo desenho da tela
      const topo = 24, fh = 846, fw = Math.round((fh * 720) / (BP_H * 10 + topo)), fx = Math.round((W - fw) / 2), fy = 200;
      const im = await imagemPdf("data:image/svg+xml;charset=utf-8," + encodeURIComponent(bpSvg(l, { claro: cl, topo, px: fw * 2 })));
      if (!im) throw new Error("não foi possível desenhar o campo.");
      c.save(); c.beginPath(); c.roundRect(fx, fy, fw, fh, 22); c.clip(); c.drawImage(im, fx, fy, fw, fh); c.restore();
      c.strokeStyle = cl ? "#d6d6dc" : "#2a2a2a"; c.lineWidth = 2; c.beginPath(); c.roundRect(fx, fy, fw, fh, 22); c.stroke();
      const blob = await new Promise((ok) => cv.toBlob(ok, "image/png")); if (!blob) throw new Error("o navegador não gerou a imagem.");
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "bola-parada-" + DRAGON.slug(e.nome) + "-" + DRAGON.slug(l.n || t.nomeTipo) + ".png"; $("#adv-camadas").appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (x) { erro.textContent = "Não foi possível gerar a imagem: " + (x.message || x); }
    b.disabled = false; b.innerHTML = rotulo;
  }
  // Fundos da capa e das páginas divisoras (carregados uma vez).
  let bpFundosP = null;
  const bpFundos = () => bpFundosP || (bpFundosP = Promise.all(["assets/bolas-capa.jpg", "assets/bolas-divisoria.jpg"].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error("fundo do PDF"); return r.blob(); }).then(blobEmDataUrl))).catch((e) => { bpFundosP = null; throw e; }));
  // Grupos do relatório, na ordem das páginas: [tipo, fase, título da divisória em duas linhas]
  const BP_GRUPOS = [["ofe", "BOLAS PARADAS", "OFENSIVAS"], ["def", "BOLAS PARADAS", "DEFENSIVAS"]]; // [fase, título em duas linhas]; dentro do grupo, os lances seguem a ordem dos tipos
  async function bpPdf() {
    const b = $("#adv-bp-pdf"), erro = $("#adv-bp-erro"), e = bp.equipe;
    erro.textContent = ""; b.disabled = true; const rotulo = b.innerHTML; b.textContent = "Gerando PDF…";
    try {
      const rec = await prepararPdf(), [capa, divisoria] = await bpFundos(); if (bp.lances.some((l) => l.fig === 2)) await bpCarregarFotos();
      const W = 1280, H = 723, doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "pt", format: [W, H], compress: true });
      doc.addFileToVFS("Saira800.ttf", rec.fonte); doc.addFont("Saira800.ttf", "Saira", "normal");
      const cor = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const fonte = (o) => { doc.setFont(o.fonte || "helvetica", o.fonte === "Saira" ? "normal" : o.negrito ? "bold" : "normal"); doc.setFontSize(o.tam); doc.setTextColor(...cor(o.cor || "#141414")); };
      const texto = (t, x, y, o) => { fonte(o); doc.text(t, x, y, { align: o.alinhar || "left", charSpace: o.espaco || 0 }); };
      const bloco = (t, x, y, larg, o, max) => { fonte(o); const ls = doc.splitTextToSize(String(t), larg).slice(0, max || 3); doc.text(ls, x, y, { lineHeightFactor: o.entre || 1.15 }); return y + ls.length * o.tam * (o.entre || 1.15); };
      // capa: o fundo já traz o título; aqui entram o escudo e os dados do jogo
      doc.addImage(capa, "JPEG", 0, 0, W, H);
      let esc0 = null; try { esc0 = await escudoDaEquipe(e, 300); } catch (x) {}
      { const cx = esc0 ? 158 : 58, c = bp.capa || {};
        if (esc0) doc.addImage(esc0, "PNG", 56, 492, 88, 88);
        texto(e.nome.toUpperCase(), cx, 517, { fonte: "Saira", tam: 25, cor: "#ffffff" });
        [[e.competicao, c.rod].filter(Boolean).join("   •   "), c.est, c.data].filter(Boolean).forEach((t, k) => texto(String(t).toUpperCase(), cx, 541 + k * 20, { tam: 12, cor: "#cfcfcf", espaco: 0.8 })); }
      const ordemTipo = Object.keys(BP_TIPOS), grupos = BP_GRUPOS.map((g) => [g, bp.lances.filter((l) => l.fase === g[0]).sort((p, q) => ordemTipo.indexOf(p.tipo) - ordemTipo.indexOf(q.tipo))]).filter((x) => x[1].length);
      for (const [g, lances] of grupos) {
        doc.addPage([W, H], "landscape"); doc.addImage(divisoria, "JPEG", 0, 0, W, H); // página divisora do grupo
        texto(g[1], 56, 352, { tam: 70, negrito: true, cor: "#ffffff" }); texto(g[2], 56, 424, { tam: 70, negrito: true, cor: "#ffffff" });
       for (const l of lances) {
        const t = bpTitulo(l);
        doc.addPage([W, H], "landscape");
        doc.addImage(rec.fundo, "JPEG", 0, 0, W, H);
        // rodapé: cobre o texto do modelo e escreve o deste relatório, com o número da página
        doc.setFillColor(255, 255, 255); doc.rect(36, 685, 400, 28, "F");
        texto("RELATÓRIO DE BOLAS PARADAS", 41, 706, { tam: 12.5, negrito: true }); { const w = doc.getTextWidth("RELATÓRIO DE BOLAS PARADAS"); texto("|   PÁGINA " + String(doc.getNumberOfPages()).padStart(2, "0"), 41 + w + 10, 706, { tam: 12.5, cor: "#8a8a8a" }); }
        texto(g[1] + " " + g[2], 41, 54, { tam: 36, negrito: true });
        { const est = bpEstatura(l); // cartão da estatura, no alto à direita, antes do escudo
          if (est) { const cw = est.cls ? 266 : 176, x0 = 1158 - cw, y0 = 36;
            doc.setFillColor(...cor("#f1f1f3")); doc.roundedRect(x0, y0, cw, 56, 9, 9, "F");
            texto("ESTATURA NAS BOLAS PARADAS", x0 + 14, y0 + 19, { tam: 7.5, negrito: true, cor: "#c8281a", espaco: 1.2 }); texto(est.cm + " cm", x0 + 14, y0 + 44, { fonte: "Saira", tam: 25 });
            if (est.cls) { const bx = x0 + cw - 82, by = y0 + 13, alta = est.cls === "Alta"; doc.setFillColor(...cor("#141414")); doc.roundedRect(bx, by, 70, 30, 15, 15, "F");
              doc.setDrawColor(255, 255, 255); doc.setLineWidth(1.8); doc.setLineCap("round"); doc.setLineJoin("round"); const ax = bx + 16, a1 = by + (alta ? 22 : 8), a2 = by + (alta ? 8 : 22), d = alta ? 5 : -5;
              doc.line(ax, a1, ax, a2); doc.line(ax - 5, a2 + d, ax, a2); doc.line(ax + 5, a2 + d, ax, a2); doc.setLineCap("butt");
              texto(est.cls.toUpperCase(), bx + 27, by + 19.2, { tam: 10, negrito: true, cor: "#ffffff", espaco: 0.6 }); } } }
        if (esc0) doc.addImage(esc0, "PNG", 41, 64, 20, 20);
        texto((e.nome + "  |  " + e.competicao).toUpperCase(), esc0 ? 67 : 41.5, 80, { tam: 14, cor: "#6b6b6b" });
        let y = bloco(t.nomeTipo.toUpperCase(), 41, 150, 330, { fonte: "Saira", tam: 30, entre: 1.02 }, 2) - 8;
        if (l.bat) texto(BP_BATIDAS[l.bat].toUpperCase(), 41.5, y, { tam: 9.5, cor: "#c8281a", negrito: true, espaco: 1.6 });
        y += l.bat ? 26 : 12;
        if (t.t) y = bloco(t.t.toUpperCase(), 41, y, 330, { tam: 15, negrito: true, entre: 1.25 }, 3);
        if (t.s) y = bloco(t.s, 41, y, 330, { tam: 10.5, cor: "#6b6b6b", entre: 1.3 }, 2);
        if (l.tobs) y = bloco(l.tobs, 41, y + 3, 330, { tam: 11.5, entre: 1.3 }, 3);
        y += 12;
        const an = bpLinhas(l);
        if (an.length) { // análise escrita: rótulo em negrito e o texto; encolhe a letra se não couber
          y += 4; const topoAn = y, fim = 658;
          for (const tam of [13, 12, 11, 10, 9, 8]) { // começa com letra maior e encolhe até caber
            const blocos = an.map(([nome, txt]) => { fonte({ tam }); return [nome.toUpperCase(), doc.splitTextToSize(txt.replace(/\s+/g, " ").trim(), 302)]; });
            const g = tam + 1, alt = blocos.reduce((v, x) => v + g - 1 + x[1].length * tam * 1.3 + 5, 20);
            if (topoAn + alt > fim && tam > 8) continue;
            doc.setFillColor(...cor("#f1f1f3")); doc.roundedRect(41, topoAn, 330, Math.min(alt, fim - topoAn), 10, 10, "F"); y = topoAn + 19;
            for (const [nome, ls] of blocos) {
              const cabem = Math.floor((fim - 4 - y - g) / (tam * 1.3)); if (cabem < 1) break;
              texto(nome, 55, y, { tam: 8.5, negrito: true, cor: "#c8281a", espaco: 1.6 }); fonte({ tam, cor: "#141414" }); const usar = ls.slice(0, cabem); doc.text(usar, 55, y + g, { lineHeightFactor: 1.3 }); y += g - 1 + usar.length * tam * 1.3 + 5;
            }
            y = Math.min(topoAn + alt, fim) + 12; break;
          }
        }
        const m = l.video ? midia(l.video) : null; let videoUrl = "";
        if (m && m.externo) { const vy = 641, cxv = 426, cyv = vy + 16; // ícone de vídeo abaixo do campo: círculo vermelho com o "play" e o texto; tudo leva ao vídeo
          doc.setFillColor(...cor("#c8281a")); doc.circle(cxv, cyv, 16, "F"); doc.setFillColor(255, 255, 255); doc.triangle(cxv - 5, cyv - 8, cxv - 5, cyv + 8, cxv + 9, cyv, "F");
          texto("VÍDEO DO LANCE", cxv + 26, cyv - 1, { tam: 12, negrito: true, espaco: 0.8 }); texto("Clique para assistir", cxv + 26, cyv + 12, { tam: 9.5, cor: "#6b6b6b" });
          doc.link(410, vy, 190, 32, { url: m.externo }); videoUrl = m.externo; }
        // o campo: o mesmo desenho da tela, na versão clara
        const px = 1800, ih = Math.round((px * (BP_H * 10 + 34)) / 720), im = await imagemPdf("data:image/svg+xml;charset=utf-8," + encodeURIComponent(bpSvg(l, { claro: true, topo: 34, px })));
        if (im) { const cv = document.createElement("canvas"); cv.width = px; cv.height = ih; const cx = cv.getContext("2d"); cx.fillStyle = "#f2f2f4"; cx.fillRect(0, 0, px, ih); cx.drawImage(im, 0, 0, px, ih);
          const fw = 800, fh = (fw * ih) / px; doc.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 410, 126, fw, fh); doc.setDrawColor(...cor("#d6d6dc")); doc.setLineWidth(1); doc.rect(410, 126, fw, fh, "S"); if (videoUrl) doc.link(410, 126, fw, fh, { url: videoUrl }); } // abaixo e à esquerda do escudo do modelo
       }
      }
      doc.setProperties({ title: "Bolas paradas - " + e.nome, subject: e.competicao, author: "Atlético Clube Goianiense" });
      doc.save("bolas-paradas-" + DRAGON.slug(e.nome) + ".pdf");
    } catch (x) { erro.textContent = "Não foi possível gerar o PDF: " + (x.message || x); }
    b.disabled = false; b.innerHTML = rotulo;
  }

  /* ---------- importar planilha de adversários (só administradores) ----------
     Planilha .xlsx com as abas "Atletas" e "Equipes" (modelo em assets/modelo-adversarios.xlsx).
     Preenchimento automático: atleta ou equipe que já existe recebe só as células preenchidas; o que não existe é incluído. */
  const COL_ATLETA = [
    ["Adversário", ["equipe", "adversario", "time", "clube", "elenco"]], ["Atleta", ["atleta", "nome", "jogador"]], ["Função", ["funcao", "posicao"]],
    ["Nascimento", ["nascimento", "data de nascimento"]], ["Estatura", ["estatura", "altura"]], ["Pé dominante", ["pe dominante", "pe"]],
    ["Características", ["caracteristicas", "caracteristica", "perfil"]], ["Análise Individual", ["caracteristicas individuais", "analise individual", "analise"]],
    ["Ponto forte", ["pontos fortes", "ponto forte"]], ["Ponto vulnerável", ["pontos vulneraveis", "ponto vulneravel"]],
    ["Video", ["video", "link do video"]], ["Histórico (site oGol)", ["historico", "ogol", "historico ogol"]],
  ];
  const COL_EQUIPE = [
    ["Competição", ["competicao", "campeonato", "competicoes"]], ["Time", ["equipe", "time", "clube", "adversario"]],
    ["Relatório de Adversário", ["relatorio de adversario", "relatorio do adversario", "relatorio adversario", "relatorio"]],
    ["Material de Pré-jogo 1", ["analise do adversario", "material de pre jogo 1", "material de pre jogo", "pre jogo"]],
  ];
  const ROTULO_ATLETA = ["Equipe*", "Atleta*", "Função", "Nascimento (dd/mm/aaaa)", "Estatura (cm)", "Pé dominante", "Características", "Características individuais", "Pontos fortes", "Pontos vulneráveis", "Vídeo", "Histórico (oGol)"];
  const ROTULO_EQUIPE = ["Competição*", "Equipe*", "Relatório de adversário", "Análise do adversário"];
  const cabecalho = (h) => DRAGON.chave(String(h == null ? "" : h).replace(/\(.*?\)|\*/g, ""));
  const dois = (n) => String(n).padStart(2, "0");
  function textoCelula(v, data) {
    if (v == null) return "";
    if (v instanceof Date) { const d = new Date(v.getTime() + 12 * 3600 * 1000); return dois(d.getDate()) + "/" + dois(d.getMonth() + 1) + "/" + d.getFullYear(); }
    if (data && typeof v === "number" && v > 3000) { const d = XLSX.SSF.parse_date_code(v); if (d) return dois(d.d) + "/" + dois(d.m) + "/" + d.y; }
    const t = String(v).trim();
    if (data) { const m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[3] + "/" + m[2] + "/" + m[1]; }
    return t;
  }
  function lerAbaPlanilha(ws, colunas) {
    const m = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: true, blankrows: false });
    const cab = (m[0] || []).map(cabecalho);
    const idx = colunas.map(([, nomes]) => cab.findIndex((h) => nomes.includes(h)));
    const linhas = m.slice(1).map((r, i) => { const o = { _linha: i + 2 }; colunas.forEach(([campo], k) => { o[campo] = idx[k] < 0 ? "" : textoCelula(r[idx[k]], campo === "Nascimento"); }); return o; })
      .filter((o) => colunas.some(([campo]) => o[campo]));
    return { idx, linhas };
  }
  const PES = [["Destro", ["destro", "direito", "d"]], ["Canhoto", ["canhoto", "esquerdo", "e"]], ["Ambidestro", ["ambidestro", "ambos", "a"]]];
  function arrumarAtleta(o) {
    const f = DRAGON.FUNCOES.find((x) => DRAGON.chave(x) === DRAGON.chave(o["Função"])); if (f) o["Função"] = f;
    const pe = PES.find(([, nomes]) => nomes.includes(DRAGON.chave(o["Pé dominante"]))); if (pe) o["Pé dominante"] = pe[0];
    if (o["Características"]) {
      const meu = grupoDaFuncao(o["Função"]);
      o["Características"] = o["Características"].split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((item) => {
        const i = item.indexOf(":"), g0 = i < 0 ? "" : item.slice(0, i).trim(), c0 = i < 0 ? item : item.slice(i + 1).trim();
        const grupos = g0 ? CARACTERISTICAS.filter((g) => DRAGON.chave(g[0]) === DRAGON.chave(g0) || DRAGON.chave(g[0]) === DRAGON.chave(grupoDaFuncao(g0)))
          : CARACTERISTICAS.filter((g) => g[0] === meu).concat(CARACTERISTICAS.filter((g) => g[0] !== meu));
        for (const [g, itens] of grupos) { const c = itens.find((x) => DRAGON.chave(x) === DRAGON.chave(c0)); if (c) return g + ": " + c; }
        return item;
      }).join("; ");
    }
    return o;
  }
  // Lê o arquivo e monta o que vai mudar, sem gravar nada.
  function lerPlanilhaAdversarios(buffer) {
    const wb = XLSX.read(buffer, { type: "array", cellDates: true });
    const achar = (nomes, coluna) => wb.SheetNames.find((n) => nomes.includes(DRAGON.chave(n))) || wb.SheetNames.find((n) => { const m = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: "", blankrows: false }); return (m[0] || []).map(cabecalho).includes(coluna); });
    const nomeAtl = achar(["atletas", "adversarios", "elenco", "elencos", "jogadores"], "atleta");
    const nomeEq = wb.SheetNames.find((n) => ["equipes", "times", "clubes"].includes(DRAGON.chave(n)));
    const problemas = [];
    const atl = nomeAtl ? lerAbaPlanilha(wb.Sheets[nomeAtl], COL_ATLETA) : { idx: [], linhas: [] };
    const eq = nomeEq ? lerAbaPlanilha(wb.Sheets[nomeEq], COL_EQUIPE) : { idx: [], linhas: [] };
    if (!nomeAtl && !nomeEq) problemas.push('O arquivo não tem as abas "Atletas" ou "Equipes".');
    if (nomeAtl && (atl.idx[0] < 0 || atl.idx[1] < 0)) problemas.push('Na aba "' + nomeAtl + '" faltam as colunas Equipe e Atleta.');
    if (nomeEq && (eq.idx[0] < 0 || eq.idx[1] < 0)) problemas.push('Na aba "' + nomeEq + '" faltam as colunas Competição e Equipe.');
    const base = DRAGON.pacoteLocal(), abas = (base && base.abas) || {};
    const equipesBase = abas["EQUIPES"] || [], atletasBase = abas["ADVERSÁRIOS"] || [];
    // equipes
    const equipes = [];
    eq.linhas.forEach((o) => {
      if (!o["Competição"] || !o.Time) { problemas.push("Equipes, linha " + o._linha + ": faltou a competição ou a equipe."); return; }
      const existe = equipesBase.find((l) => DRAGON.chave(compDaEquipe(l)) === DRAGON.chave(o["Competição"]) && DRAGON.chave(nomeTime(l)) === DRAGON.chave(o.Time));
      equipes.push({ dados: o, nova: !existe });
    });
    // atletas: a equipe precisa existir (na base ou na aba Equipes desta planilha)
    const elencos = new Map();
    equipesBase.forEach((l) => { elencos.set(DRAGON.chave(elencoDe(l)), elencoDe(l)); if (!elencos.has(DRAGON.chave(nomeTime(l)))) elencos.set(DRAGON.chave(nomeTime(l)), elencoDe(l)); });
    equipes.forEach((e) => { const k = DRAGON.chave(e.dados.Time); if (!elencos.has(k)) elencos.set(k, e.dados.Time); });
    const atletas = [], vistos = new Set();
    atl.linhas.forEach((o) => {
      if (!o["Adversário"] || !o.Atleta) { problemas.push("Atletas, linha " + o._linha + ": faltou a equipe ou o nome do atleta."); return; }
      const elenco = elencos.get(DRAGON.chave(o["Adversário"]));
      if (!elenco) { problemas.push("Atletas, linha " + o._linha + ': a equipe "' + o["Adversário"] + '" não está cadastrada (inclua na aba Equipes).'); return; }
      o["Adversário"] = elenco; arrumarAtleta(o);
      const k = DRAGON.chave(elenco) + "|" + DRAGON.chave(o.Atleta);
      if (vistos.has(k)) { problemas.push("Atletas, linha " + o._linha + ": " + o.Atleta + " (" + elenco + ") está repetido na planilha; vale a primeira linha."); return; }
      vistos.add(k);
      const existe = atletasBase.find((l) => DRAGON.chave(l["Adversário"]) === DRAGON.chave(elenco) && DRAGON.chave(l.Atleta) === DRAGON.chave(o.Atleta));
      atletas.push({ dados: o, novo: !existe });
    });
    return { equipes, atletas, problemas };
  }
  // Grava o que a planilha trouxe: completa quem já existe (só células preenchidas) e inclui quem falta.
  async function gravarPlanilhaAdversarios(lido) {
    await mudarBase((p) => {
      const comps = aba(p, "CAMPEONATOS"), eqs = aba(p, "EQUIPES"), atls = aba(p, "ADVERSÁRIOS");
      lido.equipes.forEach(({ dados }) => {
        if (!comps.some((c) => DRAGON.chave(nomeComp(c)) === DRAGON.chave(dados["Competição"]))) comps.push({ "Competições": dados["Competição"], "Imagem Competições": "" });
        let l = eqs.find((x) => DRAGON.chave(compDaEquipe(x)) === DRAGON.chave(dados["Competição"]) && DRAGON.chave(nomeTime(x)) === DRAGON.chave(dados.Time));
        if (!l) { const comp = comps.find((c) => DRAGON.chave(nomeComp(c)) === DRAGON.chave(dados["Competição"])); l = { "Competição": nomeComp(comp), Time: dados.Time, "Time Imagem": "" }; eqs.push(l); }
        ["Relatório de Adversário", "Material de Pré-jogo 1"].forEach((c) => { if (dados[c]) l[c] = dados[c]; });
      });
      lido.atletas.forEach(({ dados }) => {
        let l = atls.find((x) => DRAGON.chave(x["Adversário"]) === DRAGON.chave(dados["Adversário"]) && DRAGON.chave(x.Atleta) === DRAGON.chave(dados.Atleta));
        if (!l) { l = { "Adversário": dados["Adversário"], Atleta: dados.Atleta }; atls.push(l); }
        COL_ATLETA.slice(2).forEach(([c]) => { if (dados[c]) l[c] = dados[c]; });
      });
    });
  }
  // Planilha com o que já está cadastrado, no mesmo formato do modelo (para completar e importar de volta).
  function baixarPlanilhaAtual() {
    const p = DRAGON.pacoteLocal(), abas = (p && p.abas) || {};
    const atl = (abas["ADVERSÁRIOS"] || []).map((l) => COL_ATLETA.map(([c]) => l[c] || ""));
    const eq = (abas["EQUIPES"] || []).map((l) => [compDaEquipe(l), nomeTime(l), l["Relatório de Adversário"] || "", l["Material de Pré-jogo 1"] || ""]);
    const wb = XLSX.utils.book_new();
    const folha = (cab, linhas, larguras) => { const ws = XLSX.utils.aoa_to_sheet([cab].concat(linhas)); ws["!cols"] = larguras.map((w) => ({ wch: w })); Object.keys(ws).forEach((k) => { if (k[0] !== "!" ) { ws[k].t = "s"; ws[k].v = String(ws[k].v); ws[k].z = "@"; } }); return ws; };
    XLSX.utils.book_append_sheet(wb, folha(ROTULO_ATLETA, atl, [20, 24, 16, 14, 10, 13, 30, 46, 36, 36, 34, 34]), "Atletas");
    XLSX.utils.book_append_sheet(wb, folha(ROTULO_EQUIPE, eq, [28, 24, 46, 46]), "Equipes");
    XLSX.writeFile(wb, "adversarios-dragon-hub.xlsx");
  }
  function importarPlanilha() {
    if (!ehEditor()) return;
    if (typeof XLSX === "undefined") { aviso("A leitura de planilhas não carregou. Recarregue a página com internet."); return; }
    let caixa = $("#adv-editor");
    if (!caixa) { caixa = document.createElement("dialog"); caixa.id = "adv-editor"; caixa.className = "editor"; $("#adv-camadas").appendChild(caixa); }
    caixa.innerHTML = '<form method="dialog" id="adv-form-editor" autocomplete="off"><h2 class="titulo">Importar planilha</h2>' +
      '<p class="suave">Planilha .xlsx com as abas <b>Atletas</b> e <b>Equipes</b>. Quem já está cadastrado recebe só as células preenchidas (células em branco não apagam nada); quem não está é incluído. Fotos e escudos continuam sendo colocados pelo app.</p>' +
      '<div class="editor-rodape" style="justify-content:flex-start;flex-wrap:wrap"><a class="botao contorno" href="assets/modelo-adversarios.xlsx" download="modelo-adversarios.xlsx">Baixar modelo (.xlsx)</a>' +
      '<button type="button" class="botao contorno" id="adv-plan-atual">Baixar planilha com os dados atuais</button>' +
      '<label class="botao" for="adv-plan-arquivo">Escolher planilha<input type="file" id="adv-plan-arquivo" accept=".xlsx,.xls" hidden></label></div>' +
      '<div id="adv-plan-resumo" class="plan-resumo" hidden></div>' +
      '<p class="entrada-erro" id="adv-editor-erro" role="alert"></p><div class="editor-rodape"><button type="button" class="botao contorno" id="adv-editor-cancelar">Fechar</button><button type="submit" class="botao" id="adv-editor-salvar" disabled>Importar</button></div></form>';
    const erro = $("#adv-editor-erro"), botao = $("#adv-editor-salvar"), resumo = $("#adv-plan-resumo");
    let lido = null;
    $("#adv-editor-cancelar").onclick = () => caixa.close();
    $("#adv-plan-atual").onclick = () => { try { baixarPlanilhaAtual(); } catch (e) { erro.textContent = "Não foi possível gerar a planilha: " + e.message; } };
    $("#adv-plan-arquivo").onchange = (ev) => {
      const arq = ev.target.files[0]; ev.target.value = ""; if (!arq) return;
      erro.textContent = ""; lido = null; botao.disabled = true; resumo.hidden = true;
      const leitorArq = new FileReader();
      leitorArq.onerror = () => { erro.textContent = "Não foi possível ler o arquivo."; };
      leitorArq.onload = () => {
        try { lido = lerPlanilhaAdversarios(new Uint8Array(leitorArq.result)); } catch (e) { erro.textContent = "Não foi possível ler a planilha: " + e.message; return; }
        const nA = lido.atletas.filter((a) => a.novo).length, uA = lido.atletas.length - nA, nE = lido.equipes.filter((e) => e.nova).length, uE = lido.equipes.length - nE;
        resumo.innerHTML = "<b>" + esc(arq.name) + "</b><ul><li>" + plural(nA, "atleta novo", "atletas novos") + " e " + plural(uA, "atleta atualizado", "atletas atualizados") + "</li><li>" +
          plural(nE, "equipe nova", "equipes novas") + " e " + plural(uE, "equipe atualizada", "equipes atualizadas") + "</li></ul>" +
          (lido.problemas.length ? '<p class="plan-problemas">' + plural(lido.problemas.length, "linha fica de fora", "linhas ficam de fora") + ":</p><ul class=\"plan-problemas\">" + lido.problemas.slice(0, 30).map((x) => "<li>" + esc(x) + "</li>").join("") + (lido.problemas.length > 30 ? "<li>… e mais " + (lido.problemas.length - 30) + "</li>" : "") + "</ul>" : "");
        resumo.hidden = false;
        botao.disabled = !(lido.atletas.length || lido.equipes.length);
      };
      leitorArq.readAsArrayBuffer(arq);
    };
    $("#adv-form-editor").onsubmit = async (ev) => {
      ev.preventDefault(); if (!lido) return;
      erro.textContent = ""; botao.disabled = true; botao.textContent = "Importando…";
      try {
        await gravarPlanilhaAdversarios(lido);
        caixa.close(); redesenhar();
        aviso("Planilha importada: " + plural(lido.atletas.length, "atleta", "atletas") + " e " + plural(lido.equipes.length, "equipe", "equipes") + ".");
      } catch (e) { erro.textContent = e.message === "Failed to fetch" ? "Sem internet. Nada foi importado." : "Não foi possível importar: " + e.message; botao.disabled = false; }
      botao.textContent = "Importar";
    };
    caixa.showModal();
  }

  /* ---------- ligação com o DRAGÃO HUB ---------- */
  const vazio = () => DRAGON.normalizar({ publicadoEm: "", origem: "vazio", abas: {} });
  window.DragonAdv = {
    // chamado pelo HUB sempre que troca de aba
    visivel(v) {
      const naAba = /^#\/adv/.test(location.hash);
      if (!v) { if (ativo) fecharCamadas(); ativo = false; if (naAba) history.replaceState(null, "", location.pathname + location.search); return; }
      const jaEstava = ativo; ativo = true;
      if (!naAba || (jaEstava && location.hash !== "#/adv")) { if (location.hash === "#/adv") rota(); else location.hash = "#/adv"; } // toque na aba: volta ao início dela
      else rota();
      if (Date.now() - ultimaChecagem > 60 * 1000) atualizar(false);
    },
    // chamado pelo HUB quando alguém entra ou sai (null = sem acesso à aba)
    sessao(m) {
      for (const k of Object.keys(fotosPorElenco)) delete fotosPorElenco[k];
      ultimaChecagem = 0;
      if (!m) { DRAGON.guarda.apagar(DRAGON.CHAVES.dados); dados = vazio(); tela.innerHTML = ""; return; }
      if (/^#\/adv/.test(location.hash) && !ativo) setTimeout(() => { if (HUB().show) HUB().show("adv"); }, 0); // abriu direto num link da aba
    },
  };
})();
