// 貓蕊官網的互動。
// 臨時休假、過年休假：把日期加進這個清單，首頁就會自動改成「公休」。例：['2027-02-05','2027-02-06']
const CLOSED = [];
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不了也沒關係 */ } };
  const draft = !!$('.draft');

  // 現在有沒有開：一律看台北時間。週二到週日 11:00–20:00，週一公休
  const week = ['日', '一', '二', '三', '四', '五', '六'];
  const taipei = (plus = 0) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(Date.now() + plus * 864e5)).map(x => [x.type, x.value]));
    const day = `${p.year}-${p.month}-${p.day}`, w = new Date(day + 'T12:00:00Z').getUTCDay();
    return { day, w, min: p.hour * 60 + +p.minute, open: w !== 1 && !CLOSED.includes(day) };
  };
  const status = () => {
    const t = taipei();
    if (t.open && t.min >= 660 && t.min < 1200) return [true, '營業中，到晚上 8 點'];
    if (t.open && t.min < 660) return [false, '今天 11 點開門'];
    let k = 1; while (k < 40 && !taipei(k).open) k++;
    const n = taipei(k), when = k === 1 ? '明天' : k < 7 ? `星期${week[n.w]}` : `${+n.day.slice(5, 7)} 月 ${+n.day.slice(8)} 日`;
    return [false, `${t.open ? '今天打烊了' : '今天公休'}，${when} 11 點見`];
  };
  const paint = () => { const [on, msg] = status(); $('.now').classList.toggle('open', on); $('.now span').textContent = msg; $$('.st').forEach(e => e.textContent = msg); };
  paint(); setInterval(paint, 60000);

  // 首屏：點一隻貓，牠會說一句話
  const bench = $('.bench'), say = $('.say'), pals = $$('.bench button');
  const talk = b => {
    pals.forEach(p => p.classList.toggle('on', p === b));
    $('b', say).textContent = b.dataset.say; $('small', say).textContent = `看${b.dataset.n}的故事`; say.href = '#' + b.dataset.id;
    const box = bench.getBoundingClientRect(), r = b.getBoundingClientRect(), half = say.offsetWidth / 2 + 14, mid = r.left - box.left + r.width / 2;
    const x = Math.min(Math.max(mid, half), box.width - half);
    say.style.setProperty('--x', x + 'px');
    say.style.setProperty('--y', Math.max(0, b.offsetTop - b.offsetHeight * .07 - say.offsetHeight - 10) + 'px');
    say.style.setProperty('--t', Math.max(-half + 40, Math.min(half - 40, mid - x)) + 'px');
  };
  // 打開網頁後，四隻貓輪流講一句，讓人看得出來可以點；一點就停
  let tour = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : setInterval(() => {
    if (++round > 8) return clearInterval(tour);
    talk(pals[(pals.findIndex(p => p.classList.contains('on')) + 1) % pals.length]);
  }, 2400), round = 0;
  pals.forEach(b => b.onclick = () => { clearInterval(tour); talk(b); });
  const first = () => talk($('.bench button.on') || pals[2]);
  first(); addEventListener('resize', first); document.fonts?.ready.then(first);

  // 照片：檔案放進 photos 資料夾就會自己出現。還沒有的照片，草稿顯示「待補」，正式版直接不顯示
  const reels = $$('.reel').map(r => {
    const ctl = r.nextElementSibling, [prev, next] = $$('button', ctl), out = $('span', ctl);
    const at = () => Math.round(r.scrollLeft / Math.max(1, r.clientWidth + 12)), many = () => r.children.length;
    const draw = () => { const i = at(), n = many(); out.textContent = `第 ${i + 1} 張，共 ${n} 張`; prev.disabled = i <= 0; next.disabled = i >= n - 1; ctl.hidden = n < 2; };
    const go = d => r.scrollTo({ left: (at() + d) * (r.clientWidth + 12), behavior: 'smooth' });
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    r.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(d); } };
    r.addEventListener('scroll', draw, { passive: true }); draw();
    return draw;
  });
  const missing = img => {
    const box = img.parentElement, n = 1 + $$('img[data-wish]').indexOf(img) % 4;
    if (!draft) { box.remove(); reels.forEach(f => f()); return; }
    const w = document.createElement('div'); w.className = 'wait';
    w.innerHTML = `<div><img src="img/doodle-${n}.svg" alt=""></div><p><b>照片待補</b><span></span></p>`;
    $('span', w).textContent = '想拍：' + img.dataset.wish;
    img.replaceWith(w);
  };
  $$('img[data-wish]').forEach(img => {
    if (img.complete && img.src && !img.naturalWidth) missing(img); else img.addEventListener('error', () => missing(img), { once: true });
  });

  // 菜單：上面的分類跟著捲動亮起來
  const chips = $('.chips'), spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    $$('a', chips).forEach(a => { const on = a.hash === '#' + e.target.id; a.classList.toggle('on', on); if (on) chips.scrollTo({ left: a.offsetLeft - 60, behavior: 'smooth' }); });
  }), { rootMargin: '-25% 0px -65% 0px' });
  $$('.g').forEach(g => spy.observe(g));

  // 點餐試算：只在自己的手機上算，不會送出訂單
  const items = Object.fromEntries($$('.g li[data-p]').map(li => [li.id, { li, name: $('span', li).firstChild.textContent.trim(), p: +li.dataset.p, k: li.dataset.k }]));
  let order = load('mr-order', {}), stu = load('mr-stu', false), near = false;
  const bar = $('.bar'), sheet = $('dialog'), plus = $('#plus').innerHTML;
  const count = () => {
    let sum = 0, n = 0, main = 0, side = 0;
    for (const [id, q] of Object.entries(order)) { const i = items[id]; if (!i || !(q > 0)) { delete order[id]; continue; } sum += i.p * q; n += q; if (i.k === 'main') main += q; if (i.k === 'side') side += q; }
    const off = 20 * Math.min(main, side); let tip = '';
    if (stu && sum < 200) tip = `再點 $${200 - sum} 就滿 $200，出示學生證送一杯 $65 飲品。`;
    else if (stu && off) tip = '滿 $200 了。出示學生證也可以改拿一杯 $65 飲品，跟折價只能選一個。';
    else if (stu) tip = '滿 $200 了，出示學生證，送一杯 $65 飲品。';
    else if (main > side) tip = '再加一杯飲料或一碗湯，折 $20。';
    return { sum, n, off, tip, total: sum - off };
  };
  const draw = () => {
    const c = count(); save('mr-order', order); save('mr-stu', stu);
    for (const [id, i] of Object.entries(items)) { const b = $('.add', i.li), q = order[id] || 0; b.classList.toggle('has', q > 0); if (q) b.textContent = q; else b.innerHTML = plus; b.setAttribute('aria-label', q ? `${i.name}，已加 ${q} 份，再加一份` : `加入 ${i.name}`); }
    bar.classList.toggle('show', c.n > 0 && near);
    $('b', bar).textContent = `${c.n} 樣，共 $${c.total}`; $('small', bar).textContent = c.tip;
    $('.sheet ul').replaceChildren(...Object.entries(order).map(([id, q]) => {
      const li = document.createElement('li'), i = items[id];
      li.innerHTML = '<span></span><span class="step"><button type="button">−</button><b></b><button type="button">＋</button></span><span></span>';
      const [name, , price] = li.children, [less, more] = $$('button', li);
      name.textContent = i.name; price.textContent = '$' + i.p * q; $('b', li).textContent = q;
      less.ariaLabel = `少一份 ${i.name}`; more.ariaLabel = `多一份 ${i.name}`;
      less.onclick = () => { order[id] = q - 1; draw(); }; more.onclick = () => { order[id] = q + 1; draw(); };
      return li;
    }));
    $('#stu').checked = stu; $('.off').hidden = $('.off').nextElementSibling.hidden = !c.off;
    $('.off').nextElementSibling.textContent = '−$' + c.off; $('.sum .v').textContent = '$' + c.total;
    $('.tip').textContent = c.tip; $('.tip').hidden = !c.tip;
    if (!c.n && sheet.open) sheet.close();
  };
  for (const [id, i] of Object.entries(items)) $('.add', i.li).onclick = () => { order[id] = (order[id] || 0) + 1; draw(); };
  bar.onclick = () => sheet.showModal(); $('.x').onclick = () => sheet.close();
  sheet.onclick = e => { if (e.target === sheet) sheet.close(); };
  $('.clear').onclick = () => { order = {}; draw(); }; $('#stu').onchange = e => { stu = e.target.checked; draw(); };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (!near) $$('a', chips).forEach(a => a.classList.remove('on')); draw(); }, { rootMargin: '-30% 0px -20% 0px' }).observe($('.groups'));
  draw();

  // 貓咪觀察單
  let seen = load('mr-spots', []); const spots = $$('.spots button');
  const mark = () => {
    const n = spots.filter(b => { const on = seen.includes(b.id); b.setAttribute('aria-pressed', on); return on; }).length;
    $('.spot header b').textContent = `找到 ${n} 件，共 ${spots.length} 件`;
    $('.done').textContent = n === spots.length ? '全部看到了！今天每一隻貓都賞臉。' : '';
    save('mr-spots', seen);
  };
  spots.forEach(b => b.onclick = () => { seen = seen.includes(b.id) ? seen.filter(x => x !== b.id) : [...seen, b.id]; mark(); });
  mark();
}
