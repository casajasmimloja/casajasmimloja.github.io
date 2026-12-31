/* seta de carrossel: anda exatamente os cards inteiros que cabem na tela (no celular, 1 por vez) */
window.passoCards = (l, dir) => { const cs = [...l.children].filter(c => c.offsetWidth); if (!cs.length) return; const x0 = l.getBoundingClientRect().left, pos = cs.map(c => c.getBoundingClientRect().left - x0 + l.scrollLeft), w = cs[0].offsetWidth; const gap = cs[1] ? pos[1] - pos[0] - w : 0; const cabe = Math.max(1, Math.floor((l.clientWidth + gap + 2) / (w + gap))); let i = pos.findIndex(p => p >= l.scrollLeft - 4); if (i < 0) i = cs.length - 1; if (l._ate > Date.now()) i = l._alvo; const alvo = Math.max(0, Math.min(cs.length - 1, i + dir * cabe)); l._alvo = alvo; l._ate = Date.now() + 650; l.scrollTo({ left: Math.min(pos[alvo] - (parseFloat(getComputedStyle(l).scrollPaddingLeft) || 0), l.scrollWidth - l.clientWidth), behavior: 'smooth' }); };
/* Casa Jasmim: sacola, favoritos, busca, filtros, página do produto e finalização. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const B = window.BASE || '', L = window.LOJA, C = window.CATALOGO, I = window.ICONES;
  /* numero da quantidade que desliza para cima ou para baixo (inspirado no Adaptive Stepper) */
  const rola = (el, v, d) => { if (!el) return; el.innerHTML = `<span class="qtd__v"${d ? ` data-d="${d > 0 ? 1 : -1}"` : ''}>${v}</span>`; };
  const prod = id => C.find(p => p.id === id);
  const R$ = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const guarda = {
    ler(k) { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } },
    por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navegação privada */ } }
  };
  /* o pixel da Utmify carrega depois da página: o evento espera ele ficar pronto, para não se perder */
  const noPixel = (manda, n = 0) => { const q = window.fbq; if (q && (!L.utmifyPixel || (q.getState && q.getState().pixels.length))) manda(); else if (L.utmifyPixel && n < 40) setTimeout(noPixel, 500, manda, n + 1); };
  const evento = (ga, fb, d) => { if (window.gtag) gtag('event', ga, d); noPixel(() => { const it = d.items || []; fbq('track', fb, { value: d.value, currency: 'BRL', content_ids: it.map(i => i.item_id), content_type: 'product', content_name: it.length === 1 ? it[0].item_name : undefined, contents: it.map(i => ({ id: i.item_id, quantity: i.quantity || 1, item_price: i.price })), num_items: it.reduce((t, i) => t + (i.quantity || 1), 0) }); }); };

  /* quem volta a comprar também é medido */
  document.addEventListener('click', e => { if (!e.target.closest('[data-continua]')) return; if (window.gtag) gtag('event', 'continue_shopping'); if (window.fbq) fbq('trackCustom', 'ContinuarComprando'); }, true);

  /* ---------- sacola ---------- */
  let sac = guarda.ler('cj-sacola').filter(i => prod(i.id)), fav = guarda.ler('cj-favoritos').filter(prod);
  const total = () => sac.reduce((t, i) => t + prod(i.id).preco * i.q, 0);
  const itens = () => sac.map(i => ({ item_id: i.id, item_name: prod(i.id).nome, price: prod(i.id).preco, quantity: i.q }));

  /* a sacola tem partes fixas, para o foco e a rolagem não se perderem a cada toque */
  let desfeito = null;
  const cheio = () => sac.reduce((t, i) => t + (prod(i.id).de || prod(i.id).preco) * i.q, 0);
  const frases = () => ({ n: sac.reduce((t, i) => t + i.q, 0), falta: L.frete ? Math.max(0, L.frete - total()) : 0 });
  const falar = x => $$('.sac__voz').forEach(v => { v.textContent = ''; setTimeout(() => v.textContent = x, 60); });
  const resumoFalado = () => { const { falta } = frases(); return `Total ${R$(total())}.${L.frete && sac.length ? (falta ? ` Faltam ${R$(falta)} para o frete grátis.` : ' Frete grátis liberado.') : ''}`; };
  function sugestoes() {
    const dentro = new Set(sac.map(i => i.id)), g = new Set(sac.flatMap(i => prod(i.id).grupos));
    return C.filter(p => p.estoque && !dentro.has(p.id)).map((p, k) => ({ p, k, v: p.grupos.filter(x => g.has(x)).length * 3 + p.destaque })).filter(x => x.v).sort((a, b) => b.v - a.v || a.k - b.k).slice(0, 6).map(x => x.p);
  }
  const foto = (p, t) => `<img src="${B}assets/img/${p.foto}-p.webp" width="${t}" height="${t}" alt="">`;
  const linha = (i, k) => {
    const p = prod(i.id), nome = esc(p.nome) + (i.op ? `, ${esc(i.op)}` : '');
    return `<li class="it"><a class="it__f" href="${B}produto/${p.id}.html" tabindex="-1" aria-hidden="true">${foto(p, 104)}</a><div class="it__t"><h3><a href="${B}produto/${p.id}.html">${esc(p.nome)}</a></h3>${i.op ? `<p class="it__op">${esc(i.op)}</p>` : ''}<p class="preco"><strong>${R$(p.preco * i.q)}</strong>${p.de ? ` <s><span class="vh">antes </span>${R$(p.de * i.q)}</s>` : ''}${i.q > 1 ? ` <small>${R$(p.preco)} cada</small>` : ''}</p><div class="it__r"><div class="qtd" role="group" aria-label="Quantidade de ${nome}"><button type="button" data-m="-1" data-k="${k}" aria-label="${i.q > 1 ? 'Diminuir' : 'Tirar da sacola'}: ${nome}">${I.minus}</button><span class="qtd__n">${i.q}</span><button type="button" data-m="1" data-k="${k}" aria-label="Aumentar: ${nome}">${I.plus}</button></div><button class="it__x" type="button" data-tira="${k}" aria-label="Tirar da sacola: ${nome}">${I.trash}</button></div></div></li>`;
  };
  const junto = p => `<li class="jt" data-id="${p.id}"><a class="jt__f" href="${B}produto/${p.id}.html" tabindex="-1" aria-hidden="true">${foto(p, 96)}</a><div class="jt__t"><h4><a href="${B}produto/${p.id}.html">${esc(p.nome)}</a></h4><p class="preco"><strong>${R$(p.preco)}</strong>${p.de ? ` <s><span class="vh">antes </span>${R$(p.de)}</s>` : ''}</p>${p.opcoes.length ? `<a class="btn btn--linha" href="${B}produto/${p.id}.html" aria-label="Escolher ${esc(p.opcoes[0].nome.toLowerCase())}: ${esc(p.nome)}">Escolher ${esc(p.opcoes[0].nome.toLowerCase())}</a>` : `<button class="btn btn--linha" type="button" data-junto="${p.id}" aria-label="Pôr na sacola: ${esc(p.nome)}">Pôr na sacola</button>`}</div><button class="fav" type="button" data-fav="${p.id}" aria-pressed="${fav.includes(p.id)}" aria-label="Salvar ${esc(p.nome)} nos favoritos">${I.heart}${I['heart-fill']}</button></li>`;
  function desenharSacola(s) {
    if (!$('.sac__m', s)) {
      s.innerHTML = `<div class="sac__g" hidden><p></p><div class="sac__b" aria-hidden="true"><i></i>${I.flor}</div></div><div class="sac__m"><div class="sac__d" hidden><p></p><button type="button" data-desfaz>Desfazer</button></div><ul class="sac__i"></ul><section class="sac__j" aria-label="Leve junto" hidden><div class="sac__h"><h3>Leve junto</h3><div><button type="button" data-jt="-1" aria-label="Sugestões anteriores">${I['caret-left']}</button><button type="button" data-jt="1" aria-label="Próximas sugestões">${I['caret-right']}</button></div></div><ul class="jt__l"></ul></section><div class="sac__v"><div class="sac__fl">${I.flor}</div><h3>Sua sacola está vazia</h3><p>Escolha um ambiente da casa e comece por ele.</p><a class="btn" href="${B}loja.html">Ver todos os produtos</a></div></div><div class="tot"></div><p class="vh sac__voz" role="status" aria-live="polite"></p>`;
      $('.jt__l', s).addEventListener('scroll', () => setasJunto(s), { passive: true });
    }
    const tem = !!sac.length, { n, falta } = frases(), fg = $('.sac__g', s), d = $('.sac__d', s);
    fg.hidden = !tem;
    if (tem && !L.frete) { $('p', fg).innerHTML = '<strong>Frete grátis</strong> para todo o Brasil'; fg.style.setProperty('--p', 1); fg.classList.add('cheia'); }
    if (!fg.hidden && L.frete) { $('p', fg).innerHTML = falta ? `Faltam <strong>${R$(falta)}</strong> para o frete grátis` : '<strong>Frete grátis liberado</strong>'; fg.style.setProperty('--p', Math.min(1, total() / L.frete)); fg.classList.toggle('cheia', !falta); }
    d.hidden = !desfeito; if (desfeito) $('p', d).textContent = `${prod(desfeito.item.id).nome} saiu da sacola.`;
    $('.sac__i', s).innerHTML = sac.map(linha).join(''); $('.sac__v', s).hidden = tem;
    const sg = tem ? sugestoes() : [], jl = $('.jt__l', s), ch = sg.map(p => p.id).join();
    $('.sac__j', s).hidden = !sg.length;
    if (jl.dataset.ch !== ch) { jl.dataset.ch = ch; jl.innerHTML = sg.map(junto).join(''); jl.scrollLeft = 0; }
    setasJunto(s);
    const t = total(), eco = cheio() - t, pc = L.parcelas, v = pc ? Math.min(pc.vezes, Math.floor(t / pc.minima)) : 0, r = $('.tot', s);
    r.hidden = !tem;
    r.innerHTML = tem ? `<h3>Resumo do pedido</h3>${eco > .004 ? `<dl><div><dt>Preço original</dt><dd>${R$(cheio())}</dd></div><div><dt>Desconto</dt><dd>${R$(-eco)}</dd></div></dl><p class="tot__e">Você economiza <strong>${R$(eco)}</strong></p>` : ''}<p class="tot__t"><span>Total <small>(${n === 1 ? '1 item' : `${n} itens`})</small></span><strong>${R$(t)}</strong></p><p class="tot__p">${v > 1 ? `Em até ${v}x de ${R$(t / v)} sem juros. ` : 'Pagamento por Pix. '}${L.freteFixo ? (L.frete && !falta ? '' : `Frete de ${R$(L.freteFixo)}.`) : 'Frete grátis.'}</p><button class="btn" type="button" data-finaliza>Finalizar compra</button><a class="tot__c" href="${B}index.html" data-continua>Continuar comprando</a><ul class="pag" aria-label="Formas de pagamento">${L.pagamentos.map(([f, x]) => `<li><img src="${B}assets/img/pagamento/${f}" width="30" height="19" alt="${esc(x)}"></li>`).join('')}</ul>` : '';
  }
  function setasJunto(s) {
    const l = $('.jt__l', s), [a, z] = $$('[data-jt]', s), sobra = l.scrollWidth - l.clientWidth;
    a.parentElement.hidden = sobra < 5; a.setAttribute('aria-disabled', l.scrollLeft < 5); z.setAttribute('aria-disabled', l.scrollLeft > sobra - 5);
  }
  const focar = (cx, sel) => { const e = $(sel, cx); if (e) e.focus(); };
  function tirar(k, cx) { desfeito = { item: sac[k], k }; sac.splice(k, 1); salvar(); focar(cx, '[data-desfaz]'); falar(`${prod(desfeito.item.id).nome} saiu da sacola. ${sac.length ? resumoFalado() : 'A sacola está vazia.'}`); }

  function desenhar() {
    const n = sac.reduce((t, i) => t + i.q, 0);
    $$('[data-cont=sac]').forEach(e => { e.textContent = n; e.hidden = !n; });
    $$('[data-cont=fav]').forEach(e => { e.textContent = fav.length; e.hidden = !fav.length; });
    $$('[data-fav]').forEach(e => e.setAttribute('aria-pressed', fav.includes(e.dataset.fav)));
    $$('[data-itens]').forEach(e => e.textContent = n ? (n === 1 ? '1 item' : `${n} itens`) : '');
    $$('[data-sacola]').forEach(desenharSacola);
    const gf = $('[data-favoritos]');
    if (gf) { $$('.card', gf).forEach(c => c.hidden = !fav.includes(c.dataset.id)); gf.hidden = !fav.length; $('[data-vazio]').hidden = !!fav.length; }
  }
  const salvar = () => { guarda.por('cj-sacola', sac); guarda.por('cj-favoritos', fav); desenhar(); };
  function por(id, op = '', q = 1) {
    const p = prod(id), i = sac.find(x => x.id === id && x.op === op);
    if (!p || !p.estoque) return;
    desfeito = null;
    if (i) i.q = Math.min(99, i.q + q); else sac.unshift({ id, op, q });
    salvar();
    const k = sac.findIndex(x => x.id === id && x.op === op);
    $$('[data-sacola]').forEach(s => { $$('.it', s)[k].classList.add('novo'); });
    evento('add_to_cart', 'AddToCart', { currency: 'BRL', value: p.preco * q, items: [{ item_id: id, item_name: p.nome, price: p.preco, quantity: q }] });
  }

  /* ---------- finalizar: a ponte cria um pagamento com a sacola inteira; sem ela, link por produto ou WhatsApp ---------- */
  function avisar(t, x) { const d = $('#aviso'); $$('dialog[open]').forEach(o => o.close()); $('h2', d).textContent = t; $('p', d).textContent = x; d.showModal(); }
  function comUtm(u) { const a = new URL(u); new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_|clid$|braid$|^(src|sck)$/.test(k)) a.searchParams.set(k, v); }); try { Object.entries(JSON.parse(sessionStorage.getItem('site-utm-v1') || '{}')).forEach(([k, v]) => { if (!a.searchParams.has(k)) a.searchParams.set(k, v); }); } catch { /* sem dados */ } return a.href; }
  /* checkout no cadastro: "https://..." ou, com opções, {"127 V":"https://...","220 V":"https://..."} */
  const linkDe = (p, op) => typeof p.checkout === 'string' ? p.checkout : (p.checkout || {})[op] || '';
  const varianteDe = i => { const z = prod(i.id).zedy; return Number.isSafeInteger(z) ? z : (z || {})[i.op] || 0; };
  let indo = false;
  const esperar = (bt, v) => { indo = v; if (!bt) return; if (v) { bt.dataset.txt = bt.textContent; bt.textContent = 'Abrindo o pagamento'; } else if (bt.dataset.txt) { bt.textContent = bt.dataset.txt; delete bt.dataset.txt; } bt.classList.toggle('espera', v); bt.setAttribute('aria-disabled', v); };
  async function pelaPonte(lista, bt) {
    esperar(bt, true); falar('Abrindo o pagamento.');
    try {
      const r = await fetch(L.ponte, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000), body: JSON.stringify({ items: lista.map(i => ({ variantId: varianteDe(i), quantity: i.q })) }) });
      const { url } = await r.json(); if (!r.ok || !/^https:\/\//.test(url)) throw 0;
      location.href = comUtm(url); addEventListener('pageshow', () => esperar(bt, false), { once: true });
    } catch { esperar(bt, false); avisar('O pagamento não abriu', 'Sua sacola continua guardada. Confira a internet e tente de novo em instantes.'); }
  }
  function finalizar(lista, bt) {
    if (indo || !lista.length) return;
    evento('begin_checkout', 'InitiateCheckout', { currency: 'BRL', value: lista.reduce((t, i) => t + prod(i.id).preco * i.q, 0), items: lista.map(i => ({ item_id: i.id, item_name: prod(i.id).nome, price: prod(i.id).preco, quantity: i.q })) });
    if (L.ponte && lista.every(varianteDe)) { pelaPonte(lista, bt); return; }
    const u = lista.length === 1 && lista[0].q === 1 && linkDe(prod(lista[0].id), lista[0].op);
    if (u) { location.href = comUtm(u); return; }
    if (L.whatsapp) {
      const t = 'Olá! Quero finalizar este pedido na Casa Jasmim:\n' + lista.map(i => `${i.q}x ${prod(i.id).nome}${i.op ? ` (${i.op})` : ''}: ${R$(prod(i.id).preco * i.q)}`).join('\n') + `\nTotal dos produtos: ${R$(lista.reduce((s, i) => s + prod(i.id).preco * i.q, 0))}`;
      location.href = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`; return;
    }
    const fora = lista.filter(i => !varianteDe(i)).map(i => prod(i.id).nome);
    if (L.ponte && fora.length) { avisar('Este produto ainda não está à venda', `A loja está em montagem. Para finalizar, tire da sacola: ${fora.join(', ')}.`); return; }
    avisar('Pagamento ainda não ligado', 'A loja está em montagem. Assim que o checkout for conectado, este botão leva direto para o pagamento.');
  }

  /* ---------- avisos rápidos e gavetas ---------- */
  let tt; const torrada = x => { const t = $('.torrada'); t.textContent = x; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };
  const abrir = id => { const d = document.getElementById(id); if (d.open) return; document.documentElement.style.setProperty('--rolo', innerWidth - document.documentElement.clientWidth + 'px'); d.showModal(); if (id === 'menu') d.focus({ preventScroll: true }); if (id === 'sacola') { $('.sac__m', d).scrollTop = 0; setasJunto(d); } };
  $('#sacola').addEventListener('close', () => { if (desfeito) { desfeito = null; desenhar(); } });
  const entrou = id => setTimeout(() => falar(`${prod(id).nome} entrou na sacola. ${resumoFalado()}`), 500);
  const volt = () => ($('input[name=volt]:checked') || {}).value;

  document.addEventListener('click', e => {
    const a = s => e.target.closest(s); let b;
    if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); return; }
    if ((b = a('[data-abre]'))) { if (b.dataset.abre === 'sacola' && $('.sac--p')) return; e.preventDefault(); abrir(b.dataset.abre); }
    else if (a('[data-fecha]')) a('dialog').close();
    else if ((b = a('[data-fav]'))) { const id = b.dataset.fav, tem = fav.includes(id); fav = tem ? fav.filter(x => x !== id) : [...fav, id]; salvar(); torrada(tem ? 'Tirado dos favoritos' : 'Salvo nos favoritos'); }
    else if ((b = a('[data-add]'))) { por(b.dataset.add, b.hasAttribute('data-usa-volt') ? volt() : ''); abrir('sacola'); entrou(b.dataset.add); }
    else if ((b = a('[data-junto]'))) { const cx = b.closest('[data-sacola]'), id = b.dataset.junto, m = $('.sac__m', cx); por(id); focar(cx, $('.jt .btn', cx) ? '.jt .btn' : '[data-finaliza]'); m.scrollTo({ top: 0, behavior: 'smooth' }); entrou(id); }
    else if ((b = a('[data-jt]'))) { const l = $('.jt__l', b.closest('[data-sacola]')); passoCards(l, +b.dataset.jt); }
    else if ((b = a('[data-desfaz]'))) { const cx = b.closest('[data-sacola]'), { item, k } = desfeito; desfeito = null; sac.splice(k, 0, item); salvar(); focar(cx, `[data-tira="${k}"]`); falar(`${prod(item.id).nome} voltou para a sacola. ${resumoFalado()}`); }
    else if ((b = a('[data-m]'))) {
      const cx = b.closest('[data-sacola]'), { k, m } = b.dataset, i = sac[k];
      if (i.q + +m < 1) { tirar(+k, cx); return; }
      desfeito = null; i.q = Math.min(99, i.q + +m); salvar(); document.querySelectorAll(`[data-m="1"][data-k="${k}"]`).forEach(x => rola(x.previousElementSibling, i.q, +m)); focar(cx, `[data-m="${m}"][data-k="${k}"]`); falar(`Quantidade ${i.q}. ${resumoFalado()}`);
    }
    else if ((b = a('[data-tira]'))) tirar(+b.dataset.tira, b.closest('[data-sacola]'));
    else if ((b = a('[data-finaliza]'))) finalizar(sac, b);
  });

  /* ---------- busca ---------- */
  const achar = q => { const t = semAcento(q).split(/\s+/).filter(Boolean); return C.filter(p => { const x = semAcento(p.nome + ' ' + p.cat); return t.every(w => x.includes(w)); }); };
  const q = $('#q'), sug = $('.sug');
  q.addEventListener('input', () => {
    const v = q.value.trim(); if (v.length < 2) { sug.hidden = true; return; }
    const r = achar(v).slice(0, 5);
    sug.innerHTML = r.length ? r.map(p => `<a href="${B}produto/${p.id}.html"><img src="${B}assets/img/${p.foto}-p.webp" width="52" height="52" alt="">${esc(p.nome)}<span>${R$(p.preco)}</span></a>`).join('') : '<p>Nenhum produto com essa palavra.</p>';
    sug.hidden = false;
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.busca')) sug.hidden = true; });
  $('.busca').addEventListener('keydown', e => { if (e.key === 'Escape') { sug.hidden = true; q.focus(); } });
  $('.busca').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) sug.hidden = true; });

  /* ---------- filtros ---------- */
  const g = $('[data-grade]');
  if (g) {
    const cs = $$('.card', g), fp = $('[data-f=preco]'), fo = $('[data-f=ordem]'), busca = new URLSearchParams(location.search).get('q') || '';
    const ok = busca.trim() ? achar(busca).map(p => p.id) : null;
    if (ok) { q.value = busca; $('[data-titulo]').textContent = `Resultados para "${busca.slice(0, 60)}"`; }
    const aplicar = () => {
      const [a, z] = (fp.value || '0-99999').split('-').map(Number); let n = 0;
      const o = { menor: (x, y) => x.dataset.preco - y.dataset.preco, maior: (x, y) => y.dataset.preco - x.dataset.preco, az: (x, y) => x.dataset.nome.localeCompare(y.dataset.nome, 'pt-BR') }[fo.value];
      (o ? [...cs].sort(o) : cs).forEach(c => { const v = +c.dataset.preco >= a && +c.dataset.preco <= z && (!ok || ok.includes(c.dataset.id)); c.hidden = !v; n += v; g.append(c); });
      $('[data-n]').textContent = n === 1 ? '1 produto' : `${n} produtos`; $('[data-vazio]').hidden = !!n; g.hidden = !n;
    };
    fp.addEventListener('change', aplicar); fo.addEventListener('change', aplicar); aplicar();
  }

  /* ---------- abas de ambiente ---------- */
  const abas = $$('.abas [role=tab]');
  const aba = t => { abas.forEach(x => { const s = x === t, p = document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; p.hidden = !s; p.classList.toggle('troca', s); }); const tr = t.parentElement; tr.scrollTo({ left: t.offsetLeft - tr.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' }); };
  abas.forEach((t, i) => { t.addEventListener('click', () => aba(t)); t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = abas[(i + d + abas.length) % abas.length]; aba(n); n.focus(); } }); });

  /* ---------- banners da abertura ---------- */
  const bx = $('.bns');
  if (bx) {
    if (!L.previa) { const d = new Date(), h = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; $$('.bn[data-de]', bx).forEach(b => { const { de, ate } = b.dataset, dentro = de <= ate ? h >= de && h <= ate : h >= de || h <= ate; if (!dentro) b.parentNode.removeChild(b); }); const p = $('.bn', bx); if (p && !$('.bn.ativo', bx)) p.classList.add('ativo'); }
    const tr = $('.bns__l', bx), bs = $$('.bn', tr), ds = $('.bns__d', bx), calmo = matchMedia('(prefers-reduced-motion:reduce)');
    let at = 0, rel, parado = calmo.matches, segura = false, visto = true, pronto;
    bs.forEach((b, i) => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `Banner ${i + 1} de ${bs.length}: ${b.getAttribute('aria-label')}`); d.innerHTML = '<i></i>'; d.addEventListener('click', () => ir(i)); ds.append(d); });
    $('.bns__c', bx).hidden = bs.length < 2;
    const n = bs.length, loop = n > 1;
    if (loop) { const cl = b => { const c = b.cloneNode(true); c.classList.add('bn--copia', 'ativo'); c.setAttribute('aria-hidden', 'true'); c.inert = true; c.removeAttribute('id'); return c; }; tr.prepend(cl(bs[n - 1])); tr.append(cl(bs[0])); }
    const pos = i => (i + (loop ? 1 : 0)) * tr.clientWidth;
    const marcar = i => { at = i; bs.forEach((b, k) => { b.classList.toggle('ativo', k === i); b.inert = k !== i; }); [...ds.children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')); };
    const ir = i => { if (!loop) i = (i + n) % n; else i = Math.max(-1, Math.min(n, i)); tr.scrollTo({ left: pos(i), behavior: calmo.matches ? 'auto' : 'smooth' }); armar(); };
    const armar = () => { clearTimeout(rel); if (!parado && !segura && visto && !document.hidden && bs.length > 1) rel = setTimeout(() => ir(at + 1), bs[at] && bs[at].querySelector('[data-btn="banner-reveillon"]') ? 3000 : 6000); };
    const estado = () => { bx.classList.toggle('parado', parado); $('[data-pausa]', bx).setAttribute('aria-label', parado ? 'Voltar a trocar os banners' : 'Pausar a troca de banners'); armar(); };
    tr.addEventListener('scroll', () => { clearTimeout(pronto); pronto = setTimeout(() => { let i = Math.round(tr.scrollLeft / tr.clientWidth) - (loop ? 1 : 0); if (loop && (i < 0 || i >= n)) { i = i < 0 ? n - 1 : 0; tr.scrollTo({ left: pos(i), behavior: 'instant' }); } if (i !== at) marcar(i); armar(); }, 90); }, { passive: true });
    $$('[data-bn]', bx).forEach(b => b.addEventListener('click', () => ir(at + +b.dataset.bn)));
    $('[data-pausa]', bx).addEventListener('click', () => { parado = !parado; estado(); });
    [['pointerenter', true], ['pointerleave', false]].forEach(([e, v]) => bx.addEventListener(e, x => { if (x.pointerType === 'mouse') { segura = v; armar(); } }));
    bx.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { segura = true; armar(); } }); bx.addEventListener('focusout', () => { segura = bx.matches(':hover'); armar(); });
    document.addEventListener('visibilitychange', armar);
    addEventListener('resize', () => tr.scrollTo({ left: pos(at), behavior: 'instant' }));
    new IntersectionObserver(([x]) => { visto = x.isIntersecting; armar(); }, { threshold: .3 }).observe(bx);
    tr.scrollTo({ left: pos(0), behavior: 'instant' }); marcar(0); estado();
  }

  /* ---------- categorias em círculo ---------- */
  const ci = $('.cir__l');
  if (ci) {
    const bt = $$('[data-cir]'), fio = $('.cir__b i');
    const medir = () => { const sobra = ci.scrollWidth - ci.clientWidth; fio.style.transform = `scaleX(${Math.min(1, (ci.scrollLeft + ci.clientWidth) / ci.scrollWidth)})`; bt[0].disabled = ci.scrollLeft < 4; bt[1].disabled = ci.scrollLeft > sobra - 4; };
    bt.forEach(b => b.addEventListener('click', () => passoCards(ci, +b.dataset.cir)));
    ci.addEventListener('scroll', medir, { passive: true }); addEventListener('resize', medir); medir();
  }

  const ca = $('.chips [aria-current]'); if (ca) { const tr = ca.parentElement; tr.scrollLeft = ca.offsetLeft - tr.offsetLeft - (tr.clientWidth - ca.offsetWidth) / 2; }

  /* ---------- voltagem ---------- */
  $$('input[name=volt]').forEach(r => r.addEventListener('change', () => $$('[data-volt-txt]').forEach(s => s.textContent = volt())));


  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ---------- vídeo do produto em tela cheia ---------- */
  let vp = null, vpVolta = null, vpY = 0;
  function fecharVid() {
    if (!vp || vp.hidden) return;
    const v = $('.vp__v', vp); v.pause();
    vp.classList.remove('on'); vp.hidden = true;
    const html = document.documentElement;
    html.classList.remove('trava'); document.body.style.top = '';
    const sb = html.style.scrollBehavior; html.style.scrollBehavior = 'auto'; scrollTo(0, vpY); html.style.scrollBehavior = sb;
    const pm = $('[data-vpop] video'); if (pm && !$('[data-vpop]').hidden) pm.play().catch(() => {});
    if (vpVolta) vpVolta.focus({ preventScroll: true });
  }
  function abrirVid(src) {
    if (!vp) {
      vp = document.createElement('div');
      vp.className = 'vp'; vp.hidden = true;
      vp.setAttribute('role', 'dialog'); vp.setAttribute('aria-modal', 'true'); vp.setAttribute('aria-label', 'Vídeo do produto');
      vp.innerHTML = `<button type="button" class="vp__x" aria-label="Fechar vídeo">${ICONES.x}</button><div class="vp__c"><video class="vp__v" controls playsinline preload="none"></video><button type="button" class="vp__r">${ICONES['arrow-counter-clockwise'] || ''}Voltar ao início</button></div>`;
      document.body.appendChild(vp);
      $('.vp__x', vp).addEventListener('click', fecharVid);
      $('.vp__r', vp).addEventListener('click', () => { const v = $('.vp__v', vp); v.currentTime = 0; v.play().catch(() => {}); });
      vp.addEventListener('click', e => { if (e.target === vp || e.target.classList.contains('vp__c')) fecharVid(); });
      vp.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); fecharVid(); }
        else if (e.key === 'Tab') { const f = $$('button,video', vp); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      });
    }
    const v = $('.vp__v', vp);
    if (v.getAttribute('src') !== src) { v.src = src; v.poster = src.replace(/\.mp4$/, '.webp'); }
    const pm = $('[data-vpop] video'); if (pm) pm.pause();
    vpVolta = document.activeElement; vpY = scrollY;
    document.documentElement.classList.add('trava'); document.body.style.top = `-${vpY}px`;
    vp.hidden = false;
    requestAnimationFrame(() => { vp.classList.add('on'); $('.vp__x', vp).focus(); });
    v.muted = false; v.currentTime = 0; v.play().catch(() => {});
  }

  /* ---------- galeria do produto: arrastar, bolinhas e foto ampliada ---------- */
  function galeria(g) {
    if (!g) return;
    const tr = $('.gal__t', g), slA = $$('.gal__s', g), dA = $$('.gal__d button', g), mA = $$('.gal__m button', g), num = $('.gal__n b', g), numT = $('.gal__n', g);
    let sl = slA, dots = dA, mini = mA, tot = sl.length;
    let at = 0;
    const ir = (i, liso = true) => tr.scrollTo({ left: i * tr.clientWidth, behavior: liso && !reduz ? 'smooth' : 'auto' });
    const marcar = i => {
      at = i;
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
      mini.forEach((m, k) => m.setAttribute('aria-pressed', String(k === i)));
      if (num) num.textContent = i + 1;
    };
    let raf = 0;
    tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== at) marcar(Math.max(0, Math.min(tot - 1, i))); }); }, { passive: true });
    dA.forEach(d => d.addEventListener('click', () => ir(dots.indexOf(d))));
    mA.forEach(m => m.addEventListener('click', () => ir(mini.indexOf(m))));
    if (matchMedia('(hover:hover)').matches) mA.forEach(m => m.addEventListener('mouseenter', () => ir(mini.indexOf(m), false)));
    addEventListener('resize', () => ir(at, false));

    /* foto ampliada */
    const fotos = slA.map(b => $('img', b));
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Fotos ampliadas do produto');
    lb.innerHTML = `<button type="button" class="lb__x" aria-label="Fechar foto ampliada">${ICONES.x}</button>
      <div class="lb__t">${fotos.map((f, k) => `<figure class="lb__s"><img src="${f.currentSrc || f.src}" data-src="${f.src}" alt="${f.alt}" loading="${k ? 'lazy' : 'eager'}" decoding="async"></figure>`).join('')}</div>
      ${tot > 1 ? `<div class="lb__b"><button type="button" class="lb__a" data-d="-1" aria-label="Foto anterior">${ICONES['caret-left']}</button><span class="lb__n" aria-live="polite"><b>1</b> / ${tot}</span><button type="button" class="lb__a" data-d="1" aria-label="Próxima foto">${ICONES['caret-right']}</button></div>` : ''}`;
    document.body.appendChild(lb);
    const lt = $('.lb__t', lb), ln = $('.lb__n b', lb), lnT = $('.lb__n', lb), setas = $$('.lb__a', lb), lsA = $$('.lb__s', lb);
    let li = 0, volta = null, y = 0;
    const lmarca = i => {
      li = i; if (ln) ln.textContent = i + 1;
      setas.forEach(a => a.disabled = (+a.dataset.d < 0 && i === 0) || (+a.dataset.d > 0 && i === tot - 1));
      lsA.filter(s => !s.hidden).forEach((s, k) => { if (Math.abs(k - i) <= 1) $('img', s).loading = 'eager'; });
    };
    const lir = (i, liso = true) => lt.scrollTo({ left: i * lt.clientWidth, behavior: liso && !reduz ? 'smooth' : 'auto' });
    let lraf = 0;
    lt.addEventListener('scroll', () => { cancelAnimationFrame(lraf); lraf = requestAnimationFrame(() => { const i = Math.round(lt.scrollLeft / lt.clientWidth); if (i !== li) lmarca(Math.max(0, Math.min(tot - 1, i))); }); }, { passive: true });
    setas.forEach(a => a.addEventListener('click', () => lir(Math.max(0, Math.min(tot - 1, li + +a.dataset.d)))));
    const html = document.documentElement;
    const abrirLb = i => {
      volta = document.activeElement; y = scrollY;
      html.classList.add('trava'); document.body.style.top = `-${y}px`;
      lb.hidden = false; lmarca(i);
      requestAnimationFrame(() => { lir(i, false); lb.classList.add('on'); $('.lb__x', lb).focus(); });
    };
    const fechar = () => {
      lb.classList.remove('on'); lb.hidden = true;
      html.classList.remove('trava'); document.body.style.top = '';
      const sb = html.style.scrollBehavior; html.style.scrollBehavior = 'auto'; scrollTo(0, y); html.style.scrollBehavior = sb;
      ir(li, false); marcar(li);
      if (volta) volta.focus({ preventScroll: true });
    };
    slA.forEach(b => b.addEventListener('click', () => b.dataset.video ? abrirVid(b.dataset.video) : abrirLb(sl.indexOf(b))));
    lsA.forEach((s, k) => { const v = slA[k].dataset.video; if (!v) return; s.classList.add('lb__vid'); s.insertAdjacentHTML('beforeend', `<button type="button" class="vplay" aria-label="Assistir ao vídeo do produto">${ICONES.play || ''}</button>`); $('.vplay', s).addEventListener('click', () => { fechar(); abrirVid(v); }); });
    $('.lb__x', lb).addEventListener('click', fechar);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__s')) fechar(); });
    /* nada rola atrás: roda do mouse e dedo ficam presos na foto ampliada */
    lb.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY) + 4) lt.scrollLeft += e.deltaX; }, { passive: false });
    lb.addEventListener('touchmove', e => { if (e.touches.length === 1 && !e.target.closest('.lb__t')) e.preventDefault(); }, { passive: false });
    lb.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lir(Math.min(tot - 1, li + 1)); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); lir(Math.max(0, li - 1)); }
      else if (e.key === 'Tab') { const f = $$('button:not([disabled])', lb); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    addEventListener('resize', () => { if (!lb.hidden) lir(li, false); });
    /* cor escolhida: a galeria mostra só as fotos dela */
    g.cor = c => {
      const ve = el => !c || !el.dataset.cor || el.dataset.cor === c;
      [slA, dA, mA].forEach(l => l.forEach(el => { el.hidden = !ve(el); }));
      lsA.forEach((s, k) => { s.hidden = !ve(slA[k]); });
      sl = slA.filter(ve); dots = dA.filter(ve); mini = mA.filter(ve); tot = sl.length;
      if (numT) numT.lastChild.textContent = ` / ${tot}`;
      if (lnT) lnT.lastChild.textContent = ` / ${tot}`;
      ir(0, false); marcar(0);
    };
  }

  /* ---------- página do produto ---------- */
  const pd = $('[data-pdp]');
  if (pd) {
    const id = pd.dataset.pdp, p = prod(id), f = $('[data-form]'), out = $('.comprar output'); let n = 1;
    evento('view_item', 'ViewContent', { currency: 'BRL', value: p.preco, items: [{ item_id: id, item_name: p.nome, price: p.preco }] });
    galeria($('[data-gal]'));
    /* pop-up do vídeo no canto: começa mudo, toque abre em tela cheia */
    const vpop = $('[data-vpop]');
    if (vpop && !sessionStorage.getItem('vpopFechado')) {
      const pv = $('video', vpop), topo = $('.topo');
      const pos = () => { const t = topo ? Math.max(0, topo.getBoundingClientRect().bottom) : 0; vpop.style.top = `${Math.round(t + 12)}px`; };
      let praf = 0; addEventListener('scroll', () => { cancelAnimationFrame(praf); praf = requestAnimationFrame(pos); }, { passive: true }); addEventListener('resize', pos);
      setTimeout(() => { pos(); vpop.hidden = false; requestAnimationFrame(() => vpop.classList.add('on')); if (!reduz) pv.play().catch(() => {}); }, 1200);
      $('.vpop__v', vpop).addEventListener('click', e => abrirVid(e.currentTarget.dataset.video));
      $('.vpop__x', vpop).addEventListener('click', () => { pv.pause(); vpop.hidden = true; sessionStorage.setItem('vpopFechado', '1'); });
    }
    $$('input[data-foto]').forEach(r => r.addEventListener('change', () => { const gl = $('[data-gal]'); if (gl && gl.cor && $('[data-cor]', gl)) gl.cor(r.value); else { const b = $$('.gal__m button')[r.dataset.foto]; if (b) b.click(); } }));
    const eco = $('.comprar__eco[data-de]'), fx = JSON.parse(($('.lv') || {}).dataset?.fx || '[]');
    const marca = () => {
      $$('[data-setq]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.setq === Math.min(n, fx.length ? fx[fx.length - 1][0] : 1))));
      if (!eco) return;
      const de = +eco.dataset.de, pr = +eco.dataset.pr;
      const desc = fx.reduce((m, [q, v]) => q <= n ? Math.max(m, pr * q - v) : m, 0);
      const s = eco.querySelector('strong'); s.textContent = R$(Math.round((de * n - (pr * n - desc)) * 100) / 100);
      s.classList.remove('pulsa'); void s.offsetWidth; s.classList.add('pulsa');
    };
    const qb = $$('[data-q]'), poeQ = v => { const d = Math.sign(v - n); n = v; rola(out, n, d); qb.forEach(b => { b.disabled = +b.dataset.q < 0 ? n <= 1 : n >= 99; }); marca(); };
    qb.forEach(b => b.addEventListener('click', () => poeQ(Math.max(1, Math.min(99, n + +b.dataset.q)))));
    $$('[data-setq]').forEach(b => b.addEventListener('click', () => poeQ(+b.dataset.setq)));
    poeQ(1);
    const opcao = () => { let ok = true; const v = $$('.ops').map(o => { const c = $(':checked', o); $('.erro', o).hidden = !!c; if (!c && ok) { ok = false; $('input', o).focus(); o.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return c && c.value; }); return ok ? v.join(', ') : null; };
    f.addEventListener('change', e => { const o = e.target.closest('.ops'); if (o) { $('.erro', o).hidden = true; const t = $('[data-esc]', o); if (t) t.textContent = e.target.value; } });
    const levar = () => { const o = opcao(); if (o !== null) { por(id, o, n); abrir('sacola'); entrou(id); } };
    f.addEventListener('submit', e => { e.preventDefault(); levar(); });
    const ja = $('[data-ja]'); if (ja) ja.addEventListener('click', () => { const o = opcao(); if (o !== null) finalizar([{ id, op: o, q: n }], ja); });
    $$('[data-fim]').forEach(x => x.addEventListener('click', () => { if (x.dataset.fim === 'ja') { const o = opcao(); if (o !== null) finalizar([{ id, op: o, q: n }], x); } else levar(); }));
    const bar = $('.barra'); if (bar) { $('[data-barra]').addEventListener('click', () => { const b = $('[data-ja]'); if (b) b.click(); else levar(); }); new IntersectionObserver(([x]) => bar.classList.toggle('on', !x.isIntersecting && x.boundingClientRect.top < 0)).observe($('.comprar__b')); }
  }

  /* ---------- perguntas: uma aberta por vez (atributo name); a que abriu não some da tela quando a de cima fecha ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (!d.open) return;
    $$('.faq details[open]').forEach(o => { if (o !== d) o.open = false; });
    setTimeout(() => { const y = d.getBoundingClientRect().top, h = $('.topo').offsetHeight; if (d.open && y < h) scrollBy({ top: y - h - 16, behavior: 'smooth' }); }, 720);
  }));

  /* ---------- contato ---------- */
  const fc = $('[data-contato]');
  if (fc) fc.addEventListener('submit', e => {
    e.preventDefault(); let ruim;
    $$('[required]', fc).forEach(c => { const v = !c.value.trim(); c.setAttribute('aria-invalid', v); c.nextElementSibling.hidden = !v; if (v && !ruim) ruim = c; });
    if (ruim) { ruim.focus(); return; }
    const t = `${fc.assunto.value}\n\n${fc.msg.value}\n\n${fc.nome.value}`;
    if (L.whatsapp) window.open(`https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
    else if (L.email.includes('@')) location.href = `mailto:${L.email}?subject=${encodeURIComponent(fc.assunto.value)}&body=${encodeURIComponent(t)}`;
    else avisar('Contato ainda não ligado', 'Assim que o WhatsApp ou o e-mail da loja for cadastrado, a mensagem será enviada por ele.');
  });

  /* ---------- entrada ao rolar ---------- */
  const leve = matchMedia('(prefers-reduced-motion:reduce)').matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  if (leve) document.documentElement.classList.add('leve');
  else {
    const ob = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('on'); ob.unobserve(x.target); } }), { rootMargin: '0px 0px 15% 0px' });
    const alt = innerHeight;
    $$('.sec__t>*,.cir__l li,.vitrine .card,.sec .grade .card,.amb__p:not([hidden]) .amb__f,.amb__p:not([hidden]) .amb__l>*,.volt__t>*,.vc,.nome__t>*,.duv>div:first-child>*,.faq details,.ficha>div,.sobre__f,.sobre__g>div,.pets a,.dp__c,.rodape__g>*').forEach(e => { if (e.getBoundingClientRect().top < alt) return; e.classList.add('rv'); e.style.setProperty('--d', Math.min([...e.parentElement.children].indexOf(e), 5) * 60 + 'ms'); ob.observe(e); });
  }
  $$('.nome__f img,.gal__g img').forEach(i => i.decoding = 'auto');

  /* outra aba mudou a sacola */
  addEventListener('storage', () => { sac = guarda.ler('cj-sacola').filter(i => prod(i.id)); fav = guarda.ler('cj-favoritos').filter(prod); desenhar(); });
  desenhar();
})();

/* prateleiras: setas rolam a lista */
document.querySelectorAll('.pra').forEach(s => { const l = s.querySelector('.pra__l'), bs = s.querySelectorAll('[data-pra]'); const at = () => { bs[0].disabled = l.scrollLeft < 8; bs[1].disabled = l.scrollLeft + l.clientWidth >= l.scrollWidth - 8; }; bs.forEach(b => b.addEventListener('click', () => passoCards(l, +b.dataset.pra))); l.addEventListener('scroll', at, { passive: true }); at(); });

/* fotos dos clientes: sem menu de salvar ou abrir em nova aba */
document.querySelectorAll('.dp__a').forEach(e => ['contextmenu', 'dragstart', 'selectstart'].forEach(v => e.addEventListener(v, x => x.preventDefault())));

/* cadastro de e-mail da pagina inicial */
document.querySelectorAll('[data-news]').forEach(f => {
  const i = f.querySelector('input'), m = f.querySelector('.news__m'), bt = f.querySelector('button'), L = window.LOJA || {};
  const diz = (t, ok) => { m.textContent = t; f.classList.toggle('news--ok', ok === true); f.classList.toggle('news--erro', ok === false); };
  i.addEventListener('input', () => { if (f.classList.contains('news--erro')) diz(''); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (bt.disabled) return;
    const email = i.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) { diz('Confira o e-mail: falta algo, como o @ ou o .com.', false); i.focus(); return; }
    bt.disabled = true; bt.textContent = 'ENVIANDO';
    try {
      const r = await fetch(L.inscrever, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(12000), body: JSON.stringify({ email, origem: 'home' }) });
      if (!r.ok) throw 0;
      f.reset(); diz('Pronto! Você está na lista. O próximo cupom chega no seu e-mail.', true); bt.textContent = 'CADASTRADO';
      try { if (window.fbq) fbq('track', 'Lead'); if (window.gtag) gtag('event', 'generate_lead'); } catch { /* sem rastreio */ }
    } catch { diz('Não deu para cadastrar agora. Tente de novo em instantes.', false); bt.disabled = false; bt.textContent = 'QUERO RECEBER'; }
  });
});

/* fotos e logo: sem "salvar imagem" no botão direito, sem arrastar e sem segurar no celular */
document.addEventListener('contextmenu', e => { if (e.target.closest('img,picture,video,.logo')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.closest('img,picture,.logo')) e.preventDefault(); });
