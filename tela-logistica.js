/* ---------- LOGÍSTICA: só o que interessa para comprar (sem cliente e sem preço) ---------- */
let abaLog = "retirar", filtroLog = "pendente";
const PROXC = { pendente: ["comprado", "Marcar como comprada"], comprado: ["entregue", "Entregue na fábrica"] };
const matLisa = c => c.produto === "aveludada" ? "Aveludada" : "Transparente";

function telaLogistica() {
  const C = S.compras, ativa = c => c.status_pedido !== "cancelado";
  const n = s => C.filter(c => c.status === s && ativa(c)).length;
  const novos = C.filter(c => !c.visto && ativa(c)).length;
  const prontas = (S.retiradas || []).filter(r => r.status === "pronto");
  let html = faixaAvisos() + `<div class="tabs" style="margin-top:0"><button data-lg="retirar" class="${abaLog === "retirar" ? "on" : ""}">Retirar na fábrica${prontas.length ? ` · ${prontas.length}` : ""}</button><button data-lg="pedidos" class="${abaLog === "pedidos" ? "on" : ""}">Pedidos de compra${novos ? ` · ${novos} novo${novos > 1 ? "s" : ""}` : ""}</button><button data-lg="lista" class="${abaLog === "lista" ? "on" : ""}">Lista de compra</button></div>`;
  if (abaLog === "retirar") html += abaRetirar(prontas);
  if (abaLog === "pedidos") {
    let L = filtroLog === "todos" ? C : C.filter(c => c.status === filtroLog);
    L = L.slice().sort((a, b) => (a.visto - b.visto) || (b.urgente - a.urgente) || a.precisa_ate.localeCompare(b.precisa_ate) || a.pedido_id - b.pedido_id);
    html += `<div class="kpis">${[["pendente", "Aguardando compra", n("pendente")], ["comprado", "Compradas", n("comprado")], ["entregue", "Na fábrica", n("entregue")], ["todos", "Todas", C.length]].map(([k, t, v]) => `<button class="kpi ${filtroLog === k ? "sel" : ""}" data-fl="${k}"><b>${v}</b><span>${t}</span></button>`).join("")}</div>
    <div class="list" style="margin-top:14px">${L.length ? L.slice(0, 300).map(cardLog).join("") : `<div class="empty">Nada aqui. Quando uma loja escolher <b>Encomendar com a logística</b> num pedido, ele aparece nesta tela.</div>`}</div>`;
  } else if (abaLog === "lista") {
    const G = {};
    C.filter(c => c.status === "pendente" && ativa(c)).forEach(c => {
      const cor = c.produto === "aveludada" ? c.cor : "Transparente";
      const k = [semAcento(c.celular), matLisa(c), semAcento(cor)].join("|");
      const g = G[k] || (G[k] = { cel: c.celular, mat: matLisa(c), cor, qtd: 0, ate: c.precisa_ate, lojas: new Set(), ids: [] });
      g.qtd += c.qtd; g.ids.push(c.pedido_id); g.lojas.add(c.loja); if (c.precisa_ate < g.ate) g.ate = c.precisa_ate;
    });
    const R = Object.values(G).sort((a, b) => a.ate.localeCompare(b.ate));
    html += `<p class="lead" style="margin:0 0 12px">Tudo que falta comprar, somado por modelo e cor. Quando comprar, toque em <b>Comprei</b> e todos os pedidos daquela linha mudam juntos.</p>
    ${R.length ? `<div class="tblwrap"><table><thead><tr><th>Modelo</th><th class="l">Capinha</th><th class="l">Cor</th><th>Qtd</th><th>Até</th><th class="l">Lojas</th><th></th></tr></thead><tbody>${R.map(g => `<tr><td><b>${esc(g.cel)}</b></td><td class="l">${g.mat}</td><td class="l">${esc(g.cor)}</td><td><b>${g.qtd}</b></td><td${g.ate < hoje() ? ' style="color:var(--urg);font-weight:700"' : ""}>${fmtD(g.ate)}</td><td class="l">${[...g.lojas].map(esc).join(", ")}</td><td><button class="edit" data-buy="${g.ids.join(",")}">${ICON.ok} Comprei</button></td></tr>`).join("")}</tbody><tfoot><tr><td colspan="3">Total para comprar</td><td>${R.reduce((a, g) => a + g.qtd, 0)}</td><td colspan="3"></td></tr></tfoot></table></div>` : `<div class="empty">Nenhuma capinha esperando compra.</div>`}`;
  }
  $("app").innerHTML = html;
  if ($("bavisos")) $("bavisos").onclick = ativarAvisos;
  ligarRetirar();
  $$("[data-lg]").forEach(b => b.onclick = () => { abaLog = b.dataset.lg; desenhar(); });
  $$("[data-fl]").forEach(b => b.onclick = () => { filtroLog = b.dataset.fl; desenhar(); });
  $$("[data-cav]").forEach(b => b.onclick = () => acao(() => api.mudarCompra([+b.dataset.cav], b.dataset.to), `${nro(b.dataset.cav)}: ${CST[b.dataset.to][0]}`));
  $$("[data-cset]").forEach(s => s.onchange = () => { if (s.value) acao(() => api.mudarCompra([+s.dataset.cset], s.value), `${nro(s.dataset.cset)}: ${CST[s.value][0]}`); });
  $$("[data-cok]").forEach(b => b.onclick = () => acao(() => api.vistoCompra(+b.dataset.cok)));
  $$("[data-buy]").forEach(b => b.onclick = () => { const ids = b.dataset.buy.split(",").map(Number); acao(() => api.mudarCompra(ids, "comprado"), `${ids.length} pedido${ids.length > 1 ? "s" : ""}: comprada`); });
}
function cardLog(c) {
  const [nome, cor] = CST[c.status], canc = c.status_pedido === "cancelado";
  const atraso = c.status !== "entregue" && !canc && c.precisa_ate < hoje(), prox = !canc && PROXC[c.status];
  return `<article class="card ${c.urgente && !canc ? "urg" : ""}">
   <div class="hd"><b>${esc(c.loja)}</b><span class="num">${nro(c.pedido_id)}</span>${!c.visto && !canc ? `<span class="tag new">Novo</span>` : ""}${c.urgente && !canc ? `<span class="tag urg">Urgente</span>` : ""}${atraso ? `<span class="tag urg">Atrasado</span>` : ""}${canc ? `<span class="tag urg">Pedido cancelado, não comprar</span>` : ""}${c.exemplo ? `<span class="tag">exemplo</span>` : ""}</div>
   <div class="what" style="font-size:20px">${c.qtd}× ${esc(c.celular)}</div>
   ${foraLista(c) ? `<div class="sub">${TAG_FORA_LOJA}</div>` : ""}
   <div class="sub">Capinha <b>${matLisa(c)}</b> · Cor <b>${esc(c.produto === "aveludada" ? c.cor : "Transparente")}</b></div>
   <div class="sub">Chegar na fábrica até <b${atraso ? ' style="color:var(--urg)"' : ""}>${fmtD(c.precisa_ate)}</b> · Pedido em <b>${fmtD(c.pedido_em)}</b></div>
   <div class="acts"><span class="stline" style="--c:var(${cor});margin-right:auto">${nome}</span>
    ${prox ? `<button class="primary" data-cav="${c.pedido_id}" data-to="${prox[0]}">${prox[1]} →</button>` : ""}
    ${!c.visto && !canc ? `<button class="soft mini" data-cok="${c.pedido_id}">Marcar como visto</button>` : ""}
    <select data-cset="${c.pedido_id}" aria-label="Mudar situação">${["", "pendente", "comprado", "entregue"].map(s => `<option value="${s}">${s ? CST[s][0] : "Outra situação…"}</option>`).join("")}</select>
   </div></article>`;
}

/* ---- Retirar na fábrica: capas prontas na saída, separadas pela loja de destino ---- */
const diasDesde = iso => iso ? Math.floor((Date.now() - new Date(iso)) / 864e5) : 0;
function abaRetirar(prontas) {
  const porLoja = {};
  prontas.forEach(r => (porLoja[r.destino_id] ||= { nome: r.destino, ps: [] }).ps.push(r));
  const grupos = Object.entries(porLoja).sort((a, b) => a[1].nome.localeCompare(b[1].nome, "pt-BR", { numeric: true }));
  const roms = (S.romaneios || []).slice().sort((a, b) => b.id - a.id).slice(0, 20);
  const linha = r => { const d = diasDesde(r.pronto_em); return `<label class="hd" style="gap:10px;align-items:flex-start"><input type="checkbox" data-ret="${r.destino_id}" value="${r.pedido_id}" checked style="width:22px;height:22px;accent-color:var(--accent);flex:none;margin-top:2px">
     <span style="min-width:0"><span class="num">${nro(r.pedido_id)}</span> <b>${r.qtd > 1 ? r.qtd + "× " : ""}${PROD[r.produto]}${r.produto !== "popsocket" ? " · " + esc(r.celular) : ""}</b>${r.codigo ? ` <span class="sub">${esc(r.codigo)}</span>` : r.pers === "foto" ? ` <span class="sub">com foto</span>` : ""}
     <br><span class="sub">${r.loja !== r.destino ? `Pedido da ${esc(r.loja)} · ` : ""}Pronta ${d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`}</span>${r.urgente ? ` <span class="tag urg">Urgente</span>` : ""}${d >= 2 ? ` <span class="tag warn">Esperando há ${d} dias</span>` : ""}</span></label>`; };
  return `<p class="lead" style="margin:0 0 12px">Capas que a fábrica já terminou e deixou na saída. Ao retirar, confira, deixe marcadas as que pegou e toque em <b>Retirei</b>: a remessa é gerada e a loja passa a ver a capa a caminho.</p>
   ${grupos.length ? grupos.map(([id, g]) => `<section class="card" style="margin-top:12px"><div class="hd"><h3>${esc(g.nome)}</h3><span class="tag">${g.ps.length} capa${g.ps.length > 1 ? "s" : ""}</span></div>
     ${g.ps.sort((a, b) => (b.urgente - a.urgente) || a.pedido_id - b.pedido_id).map(linha).join("")}
     <button class="btn primary" data-remessa="${id}" style="padding:12px">Retirei · gerar remessa para ${esc(g.nome)}</button></section>`).join("")
    : `<div class="empty">Nenhuma capa esperando na saída da fábrica. Quando a fábrica marcar uma capa como <b>pronta</b>, ela aparece aqui${CONFIG.vapidPublica ? " e o celular avisa (ative os avisos acima)" : ""}.</div>`}
   <h2 style="margin-top:28px">Remessas geradas</h2>
   <div class="list" style="margin-top:12px">${roms.length ? roms.map(rm => { const ps = (S.retiradas || []).filter(r => r.romaneio_id === rm.id); return `<div class="linha"><b>${nro(rm.id)}</b><span class="grow">${esc(nomeLoja(rm.loja_id))} · ${ps.length ? `${ps.length} capa${ps.length === 1 ? "" : "s"} · ` : ""}${fmtDH(rm.criado_em)}</span>${rm.recebido_em ? `<span class="tag" style="background:var(--ok-soft);color:var(--ok)">Na loja ${fmtDH(rm.recebido_em)}</span>` : `<span class="tag ${diasRemessa(rm) >= 2 ? "urg" : "warn"}">A caminho · ${textoDias(diasRemessa(rm))}</span><button class="btn primary mini" data-entreguei="${rm.id}">Entreguei na loja</button>`}${ps.length ? `<button class="soft mini" data-verrem="${rm.id}">Ver / imprimir</button>` : ""}</div>`; }).join("") : `<div class="empty">Nenhuma remessa ainda.</div>`}</div>`;
}
function verRemessaLog(id) {
  const rm = (S.romaneios || []).find(x => x.id === id), ps = (S.retiradas || []).filter(r => r.romaneio_id === id);
  if (!rm) return;
  modal(`<h2>Remessa ${nro(id)} · ${esc(nomeLoja(rm.loja_id))}</h2><p class="sub">Gerada ${fmtDH(rm.criado_em)}${rm.recebido_em ? ` · recebida ${fmtDH(rm.recebido_em)}` : ""}</p>
   <div class="tblwrap"><table><thead><tr><th>Pedido</th><th class="l">Capa</th><th>Qtd</th></tr></thead><tbody>${ps.map(r => `<tr><td>${nro(r.pedido_id)}</td><td class="l">${PROD[r.produto]}${r.produto !== "popsocket" ? " · " + esc(r.celular) : ""} · ${r.pers === "foto" ? "foto" : esc(r.codigo || "")}</td><td>${r.qtd}</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td></td><td>${ps.reduce((a, r) => a + r.qtd, 0)}</td></tr></tfoot></table></div>
   <div class="nav"><button class="btn soft" onclick="fecharModal()">Fechar</button><button class="btn primary" onclick="window.print()">Imprimir</button></div>`);
}
function ligarRetirar() {
  $$("[data-remessa]").forEach(b => b.onclick = () => {
    const loja = b.dataset.remessa, ids = $$(`[data-ret="${loja}"]:checked`).map(x => +x.value);
    if (!ids.length) return toast("Marque pelo menos uma capa.");
    const nomeL = nomeLoja(loja);
    confirmar(`Retirou ${ids.length} capa${ids.length > 1 ? "s" : ""} para ${esc(nomeL)}?`, "A remessa é gerada agora e a loja passa a ver as capas a caminho.", "Sim, gerar remessa", () => acao(async () => {
      const r = await api.gerarRemessa(loja, ids);
      [S.retiradas, S.romaneios] = await Promise.all([api.retiradasLogistica(), api.romaneios()]);
      setTimeout(() => verRemessaLog(r.id), 80);
    }, `Remessa gerada: ${ids.length} capa${ids.length > 1 ? "s" : ""} a caminho da ${nomeL}`));
  });
  $$("[data-entreguei]").forEach(b => b.onclick = () => {
    const rm = S.romaneios.find(x => x.id === +b.dataset.entreguei), nomeL = nomeLoja(rm.loja_id);
    confirmar(`Entregou a remessa ${nro(rm.id)} na ${esc(nomeL)}?`, "Os pedidos desta remessa passam para \"na loja\". Confirme só depois de entregar.", "Sim, entreguei", () => acao(async () => {
      await api.entregarRemessa(rm.id);
      [S.retiradas, S.romaneios] = await Promise.all([api.retiradasLogistica(), api.romaneios()]);
    }, `Entrega registrada na ${nomeL}`));
  });
  $$("[data-verrem]").forEach(b => b.onclick = () => verRemessaLog(+b.dataset.verrem));
}
