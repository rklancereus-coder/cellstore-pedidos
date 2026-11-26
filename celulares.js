/* ---------- Celulares: catálogo de aparelhos DENTRO do Portal (mesmo padrão do catálogo de estampas) ----------
   Os aparelhos vêm da tabela "aparelhos" (Administração → Aparelhos). Cada aparelho tem link próprio:
   .../#celulares/<slug> abre direto a ficha (o vendedor manda pelo WhatsApp). */
const CEL = {
  whatsapp: "5551996517306", // atendimento online (Loja ON), o mesmo do SOS
  categorias: [["todos", "Todos"], ["smartphone", "Smartphones"], ["basico", "Básicos"]],
};
let celLista = null, celCarregando = null;
const celFiltro = { cat: "todos", marca: "Todos", busca: "" };
const slugCel = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fotoCel = src => !src ? "" : /^(https?:)?\/\//.test(src) || src.startsWith("data:") ? src : "aparelhos/" + src.replace(/^\.?\//, "");
const precoCel = p => p.preco == null ? "Sob consulta" : "R$ " + Number(p.preco).toLocaleString("pt-BR");
const zapCel = msg => `https://wa.me/${CEL.whatsapp}?text=${encodeURIComponent(msg)}`;
const linkCelular = p => URL_PORTAL + "#celulares/" + p.slug;

async function garantirCelulares() {
  if (celLista) return;
  if (!celCarregando) celCarregando = api.aparelhosPublicos().then(L => {
    celLista = (L || []).map(p => ({ ...p, slug: slugCel(p.nome), fotos: p.fotos || [], ficha: p.ficha || [] }));
  }).finally(() => { celCarregando = null; });
  return celCarregando;
}

// abre a janela; slug = abre direto a ficha daquele aparelho (link do vendedor)
async function abrirCelulares(slug) {
  if (!celLista) {
    toast("Abrindo os celulares…", 1500);
    try { await garantirCelulares(); } catch (e) { registrarErro("catálogo de celulares", e); return erroTela(new Error("Não consegui abrir os celulares. Confira a internet e tente de novo.")); }
  }
  modal(`<div class="cat-topo"><h2>Celulares</h2><button class="cat-x" id="celfechar" aria-label="Fechar">×</button></div>
    <div class="busca">${ICON.lupa}<input id="celq" type="search" placeholder="Busque o modelo (ex.: iPhone 17, Redmi, A07)" aria-label="Buscar celulares" value="${esc(celFiltro.busca)}" autocomplete="off"></div>
    <div class="cel-filtros" id="celfiltros"></div>
    <div class="cat-corpo" id="celcorpo"></div>`, () => {
    $("celfechar").onclick = fecharModal;
    const q = $("celq"); q.oninput = () => { celFiltro.busca = q.value; desenharListaCel(); }; // só a lista muda: o teclado não pisca
    desenharFiltrosCel(); desenharListaCel();
  }, "box-cat box-cel");
  if (slug) { const p = celLista.find(x => x.slug === slug); if (p) fichaCelular(p); else toast("Esse celular não está mais no catálogo. Veja os outros!", 4000); }
}

function desenharFiltrosCel() {
  const marcas = ["Todos", ...new Set(celLista.map(p => p.marca).filter(Boolean))];
  $("celfiltros").innerHTML = `<div class="pills">${CEL.categorias.map(([k, n]) => `<button type="button" class="${celFiltro.cat === k ? "on" : ""}" data-celcat="${k}">${n}</button>`).join("")}</div>
    <div class="cel-marcas">${marcas.map(m => `<button type="button" class="${celFiltro.marca === m ? "on" : ""}" data-celmarca="${esc(m)}">${esc(m)}</button>`).join("")}</div>`;
  $$("[data-celcat]").forEach(b => b.onclick = () => { celFiltro.cat = b.dataset.celcat; desenharFiltrosCel(); desenharListaCel(); });
  $$("[data-celmarca]").forEach(b => b.onclick = () => { celFiltro.marca = b.dataset.celmarca; desenharFiltrosCel(); desenharListaCel(); });
}

function cartaoCel(p) {
  const selo = p.ultimas ? `<span class="cel-selo ult">Últimas unidades</span>` : p.categoria === "basico" ? `<span class="cel-selo">Básico</span>` : p.tag === "5g" ? `<span class="cel-selo">5G</span>` : p.tag === "novo" ? `<span class="cel-selo">Destaque</span>` : "";
  const foto = fotoCel(p.img);
  return `<button type="button" class="cel-card" data-cel="${esc(p.slug)}">${selo}
    <span class="cel-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>
    <small>${esc(p.marca)}</small><b>${esc(p.nome)}</b><span class="cel-preco${p.preco == null ? " consulta" : ""}">${precoCel(p)}</span></button>`;
}

function desenharListaCel() {
  const q = semAcento(celFiltro.busca).trim();
  const L = celLista.filter(p => (celFiltro.cat === "todos" || p.categoria === celFiltro.cat) && (celFiltro.marca === "Todos" || p.marca === celFiltro.marca)
    && (!q || semAcento(p.nome + " " + p.marca + " " + p.ficha.map(f => f[1]).join(" ")).includes(q)));
  const filtrando = q || celFiltro.cat !== "todos" || celFiltro.marca !== "Todos";
  const top = filtrando ? [] : celLista.filter(p => p.popular);
  $("celcorpo").innerHTML = (top.length ? `<div class="cat-top"><h3>🔥 Mais procurados</h3><div class="cat-faixa cel-faixa">${top.map(cartaoCel).join("")}</div></div>` : "")
    + (L.length ? `<p class="cat-sub">${L.length === celLista.length ? `${L.length} celulares · toque para ver a ficha` : `${L.length} de ${celLista.length} celulares`}</p><div class="cel-grade">${L.map(cartaoCel).join("")}</div>`
      : `<p class="cat-vazio">Nenhum celular encontrado${q ? ` para “${esc(celFiltro.busca.trim())}”` : ""}. Tente outro nome ou limpe os filtros.</p>`);
  $("celcorpo").scrollTop = 0;
  $$("#celcorpo [data-cel]").forEach(b => b.onclick = () => fichaCelular(celLista.find(p => p.slug === b.dataset.cel)));
}

// ficha do aparelho: nível dentro da janela ("voltar" do celular volta para a lista)
function fichaCelular(p) {
  if (!p) return;
  subNivel(() => abrirCelulares());
  const fotos = [p.img, ...p.fotos].map(fotoCel).filter(Boolean);
  const selos = [p.tag === "5g" && "5G", p.tag === "novo" && "Destaque", p.ultimas && "Últimas unidades", p.categoria === "basico" && "Celular básico"].filter(Boolean);
  modal(`<div class="cat-topo"><button type="button" class="cat-voltar" id="cfvoltar">‹ Celulares</button><h2>${esc(p.nome)}</h2><button class="cat-x" id="cffechar" aria-label="Fechar">×</button></div>
    <div class="cf-rolagem">
      <div class="cel-palco">${fotos.length ? `<img id="cffoto" src="${esc(fotos[0])}" alt="${esc(p.nome)}">` : `<span class="cel-semfoto">📱</span>`}</div>
      ${fotos.length > 1 ? `<div class="cf-miniaturas">${fotos.map((f, i) => `<button type="button" class="${i ? "" : "on"}" data-cffoto="${esc(f)}" aria-label="Foto ${i + 1}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      <div class="cf-cab"><small>${esc(p.marca)}</small>${selos.map(s => `<span class="cel-selo${s === "Últimas unidades" ? " ult" : ""}">${s}</span>`).join("")}</div>
      ${p.destaque ? `<p class="cf-destaque">${esc(p.destaque)}</p>` : ""}
      <div class="cf-preco${p.preco == null ? " consulta" : ""}">${precoCel(p)}</div>
      <a class="btn primary cf-zap" href="${zapCel(`Olá! Vim pelo Portal Cell Store e tenho interesse no *${p.nome}*. Pode me passar o valor e as condições?`)}" target="_blank" rel="noopener">${ICON.chat} Quero este celular</a>
      <div class="cf-pagar"><b>Formas de pagamento</b>
        <ul><li>💳 Até <b>18x no cartão</b>*</li><li>✅ Crédito, débito ou <b>Pix</b></li><li>🤝 <b>Mesmo negativado</b> (PayJoy, sem cartão)</li><li>💡 Parcele na <b>conta de luz</b>*</li></ul>
        <small>* Condições especiais para iPhones. Sujeito a análise. Consulte no atendimento.</small></div>
      <div class="cf-acoes">
        <button type="button" class="btn soft" id="cfcapa">🎨 Ver capinhas personalizadas</button>
        <a class="btn soft" href="${zapCel(`Olá! Quero dar meu celular usado como entrada no *${p.nome}*. Meu aparelho atual é: `)}" target="_blank" rel="noopener">🔄 Dar meu usado de entrada</a>
        <button type="button" class="btn soft" id="cflink">${ICON_COPIAR_LINK} Copiar link deste celular</button>
      </div>
      ${p.ficha.length ? `<h3 class="cf-tit">Ficha técnica</h3><div class="review cf-ficha">${p.ficha.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
    </div>`, () => {
    $("cffechar").onclick = fecharModal; $("cfvoltar").onclick = () => history.back();
    $$("[data-cffoto]").forEach(b => b.onclick = () => { $("cffoto").src = b.dataset.cffoto; $$("[data-cffoto]").forEach(x => x.classList.toggle("on", x === b)); });
    $("cfcapa").onclick = () => { fecharModal(); setTimeout(() => { catalogoPublico(); toast(`Escolha a estampa e peça a capinha para o ${p.nome} 😉`, 4500); }, 120); };
    $("cflink").onclick = async () => { const l = linkCelular(p); if (await copiarTexto(l)) toast("Link do celular copiado! É só colar na conversa."); else modal(`<h2>Copie o link</h2><input value="${esc(l)}" id="lcop" readonly onclick="this.select()"><button class="btn soft" onclick="fecharModal()">Fechar</button>`, () => $("lcop").select()); };
  }, "box-ver box-celf");
}
