(() => {
  const CAT = window.CATALOG || [];
  const BY = Object.fromEntries(CAT.map(p => [p.slug, p]));
  const REL = document.body.dataset.rel || "";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eur = v => { const [i, d] = (Math.round(v * 100) / 100).toFixed(2).split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + d + " €"; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const url = p => `${REL}prodotto/${p.slug}/`;

  /* ---------- cart store ---------- */
  const KEY = "ih-cart", CKEY = "ih-coupon";
  const COUPONS = { INNOHIT10: 0.10, BENVENUTO10: 0.10 };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let cart = load();
  const save = () => { localStorage.setItem(KEY, JSON.stringify(cart)); renderAll(); };
  const add = (slug, q = 1) => { cart[slug] = Math.min(9, (cart[slug] || 0) + q); save(); bump(); };
  const setQ = (slug, q) => { if (q <= 0) delete cart[slug]; else cart[slug] = Math.min(9, q); save(); };
  const lines = () => Object.entries(cart).filter(([s]) => BY[s]).map(([s, q]) => ({ p: BY[s], q }));
  const count = () => lines().reduce((a, l) => a + l.q, 0);
  function totals() {
    const sub = lines().reduce((a, l) => a + l.p.price * l.q, 0);
    const code = localStorage.getItem(CKEY);
    const disc = code && COUPONS[code] ? Math.round(sub * COUPONS[code] * 100) / 100 : 0;
    const hasTv = lines().some(l => l.p.cat === "tv");
    const ship = sub === 0 || hasTv || sub >= 29 ? 0 : 4.9;
    return { sub, disc, ship, total: sub - disc + ship, code, hasTv };
  }

  function bump() {
    $$("[data-cart-count]").forEach(el => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
  }

  function lineHTML(l) {
    return `<div class="line">
      <a href="${url(l.p)}"><img src="${REL}${l.p.img}" alt=""></a>
      <div><a href="${url(l.p)}">${esc(l.p.name)}</a>
        <div class="line-ctl"><button type="button" data-line="${l.p.slug}" data-d="-1" aria-label="Diminuisci">−</button><span>${l.q}</span><button type="button" data-line="${l.p.slug}" data-d="1" aria-label="Aumenta">+</button><button type="button" class="rm" data-rm="${l.p.slug}">Rimuovi</button></div></div>
      <p class="price">${eur(l.p.price * l.q)}</p></div>`;
  }
  function shipMeter(t) {
    if (t.hasTv || t.sub === 0) return `<p class="ship-meter">Spedizione gratuita con consegna al piano.</p>`;
    if (t.sub >= 29) return `<p class="ship-meter">Hai la spedizione gratuita.</p>`;
    const pct = Math.round(t.sub / 29 * 100);
    return `<p class="ship-meter">Aggiungi ${eur(29 - t.sub)} per la spedizione gratuita.<i><b style="width:${pct}%"></b></i></p>`;
  }
  function sumRows(t) {
    return `<div class="row"><span>Subtotale</span><span>${eur(t.sub)}</span></div>
      ${t.disc ? `<div class="row"><span>Sconto ${esc(t.code)}</span><span>−${eur(t.disc)}</span></div>` : ""}
      <div class="row"><span>Spedizione</span><span>${t.ship ? eur(t.ship) : "Gratis"}</span></div>
      <div class="row total"><span>Totale</span><span>${eur(t.total)}</span></div>`;
  }

  function renderDrawer() {
    const body = $("[data-cart-lines]"), foot = $("[data-cart-foot]");
    if (!body) return;
    const ls = lines(), t = totals();
    if (!ls.length) {
      body.innerHTML = `<div class="cart-empty"><p>Il carrello è vuoto. Parti dai TV più scelti.</p><a class="btn btn-ink" href="${REL}tv/">Vedi i TV</a></div>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = ls.map(lineHTML).join("");
    foot.innerHTML = shipMeter(t) + sumRows(t) + `<a class="btn btn-ink" href="${REL}carrello/">Vai al carrello</a>`;
  }

  function renderAll() {
    $$("[data-cart-count]").forEach(el => el.textContent = count());
    renderDrawer();
    renderCartPage();
  }

  /* ---------- drawer ---------- */
  const drawer = $(".drawer"), scrim = $(".drawer-scrim");
  let lastFocus = null;
  function openCart() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    scrim.hidden = false; drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false");
    setTimeout(() => drawer.focus(), 50);
  }
  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); scrim.hidden = true;
    lastFocus && lastFocus.focus();
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closePop(); } });

  let toastT;
  function toast(msg) {
    const t = $(".toast"); if (!t) return;
    t.innerHTML = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }

  document.addEventListener("click", e => {
    const a = e.target.closest("[data-add]");
    if (a) {
      const slug = a.dataset.add;
      let q = 1;
      if (a.hasAttribute("data-with-qty")) q = parseInt($("[data-qty-input]")?.value, 10) || 1;
      add(slug, q);
      if (a.classList.contains("btn-add")) {
        a.classList.add("done"); a.textContent = "Aggiunto";
        setTimeout(() => { a.classList.remove("done"); a.textContent = "Aggiungi"; }, 1600);
        toast(`${esc(BY[slug].name)} aggiunto al carrello`);
      } else openCart();
      return;
    }
    if (e.target.closest("[data-open-cart]")) { openCart(); return; }
    if (e.target.closest("[data-close-cart]")) { closeCart(); return; }
    const ln = e.target.closest("[data-line]");
    if (ln) { setQ(ln.dataset.line, (cart[ln.dataset.line] || 0) + +ln.dataset.d); return; }
    const rm = e.target.closest("[data-rm]");
    if (rm) { setQ(rm.dataset.rm, 0); return; }
  });

  /* ---------- search (natural language) ---------- */
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function parse(q) {
    const n = norm(q);
    const f = { inch: [], max: null, min: null, os: null, res: null, cat: null, sub: null, words: [], intent: [] };
    const money = n.match(/(sotto|meno di|entro|max|massimo|fino a|under)\s*(?:i|a)?\s*(\d{2,4})/);
    if (money) f.max = +money[2];
    const euro = n.match(/(\d{2,4})\s*(€|euro)/);
    if (!f.max && euro) f.max = +euro[1];
    (n.match(/\b(32|43|50|55|65)\s*(″|"|pollici|in|\b)/g) || []).forEach(m => f.inch.push(parseInt(m, 10)));
    if (/oled/.test(n)) f.os = "OLED";
    if (/webos|lg/.test(n)) f.os = "webOS";
    if (/tizen|samsung|bixby/.test(n)) f.os = "Tizen";
    if (/4k|uhd/.test(n)) f.res = "4K UHD";
    else if (/full ?hd|fhd|1080/.test(n)) f.res = "Full HD";
    if (/\btv\b|televisor|televisione|schermo/.test(n)) f.cat = "tv";
    if (/soundbar|barra audio|casse|altoparlant/.test(n)) f.sub = "Soundbar";
    if (/auricolar|cuffi|earbud|wireless/.test(n) && !/tv/.test(n)) f.sub = "Auricolari";
    if (/hdmi/.test(n)) f.sub = "Cavi HDMI";
    if (/antenna|coassial|satellit|decoder/.test(n)) f.sub = "Cavi antenna";
    if (/ottico|toslink|aux|jack/.test(n)) f.sub = "Cavi audio";
    if (/ps5|playstation|xbox|console|gaming|giocare|8k/.test(n)) f.intent.push("gaming");
    if (/camera|letto|cucina|piccol|studio/.test(n)) f.intent.push("small");
    if (/film|cinema|serie|netflix|migliore|top|premium/.test(n)) f.intent.push("cinema");
    const dm = n.match(/(\d(?:[.,]\d)?)\s*(m|metri)\b/);
    if (dm) f.dist = parseFloat(dm[1].replace(",", "."));
    f.words = n.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !["per","con","che","una","uno","del","della","sotto","euro","meno","quale","cosa","miglior","migliore","pollici","vorrei","cerco"].includes(w));
    return f;
  }
  function search(q) {
    const f = parse(q);
    let list = CAT.slice();
    if (f.cat) list = list.filter(p => p.cat === f.cat);
    if (f.sub) list = list.filter(p => p.sub === f.sub);
    if (f.os) list = list.filter(p => p.os === f.os);
    if (f.res) list = list.filter(p => p.res === f.res || p.cat !== "tv");
    if (f.inch.length) list = list.filter(p => f.inch.includes(p.inch));
    if (f.max) list = list.filter(p => p.price <= f.max);
    const anyFilter = f.cat || f.sub || f.os || f.res || f.inch.length || f.max || f.intent.length;
    const score = p => {
      const hay = norm(`${p.name} ${p.sub} ${p.summary} ${p.code || ""}`);
      let s = f.words.reduce((a, w) => a + (hay.includes(w) ? 2 : 0), 0);
      if (f.intent.includes("gaming") && /8k|oled|hdmi 2\.1/i.test(p.summary)) s += 6;
      if (f.intent.includes("small") && p.inch && p.inch <= 43) s += 5;
      if (f.intent.includes("cinema") && p.os === "OLED") s += 6;
      if (f.intent.includes("cinema") && p.inch >= 55) s += 3;
      if (p.cat === "tv") s += 1;
      return s;
    };
    list = list.map(p => [p, score(p)]);
    if (!anyFilter) list = list.filter(([, s]) => s > 1);
    return { f, items: list.sort((a, b) => b[1] - a[1] || a[0].price - b[0].price).map(x => x[0]) };
  }

  const form = $("[data-search]"), input = form && $("input", form), pop = form && $(".search-pop", form);
  let sel = -1;
  function closePop() { if (pop) { pop.hidden = true; sel = -1; } }
  function renderPop() {
    const q = input.value.trim();
    if (q.length < 2) { closePop(); return; }
    const { items } = search(q);
    pop.hidden = false;
    pop.innerHTML = items.length
      ? `<p class="sp-hint">${items.length} risultat${items.length === 1 ? "o" : "i"}</p>` +
        items.slice(0, 6).map(p => `<a class="sp-item" href="${url(p)}"><img src="${REL}${p.img}" alt=""><span>${esc(p.name)}</span><b>${eur(p.price)}</b></a>`).join("") +
        `<a class="sp-all" href="${REL}cerca/?q=${encodeURIComponent(q)}">Vedi tutti i risultati</a>`
      : `<p class="sp-hint">Nessun prodotto per “${esc(q)}”. Prova con “TV 55”, “HDMI” o “soundbar”.</p>`;
  }
  if (form) {
    input.addEventListener("input", renderPop);
    input.addEventListener("focus", renderPop);
    input.addEventListener("keydown", e => {
      const its = $$(".sp-item", pop);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); if (!its.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + its.length) % its.length;
        its.forEach((el, i) => el.setAttribute("aria-selected", i === sel));
      } else if (e.key === "Enter" && sel >= 0 && its[sel]) { e.preventDefault(); location.href = its[sel].href; }
    });
    document.addEventListener("click", e => { if (!form.contains(e.target)) closePop(); });
  }

  /* search page */
  const sList = $("[data-search-list]");
  if (sList) {
    const q = new URLSearchParams(location.search).get("q") || "";
    if (input) input.value = q;
    const { items } = search(q);
    $("[data-search-title]").textContent = q ? `Risultati per “${q}”` : "Cerca nel catalogo";
    $("[data-search-lead]").textContent = items.length ? `${items.length} prodotti trovati.` : "Nessun prodotto trovato. Prova con “TV 55 pollici”, “cavo HDMI” o “soundbar”.";
    sList.innerHTML = items.map(cardHTML).join("");
  }
  function cardHTML(p) {
    return `<article class="card"><a class="card-link" href="${url(p)}"><div class="card-media"><img src="${REL}${p.img}" alt="${esc(p.name)}" loading="lazy"></div><h3>${esc(p.name)}</h3></a>
      <p class="card-sub">${esc(p.bullets[0])}</p>${p.code || p.energy ? `<p class="card-meta">${p.code ? "Mod. " + esc(p.code) : ""}${p.energy ? `<span class="energy" data-c="${p.energy}"><b>${p.energy}</b><small>A<br>G</small></span>` : ""}</p>` : ""}<div class="card-buy"><p class="price">${eur(p.price)}${p.was ? ` <s>${eur(p.was)}</s>` : ""}</p>
      <button type="button" class="btn-add" data-add="${p.slug}">Aggiungi</button></div></article>`;
  }

  /* ---------- hero size picker ---------- */
  const picker = $("[data-picker]");
  if (picker) {
    let size = 55, os = "webOS";
    const img = $("[data-stage-img]");
    const dist = (inch, k) => (inch * 2.54 * k / 100).toFixed(1).replace(".", ",");
    function update() {
      let p = CAT.find(x => x.cat === "tv" && x.os === os && x.inch === size);
      const note = !p;
      if (!p) p = CAT.find(x => x.cat === "tv" && x.inch === size && x.os !== "OLED") || CAT.find(x => x.cat === "tv" && x.inch === size);
      if (note) { os = p.os; setChecked("[data-os]", x => x.dataset.os === os); }
      img.classList.add("swap");
      setTimeout(() => { img.src = REL + p.hero; img.alt = p.name; img.classList.remove("swap"); }, reduce ? 0 : 160);
      img.style.setProperty("--w", (40 + (size - 32) / 33 * 52) + "%");
      $("[data-stage-name]").textContent = p.name;
      $("[data-stage-price]").textContent = eur(p.price);
      $("[data-stage-was]").textContent = p.was ? eur(p.was) : "";
      $("[data-stage-rate]").textContent = `o 3 rate da ${eur(Math.round(p.price / 3 * 100) / 100)} senza interessi`;
      $("[data-stage-dist]").textContent = `Distanza ideale dal divano: ${dist(size, p.res === "4K UHD" ? 1.2 : 2)} m`;
      $("[data-stage-link]").href = url(p);
      $("[data-stage-add]").dataset.add = p.slug;
    }
    function setChecked(sel, fn) { $$(sel, picker).forEach(b => b.setAttribute("aria-checked", fn(b))); }
    picker.addEventListener("click", e => {
      const s = e.target.closest("[data-size]"), o = e.target.closest("[data-os]");
      if (s) { size = +s.dataset.size; setChecked("[data-size]", b => b === s); update(); }
      if (o) { os = o.dataset.os; setChecked("[data-os]", b => b === o); update(); }
    });
    picker.addEventListener("keydown", e => {
      const b = e.target.closest("[role=radio]"); if (!b || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const sib = $$("[role=radio]", b.parentElement), i = sib.indexOf(b);
      const nb = sib[(i + (e.key === "ArrowRight" ? 1 : -1) + sib.length) % sib.length];
      nb.focus(); nb.click();
    });
    update();
  }

  /* ---------- ask the shop ---------- */
  const askForm = $("[data-ask]");
  if (askForm) {
    const out = $("[data-ask-out]"), q = $("input", askForm);
    function answer(text) {
      const { f, items } = search(text);
      let msg, pick = items.slice(0, 3);
      if (f.dist) {
        const ideal4k = f.dist * 100 / 1.2 / 2.54;
        const best = [32, 43, 50, 55, 65].reduce((a, b) => Math.abs(b - ideal4k) < Math.abs(a - ideal4k) ? b : a);
        pick = CAT.filter(p => p.cat === "tv" && p.inch === best).sort((a, b) => a.price - b.price).slice(0, 3);
        msg = `A ${String(f.dist).replace(".", ",")} metri il formato ideale in 4K è il ${best} pollici: riempie il campo visivo senza farti vedere i pixel. Ecco i ${best}″ disponibili, dal più conveniente.`;
      } else if (f.intent.includes("gaming") && (f.sub === "Cavi HDMI" || /cavo/.test(norm(text)))) {
        pick = CAT.filter(p => /8k/i.test(p.summary) && p.sub === "Cavi HDMI");
        msg = "Per PS5 e Xbox Series X serve un cavo che regga 4K a 120 Hz: scegli un HDMI 8K. L'IH-HD2110 da 1 m va bene se la console è sotto il TV, l'IH-HD2130 da 3 m se è più lontana.";
      } else if (f.intent.includes("gaming") || f.intent.includes("cinema")) {
        pick = [BY["tv-65-oled-floating"], BY["tv-65-tizen-4k-uhd"], BY["cavo-hdmi-8k-3m"]].filter(Boolean);
        msg = "Per film e giochi il riferimento è il Floating OLED 65″: neri assoluti, Dolby Vision e Atmos, 120 Hz e HDMI 2.1. Se vuoi restare sotto i 600 €, il 65″ Tizen 4K con HDR10 è l'alternativa. Aggiungi un cavo HDMI 8K per la console.";
      } else if (f.intent.includes("small")) {
        pick = CAT.filter(p => p.cat === "tv" && p.inch <= 43 && (!f.max || p.price <= f.max)).sort((a, b) => a.price - b.price);
        msg = `In una camera da letto di solito guardi da 1,5–2 metri: un 32″ o un 43″ è la misura giusta. ${f.max ? `Sotto i ${f.max} € trovi ${pick.length} modelli. ` : ""}Il 32″ webOS ha anche il controllo vocale ThinQ AI.`;
      } else if (items.length) {
        msg = `Ho trovato ${items.length} prodott${items.length === 1 ? "o" : "i"} che corrispondono. Ti mostro i più pertinenti.`;
      } else {
        msg = "Non ho trovato una corrispondenza precisa. Prova a dirmi la stanza, la distanza dal divano o il budget, per esempio “TV per il soggiorno sotto 400 €”.";
      }
      return { msg, pick: pick.slice(0, 3) };
    }
    function run(text) {
      if (!text.trim()) return;
      const { msg, pick } = answer(text);
      out.innerHTML = `<p class="ask-q">Hai chiesto: ${esc(text)}</p><p class="ask-a"></p><div class="ask-items"></div><p class="ask-src"></p>`;
      const a = $(".ask-a", out), its = $(".ask-items", out), src = $(".ask-src", out);
      const finish = () => {
        a.classList.remove("typing"); a.textContent = msg;
        its.innerHTML = pick.map(p => `<a class="ask-item" href="${url(p)}"><img src="${REL}${p.img}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.bullets.slice(0, 2).join(", "))}</small></span><span class="price">${eur(p.price)}</span></a>`).join("");
        src.textContent = pick.length ? "Fonte: schede tecniche e listino Inno-Hit." : "";
      };
      if (reduce) return finish();
      a.classList.add("typing");
      let i = 0; const words = msg.split(" ");
      const tick = () => { i += 2; a.textContent = words.slice(0, i).join(" "); if (i < words.length) setTimeout(tick, 28); else finish(); };
      tick();
    }
    askForm.addEventListener("submit", e => { e.preventDefault(); run(q.value); });
    $$("[data-ask-chip]").forEach(b => b.addEventListener("click", () => { q.value = b.textContent; run(b.textContent); }));
  }

  /* ---------- category filters ---------- */
  const filt = $("[data-filters]");
  if (filt) {
    const list = $("[data-list]"), cards = $$(".card", list), order = cards.slice();
    const params = new URLSearchParams(location.search);
    params.forEach((v, k) => { const cb = $(`input[name="${k}"][value="${v}"]`, filt); if (cb) cb.checked = true; });
    function apply() {
      const want = {};
      $$("input:checked", filt).forEach(i => (want[i.name] ||= []).push(i.value));
      let n = 0;
      cards.forEach(c => {
        const p = BY[c.dataset.slug];
        const ok = Object.entries(want).every(([k, vs]) => vs.includes(String(p[k])));
        c.hidden = !ok; if (ok) n++;
      });
      $("[data-result-count]").textContent = `${n} prodott${n === 1 ? "o" : "i"}`;
      $("[data-empty]").hidden = n > 0;
    }
    filt.addEventListener("change", apply);
    $$("[data-reset-filters]").forEach(b => b.addEventListener("click", () => { $$("input", filt).forEach(i => i.checked = false); apply(); }));
    $("[data-sort]").addEventListener("change", e => {
      const v = e.target.value;
      const s = v === "rel" ? order : cards.slice().sort((a, b) => (BY[a.dataset.slug].price - BY[b.dataset.slug].price) * (v === "asc" ? 1 : -1));
      s.forEach(c => list.appendChild(c));
    });
    apply();
  }

  /* ---------- product page ---------- */
  const gal = $("[data-gallery]");
  if (gal) {
    const main = $("[data-main]", gal);
    gal.addEventListener("click", e => {
      const b = e.target.closest("[data-thumb]"); if (!b) return;
      main.src = b.dataset.thumb;
      $$("[data-thumb]", gal).forEach(x => x.setAttribute("aria-current", x === b));
    });
  }
  const qty = $("[data-qty]");
  if (qty) {
    const inp = $("[data-qty-input]", qty);
    qty.addEventListener("click", e => {
      const b = e.target.closest("[data-q]"); if (!b) return;
      inp.value = Math.max(1, Math.min(9, (parseInt(inp.value, 10) || 1) + +b.dataset.q));
    });
  }

  /* ---------- cart page + simulated checkout ---------- */
  function renderCartPage() {
    const page = $("[data-cart-page]"), sum = $("[data-cart-summary]");
    if (!page || page.dataset.done) return;
    const ls = lines(), t = totals();
    if (!ls.length) {
      page.innerHTML = `<div class="cart-empty"><p>Il carrello è vuoto.</p><a class="btn btn-ink" href="${REL}tv/">Scopri i TV</a></div>`;
      sum.hidden = true; return;
    }
    sum.hidden = false;
    const keep = page.querySelector(".co-form");
    const formState = keep ? new FormData(keep) : null;
    page.innerHTML = ls.map(lineHTML).join("") + `
      <form class="co-form" data-checkout>
        <h2>Spedizione</h2>
        <div class="co-fields">
          <label>Nome<input name="nome" required autocomplete="given-name"></label>
          <label>Cognome<input name="cognome" required autocomplete="family-name"></label>
          <label class="full">Indirizzo<input name="indirizzo" required autocomplete="street-address"></label>
          <label>CAP<input name="cap" required inputmode="numeric" autocomplete="postal-code"></label>
          <label>Città<input name="citta" required autocomplete="address-level2"></label>
          <label class="full">Email<input name="email" type="email" required autocomplete="email"></label>
        </div>
        <h2>Pagamento</h2>
        <div class="pay">
          <label><input type="radio" name="pay" value="carta" checked> Carta</label>
          <label><input type="radio" name="pay" value="paypal"> PayPal</label>
          <label><input type="radio" name="pay" value="klarna"> Klarna in 3 rate</label>
        </div>
        <button class="btn btn-ink" type="submit">Conferma ordine (simulato)</button>
      </form>`;
    if (formState) for (const [k, v] of formState) { const el = page.querySelector(`[name="${k}"]`); if (el && el.type !== "radio") el.value = v; }
    sum.innerHTML = `<h2>Riepilogo</h2>${shipMeter(t)}${sumRows(t)}
      <form class="coupon" data-coupon><label class="sr" for="cp">Codice sconto</label><input id="cp" placeholder="Codice sconto" value="${esc(t.code || "")}"><button class="btn btn-ghost" type="submit">Applica</button></form>
      <p class="coupon-msg">${t.disc ? `Codice ${esc(t.code)} applicato.` : "Prova il codice INNOHIT10."}</p>`;
  }
  document.addEventListener("submit", e => {
    if (e.target.matches("[data-coupon]")) {
      e.preventDefault();
      const v = $("input", e.target).value.trim().toUpperCase();
      if (COUPONS[v]) { localStorage.setItem(CKEY, v); renderAll(); toast(`Codice ${v} applicato: 10% di sconto`); }
      else { toast("Codice non valido. Controlla e riprova."); }
    }
    if (e.target.matches("[data-checkout]")) {
      e.preventDefault();
      const t = totals(), page = $("[data-cart-page]");
      const n = "IH-" + Math.floor(100000 + Math.random() * 899999);
      const name = new FormData(e.target).get("nome");
      page.dataset.done = "1";
      page.innerHTML = `<div class="done-box"><h2>Grazie ${esc(name)}, ordine ricevuto.</h2>
        <p>Numero ordine <b>${n}</b>, totale ${eur(t.total)}. Questa è una simulazione: nessun pagamento è stato effettuato.</p>
        <p>Nel modello reale l'ordine passa in automatico al magazzino Inno-Hit, e tracking e fattura arrivano via email.</p>
        <a class="btn btn-ink" href="${REL}index.html">Torna allo shop</a></div>`;
      $("[data-cart-summary]").hidden = true;
      cart = {}; localStorage.removeItem(KEY); localStorage.removeItem(CKEY);
      $$("[data-cart-count]").forEach(el => el.textContent = 0); renderDrawer();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }
  });

  window.addEventListener("storage", () => { cart = load(); renderAll(); });
  renderAll();
})();
