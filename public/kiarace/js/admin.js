// Kia Quiz Race — admin: sign in, edit question sets, run races, read results.
import { fmtT, esc } from './common.js';

const $ = (s) => document.querySelector(s);
let token = localStorage.getItem('kiaAdminToken') || '';
let sets = [], cur = null, editIdx = -1;

const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
async function api(path, opt = {}) {
  const r = await fetch('/api/kiarace' + path, { ...opt, headers: { 'content-type': 'application/json', 'x-kia-token': token, ...(opt.headers || {}) }, body: opt.body && typeof opt.body !== 'string' && !(opt.body instanceof Blob) ? JSON.stringify(opt.body) : opt.body });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login') { signOut(); throw new Error(j.error || 'Sign in again'); }
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
function signOut() { $('#tempWarn').hidden = true; token = ''; localStorage.removeItem('kiaAdminToken'); $('#login').hidden = false; $('#nav').hidden = true; document.querySelectorAll('[data-tab]').forEach(s => s.hidden = true); }
async function signedIn() { $('#login').hidden = true; $('#nav').hidden = false; api('/storage').then(st => { $('#tempWarn').hidden = st.persistent; }).catch(() => { }); await loadSets(); tab('race'); }

$('#goLogin').onclick = async () => { try { const j = await api('/login', { method: 'POST', body: { pass: $('#pass').value } }); token = j.token; localStorage.setItem('kiaAdminToken', token); signedIn(); } catch (e) { toast(e.message); } };
$('#pass').onkeydown = (e) => { if (e.key === 'Enter') $('#goLogin').click(); };
$('#out').onclick = signOut;
$('#nav').onclick = (e) => { const b = e.target.closest('button[data-t]'); if (b) tab(b.dataset.t); };
function tab(t) {
  document.querySelectorAll('#nav button[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  document.querySelectorAll('[data-tab]').forEach(s => s.hidden = s.dataset.tab !== t);
  if (t === 'race') loadRaces(); if (t === 'hist') loadHist(); if (t === 'sets') renderSets(); if (t === 'music') loadMusic();
  clearInterval(tab.poll); if (t === 'race') tab.poll = setInterval(() => { if (!document.hidden) loadRaces().catch(() => { }); }, 3000); // live driver counts
}

// ---------- races ----------
async function loadSets() { sets = await api('/sets'); $('#rSet').innerHTML = sets.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (${s.questions.length})</option>`).join(''); }
$('#rGo').onclick = async () => {
  try { const j = await api('/races', { method: 'POST', body: { setId: $('#rSet').value, checkpoints: +$('#rCps').value, title: $('#rTitle').value } }); window.open('/kiarace/tv.html?c=' + j.code, '_blank'); loadRaces(); }
  catch (e) { toast(e.message); }
};
async function loadRaces() {
  const list = await api('/races');
  const st = { lobby: 'Waiting for drivers', countdown: 'Starting', racing: 'Racing', done: 'Finished' };
  $('#races').innerHTML = list.length ? '<tr><th>Code</th><th>Set</th><th>State</th><th>Drivers</th><th></th></tr>' + list.sort((a, b) => b.created - a.created).map(r => `<tr><td><b class="disp">${r.code}</b></td><td>${esc(r.setName)} · ${r.checkpoints} CP</td><td>${st[r.state] || r.state}</td><td><b>${r.players}</b>${r.connected < r.players ? ` <span class="muted">(${r.players - r.connected} offline)</span>` : ''}</td><td style="text-align:right">${r.state === 'lobby' ? `<button class="sm" style="background:var(--lime);color:#05060a;font-weight:800" data-start="${r.code}" ${r.players ? '' : 'disabled title="Nobody has joined yet"'}>▶ Start race</button> ` : ''}<a class="sm" href="/kiarace/tv.html?c=${r.code}" target="_blank">Open TV</a> <a class="sm" href="/kiarace/?c=${r.code}" target="_blank">Join link</a> ${r.state !== 'done' ? `<button class="sm red" data-end="${r.code}">End</button>` : ''}</td></tr>`).join('') : '<tr><td class="muted">No races yet.</td></tr>';
}
$('#races').onclick = async (e) => {
  const s = e.target.closest('[data-start]');
  if (s) { if (!confirm(`Start race ${s.dataset.start} now? Drivers who haven't joined yet can't join after the start.`)) return; try { await api(`/races/${s.dataset.start}/start`, { method: 'POST' }); toast('Race started. 5-second countdown on every screen.'); } catch (err) { toast(err.message); } return loadRaces(); }
  const b = e.target.closest('[data-end]'); if (!b || !confirm('End this race?')) return; await api(`/races/${b.dataset.end}/end`, { method: 'POST' }); loadRaces();
};

// ---------- music ----------
const SLOT = { lobby: 'Waiting screen', race: 'Race', both: 'Both' };
let tracks = [];
async function loadMusic() {
  tracks = await api('/music');
  $('#music').innerHTML = tracks.length ? '<tr><th>#</th><th>Song</th><th>Plays during</th><th></th></tr>' + tracks.map((t, i) => `<tr><td class="muted">${i + 1}</td><td><b>${esc(t.name)}</b> <span class="muted">${(t.size / 1048576).toFixed(1)} MB</span></td><td><select data-slot="${t.id}">${Object.entries(SLOT).map(([k, v]) => `<option value="${k}" ${k === t.slot ? 'selected' : ''}>${v}</option>`).join('')}</select></td><td style="text-align:right;white-space:nowrap"><button class="sm" data-play="${t.id}">▶ Preview</button> <button class="sm" data-mv="-1" data-id="${t.id}" ${i ? '' : 'disabled'}>↑</button> <button class="sm" data-mv="1" data-id="${t.id}" ${i < tracks.length - 1 ? '' : 'disabled'}>↓</button> <button class="sm red" data-del="${t.id}">Delete</button></td></tr>`).join('') : '<tr><td class="muted">No songs yet. Upload some above.</td></tr>';
}
const preview = new Audio();
$('#music').onclick = async (e) => {
  const p = e.target.closest('[data-play]'); if (p) { const t = tracks.find(x => x.id === p.dataset.play); if (preview.dataset.id === t.id && !preview.paused) { preview.pause(); p.textContent = '▶ Preview'; return; } document.querySelectorAll('[data-play]').forEach(b => b.textContent = '▶ Preview'); preview.src = t.url; preview.dataset.id = t.id; preview.play(); p.textContent = '■ Stop'; return; }
  const m = e.target.closest('[data-mv]'); if (m) { await api('/music/' + m.dataset.id, { method: 'PUT', body: { move: +m.dataset.mv } }); return loadMusic(); }
  const d = e.target.closest('[data-del]'); if (d) { if (!confirm('Delete this song from the server?')) return; if (preview.dataset.id === d.dataset.del) preview.pause(); await api('/music/' + d.dataset.del, { method: 'DELETE' }); loadMusic(); }
};
$('#music').onchange = async (e) => { const s = e.target.closest('[data-slot]'); if (!s) return; try { await api('/music/' + s.dataset.slot, { method: 'PUT', body: { slot: s.value } }); toast('Saved'); } catch (err) { toast(err.message); } };
$('#mFile').onchange = async (e) => {
  const files = [...e.target.files]; e.target.value = '';
  for (const [i, f] of files.entries()) {
    $('#mMsg').textContent = `Uploading ${i + 1} of ${files.length}: ${f.name}…`;
    const type = f.type || (/\.m4a$/i.test(f.name) ? 'audio/mp4' : /\.mp3$/i.test(f.name) ? 'audio/mpeg' : /\.aac$/i.test(f.name) ? 'audio/aac' : '');
    try { await api('/music', { method: 'POST', body: f, headers: { 'content-type': type, 'x-slot': $('#mSlot').value, 'x-name': encodeURIComponent(f.name) } }); }
    catch (err) { toast(f.name + ': ' + err.message); }
  }
  $('#mMsg').textContent = ''; loadMusic();
};

// ---------- sets ----------
function renderSets() {
  $('#sets').innerHTML = sets.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="muted">${s.questions.length} questions</td><td style="text-align:right"><button class="sm" data-edit="${esc(s.id)}">Edit</button></td></tr>`).join('') || '<tr><td class="muted">No sets yet.</td></tr>';
}
$('#sets').onclick = (e) => { const b = e.target.closest('[data-edit]'); if (b) openSet(JSON.parse(JSON.stringify(sets.find(s => s.id === b.dataset.edit)))); };
$('#newSet').onclick = () => openSet({ id: 'set-' + Date.now().toString(36), name: 'New set', questions: [] });
function openSet(s) { cur = s; $('#editor').hidden = false; $('#sName').value = s.name; resetForm(); renderQs(); $('#editor').scrollIntoView({ behavior: 'smooth' }); }
function renderQs() {
  $('#qCount').textContent = cur.questions.length;
  $('#qList').innerHTML = cur.questions.map((q, i) => `<tr><td class="muted">${i + 1}</td><td>${esc(q.q)}<div class="q-choices">${q.choices.map((c, k) => k === q.answer ? `<b>✓ ${esc(c)}</b>` : esc(c)).join(' · ')}</div>${q.cat ? `<span class="muted" style="font-size:13px">${esc(q.cat)}</span>` : ''}</td><td style="text-align:right;white-space:nowrap"><button class="sm" data-qe="${i}">Edit</button> <button class="sm red" data-qd="${i}">Delete</button></td></tr>`).join('') || '<tr><td class="muted">No questions yet. Add some below.</td></tr>';
}
$('#qList').onclick = (e) => {
  const ed = e.target.closest('[data-qe]'), del = e.target.closest('[data-qd]');
  if (del) { cur.questions.splice(+del.dataset.qd, 1); renderQs(); }
  if (ed) { editIdx = +ed.dataset.qe; const q = cur.questions[editIdx]; $('#fQ').value = q.q; $('#fEx').value = q.explain || ''; $('#fCat').value = q.cat || ''; choiceRows(q.choices, q.answer); $('#fSave').textContent = 'Update question'; $('#qFormTitle').textContent = `Edit question ${editIdx + 1}`; $('#fCancel').hidden = false; $('#qForm').scrollIntoView({ behavior: 'smooth' }); }
};
function choiceRows(ch = ['', '', '', ''], ans = 0) { $('#fCh').innerHTML = ch.map((c, i) => `<div class="ch"><input type="radio" name="ans" value="${i}" ${i === ans ? 'checked' : ''} aria-label="correct"><input class="chv" maxlength="160" value="${esc(c)}" placeholder="Choice ${'ABCDEF'[i]}"></div>`).join(''); }
function resetForm() { editIdx = -1; $('#fQ').value = $('#fEx').value = $('#fCat').value = ''; choiceRows(); $('#fSave').textContent = 'Add question'; $('#qFormTitle').textContent = 'Add a question'; $('#fCancel').hidden = true; }
$('#fCancel').onclick = resetForm;
$('#fAddCh').onclick = () => { const n = $('#fCh').children.length; if (n >= 6) return toast('Six choices at most'); const vals = [...document.querySelectorAll('.chv')].map(i => i.value); const a = +(document.querySelector('[name=ans]:checked') || {}).value || 0; choiceRows([...vals, ''], a); };
$('#fSave').onclick = () => {
  const vals = [...document.querySelectorAll('.chv')].map(i => i.value.trim()); const a = +(document.querySelector('[name=ans]:checked') || {}).value || 0;
  if (!$('#fQ').value.trim()) return toast('Write the question');
  if (!vals[a]) return toast('The correct choice is empty');
  const keep = vals.map((v, i) => [v, i]).filter(([v]) => v); if (keep.length < 2) return toast('Give at least two choices');
  const q = { id: editIdx >= 0 ? cur.questions[editIdx].id : undefined, q: $('#fQ').value.trim(), choices: keep.map(k => k[0]), answer: keep.findIndex(k => k[1] === a), explain: $('#fEx').value.trim(), cat: $('#fCat').value.trim() };
  if (editIdx >= 0) cur.questions[editIdx] = q; else cur.questions.push(q);
  resetForm(); renderQs(); toast('Added. Remember to save the set.');
};
$('#sSave').onclick = async () => {
  cur.name = $('#sName').value.trim() || cur.name;
  try { const s = await api('/sets/' + encodeURIComponent(cur.id), { method: 'PUT', body: cur }); cur = s; await loadSets(); renderSets(); renderQs(); toast(`Saved ${s.questions.length} questions`); } catch (e) { toast(e.message); }
};
$('#sDel').onclick = async () => { if (!confirm(`Delete “${cur.name}”?`)) return; await api('/sets/' + encodeURIComponent(cur.id), { method: 'DELETE' }); $('#editor').hidden = true; await loadSets(); renderSets(); };
$('#bulkGo').onclick = () => {
  const txt = $('#bulk').value.trim(); if (!txt) return; let added = 0, bad = 0;
  try { const j = JSON.parse(txt); const qs = Array.isArray(j) ? j : j.questions || (j.sets || []).flatMap(s => s.questions); for (const q of qs) if (q && q.q && Array.isArray(q.choices)) { cur.questions.push({ q: q.q, choices: q.choices, answer: +q.answer || 0, explain: q.explain || '', cat: q.cat || '' }); added++; } }
  catch {
    for (const line of txt.split(/\r?\n/)) {
      if (!line.trim()) continue; const f = (line.includes('\t') ? line.split('\t') : line.split('|')).map(s => s.trim());
      if (/^question$/i.test(f[0])) continue;
      // the "correct" column is the first field after the choices that looks like A–F or 1–6
      let ci = -1; for (let k = 3; k < f.length; k++) if (/^([A-Fa-f]|[1-6])$/.test(f[k])) { ci = k; break; }
      if (ci < 0) { bad++; continue; }
      const choices = f.slice(1, ci).filter(Boolean); const v = f[ci]; const answer = /\d/.test(v) ? +v - 1 : v.toUpperCase().charCodeAt(0) - 65;
      if (choices.length < 2 || answer < 0 || answer >= choices.length) { bad++; continue; }
      cur.questions.push({ q: f[0], choices: choices.slice(0, 6), answer, explain: f[ci + 1] || '', cat: f[ci + 2] || '' }); added++;
    }
  }
  renderQs(); $('#bulkMsg').textContent = `Added ${added}${bad ? `, skipped ${bad} line${bad > 1 ? 's' : ''} I could not read` : ''}. Save the set to keep them.`; if (added) $('#bulk').value = '';
};

// ---------- results ----------
let hist = [];
async function loadHist() {
  hist = await api('/history');
  $('#hist').innerHTML = hist.length ? '<tr><th>When</th><th>Race</th><th>Drivers</th><th>Winner</th><th></th></tr>' + hist.map((h, i) => `<tr><td>${new Date(h.at).toLocaleString()}</td><td>${esc(h.title)}<div class="muted" style="font-size:13px">${esc(h.setName)} · ${h.cpCount} CP</div></td><td>${h.players.length}</td><td>${h.players[0] ? esc(h.players[0].emoji + ' ' + h.players[0].name) : ''}</td><td style="text-align:right;white-space:nowrap"><button class="sm" data-h="${i}">View</button> <button class="sm" data-csv="${i}">CSV</button> <button class="sm red" data-hd="${i}">Delete</button></td></tr>`).join('') : '<tr><td class="muted">No finished races yet.</td></tr>';
}
$('#hist').onclick = async (e) => {
  const v = e.target.closest('[data-h]'), c = e.target.closest('[data-csv]'), d = e.target.closest('[data-hd]');
  if (v) showHist(hist[+v.dataset.h]);
  if (c) csv(hist[+c.dataset.csv]);
  if (d && confirm('Delete this result?')) { await api('/history/' + encodeURIComponent(hist[+d.dataset.hd].id), { method: 'DELETE' }); loadHist(); $('#histOne').hidden = true; }
};
function showHist(h) {
  const box = $('#histOne'); box.hidden = false;
  box.innerHTML = `<h2 class="disp">${esc(h.title)} · ${new Date(h.at).toLocaleString()}</h2>
  <table><tr><th>#</th><th>Driver</th><th>Time</th><th>First try</th><th>Misses</th></tr>${h.players.map(p => `<tr><td>${p.place}</td><td>${esc(p.emoji)} ${esc(p.name)}</td><td>${p.finished ? fmtT(p.timeMs) : `DNF · ${p.cleared}/${h.cpCount} CP`}</td><td>${p.results.filter(r => r.attempts === 1).length}/${p.results.length}</td><td>${p.results.reduce((n, r) => n + r.attempts - 1, 0)}</td></tr>`).join('')}</table>
  <h2 class="disp" style="margin-top:18px">Questions, hardest first</h2>
  <table><tr><th>Question</th><th>First try</th><th>Most picked wrong answer</th></tr>${h.questions.map(q => { const pct = q.asked ? Math.round(q.firstTry / q.asked * 100) : 0; const w = Object.entries(q.wrong).sort((a, b) => b[1] - a[1])[0]; return `<tr><td>${esc(q.q)}<div style="color:var(--lime);font-size:14px">✓ ${esc(q.answer)}</div></td><td><div class="bar"><i style="width:${pct}%"></i></div>${pct}% of ${q.asked}</td><td>${w ? `${esc(w[0])} (${w[1]})` : '<span class="muted">none</span>'}</td></tr>`; }).join('')}</table>`;
  box.scrollIntoView({ behavior: 'smooth' });
}
function csv(h) {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const qmap = new Map(h.questions.map(x => [x.qid, x]));
  const rows = [['Place', 'Driver', 'Finished', 'Time (s)', 'Checkpoint', 'Question', 'Attempts', 'Wrong answers picked', 'Seconds to answer']];
  for (const p of h.players) for (const r of p.results.length ? p.results : [null]) rows.push([p.place, p.name, p.finished ? 'yes' : 'no', p.timeMs != null ? (p.timeMs / 1000).toFixed(1) : '', r ? r.cp + 1 : '', r ? (qmap.get(r.qid) || {}).q : '', r ? r.attempts : '', r ? r.wrong.join(' / ') : '', r ? (r.ms / 1000).toFixed(1) : '']);
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `kia-quiz-race-${h.code}.csv`; a.click();
}

// ---------- backup ----------
$('#exp').onclick = async () => { const j = await api('/export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 1)], { type: 'application/json' })); a.download = 'kia-quiz-race-backup.json'; a.click(); };
$('#imp').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const j = await api('/import', { method: 'POST', body: await f.text() }); await loadSets(); toast(`Restored ${j.sets} set(s)`); } catch (err) { toast(err.message); } e.target.value = ''; };

if (token) api('/me').then(signedIn).catch(() => signOut()); else signOut();
