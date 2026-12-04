/**
 * 仙界斗法战报：像素回放。
 * 上面两人的气血、护盾、法力；中间像素小人逐手对打（招式名、伤害数字、闪避、碎盾、回血）；下面逐条战报；打完盖胜负印、列双方数据。
 * 回放数据来自斗法引擎的 play（每一手一帧）。没有 play 的旧战报（服务器老接口）退回按文字逐条播放。
 * 挂在 document.body 上，不随仙界面板重画而消失。
 */
import { PX } from './pixelScene.js';
import { LAW_BY_ID } from '../data/realms.js';

/** 十道法则的配色：光、主色、暗色；道袍：主、边、带。 */
const LAW_ART = {
  sword: { hi: '#f2f8ff', c: '#9cc8f0', lo: '#3d6a96', robe: { main: '#2c3f5c', trim: '#cfe3f7', sash: '#9cc8f0' } },
  pill: { hi: '#ffe2b0', c: '#f08a3c', lo: '#8f3a16', robe: { main: '#5a2a1a', trim: '#f2b066', sash: '#e6b95c' } },
  array: { hi: '#d8fff0', c: '#5cc99a', lo: '#23614a', robe: { main: '#1f4436', trim: '#8fe0bc', sash: '#e6b95c' } },
  thunder: { hi: '#f3e6ff', c: '#b37cff', lo: '#4f2a8f', robe: { main: '#2f2452', trim: '#c9a8ff', sash: '#f5d273' } },
  space: { hi: '#e0f4ff', c: '#6fb6f0', lo: '#2a4f86', robe: { main: '#1e3150', trim: '#9fd2ff', sash: '#c4d8ff' } },
  time: { hi: '#fff6d0', c: '#e6c25c', lo: '#7a5e1c', robe: { main: '#4a3c1e', trim: '#f2dc8a', sash: '#9fd2ff' } },
  star: { hi: '#fffbe0', c: '#8f9cff', lo: '#2e3678', robe: { main: '#232a5c', trim: '#ffe38a', sash: '#8f9cff' } },
  karma: { hi: '#ffe0ea', c: '#ef7fa4', lo: '#7d2848', robe: { main: '#4c1e34', trim: '#f2a8c0', sash: '#e6b95c' } },
  blood: { hi: '#ffd0c8', c: '#e04848', lo: '#6e1420', robe: { main: '#4f1e29', trim: '#e86a5a', sash: '#2b0c12' } },
  chaos: { hi: '#ffffff', c: '#c8c0d8', lo: '#4a4458', robe: { main: '#36323f', trim: '#e8e0f5', sash: '#a89cc8' } },
};
const artOf = (law) => LAW_ART[law] || LAW_ART.chaos;

const W = 120;
const H = 60;
const GROUND = 48;
const POS = { L: 36, R: 84 };
const SPEEDS = [1, 2, 4];
const SPEED_KEY = 'wd-xfv-speed';

function readSpeed() {
  try { const v = Number(localStorage.getItem(SPEED_KEY)); return SPEEDS.includes(v) ? v : 1; } catch { return 1; }
}
function saveSpeed(v) {
  try { localStorage.setItem(SPEED_KEY, String(v)); } catch { /* 存不了就只管这一场 */ }
}

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString();
/** 气血百分比：还活着就至少显示 1%。 */
const hpText = (p) => `${p > 0 ? Math.max(1, Math.round(p)) : 0}%`;
const isSkill = (act) => Boolean(act) && act !== '普攻' && act !== '定住';

/** 没有 play 的旧战报：按文字逐条当一帧（只有气血百分比）。 */
function framesFromLog(log) {
  const out = [{ r: 0, who: '', act: '', pops: [], a: 100, b: 100, as: 0, bs: 0, am: null, bm: null, t: [] }];
  for (const l of log || []) out.push({ r: l.r || 0, who: '', act: '', pops: [], a: Math.max(0, Number(l.a) || 0), b: Math.max(0, Number(l.b ?? 100) || 0), as: 0, bs: 0, am: null, bm: null, t: [String(l.text || '')] });
  return out;
}

export function createFightView({ sfx = null } = {}) {
  let el = null;
  let raf = 0;
  let st = null;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function close() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    st = null;
    el?.remove();
    el = null;
  }

  /**
   * f：{ title, me, foe, win, result, log, play?, meSide? }
   * meSide：玩家在回放里是 A 还是 B（守位战报里玩家是被挑战的一方），默认 A。
   */
  function show(f) {
    close();
    const play = f.play && Array.isArray(f.play.frames) && f.play.frames.length ? f.play : null;
    const meSide = f.meSide === 'B' ? 'B' : 'A';
    const foeSide = meSide === 'A' ? 'B' : 'A';
    const sides = play?.sides || {};
    const meLaw = sides[meSide]?.main || null;
    const foeLaw = sides[foeSide]?.main || null;
    const frames = play ? play.frames : framesFromLog(f.log);

    el = document.createElement('div');
    el.className = 'xfv';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '斗法战报');
    el.innerHTML = `
      <div class="xfv-box">
        <header class="xfv-head"><b class="xfv-title"></b><span class="xfv-round">开场</span><button type="button" class="xfv-x" data-v="close" aria-label="收起">×</button></header>
        <div class="xfv-sides">
          <div class="xfv-side is-me"><div class="xfv-name"><span class="xfv-n"></span><em class="xfv-law"></em></div><div class="xfv-hp"><i class="xfv-ghost"></i><i class="xfv-fill"></i><i class="xfv-sh"></i></div><div class="xfv-mp"><i></i></div><small class="xfv-num"></small></div>
          <div class="xfv-vs">对</div>
          <div class="xfv-side is-foe"><div class="xfv-name"><span class="xfv-n"></span><em class="xfv-law"></em></div><div class="xfv-hp"><i class="xfv-ghost"></i><i class="xfv-fill"></i><i class="xfv-sh"></i></div><div class="xfv-mp"><i></i></div><small class="xfv-num"></small></div>
        </div>
        <div class="xfv-stage"><canvas width="${W}" height="${H}"></canvas><div class="xfv-cast"></div><div class="xfv-pops"></div><div class="xfv-seal"></div></div>
        <div class="xfv-ctrl"><button type="button" class="btn btn-ghost btn-sm" data-v="pause">暂停</button><button type="button" class="btn btn-ghost btn-sm" data-v="speed"></button><button type="button" class="btn btn-ghost btn-sm" data-v="skip">看结果</button></div>
        <ol class="xfv-log"></ol>
        <div class="xfv-end" hidden></div>
      </div>`;
    const q = (s) => el.querySelector(s);
    q('.xfv-title').textContent = f.title || '斗法';
    const sideEl = { [meSide]: q('.xfv-side.is-me'), [foeSide]: q('.xfv-side.is-foe') };
    sideEl[meSide].querySelector('.xfv-n').textContent = f.me || sides[meSide]?.name || '你';
    sideEl[foeSide].querySelector('.xfv-n').textContent = f.foe || sides[foeSide]?.name || '对手';
    for (const s of ['A', 'B']) {
      const law = sides[s]?.main;
      const tag = sideEl[s].querySelector('.xfv-law');
      if (law) {
        tag.textContent = `${LAW_BY_ID[law]?.name || ''}${sides[s].he ? ' · 合道' : sides[s].ru ? ' · 入道' : ''}`;
        tag.style.setProperty('--law', artOf(law).c);
      } else tag.remove();
      if (!play) sideEl[s].querySelector('.xfv-mp').remove();
    }
    document.body.appendChild(el);

    const canvas = q('canvas');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    // 屏幕上：玩家永远站左边
    const posOf = (s) => (s === meSide ? POS.L : POS.R);

    st = {
      i: -1, ft: 0, speed: readSpeed(), paused: false, done: false, t0: performance.now(), last: performance.now(),
      hp: { A: 100, B: 100 }, sh: { A: 0, B: 0 }, mp: { A: 100, B: 100 },
      shake: { A: 0, B: 0 }, flash: { A: 0, B: 0 }, fx: [], applied: false,
    };
    const speedBtn = q('[data-v="speed"]');
    const pauseBtn = q('[data-v="pause"]');
    const setSpeedLabel = () => { speedBtn.textContent = `${st.speed} 倍速`; };
    setSpeedLabel();

    function setBars(fr) {
      for (const s of ['A', 'B']) {
        const hp = s === 'A' ? fr.a : fr.b;
        const sh = s === 'A' ? fr.as : fr.bs;
        const mp = s === 'A' ? fr.am : fr.bm;
        const box = sideEl[s];
        box.querySelector('.xfv-fill').style.width = `${Math.min(100, hp)}%`;
        box.querySelector('.xfv-ghost').style.width = `${Math.min(100, hp)}%`;
        box.querySelector('.xfv-sh').style.width = `${Math.min(100, sh || 0)}%`;
        if (mp != null) { const m = box.querySelector('.xfv-mp i'); if (m) m.style.width = `${Math.min(100, mp)}%`; }
        box.querySelector('.xfv-num').textContent = `气血 ${hpText(hp)}${sh >= 0.5 ? ` · 护盾 ${Math.round(sh)}%` : ''}`;
        box.classList.toggle('is-low', hp > 0 && hp < 30);
        st.hp[s] = hp; st.sh[s] = sh || 0;
      }
    }

    const logEl = q('.xfv-log');
    const nameOf = (s) => sideEl[s].querySelector('.xfv-n').textContent;
    /** 这一手打出去多少：引擎只记招式和事件，伤害数字由回放补一句。 */
    function linesOf(fr) {
      const lines = (fr.t || []).slice();
      if (!fr.who || !play) return lines;
      const other = fr.who === 'A' ? 'B' : 'A';
      const hits = (fr.pops || []).filter((p) => p.to === other && (p.k === 'dmg' || p.k === 'dot'));
      if (!hits.length) return lines;
      const sum = hits.reduce((a, p) => a + p.v, 0);
      const crit = hits.some((p) => p.crit) ? '，会心' : '';
      const tail = `造成 ${fmt(sum)} 伤害${crit}`;
      const k = lines.findIndex((l) => l.includes('施展「'));
      if (k >= 0) lines[k] = `${lines[k]}，${tail}`;
      else if (fr.act === '普攻') lines.unshift(`${nameOf(fr.who)}出手，${tail}`);
      else lines.push(tail);
      return lines;
    }
    function addLines(fr) {
      const cls = fr.who === meSide ? 'is-me' : fr.who === foeSide ? 'is-foe' : 'is-sys';
      const texts = linesOf(fr);
      for (const text of texts) {
        const li = document.createElement('li');
        li.className = cls;
        li.textContent = text;
        logEl.appendChild(li);
      }
      logEl.querySelectorAll('li.is-now').forEach((n) => n.classList.remove('is-now'));
      const lis = logEl.querySelectorAll('li');
      for (let k = Math.max(0, lis.length - texts.length); k < lis.length; k++) lis[k].classList.add('is-now');
      logEl.scrollTop = logEl.scrollHeight;
    }

    const popsEl = q('.xfv-pops');
    function popUp(p, k) {
      const x = posOf(p.to);
      const n = document.createElement('span');
      n.className = `xfv-pop is-${p.k}${p.crit ? ' is-crit' : ''}`;
      const text = p.k === 'miss' ? '闪' : p.k === 'break' ? '破盾' : p.k === 'heal' ? `+${fmt(p.v)}` : p.k === 'shield' ? `盾 ${fmt(p.v)}` : p.crit ? `会心 ${fmt(p.v)}` : fmt(p.v);
      n.textContent = text;
      n.style.left = `${((x + (k % 2 ? 6 : -6)) / W) * 100}%`;
      n.style.top = `${((GROUND - 30 - (k % 4) * 7) / H) * 100}%`;
      n.style.animationDuration = `${900 / st.speed}ms`;
      popsEl.appendChild(n);
      setTimeout(() => n.remove(), 950 / st.speed);
    }

    const castEl = q('.xfv-cast');
    function showCast(fr) {
      castEl.textContent = '';
      castEl.className = 'xfv-cast';
      if (!fr.who || !isSkill(fr.act)) return;
      castEl.textContent = fr.act;
      castEl.style.setProperty('--law', artOf(sides[fr.who]?.main).c);
      castEl.classList.add(fr.who === meSide ? 'at-l' : 'at-r');
      void castEl.offsetWidth;
      castEl.classList.add('is-on');
    }

    // 两手算一合（引擎内部的回合号给机制用，起手那一合只有一手，显示按出手数算）
    const roundLabel = (idx) => (idx <= 0 ? '开场' : play ? `第 ${Math.ceil(idx / 2)} 合` : `第 ${frames[idx].r || idx} 合`);
    const durOf = (fr) => (fr.who ? (isSkill(fr.act) ? 1050 : 720) : 900);

    function enter(idx) {
      st.i = idx; st.ft = 0; st.applied = false;
      const fr = frames[idx];
      q('.xfv-round').textContent = roundLabel(idx);
      showCast(fr);
      if (fr.act === '定住' && fr.who) st.fx.push({ k: 'freeze', s: fr.who, age: 0 });
      if (idx === 0) { setBars(fr); addLines(fr); st.applied = true; }
    }

    // 出手打中的那一刻：血条、数字、震动、战报文字
    function impact(fr) {
      st.applied = true;
      setBars(fr);
      addLines(fr);
      let k = 0;
      let hurt = false;
      const perTarget = {};
      for (const p of fr.pops || []) {
        // 每个数字记住自己是第几个（延时回调里不能读循环变量，否则全叠在一处）；同一人身上的数字往上错开
        const order = k;
        const slot = perTarget[p.to] = (perTarget[p.to] ?? -1) + 1;
        setTimeout(() => { if (st && el) popUp(p, slot); }, (order * 110) / st.speed);
        k++;
        if (p.k === 'dmg' || p.k === 'dot') { st.shake[p.to] = 1; st.flash[p.to] = 1; hurt = true; if (p.crit) st.fx.push({ k: 'crit', s: p.to, age: 0 }); }
        if (p.k === 'break') st.fx.push({ k: 'shatter', s: p.to, age: 0 });
        if (p.k === 'heal') st.fx.push({ k: 'heal', s: p.to, age: 0 });
        if (p.k === 'shield') st.fx.push({ k: 'shieldUp', s: p.to, age: 0 });
        if (p.k === 'miss') st.fx.push({ k: 'dodge', s: p.to, age: 0 });
      }
      if (hurt) sfx?.play?.(fr.pops.some((p) => p.crit) ? 'combat_hit' : 'combat_slash');
      else if ((fr.pops || []).some((p) => p.k === 'heal')) sfx?.play?.('heal');
    }

    function finish() {
      if (st.done) return;
      // 一口气补完：当前这一手先落地，剩下的只补文字
      if (st.i >= 0 && !st.applied) impact(frames[st.i]);
      for (let k = st.i + 1; k < frames.length; k++) addLines(frames[k]);
      st.i = frames.length - 1; st.applied = true;
      const last = frames[frames.length - 1];
      setBars(last);
      st.done = true;
      castEl.textContent = '';
      castEl.className = 'xfv-cast';
      q('.xfv-round').textContent = roundLabel(frames.length - 1);
      const seal = q('.xfv-seal');
      seal.textContent = f.win ? '胜' : '负';
      seal.className = `xfv-seal is-on ${f.win ? 'is-win' : 'is-lose'}`;
      q('.xfv-ctrl').hidden = true;
      sfx?.play?.(f.win ? 'chime' : 'combat_hit');
      renderEnd();
    }

    function renderEnd() {
      const end = q('.xfv-end');
      const reason = play?.reason === 'time'
        ? `${play.maxRounds || 20} 回合未分胜负，按剩余气血判定。`
        : play ? (f.win ? '对手倒下。' : '你倒下了。') : '';
      const s = play?.stats;
      const row = (name, k, fmtv = fmt) => `<tr><th>${name}</th><td>${fmtv(s[meSide][k])}</td><td>${fmtv(s[foeSide][k])}</td></tr>`;
      const table = s ? `<table class="xfv-stats"><thead><tr><th></th><td>我方</td><td>对方</td></tr></thead><tbody>
        ${row('造成伤害', 'dealt')}${row('回复气血', 'healed')}${row('护盾', 'shield')}${row('破盾', 'breaks')}${row('施展神通', 'casts')}${row('护命丹', 'pillsUsed')}
        ${row('剩余气血', 'hp', (v) => hpText((Number(v) || 0) * 100))}</tbody></table>` : '';
      end.innerHTML = `<p class="xfv-result"></p>${reason ? `<p class="xfv-reason">${reason}</p>` : ''}${table}<div class="xfv-foot"><button type="button" class="btn btn-ghost btn-sm" data-v="replay">重看</button><button type="button" class="btn btn-sm" data-v="close">收起</button></div>`;
      end.querySelector('.xfv-result').textContent = f.result || (f.win ? '胜' : '负');
      end.hidden = false;
      end.scrollIntoView?.({ block: 'nearest' });
    }

    // ---------- 画 ----------
    function drawBg(t) {
      PX.sky(ctx, W, H, '#0b0f1e', '#141a33', '#1d2340');
      PX.moon(ctx, 60, 11, '#e8dcb0', '#fff6d6', 'rgba(232,220,176,0.12)');
      // 星
      for (let k = 0; k < 14; k++) {
        const sx = (k * 37 + 11) % W; const sy = (k * 13 + 3) % 24;
        if ((Math.floor(t * 1.5) + k) % 5) PX.rect(ctx, sx, sy, 1, 1, k % 3 ? '#8a93c0' : '#f5e6b0');
      }
      PX.mountains(ctx, W, H, 41, 10, 0.05, 0.8, '#191f3a', true);
      PX.mountains(ctx, W, H, 46, 6, 0.08, 2.1, '#222846');
      // 斗法台：青石台面 + 金边
      PX.rect(ctx, 0, GROUND + 2, W, H - GROUND - 2, '#1a1712');
      PX.rect(ctx, 6, GROUND, W - 12, 3, '#6b5a3a');
      PX.rect(ctx, 6, GROUND, W - 12, 1, '#c9a35c');
      for (let x = 10; x < W - 10; x += 10) PX.rect(ctx, x, GROUND + 3, 1, H - GROUND - 3, '#2a241a');
      PX.rect(ctx, 6, GROUND + 3, W - 12, 1, '#2f2818');
    }

    function drawAura(x, law, t, strong) {
      const a = artOf(law);
      const w = strong ? 22 : 16;
      PX.rect(ctx, x - w / 2, GROUND + 1, w, 1, a.lo);
      PX.rect(ctx, x - w / 2 + 3, GROUND + 1, w - 6, 1, a.c);
      // 灵气上升的小点
      for (let k = 0; k < (strong ? 5 : 3); k++) {
        const ph = (t * 0.7 + k / 5) % 1;
        PX.rect(ctx, x - 8 + ((k * 7) % 16), GROUND - Math.round(ph * 22), 1, 1, ph < 0.6 ? a.c : a.hi);
      }
    }

    function drawShield(x, pct, t, flash) {
      if (pct < 0.5 && !flash) return;
      const al = Math.min(0.75, 0.25 + pct / 60) + (flash ? 0.25 : 0);
      ctx.globalAlpha = al;
      const top = GROUND - 30; const bot = GROUND + 1; const half = 13;
      const col = '#bfe6ff';
      PX.rect(ctx, x - half + 3, top, half * 2 - 6, 1, col);
      PX.rect(ctx, x - half + 1, top + 1, 2, 2, col);
      PX.rect(ctx, x + half - 3, top + 1, 2, 2, col);
      PX.rect(ctx, x - half, top + 3, 1, bot - top - 5, col);
      PX.rect(ctx, x + half - 1, top + 3, 1, bot - top - 5, col);
      PX.rect(ctx, x - half + 1, bot - 2, 2, 1, col);
      PX.rect(ctx, x + half - 3, bot - 2, 2, 1, col);
      // 盾面流光
      const sy = top + 3 + (Math.floor(t * 14) % (bot - top - 6));
      PX.rect(ctx, x - half + 1, sy, 1, 3, '#ffffff');
      PX.rect(ctx, x + half - 2, top + bot - sy - 3, 1, 3, '#ffffff');
      ctx.globalAlpha = 1;
    }

    function drawFighter(s, t, fr, p) {
      const law = sides[s]?.main;
      const a = artOf(law);
      const left = s === meSide;
      let x = posOf(s);
      const dir = left ? 1 : -1;
      const acting = fr && fr.who === s && fr.act && fr.act !== '定住' && !st.done;
      // 出手：前冲再退回
      if (acting) x += dir * Math.round(Math.sin(Math.min(1, p / 0.42) * Math.PI) * (isSkill(fr.act) ? 6 : 14));
      // 受击：后仰抖动
      if (st.shake[s] > 0) x -= dir * (Math.round(st.shake[s] * 3) + (Math.floor(t * 40) % 2));
      const dodge = st.fx.find((e) => e.k === 'dodge' && e.s === s);
      if (dodge) x -= dir * Math.round(Math.sin(Math.min(1, dodge.age / 0.35) * Math.PI) * 9);
      const he = sides[s]?.he; const ru = sides[s]?.ru;
      const fallen = Boolean(play) && play.reason !== 'time' && st.hp[s] <= 0;
      if (!fallen) drawAura(posOf(s), law, t + (left ? 0 : 0.5), he);
      if (fallen) {
        ctx.save();
        ctx.translate(x, GROUND - 6);
        ctx.rotate((dir * Math.PI) / -2);
        PX.figure(ctx, 0, 0, { realm: 0, pose: 'combat', t: 0, flip: !left, robe: a.robe, aura: a.c });
        ctx.restore();
        return;
      }
      const atk = acting && !isSkill(fr.act) ? Math.max(0, 1 - Math.abs(p - 0.32) / 0.3) : 0;
      PX.figure(ctx, x, GROUND - 1, { realm: he ? 5 : ru ? 3 : 1, pose: 'combat', t: t + (left ? 0 : 1.7), flip: !left, robe: a.robe, aura: a.c, attackAnim: atk });
      // 受击白光
      if (st.flash[s] > 0.4) {
        ctx.globalAlpha = st.flash[s] * 0.7;
        PX.rect(ctx, x - 4, GROUND - 20, 8, 20, '#ffffff');
        ctx.globalAlpha = 1;
      }
      drawShield(x, st.sh[s], t, st.fx.some((e) => e.k === 'shieldUp' && e.s === s && e.age < 0.3));
    }

    // 神通：法则色的光团从出手的人飞向对面
    function drawBolt(fr, p) {
      if (!fr?.who || !isSkill(fr.act) || st.done) return;
      const a = artOf(sides[fr.who]?.main);
      const from = posOf(fr.who); const to = posOf(fr.who === 'A' ? 'B' : 'A');
      const k = (p - 0.08) / 0.3;
      if (k <= 0 || k >= 1) {
        // 起手聚气
        if (p < 0.12) for (let n = 0; n < 6; n++) { const ang = n + p * 30; PX.rect(ctx, from + Math.cos(ang) * 8, GROUND - 14 + Math.sin(ang) * 6, 1, 1, a.hi); }
        return;
      }
      const bx = from + (to - from) * k; const by = GROUND - 14 - Math.sin(k * Math.PI) * 8;
      for (let n = 4; n >= 0; n--) {
        const tx = from + (to - from) * Math.max(0, k - n * 0.05);
        const ty = GROUND - 14 - Math.sin(Math.max(0, k - n * 0.05) * Math.PI) * 8;
        PX.rect(ctx, tx - 1, ty - 1, n ? 2 : 3, n ? 2 : 3, n > 2 ? a.lo : a.c);
      }
      PX.rect(ctx, bx - 2, by - 2, 4, 4, a.c);
      PX.rect(ctx, bx - 1, by - 1, 2, 2, a.hi);
    }

    function drawFx(dt) {
      for (const e of st.fx) {
        e.age += dt;
        const x = posOf(e.s);
        if (e.k === 'heal') {
          for (let n = 0; n < 6; n++) { const ph = (e.age * 1.4 + n / 6) % 1; PX.rect(ctx, x - 9 + n * 3, GROUND - 4 - ph * 24, 1, n % 2 ? 1 : 3, '#7dffb0'); if (n % 2 === 0) PX.rect(ctx, x - 10 + n * 3, GROUND - 3 - ph * 24, 3, 1, '#7dffb0'); }
        } else if (e.k === 'shatter') {
          for (let n = 0; n < 10; n++) { const ang = n * 0.63; const r = 4 + e.age * 40; PX.rect(ctx, x + Math.cos(ang) * r, GROUND - 15 + Math.sin(ang) * r * 0.7 + e.age * 20, 2, 1, n % 2 ? '#bfe6ff' : '#ffffff'); }
        } else if (e.k === 'crit') {
          const r = 6 + e.age * 30;
          for (let n = 0; n < 8; n++) { const ang = n * (Math.PI / 4); PX.rect(ctx, x + Math.cos(ang) * r, GROUND - 14 + Math.sin(ang) * r, 2, 2, n % 2 ? '#ffe38a' : '#ffffff'); }
        } else if (e.k === 'freeze') {
          for (let n = 0; n < 8; n++) PX.rect(ctx, x - 9 + (n % 4) * 6, GROUND - 26 + Math.floor(n / 4) * 22, 2, 2, '#cfefff');
          PX.rect(ctx, x - 10, GROUND - 24, 1, 22, 'rgba(207,239,255,0.6)');
          PX.rect(ctx, x + 9, GROUND - 24, 1, 22, 'rgba(207,239,255,0.6)');
        }
      }
      st.fx = st.fx.filter((e) => e.age < (e.k === 'freeze' ? 0.9 : e.k === 'heal' ? 0.8 : 0.5));
    }

    function draw(now) {
      const t = (now - st.t0) / 1000;
      const dt = Math.min(0.1, (now - st.last) / 1000) * (st.paused ? 0 : st.speed);
      st.last = now;
      const fr = st.i >= 0 ? frames[st.i] : null;
      const p = fr ? Math.min(1, st.ft / durOf(fr)) : 0;
      for (const s of ['A', 'B']) { st.shake[s] = Math.max(0, st.shake[s] - dt * 4); st.flash[s] = Math.max(0, st.flash[s] - dt * 5); }
      drawBg(t);
      drawFighter(foeSide, t, fr, p);
      drawFighter(meSide, t, fr, p);
      drawBolt(fr, p);
      drawFx(dt);
    }

    function tick(now) {
      if (!st || !el) return;
      const dt = Math.min(100, now - st.last);
      if (!st.paused && !st.done) {
        st.ft += dt * st.speed;
        const fr = frames[st.i];
        const dur = durOf(fr);
        const hitAt = fr.who ? (isSkill(fr.act) ? 0.4 : 0.32) : 0;
        if (!st.applied && st.ft >= dur * hitAt) impact(fr);
        if (st.ft >= dur) { if (st.i + 1 < frames.length) enter(st.i + 1); else finish(); }
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || !st) return;
      const v = b.dataset.v;
      if (v === 'close') { sfx?.play?.('click'); close(); return; }
      if (v === 'pause') { st.paused = !st.paused; pauseBtn.textContent = st.paused ? '继续' : '暂停'; return; }
      if (v === 'speed') { st.speed = SPEEDS[(SPEEDS.indexOf(st.speed) + 1) % SPEEDS.length]; saveSpeed(st.speed); setSpeedLabel(); return; }
      if (v === 'skip') { finish(); return; }
      if (v === 'replay') { show(f); }
    });

    enter(0);
    if (reduced) { finish(); draw(performance.now()); return; }
    raf = requestAnimationFrame(tick);
  }

  return { show, close, isOpen: () => Boolean(el) };
}
