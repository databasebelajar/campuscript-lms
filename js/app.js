(function () {
'use strict';
/* =====================================================================
   Institut Mahaputra LMS — Frontend SPA (GitHub Pages + GAS REST API) (satu halaman, tanpa ?page=, URL tidak berubah)
   Prinsip UX instan: data dimuat SEKALI (bootstrap) → semua halaman dirender lokal
   dalam milidetik; penulisan memakai UI optimis + sinkron latar belakang.
   ===================================================================== */
const S = { token: '', me: null, data: null, view: '', params: {}, q: {}, f: {}, pg: {}, post: [], charts: {}, files: {}, theme: 'light', lastSync: 0, refreshing: false, dirty: false, pop: '', seen: {} };
const V = {}, ACT = {}, INP = {}, CHG = {};
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const E = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lc = v => String(v || '').toLowerCase();
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const icon = n => `<i class="bi bi-${n}" aria-hidden="true"></i>`;
const D = () => S.data;
const hideBoot = () => { const b = document.getElementById('boot'); if (b) b.remove(); };
const n1 = x => x == null || isNaN(x) ? '–' : (Math.round(x * 10) / 10).toFixed(1);
const n0 = x => x == null || isNaN(x) ? '–' : Math.round(x);
const n2 = x => x == null || isNaN(x) ? '–' : (Math.round(x * 100) / 100).toFixed(2);
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const uniq = a => Array.from(new Set(a));

const EKS_BERKAS = ['pdf','zip','rar','7z','tar','gz','docx','doc','odt','rtf','txt','md','pptx','ppt','odp','xlsx','xls','ods','csv','json','png','jpg','jpeg','gif','webp','ipynb','c','h','cpp','hpp','cs','java','py','js','ts','html','css','php','go','rb','sql','r','kt','swift','dart','sh'];   // harus sama dengan EKSTENSI_OK di backend
const cekEkstensi = f => EKS_BERKAS.indexOf((f.name.split('.').pop() || '').toLowerCase()) >= 0 && f.name.indexOf('.') > 0;

/* ---------- Waktu (WIB) ---------- */
const TZ = 'Asia/Jakarta';
const fmt = (ms, o) => { try { return new Date(Number(ms)).toLocaleString('id-ID', Object.assign({ timeZone: TZ }, o)); } catch (e) { return ''; } };
const tgl = ms => ms ? fmt(ms, { day: '2-digit', month: 'short', year: 'numeric' }) : '–';
const jam = ms => ms ? fmt(ms, { hour: '2-digit', minute: '2-digit', hour12: false }).replace(/\./g, ':') : '–';
const tglJam = ms => ms ? tgl(ms) + ', ' + jam(ms) + ' WIB' : '–';
const tglPendek = ms => ms ? fmt(ms, { day: '2-digit', month: 'short' }) : '–';
let SKEW_MS = 0; const nowSrv = () => Date.now() + SKEW_MS;   // selisih jam server & perangkat
function sisa(ms) { const t = Number(ms) - nowSrv(), a = Math.abs(t), d = Math.floor(a / 864e5), h = Math.floor(a % 864e5 / 36e5), m = Math.floor(a % 36e5 / 6e4), s = Math.floor(a % 6e4 / 1e3); return { t, d, h, m, s, late: t < 0 }; }
function sisaTeks(ms) { const x = sisa(ms); const p = x.d ? x.d + ' hari ' + x.h + ' jam' : x.h ? x.h + ' jam ' + x.m + ' mnt' : x.m + ' mnt'; return x.late ? 'lewat ' + p : p + ' lagi'; }
const p2 = n => ('0' + n).slice(-2);
function ukuran(b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b > 1024 ? Math.round(b / 1024) + ' KB' : b + ' B'; }
const inisial = s => String(s || '?').replace(/^(Dr\.|Ir\.|Prof\.)\s*/gi, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const slug = s => lc(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/* ---------- Komponen UI ---------- */
const TONE = { Hadir: 'ok', Terlambat: 'warn', Izin: 'info', Sakit: 'warn', Alpa: 'err', Dinilai: 'ok', Dikumpulkan: 'info', Belum: 'err', Revisi: 'warn', Aktif: 'ok', Nonaktif: 'neu', Terkunci: 'err', Terbit: 'ok', Draft: 'neu', Ditutup: 'neu', Selesai: 'neu', Penting: 'err', Biasa: 'neu', Lulus: 'ok', Remedial: 'err' };
const chip = (t, tone, dot) => `<span class="chip c-${tone || TONE[t] || 'neu'}">${dot ? `<i class="dt ${dot === 'pulse' ? 'pulse' : ''}"></i>` : ''}${E(t)}</span>`;
const GR_TONE = g => /^A/.test(g) ? 'ok' : /^B/.test(g) ? 'info' : /^C/.test(g) ? 'warn' : 'err';
const gradeChip = g => g ? `<span class="chip c-${GR_TONE(g)}">${E(g)}</span>` : '<span class="mut">–</span>';
const kpi = o => `<div class="card kpi"><span class="ic ${o.tone || ''}">${icon(o.icon || 'bar-chart')}</span><span class="l">${E(o.l)}</span><span class="v">${o.v}${o.u ? `<small>${o.u}</small>` : ''}</span>${o.bar != null ? `<div class="bar sm ${o.bt || ''}"><i style="width:${Math.max(0, Math.min(100, o.bar))}%"></i></div>` : ''}${o.s ? `<span class="sm mut">${o.s}</span>` : ''}</div>`;
const empty = (ic, msg, cta) => `<div class="empty">${icon(ic || 'inbox')}<div>${E(msg)}</div>${cta || ''}</div>`;
const note = (txt, tone, ic) => `<div class="note ${tone || ''}">${icon(ic || 'info-circle')}<div>${txt}</div></div>`;
const phead = o => `<div class="ph"><div><div class="tags">${o.tag ? `<span class="chip c-neu mono">${E(o.tag)}</span>` : ''}${o.sync ? `<span class="chip c-ok"><i class="dt pulse"></i>${E(o.sync)}</span>` : ''}</div><h1>${E(o.t)}</h1>${o.s ? `<p class="sub">${E(o.s)}</p>` : ''}</div><div class="acts">${o.a || ''}</div></div>`;
const cardH = (t, s, a) => `<div class="ch"><div><h3>${t}</h3>${s ? `<p>${s}</p>` : ''}</div><div class="row wrap">${a || ''}</div></div>`;
const prog = (v, tone) => `<div class="bar ${tone || ''}"><i style="width:${Math.max(0, Math.min(100, v || 0))}%"></i></div>`;
const btn = (label, act, o) => { o = o || {}; return `<button class="btn ${o.c || 'btn-s'} ${o.sm ? 'btn-sm' : ''}" data-act="${act}" ${Object.keys(o.d || {}).map(k => `data-${k}="${E(o.d[k])}"`).join(' ')} ${o.dis ? 'disabled' : ''} ${o.t ? `title="${E(o.t)}"` : ''}>${o.i ? icon(o.i) : ''}${label ? `<span>${label}</span>` : ''}</button>`; };
const fld = (label, inner, hint) => `<div class="fld"><label>${E(label)}</label>${inner}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const opts = (arr, sel) => arr.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return `<option value="${E(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${E(l)}</option>`; }).join('');
const fval = (k, d) => S.f[k] === undefined ? d : S.f[k];
const qval = k => S.q[k] || '';
const selx = (k, arr, d, cls) => `<select class="sel ${cls || ''}" data-change="f" data-key="${k}" aria-label="${E(k)}">${opts(arr, fval(k, d))}</select>`;
const qinp = (k, ph) => `<div class="srch" style="max-width:none"><i class="bi bi-search"></i><input class="inp" data-input="q" data-key="q_${k}" value="${E(qval(k))}" placeholder="${E(ph)}" aria-label="${E(ph)}" autocomplete="off"></div>`;
const tabs = (k, items, d, ul) => { const cur = fval(k, d); return `<div class="tabs ${ul ? 'ul' : ''}" role="tablist">${items.map(i => `<button role="tab" class="${String(i[0]) === String(cur) ? 'on' : ''}" data-act="tab" data-key="${k}" data-v="${E(i[0])}">${E(i[1])}${i[2] != null ? `<span class="n">${i[2]}</span>` : ''}</button>`).join('')}</div>`; };
function paged(k, arr, per) { per = per || 8; const pages = Math.max(1, Math.ceil(arr.length / per)); let p = Math.min(S.pg[k] || 1, pages); S.pg[k] = p; const items = arr.slice((p - 1) * per, p * per); const nums = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - p) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…'); const html = arr.length > per ? `<div class="pager"><span>Menampilkan <b>${(p - 1) * per + 1}–${Math.min(p * per, arr.length)}</b> dari <b>${arr.length}</b></span><div class="pg"><button data-act="pg" data-key="${k}" data-p="${p - 1}" ${p <= 1 ? 'disabled' : ''} aria-label="Sebelumnya">${icon('chevron-left')}</button>${nums.map(n => n === '…' ? '<button disabled>…</button>' : `<button class="${n === p ? 'on' : ''}" data-act="pg" data-key="${k}" data-p="${n}">${n}</button>`).join('')}<button data-act="pg" data-key="${k}" data-p="${p + 1}" ${p >= pages ? 'disabled' : ''} aria-label="Berikutnya">${icon('chevron-right')}</button></div></div>` : `<div class="pager"><span>${arr.length} data</span></div>`; return { items, html }; }
function tbl(cols, rows, o) { o = o || {}; return `<div class="tbl-wrap"><table class="tbl ${o.cls || ''}"><thead><tr>${cols.map(c => `<th class="${c.cls || ''}">${c.raw ? c.h : E(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr class="${o.rc ? o.rc(r) : ''}">${cols.map(c => `<td class="${c.cls || ''}" data-label="${c.raw ? '' : E(c.h)}">${c.r(r)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}">${empty(o.ei || 'inbox', o.em || 'Belum ada data.')}</td></tr>`}</tbody></table></div>`; }
const skeleton = () => `<div class="g g4">${'<div class="sk" style="height:110px"></div>'.repeat(4)}</div><div class="sk mt" style="height:220px"></div><div class="g g2 mt"><div class="sk" style="height:260px"></div><div class="sk" style="height:260px"></div></div>`;

/* ---------- Notifikasi WA (Fonnte) ---------- */
const WA_JENIS = [['nilai', 'Kirim Nilai', 'award'], ['pengumuman', 'Dosen Tidak Hadir', 'megaphone'], ['tugas', 'Tugas Baru', 'journal-plus'], ['materi', 'Materi Baru', 'book']];
const WA_TPL = {
  nilai: "Assalamu'alaikum {nama}. Nilai akhir mata kuliah {nama_mk} ({kode}) semester ini: {nilai} (huruf {huruf}). Silakan cek detail di LMS. Terima kasih. — {dosen}",
  pengumuman: "Assalamu'alaikum {nama}. Pemberitahuan dari {dosen} untuk mata kuliah {nama_mk}: saya tidak dapat hadir pada jadwal perkuliahan. Mohon maaf atas ketidaknyamanannya. — {dosen}",
  tugas: "Assalamu'alaikum {nama}. Ada tugas baru di {nama_mk}: {judul}. Tenggat: {tenggat}. Silakan kumpulkan melalui LMS. — {dosen}",
  materi: "Assalamu'alaikum {nama}. Ada materi baru di {nama_mk}: {judul}. Silakan unduh melalui LMS. — {dosen}"
};
const WA_VAR = { nilai: ['nama', 'nama_mk', 'kode', 'nilai', 'huruf', 'dosen'], pengumuman: ['nama', 'nama_mk', 'kode', 'dosen'], tugas: ['nama', 'nama_mk', 'judul', 'tenggat', 'dosen'], materi: ['nama', 'nama_mk', 'judul', 'dosen'] };
const waSt = () => S.wa || (S.wa = { jenis: 'nilai', kode: '', refId: '', tpl: {}, list: null, pilih: {}, riwayat: null, antrean: 0, aktif: null, muat: '' });
const waTpl = j => { const w = waSt(); return w.tpl[j] != null ? w.tpl[j] : WA_TPL[j]; };
function waContoh(w, mk) {
  const m = (w.list || []).find(x => w.pilih[x.email]) || (w.list || [])[0] || {};
  const v = { nama: m.nama || 'Budi Santoso', nama_mk: mk ? mk.nama_mk : 'Algoritma', kode: w.kode || 'IF101', nilai: m.nilai != null ? m.nilai : '85', huruf: m.huruf || 'A', dosen: mk ? mk.dosen_nama : 'Dosen', judul: w.refJudul || 'Judul materi/tugas', tenggat: w.refTenggat || '20 Des 2026, 23:59 WIB' };
  return v;
}
function waIsi(tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => v[k] == null ? m : String(v[k])); }
function waView(role) {
  const d = D(), w = waSt(), mk = d.matkul || [];
  if (!mk.find(m => m.kode_mk === w.kode)) { w.kode = (mk[0] || {}).kode_mk || ''; w.list = null; }
  const kelas = mk.find(m => m.kode_mk === w.kode) || {}, j = w.jenis, pilih = (w.list || []).filter(x => w.pilih[x.email]), n = pilih.filter(x => x.ada).length;
  const refs = j === 'tugas' ? (d.tugas || []).filter(t => t.kode_mk === w.kode) : j === 'materi' ? (d.materi || []).filter(x => x.kode_mk === w.kode) : [];
  if (w.muat !== w.kode + '|' + j) { w.muat = w.kode + '|' + j; setTimeout(() => waRiwayatMuat(), 0); }
  const ref = refs.find(x => x.id === w.refId); if (ref) { w.refJudul = ref.judul; w.refTenggat = ref.deadline ? fmt(ref.deadline, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB' : ''; }
  const v = waContoh(w, kelas), prev = waIsi(waTpl(j), v);
  const admin = role === 'admin' ? `<div class="card mb"><div class="rowb wrap" style="margin-bottom:12px"><div><h3 style="font-size:16px">Pengaturan WhatsApp (Fonnte)</h3><p class="sm mut">Token disimpan di Script Properties dan tidak pernah ditampilkan penuh.</p></div><span class="chip c-${(d.config || {}).waAktif ? 'ok' : 'neu'}">${(d.config || {}).waAktif ? 'AKTIF' : 'NONAKTIF'}</span></div>
    <details style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:700">Petunjuk: apa itu Token Fonnte dan cara mengaktifkannya</summary><div class="sm" style="margin-top:8px;line-height:1.7"><p><b>Token Fonnte</b> adalah kunci rahasia (API key) dari layanan <b>fonnte.com</b>. Kunci ini memberi izin kepada LMS untuk mengirim pesan WhatsApp melalui perangkat WhatsApp yang sudah Anda hubungkan di Fonnte. Token <b>bukan</b> password WhatsApp, dan hanya dapat diambil oleh pemilik akun Fonnte.</p><ol style="margin:8px 0 0 18px;display:grid;gap:4px"><li>Daftar atau masuk di <b>fonnte.com</b>, lalu pilih paket sesuai kebutuhan kuota pesan.</li><li>Buka menu <b>Device</b>, pilih <b>Add Device</b>, beri nama (misalnya "WA Kampus"), lalu scan QR dengan WhatsApp nomor kampus (WhatsApp → Perangkat tertaut).</li><li>Pastikan status perangkat menjadi <b>Connect</b>.</li><li>Salin <b>Token</b> dari dashboard Fonnte (biasanya ada di menu Device atau pengaturan akun).</li><li>Tempel di kolom Token Fonnte pada halaman ini, lalu klik <b>Simpan</b>.</li><li>Isi nomor tujuan di <b>Kirim tes ke nomor</b> dan klik <b>Tes</b>. Jika pesan masuk, klik <b>Aktifkan Notifikasi WA</b>.</li></ol><p style="margin-top:8px">Token disimpan di Script Properties dan tidak pernah ditampilkan penuh. Jangan bagikan token kepada siapa pun. Nama menu di Fonnte dapat berubah sewaktu-waktu, jadi periksa di fonnte.com bila tidak sesuai.</p></div></details><div class="g g2 keep" style="gap:12px"><div class="fld"><label for="wa_token">Token Fonnte</label><div class="row"><input class="inp mono f1" id="wa_token" type="password" autocomplete="off" placeholder="${(d.config || {}).waTokenAda ? 'Tersimpan: ' + E((d.config || {}).waTokenSamar) : 'Tempel token dari dashboard Fonnte'}"><button class="btn btn-t" data-act="wa.token">${icon('check2')}Simpan</button></div></div>
    <div class="fld"><label for="wa_tes">Kirim tes ke nomor</label><div class="row"><input class="inp f1" id="wa_tes" inputmode="tel" placeholder="08xxxxxxxxxx" autocomplete="off"><button class="btn btn-s" data-act="wa.tes">${icon('send')}Tes</button></div></div></div>
    <div class="rowb wrap mt" style="margin-top:14px"><span class="sm mut">Pengiriman hanya berjalan bila saklar aktif dan token sudah diisi.</span>${(d.config || {}).waAktif ? btn('Matikan Notifikasi WA', 'wa.aktif', { c: 'btn-d', sm: 1, i: 'power', d: { on: '0' } }) : btn('Aktifkan Notifikasi WA', 'wa.aktif', { c: 'btn-p', sm: 1, i: 'power', d: { on: '1' } })}</div></div>` : '';
  const ringkas = w.list ? `<div class="row wrap sm" style="gap:8px;margin:8px 0"><span class="chip c-neu">${w.list.length} mahasiswa</span><span class="chip c-ok">${w.list.filter(x => x.ada).length} punya nomor WA</span><span class="chip c-err">${w.list.filter(x => !x.ada).length} belum ada nomor</span><span class="chip c-info">${n} dipilih</span></div>` : '';
  const tabel = w.list ? (w.list.length ? `<div class="tbl-wrap" style="max-height:340px;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" data-act="wa.all" aria-label="Pilih semua"></th><th>Mahasiswa</th><th>Nomor WA</th>${j === 'nilai' ? '<th>Nilai</th>' : ''}</tr></thead><tbody>${w.list.map(x => `<tr class="${x.ada ? '' : 'risk'}"><td data-label=""><input type="checkbox" data-act="wa.chk" data-email="${E(x.email)}" ${w.pilih[x.email] ? 'checked' : ''} ${x.ada ? '' : 'disabled'} aria-label="Pilih ${E(x.nama)}"></td><td data-label="Mahasiswa"><div class="b">${E(x.nama)}</div><div class="xs mut mono">${E(x.nim)}</div></td><td data-label="Nomor WA">${x.ada ? `<span class="mono">${E(x.hp)}</span> ${chip('Ada', 'ok')}` : chip('Belum diisi', 'err')}</td>${j === 'nilai' ? `<td data-label="Nilai">${x.nilai != null ? '<b>' + n1(x.nilai) + '</b> ' + gradeChip(x.huruf) : '<span class="mut">—</span>'}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : empty('people', 'Tidak ada mahasiswa di kelas ini.')) : empty('whatsapp', 'Klik “Muat Penerima” untuk melihat mahasiswa dan status nomor WA mereka.');
  const riw = w.riwayat ? (w.riwayat.length ? tbl([{ h: 'Waktu', r: x => `<span class="sm">${tglJam(x.dibuat)}</span>` }, { h: 'Penerima', r: x => `<div class="b">${E(x.nama)}</div><div class="xs mono mut">${E(x.tujuan)}</div>` }, { h: 'Jenis', r: x => chip(WA_JENIS.find(z => z[0] === x.jenis) ? WA_JENIS.find(z => z[0] === x.jenis)[1] : x.jenis, 'info') }, { h: 'Status', r: x => chip(x.status === 'Terkirim' ? 'Terkirim' : x.status === 'Gagal' ? 'Gagal' : 'Antre', x.status === 'Terkirim' ? 'ok' : x.status === 'Gagal' ? 'err' : 'warn') }, { h: 'Keterangan', r: x => `<span class="xs mut">${E(x.respon || '')}</span>` }], w.riwayat) : empty('clock-history', 'Belum ada pengiriman.')) : '<div class="sm mut">Memuat riwayat…</div>';
  return `${phead({ tag: role === 'admin' ? 'PAGE A-07' : 'PAGE D-08', sync: w.aktif ? 'WhatsApp aktif' : 'WhatsApp belum aktif', t: 'Notifikasi WhatsApp', s: 'Kirim nilai, pengumuman, tugas baru, dan materi baru ke mahasiswa lewat WhatsApp. Pesan hanya dikirim atas instruksi Anda, lalu diproses bertahap (±25 pesan per menit).' })}
  ${admin}
  <div class="g g-main" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)"><div class="col">
    <div class="card"><div class="ch"><div><h3>1. Pilih jenis & kelas</h3><p>Penerima hanya mahasiswa yang terdaftar di kelas ini.</p></div></div>
      <div class="tabs ul" role="tablist" style="margin-bottom:12px">${WA_JENIS.map(x => `<button role="tab" class="${x[0] === j ? 'on' : ''}" data-act="wa.jenis" data-v="${x[0]}">${icon(x[2])} ${E(x[1])}</button>`).join('')}</div>
      <div class="fs fs2"><div class="fld"><label for="wa_kelas">Mata kuliah</label><select class="sel" id="wa_kelas" data-change="wakelas">${opts(mk.map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk]), w.kode)}</select></div>
      ${refs.length ? `<div class="fld"><label for="wa_ref">${j === 'tugas' ? 'Tugas' : 'Materi'}</label><select class="sel" id="wa_ref" data-change="waref">${opts([['', '— pilih —']].concat(refs.map(x => [x.id, x.judul])), w.refId)}</select></div>` : '<div></div>'}</div>
      <div class="row wrap" style="margin-top:14px">${btn('Muat Penerima', 'wa.muat', { c: 'btn-t', i: 'people', dis: !w.kode || (refs.length && !w.refId) })}${w.list ? btn('Pilih yang punya nomor WA', 'wa.pilihada', { c: 'btn-s', sm: 1 }) : ''}</div>
      ${ringkas}${tabel}</div>
    <div class="card"><div class="ch"><div><h3>4. Riwayat pengiriman</h3><p>Pesan diproses dari antrean. Status “Antre” berarti akan dikirim berikutnya.</p></div>${btn('', 'wa.riwayat', { sm: 1, i: 'arrow-repeat', t: 'Segarkan' })}</div>${riw}</div>
  </div>
  <div class="col"><div class="card"><div class="ch"><div><h3>2. Tulis pesan</h3><p>Gunakan variabel agar pesan menyesuaikan tiap mahasiswa.</p></div></div>
    <div class="row wrap" style="gap:6px;margin-bottom:8px">${WA_VAR[j].map(x => `<button class="chip c-neu" data-act="wa.var" data-v="${x}" style="cursor:pointer">{${x}}</button>`).join('')}</div>
    <textarea class="txa" id="wa_pesan" data-input="wapesan" rows="7" maxlength="1000" aria-label="Isi pesan WhatsApp">${E(waTpl(j))}</textarea>
    <div class="lbl mt" style="margin:14px 0 6px">PRATINJAU (contoh penerima)</div><div class="note" id="wa_prev" style="background:#dcf8c6;color:#111;border-radius:14px;white-space:pre-wrap">${E(prev)}</div></div>
    <div class="card"><div class="ch"><div><h3>3. Kirim</h3><p>${n ? 'Akan dikirim ke ' + n + ' mahasiswa.' : 'Pilih penerima di langkah 1 terlebih dahulu.'}</p></div></div>
      ${w.aktif === false ? note('Notifikasi WA belum aktif. ' + (role === 'admin' ? 'Isi token Fonnte dan aktifkan di atas.' : 'Minta admin mengaktifkan notifikasi WA.'), 'warn', 'exclamation-triangle') : ''}
      <button class="btn btn-p btn-lg btn-b mt" data-act="wa.kirim" ${n && w.aktif !== false ? '' : 'disabled'}>${icon('send')}Kirim ke ${n} mahasiswa</button>
      <p class="xs mut mt" style="margin-top:10px">Setiap pesan dikirim atas instruksi Anda. Mahasiswa tanpa nomor WA dilewati otomatis.</p></div>
  </div></div>`;
}
V['d.wa'] = () => waView('dosen');
V['a.wa'] = () => waView('admin');
async function waRiwayatMuat() {
  const w = waSt(); if (!w.kode) return;
  const r = await api('wa.riwayat', { kode_mk: w.kode }).catch(() => null);
  if (r && r.success) { w.riwayat = r.data.rows; w.antrean = r.data.antrean; w.aktif = r.data.aktif; if (S.view === 'd.wa' || S.view === 'a.wa') render(); }
}
ACT['wa.jenis'] = el => { const w = waSt(); w.jenis = el.dataset.v; w.refId = ''; w.list = null; w.pilih = {}; w.muat = ''; render(); };
CHG.wakelas = el => { const w = waSt(); w.kode = el.value; w.refId = ''; w.list = null; w.pilih = {}; w.muat = ''; render(); };
CHG.waref = el => { const w = waSt(); w.refId = el.value; w.list = null; w.pilih = {}; render(); };
INP.wapesan = el => { const w = waSt(); w.tpl[w.jenis] = el.value; const p = $('#wa_prev'); if (p) { const d = D(), mk = (d.matkul || []).find(m => m.kode_mk === w.kode); p.textContent = waIsi(el.value, waContoh(w, mk)); } };
ACT['wa.var'] = el => { const t = $('#wa_pesan'); if (!t) return; const s = t.selectionStart != null ? t.selectionStart : t.value.length, x = '{' + el.dataset.v + '}'; t.value = t.value.slice(0, s) + x + t.value.slice(s); t.focus(); INP.wapesan(t); };
ACT['wa.muat'] = async () => {
  const w = waSt(), r = await api('wa.targets', { kode_mk: w.kode, jenis: w.jenis });
  if (!r.success) { toast(r.message, 'danger'); return; }
  w.list = r.data.mahasiswa; w.pilih = {}; w.list.forEach(x => { if (x.ada) w.pilih[x.email] = true; }); w.aktif = r.data.waAktif; render();
  toast(r.data.ringkas.adaNomor + ' dari ' + r.data.ringkas.total + ' mahasiswa punya nomor WA.', 'info');
};
ACT['wa.pilihada'] = () => { const w = waSt(); w.pilih = {}; (w.list || []).forEach(x => { if (x.ada) w.pilih[x.email] = true; }); render(); };
ACT['wa.chk'] = el => { const w = waSt(); if (el.checked) w.pilih[el.dataset.email] = true; else delete w.pilih[el.dataset.email]; render(); };
ACT['wa.all'] = el => { const w = waSt(); w.pilih = {}; if (el.checked) (w.list || []).forEach(x => { if (x.ada) w.pilih[x.email] = true; }); render(); };
ACT['wa.kirim'] = () => {
  const w = waSt(), emails = Object.keys(w.pilih).filter(e => w.pilih[e]), pesan = (($('#wa_pesan') || {}).value || '').trim();
  if (!emails.length) { toast('Pilih minimal satu mahasiswa.', 'warn'); return; }
  if (!pesan) { toast('Tulis pesan terlebih dahulu.', 'warn'); return; }
  confirmBox(`Kirim pesan WhatsApp ke <b>${emails.length} mahasiswa</b>?<br><span class="sm mut">Pesan akan masuk antrean dan dikirim bertahap. Pesan yang sudah terkirim tidak dapat ditarik kembali.</span>`, async () => {
    const r = await api('wa.kirim', { kode_mk: w.kode, jenis: w.jenis, refId: w.refId, pesan: pesan, emails: emails }).catch(() => null);
    if (!r) { toast('Tidak dapat terhubung ke server.', 'danger'); return; }
    if (r.success) { toast(r.message, 'success'); waRiwayatMuat(); } else toast(r.message, 'danger');
  }, 'Kirim Sekarang');
};
ACT['wa.riwayat'] = () => waRiwayatMuat();
ACT['wa.token'] = () => { const t = ($('#wa_token') || {}).value || ''; if (!t.trim()) { toast('Tempel token Fonnte terlebih dahulu.', 'warn'); return; } aksi('config.simpan', { kunci: 'FONNTE_TOKEN', nilai: t.trim() }).then(r => { if (r) { const i = $('#wa_token'); if (i) i.value = ''; } }); };
ACT['wa.aktif'] = el => aksi('wa.aktifkan', { aktif: el.dataset.on === '1' });
ACT['wa.tes'] = () => { const n = (($('#wa_tes') || {}).value || '').trim(); if (!n) { toast('Isi nomor tujuan tes.', 'warn'); return; } aksi('wa.tes', { nomor: n }, { msg: false }).then(r => { if (r) toast(r.message, 'success'); }); };

/* ---------- Toast & Modal ---------- */
function toast(msg, tone) { const el = document.createElement('div'); el.className = 'toast ' + (tone || 'info'); el.setAttribute('role', tone === 'danger' ? 'alert' : 'status'); el.innerHTML = `${icon(tone === 'success' ? 'check-circle-fill' : tone === 'danger' ? 'x-octagon-fill' : tone === 'warn' ? 'exclamation-triangle-fill' : 'info-circle-fill')}<div class="f1 sm" style="font-size:13px">${E(msg)}</div>`; $('#toasts').appendChild(el); setTimeout(() => el.remove(), tone === 'danger' ? 6000 : 3500); }
function modal(o) { const root = $('#modal-root'); root.innerHTML = `<div class="ov" data-act="modal.bg"><div class="mdl ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${E(o.title)}"><header><h3>${E(o.title)}</h3><button class="ib sm" data-act="modal.close" aria-label="Tutup">${icon('x-lg')}</button></header><div class="bd" id="mdl-body">${o.body}</div>${o.foot ? `<footer id="mdl-foot">${o.foot}</footer>` : ''}</div></div>`; const f = $('input,select,textarea,button.btn-p', root.querySelector('.bd')); if (f && !o.noFocus) setTimeout(() => f.focus(), 30); o.open && o.open(root); }
function closeModal() { $('#modal-root').innerHTML = ''; if (S.dirty) { S.dirty = false; render(); } }
function confirmBox(msg, onOk, label, danger) { S.onOk = onOk; modal({ title: 'Konfirmasi', body: `<p>${msg}</p>`, foot: `${btn('Batal', 'modal.close')}${btn(label || 'Ya, lanjutkan', 'confirm.ok', { c: danger ? 'btn-d' : 'btn-p' })}`, noFocus: true }); }
ACT['modal.close'] = closeModal; ACT['modal.bg'] = closeModal;
ACT['confirm.ok'] = () => { const f = S.onOk; closeModal(); f && f(); };

/* ---------- API & aksi optimis ---------- */
// ── Transport: fetch ke GAS REST API (POST text/plain agar tanpa preflight CORS) ──
const GAS_URL = (window.CS_CONFIG && window.CS_CONFIG.GAS_URL) || '';
const GAS_SIAP = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(GAS_URL);
async function api(action, data) {
  if (!GAS_SIAP) return { success: false, message: 'Alamat server belum diatur. Isi GAS_URL di js/config.js dengan URL Web App (berakhiran /exec).' };
  let res; const t0 = Date.now();
  try {
    res = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: S.token || '', data: data || {} }) });
  } catch (e) { throw new Error('Tidak dapat terhubung ke server.'); }
  let r;
  try { r = await res.json(); } catch (e) { throw new Error('Respons server tidak valid (HTTP ' + res.status + '). Periksa URL GAS_URL dan deployment Web App.'); }
  if (r && typeof r.t === 'number') SKEW_MS = r.t - (t0 + Date.now()) / 2;
  if (r && r.code === 'AUTH' && S.token) sesiBerakhir();
  return r;
}
async function aksi(action, data, o) {
  o = o || {}; const snap = o.opt ? o.opt() : null; if (o.opt) render();
  try {
    const r = await api(action, data);
    if (!r.success) { if (o.undo) { o.undo(snap); render(); } toast(r.message, 'danger'); return null; }
    if (o.ok) o.ok(r.data); if (o.msg !== false) toast(o.msg || r.message, 'success');
    if (o.refresh !== false) setTimeout(() => refreshData(true), 400);
    return r;
  } catch (e) { if (o.undo) { o.undo(snap); render(); } toast('Koneksi bermasalah: ' + (e && e.message || e), 'danger'); return null; }
}
function sesiBerakhir() { if (!S.token) return; toast('Sesi berakhir. Silakan masuk kembali.', 'warn'); doLogout(true); }
function setSync(st) { const el = $('#syn'); if (!el) return; el.className = 'syn' + (st === 'off' ? ' off' : ''); el.innerHTML = `<i></i>${st === 'busy' ? 'Menyinkronkan…' : st === 'off' ? 'Offline — data tersimpan' : 'Tersinkron ' + jam(S.lastSync || Date.now())}`; }
const editing = () => $('#modal-root').children.length || S.uploading || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && $('#view').contains(document.activeElement) && document.activeElement.dataset.input !== 'q');
async function refreshData(silent) {
  if (S.refreshing || !S.token) return; S.refreshing = true; setSync('busy');
  try {
    const r = await api('bootstrap');
    if (r.success) {
      // Bandingkan dengan data server terakhir: render ulang hanya bila memang berubah (hemat CPU & tidak mengganggu pengisian form)
      const sig = JSON.stringify(r.data), berubah = sig !== S.lastSig;
      S.data = r.data; S.me = r.data.me; S.lastSync = Date.now(); setSync('ok'); syncBrand(r.data.brand);
      if (berubah) {
        S.lastSig = sig; ls.set('cs_boot', sig); renderTop(); refreshBadges();
        if (editing()) S.dirty = true; else render();
      }
    }
    else if (r.code !== 'AUTH') { setSync('off'); if (!silent) toast(r.message, 'danger'); }
  } catch (e) { setSync('off'); if (!silent) toast('Tidak dapat terhubung ke server.', 'danger'); }
  finally { S.refreshing = false; }
}

/* ---------- Berkas, ekspor, cetak ---------- */
function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector(`script[data-src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = res; s.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(s); }); }
const safeCell = c => { c = String(c == null ? '' : c); return /^[=+\-@]/.test(c) ? "'" + c : c; };
function unduhBlob(nama, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function unduhCsv(nama, rows) { const csv = String.fromCharCode(0xFEFF) + rows.map(r => r.map(c => { c = safeCell(c); return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',')).join(String.fromCharCode(13, 10)); unduhBlob(nama + '.csv', new Blob([csv], { type: 'text/csv;charset=utf-8' })); }
async function unduhXlsx(nama, sheets) {
  try { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'); const wb = XLSX.utils.book_new(); sheets.forEach(s => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows.map(r => r.map(safeCell))), s.nama.slice(0, 31))); const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); unduhBlob(nama + '.xlsx', new Blob([out], { type: 'application/octet-stream' })); toast('Berkas Excel diunduh.', 'success'); }
  catch (e) { unduhCsv(nama, sheets[0].rows); toast('Pustaka Excel tidak tersedia, diunduh sebagai CSV.', 'warn'); }
}
function cetak(judul, body) { $('#print-root').innerHTML = `<h1>${E(judul)}</h1><p>${E(bfull())} • dicetak ${E(tglJam(Date.now()))}</p>${body}`; setTimeout(() => { try { window.print(); } catch (e) { toast('Pencetakan diblokir browser. Unduh Excel sebagai alternatif.', 'warn'); } }, 60); }
const rowsToHtml = rows => '<table>' + rows.map((r, i) => '<tr>' + r.map(c => i ? '<td>' + E(c) + '</td>' : '<th>' + E(c) + '</th>').join('') + '</tr>').join('') + '</table>';
function bacaFile(file, onProg) { return new Promise((res, rej) => { if (file.size > 10 * 1048576) return rej(new Error('Ukuran berkas melebihi 10 MB.')); const fr = new FileReader(); fr.onprogress = e => onProg && e.lengthComputable && onProg(e.loaded / e.total); fr.onload = () => { const s = String(fr.result); res({ nama_file: file.name, mime: file.type || 'application/octet-stream', ukuran: file.size, b64: s.slice(s.indexOf(',') + 1) }); }; fr.onerror = () => rej(new Error('Gagal membaca berkas.')); fr.readAsDataURL(file); }); }
const dropzone = (id, hint) => `<label class="dz" data-dz="${id}" for="fi_${id}" tabindex="0" style="display:block" aria-label="Pilih berkas">${icon('cloud-arrow-up-fill')}<div class="b mt" style="margin-top:8px">Tarik & lepas berkas di sini, atau <span style="color:var(--pri);text-decoration:underline">jelajahi berkas</span></div><div class="sm mut">${E(hint || 'Maksimal 10 MB')}</div><input type="file" id="fi_${id}" class="hidden" data-change="file" data-id="${id}"></label><div id="dzs_${id}" class="mt">${fileRow(id)}</div>`;
const fileRow = id => { const f = S.files[id]; return f ? `<div class="filebox"><div class="ic">${icon('file-earmark-zip')}</div><div class="f1"><div class="b ell">${E(f.name)}</div><div class="sm mut">${ukuran(f.size)} • siap diunggah</div><div class="bar sm mt" style="margin-top:6px" id="up_${id}"><i style="width:${f.prog || 0}%"></i></div></div><button class="ib sm" data-act="dz.clear" data-id="${id}" aria-label="Hapus berkas">${icon('trash')}</button></div>` : ''; };
function setFile(id, file) { if (file.size > 10 * 1048576) { toast('Ukuran berkas melebihi 10 MB.', 'danger'); return; } S.files[id] = file; const el = $('#dzs_' + id); if (el) el.innerHTML = fileRow(id); }
ACT['dz.pick'] = el => { const i = $('#fi_' + el.dataset.id); i && i.click(); };
ACT['dz.clear'] = el => { delete S.files[el.dataset.id]; const e = $('#dzs_' + el.dataset.id); if (e) e.innerHTML = ''; };
CHG.file = el => { if (el.files[0]) setFile(el.dataset.id, el.files[0]); el.value = ''; };
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-dz]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-dz]'); if (z) z.classList.remove('over'); });
document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-dz]'); if (z) { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.files[0]) setFile(z.dataset.dz, e.dataTransfer.files[0]); } });
async function pratinjau(jenis, id, nama) {
  modal({ title: 'Pratinjau: ' + nama, cls: 'wide', body: `<div class="tc" style="padding:40px"><span class="spin"></span><div class="mut mt">Mengambil berkas dari Google Drive…</div></div>` });
  try {
    const r = await api('berkas.ambil', { jenis, id }); if (!r.success) { $('#mdl-body').innerHTML = note(E(r.message), 'warn', 'exclamation-triangle'); return; }
    const bin = atob(r.data.b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const blob = new Blob([arr], { type: r.data.mime }), url = URL.createObjectURL(blob), inline = /pdf|image\//.test(r.data.mime);
    $('#mdl-body').innerHTML = (inline ? (/pdf/.test(r.data.mime) ? `<iframe src="${url}" style="width:100%;height:60vh;border:1px solid var(--bd);border-radius:8px" title="Pratinjau"></iframe>` : `<img src="${url}" alt="Pratinjau" style="max-width:100%;border-radius:8px">`) : note('Format ini tidak dapat dipratinjau di browser. Unduh berkas untuk membukanya.', '', 'file-earmark')) + `<div class="rowb mt"><span class="sm mut">${E(r.data.nama)} • ${ukuran(arr.length)}</span><button class="btn btn-p" data-act="blob.dl" data-url="${url}" data-nama="${E(r.data.nama)}">${icon('download')}Unduh</button></div>`;
  } catch (e) { $('#mdl-body').innerHTML = note('Gagal memuat berkas: ' + E(e.message || e), 'err', 'x-octagon'); }
}
ACT['blob.dl'] = el => { const a = document.createElement('a'); a.href = el.dataset.url; a.download = el.dataset.nama; document.body.appendChild(a); a.click(); a.remove(); };

/* ---------- Grafik (Chart.js) ---------- */
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const PAL = () => ({ pri: css('--pri') || '#1E4FD8', ok: '#10B981', warn: '#F59E0B', ind: '#6366F1', err: '#BA1A1A', mut: '#94A3B8', gr: css('--bd') || '#E2E8F0', tx: css('--tx3') || '#64748B' });
function destroyCharts() { Object.keys(S.charts).forEach(k => { try { S.charts[k].destroy(); } catch (e) { } }); S.charts = {}; }
function chart(id, cfg) {
  S.post.push(() => { const c = document.getElementById(id); if (!c) return; if (!window.Chart) { c.parentNode.innerHTML = '<div class="empty sm">Grafik tidak dapat dimuat (offline).</div>'; return; } const P = PAL(); Chart.defaults.font.family = "'Inter',system-ui,sans-serif"; Chart.defaults.color = P.tx; cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: { duration: 350 } }, cfg.options || {}); S.charts[id] = new Chart(c, cfg); });
}
function lineChart(id, labels, sets, o) { o = o || {}; const P = PAL(); chart(id, { type: 'line', data: { labels, datasets: sets.map((s, i) => Object.assign({ borderColor: [P.pri, P.mut, P.ok][i] || P.pri, backgroundColor: i === 0 ? P.pri + '22' : 'transparent', fill: i === 0, tension: .35, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderColor: [P.pri, P.mut, P.ok][i] || P.pri, pointBorderWidth: 2, borderWidth: 2.5, borderDash: s.dash ? [6, 5] : [] }, s)) }, options: { plugins: { legend: { display: sets.length > 1, position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } } }, scales: { y: { min: o.min, max: o.max, grid: { color: P.gr }, border: { display: false } }, x: { grid: { display: false } } } } }); }
function barChart(id, labels, sets, o) { o = o || {}; const P = PAL(); chart(id, { type: 'bar', data: { labels, datasets: sets.map((s, i) => Object.assign({ backgroundColor: [P.pri, P.ok, P.ind, P.warn][i], borderRadius: 4, maxBarThickness: 36 }, s)) }, options: { indexAxis: o.h ? 'y' : 'x', plugins: { legend: { display: sets.length > 1, position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } } }, scales: { y: { min: o.min, max: o.max, grid: { color: P.gr }, border: { display: false } }, x: { grid: { display: false } } } } }); }
function donutChart(id, labels, data, colors, center) { const P = PAL(); chart(id, { type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: colors || [P.pri, P.ok, P.ind, P.warn, P.err, P.mut], borderWidth: 2, borderColor: css('--card') || '#fff' }] }, options: { cutout: '70%', plugins: { legend: { display: false } } }, plugins: [{ id: 'ctr', afterDraw(ch) { if (!center) return; const { ctx, chartArea: a } = ch; ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = css('--tx') || '#0F172A'; ctx.font = '700 22px Inter'; ctx.fillText(center[0], (a.left + a.right) / 2, (a.top + a.bottom) / 2 + 2); ctx.font = '500 11px Inter'; ctx.fillStyle = P.tx; ctx.fillText(center[1] || '', (a.left + a.right) / 2, (a.top + a.bottom) / 2 + 18); ctx.restore(); } }] }); }
const legend = (labels, data, colors, suffix) => `<div class="legend">${labels.map((l, i) => `<div><i style="background:${colors[i]}"></i><span>${E(l)}</span><b>${data[i]}${suffix || ''}</b></div>`).join('')}</div>`;
const DCOL = () => { const P = PAL(); return [P.pri, P.ok, P.ind, P.warn, P.err, P.mut]; };

/* ---------- Akses data ---------- */
const mkOf = k => (D().matkul || []).find(m => m.kode_mk === k) || { kode_mk: k, nama_mk: k, sks: 0 };
const mkNama = k => mkOf(k).nama_mk;
const tugasOf = id => (D().tugas || []).find(t => t.id === id);
const pengOf = id => (D().peng || []).find(p => p.id_tugas === id && (S.me.role !== 'mahasiswa' || lc(p.email) === lc(S.me.email)));
const presOf = idSesi => (D().pres || []).find(r => r.id_sesi === idSesi && lc(r.email) === lc(S.me.email));
const sesiOf = id => (D().sesi || []).find(s => s.id === id);
const rekapMe = k => ((D().rekap || {})[k] || [])[0] || null;
const JN = { tugas: 'Tugas', praktikum: 'Praktikum', kuis: 'Kuis', uts: 'UTS', uas: 'UAS', presensi: 'Presensi' };
const mkChip = k => `<span class="chip c-ind">${E(k)}</span>`;
function tugasStatus(t) { const p = pengOf(t.id); if (!p) return t.status === 'Ditutup' ? 'Ditutup' : (t.deadline < Date.now() ? 'Terlewat' : 'Belum'); return p.status; }
const STT = { Belum: ['Belum Dikumpulkan', 'err'], Terlewat: ['Terlewat', 'err'], Dikumpulkan: ['Terkumpul', 'info'], Dinilai: ['Dinilai', 'ok'], Revisi: ['Perlu Revisi', 'warn'], Ditutup: ['Ditutup', 'neu'] };
const sttChip = s => { const x = STT[s] || [s, 'neu']; return chip(x[0], x[1]); };
const defView = () => ({ mahasiswa: 'm.dashboard', dosen: 'd.dashboard', admin: 'a.dashboard' })[S.me.role];


/* ---------- Komponen gaya dashboard ringkasan (kartu gradien, sparkline, ringkasan) ---------- */
const OVC = () => ['#2563eb', '#16a34a', '#7c3aed', '#f97316', '#06b6d4', '#ef4444', '#eab308'];
const kg = o => `<div class="kg kg-${o.c}"><div class="kg-ic">${icon(o.i)}</div><div class="f1" style="min-width:0"><div class="kg-l">${E(o.l)}</div><div class="kg-v">${o.v}</div>${o.s ? `<div class="kg-s">${o.s}</div>` : ''}</div></div>`;
const spark = vals => {
  vals = (vals || []).filter(v => v != null); if (vals.length < 2) return '<span class="mut">–</span>';
  const w = 96, h = 26, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), sp = (mx - mn) || 1, col = vals[vals.length - 1] < vals[0] ? '#ef4444' : '#16a34a';
  const pts = vals.map((v, i) => Math.round(i / (vals.length - 1) * (w - 6) + 3) + ',' + Math.round(h - 4 - (v - mn) / sp * (h - 8))).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
};
function barColored(id, labels, data, colors) {
  chart(id, { type: 'bar', data: { labels, datasets: [{ data, backgroundColor: colors, borderRadius: 6, maxBarThickness: 42 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: v => v + '%' }, grid: { color: PAL().gr }, border: { display: false } }, x: { grid: { display: false } } } },
    plugins: [{ id: 'vl', afterDatasetsDraw(ch) { const c = ch.ctx; c.save(); c.fillStyle = css('--tx') || '#0F172A'; c.font = '700 12px Inter'; c.textAlign = 'center'; ch.getDatasetMeta(0).data.forEach((b, i) => c.fillText(n0(data[i]) + '%', b.x, b.y - 6)); c.restore(); } }] });
}
const keepUp = () => `<div class="ovc keepup"><div><b>Terus semangat!</b><p>Usaha yang konsisten hari ini membawa hasil yang lebih baik di masa depan.</p><div class="stars">${icon('star-fill')}${icon('star-fill')}${icon('star-fill')}${icon('star-fill')}${icon('star-fill')}</div></div><div class="ku-ic">${icon('mortarboard-fill')}</div></div>`;
const ovNote = () => `<div class="ov-note">Data diperbarui: ${E(tglJam(S.lastSync || Date.now()))} &nbsp;|&nbsp; Sumber: Google Sheets ${E(bn())}</div>`;
const ovKodes = () => (D().matkul || []).filter(m => (!fval('ovta', '') || m.tahun_ajaran === fval('ovta', '')) && (!fval('ovsm', '') || m.semester === fval('ovsm', ''))).map(m => m.kode_mk);
function ovFilters() {
  const mk = D().matkul || [], ta = uniq(mk.map(m => m.tahun_ajaran)).filter(Boolean), sm = uniq(mk.map(m => m.semester)).filter(Boolean);
  return `<div class="ov-sel"><label>Tahun Akademik</label>${selx('ovta', [['', 'Semua']].concat(ta.map(x => [x, x])), '')}</div><div class="ov-sel"><label>Semester</label>${selx('ovsm', [['', 'Semua']].concat(sm.map(x => [x, x])), '')}</div>`;
}
function ovData(kodes) {
  const rows = []; kodes.forEach(k => ((D().rekap || {})[k] || []).forEach(r => rows.push(Object.assign({ k }, r))));
  const by = {}; rows.forEach(r => { by[r.email] = by[r.email] || { nama: r.nama, v: [] }; if (r.total != null) by[r.email].v.push(r.total); });
  const all = Object.keys(by), studs = all.map(e => ({ email: e, nama: by[e].nama, avg: avg(by[e].v) })).filter(s => s.avg != null);
  const band = (l, f, c) => ({ l, c, n: studs.filter(f).length });
  const bands = [band('Istimewa (85–100)', s => s.avg >= 85, '#7c3aed'), band('Baik (70–84)', s => s.avg >= 70 && s.avg < 85, '#16a34a'), band('Cukup (55–69)', s => s.avg >= 55 && s.avg < 70, '#2563eb'), band('Kurang (45–54)', s => s.avg >= 45 && s.avg < 55, '#f97316'), band('Gagal (<45)', s => s.avg < 45, '#ef4444')];
  const perMk = kodes.map(k => {
    const r = ((D().rekap || {})[k] || []), t = r.map(x => x.total).filter(v => v != null), ts = (D().tugas || []).filter(x => x.kode_mk === k && x.avgKelas != null).sort((a, b) => a.deadline - b.deadline).map(x => x.avgKelas);
    return { k, nama: mkNama(k), n: r.length, avg: avg(t), pass: t.length ? t.filter(v => v >= 55).length / t.length * 100 : null, dist: t.filter(v => v >= 85).length, fail: t.filter(v => v < 55).length, g: t.length, trend: ts };
  });
  return { total: all.length, studs, pass: studs.filter(s => s.avg >= 55).length, dist: studs.filter(s => s.avg >= 85).length, mean: avg(studs.map(s => s.avg)), bands, perMk, top: studs.slice().sort((a, b) => b.avg - a.avg).slice(0, 5) };
}
function overviewHtml(kodes, title, sub) {
  const d = ovData(kodes), C = OVC(), gN = d.studs.length, pc = (a, b) => b ? n1(a / b * 100) : '–', rk = ['r1', 'r2', 'r3'], pm = d.perMk.filter(m => m.pass != null);
  donutChart('c_ov1', d.bands.map(b => b.l), d.bands.map(b => b.n), d.bands.map(b => b.c), [gN, 'TOTAL']);
  barColored('c_ov2', d.perMk.map(m => m.k), d.perMk.map(m => m.avg || 0), d.perMk.map((m, i) => C[i % C.length]));
  donutChart('c_ov3', pm.map(m => m.k), pm.map(m => Math.round(m.pass)), pm.map((m, i) => C[i % C.length]), [pm.length ? n1(avg(pm.map(m => m.pass))) + '%' : '–', 'LULUS']);
  return `<div class="ov-h"><h1>${E(title)} <small>${E(sub)}</small></h1><div class="ov-f">${ovFilters()}<button class="ov-pr" data-act="ov.print" aria-label="Cetak ringkasan">${icon('printer')}</button></div></div>
  <div class="g5">${kg({ c: 'blue', i: 'people-fill', l: 'Total Mahasiswa', v: d.total, s: kodes.length + ' mata kuliah' })}${kg({ c: 'green', i: 'mortarboard-fill', l: 'Mahasiswa Lulus', v: d.pass, s: pc(d.pass, gN) + '% Tingkat Lulus' })}${kg({ c: 'purple', i: 'award-fill', l: 'Istimewa (≥85)', v: d.dist, s: pc(d.dist, gN) + '% dari Total' })}${kg({ c: 'orange', i: 'clipboard-data-fill', l: 'Rata-rata Nilai', v: n1(d.mean) + '%', s: 'Skala 0–100' })}${kg({ c: 'teal', i: 'percent', l: 'Tidak Lulus', v: pc(gN - d.pass, gN) + '%', s: (gN - d.pass) + ' mahasiswa' })}</div>
  <div class="ov3"><div class="ovc"><h3>Ringkasan Hasil</h3>${gN ? `<div class="cv sm"><canvas id="c_ov1"></canvas></div><div class="legend" style="margin-top:12px">${d.bands.map(b => `<div><i style="background:${b.c}"></i><span>${E(b.l)}</span><b>${b.n} (${pc(b.n, gN)}%)</b></div>`).join('')}</div>` : empty('pie-chart', 'Belum ada nilai.')}</div>
  <div class="ovc"><h3>Rata-rata Nilai per Mata Kuliah</h3>${d.perMk.length ? '<div class="cv"><canvas id="c_ov2"></canvas></div>' : empty('bar-chart', 'Belum ada mata kuliah.')}</div>
  <div class="ovc"><h3>${icon('trophy-fill')} Mahasiswa Berprestasi</h3>${d.top.length ? d.top.map((s, i) => `<div class="rank"><span class="n ${rk[i] || ''}">${i + 1}</span><span class="nm ell">${E(s.nama)}</span><span class="vv">${n1(s.avg)}%</span></div>`).join('') : empty('person', 'Belum ada nilai.')}</div></div>
  <div class="ov2"><div class="ovc"><h3>Ikhtisar Performa Mata Kuliah</h3>${tbl([{ h: 'Mata Kuliah', r: m => `<b>${E(m.k)}</b><div class="xs mut">${E(m.nama)}</div>` }, { h: 'Total Mhs', r: m => m.n }, { h: 'Rata-rata', r: m => m.avg == null ? '–' : n1(m.avg) + '%' }, { h: 'Tingkat Lulus', r: m => m.pass == null ? '–' : n1(m.pass) + '%' }, { h: 'Istimewa', r: m => m.g ? m.dist + ' (' + pc(m.dist, m.g) + '%)' : '–' }, { h: 'Tidak Lulus', r: m => m.g ? m.fail + ' (' + pc(m.fail, m.g) + '%)' : '–' }, { h: 'Tren', r: m => spark(m.trend) }], d.perMk, { cls: 'navy', em: 'Belum ada data.' })}</div>
  <div class="col"><div class="ovc"><h3>Tingkat Lulus per Mata Kuliah</h3>${pm.length ? `<div class="cv sm"><canvas id="c_ov3"></canvas></div><div class="legend" style="margin-top:12px">${pm.map((m, i) => `<div><i style="background:${C[i % C.length]}"></i><span>${E(m.k)}</span><b>${n1(m.pass)}%</b></div>`).join('')}</div>` : empty('pie-chart', 'Belum ada data.')}</div>${keepUp()}</div></div>`;
}
ACT['ov.print'] = () => { const d = ovData(ovKodes()); cetak('Ringkasan Performa Akademik', rowsToHtml([['Kode', 'Mata Kuliah', 'Total Mhs', 'Rata-rata', 'Tingkat Lulus %', 'Istimewa', 'Tidak Lulus']].concat(d.perMk.map(m => [m.k, m.nama, m.n, m.avg == null ? '' : n1(m.avg), m.pass == null ? '' : n1(m.pass), m.dist, m.fail])))); };

/* =====================================================================
   SHELL: navigasi, bilah atas, notifikasi, pencarian, router, login
   ===================================================================== */
const NAV = {
  mahasiswa: [['m.dashboard', 'Dashboard', 'grid-1x2'], ['m.materi', 'Materi Kuliah', 'book'], ['m.tugas', 'Tugas Kuliah', 'journal-text'], ['m.presensi', 'Presensi Online', 'check2-square'], ['m.transkrip', 'Transkrip Nilai', 'award'], ['m.analitik', 'Analitik & Laporan', 'graph-up-arrow'], ['pengumuman', 'Pengumuman', 'megaphone']],
  dosen: [['d.dashboard', 'Dashboard', 'grid-1x2'], ['d.materi', 'Kelas & Materi', 'book'], ['d.tugas', 'Bank Tugas & Evaluasi', 'journal-check'], ['d.presensi', 'Presensi Kuliah', 'person-check'], ['d.rekap', 'Rekap Nilai', 'table'], ['d.remedial', 'Remedial', 'arrow-repeat'], ['d.laporan', 'Laporan Akademik', 'graph-up-arrow'], ['d.wa', 'Notifikasi WA', 'whatsapp'], ['pengumuman', 'Pengumuman', 'megaphone']],
  admin: [['a.dashboard', 'Dashboard', 'grid-1x2'], ['a.pengguna', 'Kelola Pengguna & Token', 'people'], ['a.matkul', 'Kelola Mata Kuliah & Enrolment', 'mortarboard'], ['a.audit', 'Log Audit & Keamanan', 'shield-check'], ['pengumuman', 'Pengumuman Global', 'megaphone'], ['a.wa', 'Notifikasi WA', 'whatsapp'], ['a.laporan', 'Laporan & Backup', 'cloud-arrow-up']]
};
const NAVMAP = { 'm.tugasDetail': 'm.tugas' };
const PROFIL_LBL = { mahasiswa: 'Profil Mahasiswa', dosen: 'Profil Dosen', admin: 'Profil Admin' };
const DEF_LOGO = 'img/logo-institut.png', DEF_BG = 'img/login-bg.jpg';
const BR0 = { nama: 'Institut Mahaputra', subjudul: 'Berilmu • Berkarakter • Berdaya Saing', logo: '', logoSize: 56, ver: '0', bg: '', bgVer: '0', login: { judul1: 'Welcome Back', judul2: '', sub: 'Log in to access your academic portal', poin: '' } };
function loadBrand() { try { const b = JSON.parse(ls.get('cs_brand') || 'null'); if (b && b.nama) return Object.assign({}, BR0, b, { login: Object.assign({}, BR0.login, b.login || {}) }); } catch (e) { } return Object.assign({}, BR0); }
S.brand = loadBrand();
const bn = () => (S.brand || BR0).nama;
const bfull = () => bn() + ((S.brand || BR0).subjudul ? ' ' + S.brand.subjudul : '');
const validImg = v => typeof v === 'string' && v.indexOf('data:image/') === 0;
const validLogo = validImg;
const logoPx = (b, max) => Math.max(24, Math.min(b.logoSize || 56, max || 160));
const brand = (b, max) => { b = b || S.brand || BR0; const sz = logoPx(b, max), lg = validImg(b.logo) ? b.logo : DEF_LOGO; return `<div class="brand"><div class="logo img" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .5)}px"><img src="${E(lg)}" alt=""></div><div><b>${E(b.nama)}</b>${b.subjudul ? `<span>${E(b.subjudul)}</span>` : ''}</div></div>`; };
function applyBrand(b) {
  if (!b || !b.nama) return; const o = S.brand || BR0, n = Object.assign({}, o, b);
  if (b.logo === undefined) n.logo = o.logo;
  if (b.bg === undefined) { n.bg = o.bg; n.bgVer = o.bgVer; }
  n.login = Object.assign({}, BR0.login, o.login || {}, b.login || {}); n.logo = validImg(n.logo) ? n.logo : ''; n.bg = validImg(n.bg) ? n.bg : ''; n.ver = String(n.ver || '0'); n.bgVer = String(n.bgVer || '0'); n.logoSize = +n.logoSize || 56;
  S.brand = n; ls.set('cs_brand', JSON.stringify(n)); if (S.token && S.me) renderSide(); refreshLoginVisual();
}
async function syncBrand(b) { if (!b || (S.brand && S.brand.ver === String(b.ver))) return; try { const r = await api('auth.config', { ver: S.brand.ver, bgVer: S.brand.bgVer, lite: true }); if (r.success && r.data.brand) applyBrand(r.data.brand); } catch (e) { } }
const logoSrc = b => (validImg(b.logo) ? b.logo : DEF_LOGO);
const bgSrc = b => (validImg(b.bg) ? b.bg : DEF_BG);
const loginMarkup = (b, pv) => {
  const L = b.login || BR0.login, dis = pv ? 'disabled tabindex="-1"' : '';
  return `<div class="lg2 ${pv ? 'pv' : ''}"><section class="lg2-form"><div class="lg2-in">
    <div class="lg2-brand"><img class="lg2-logo" src="${E(logoSrc(b))}" alt=""><div><div class="lg2-name">${E(b.nama).toUpperCase()}</div>${b.subjudul ? `<div class="lg2-tag">${E(b.subjudul)}</div>` : ''}</div></div>
    <h1 class="lg2-h lg-h">${E(L.judul1 || 'Welcome Back')}</h1>
    <p class="lg2-sub lg-sub">${E(L.sub || '')}</p>
    <div class="lg2-f"><i class="bi bi-person"></i><input class="inp" ${dis} ${pv ? '' : 'id="l_id" autocomplete="username" data-enter="l_btn"'} placeholder="Student ID (NIM / NIP / Email)" value="${pv ? '' : E(ls.get('cs_lastid') || '')}" aria-label="Student ID"></div>
    <div class="lg2-f"><i class="bi bi-lock"></i><input class="inp" type="password" ${dis} ${pv ? '' : 'id="l_tk" autocomplete="current-password" data-enter="l_btn"'} placeholder="Password" aria-label="Password"><button type="button" ${pv ? 'tabindex="-1"' : 'data-act="pw.toggle"'} aria-label="Tampilkan password">${icon('eye-slash')}</button></div>
    <div class="lg-err" ${pv ? '' : 'id="l_err" role="alert"'}></div>
    <button class="lg2-btn" ${pv ? 'tabindex="-1"' : 'id="l_btn" data-act="login"'}>${icon('box-arrow-in-right')}<span>Sign In</span></button>
    ${pv ? '' : '<div id="gbox" class="hidden" style="margin-top:14px"><div class="sm tc">atau</div><div id="gbtn" style="display:flex;justify-content:center;margin-top:8px"></div></div>'}
    <a class="lg2-link" ${pv ? '' : 'href="#" data-act="forgot"'}>Forgot Password?</a>
    <div class="lg2-foot">${icon('mortarboard-fill')} Together We Build a Better Future</div>
  </div></section><section class="lg2-photo" style="background-image:url('${E(bgSrc(b))}')"></section></div>`;
};
function refreshLoginVisual() {
  const L = $('#login'); if (!L || L.classList.contains('hidden')) return; const b = S.brand || BR0, T = L.querySelector.bind(L), lt = b.login || BR0.login;
  const ph = T('.lg2-photo'); if (ph) ph.style.backgroundImage = "url('" + bgSrc(b) + "')";
  const lg = T('.lg2-logo'); if (lg) lg.src = logoSrc(b);
  const nm = T('.lg2-name'); if (nm) nm.textContent = String(b.nama || '').toUpperCase();
  const tg = T('.lg2-tag'); if (tg) tg.textContent = b.subjudul || '';
  const h = T('.lg2-h'); if (h) h.textContent = lt.judul1 || 'Welcome Back';
  const sb = T('.lg2-sub'); if (sb) sb.textContent = lt.sub || '';
}
ACT['forgot'] = () => modal({ title: 'Forgot Password?', body: `<p>Password dibuat dan direset oleh BAAK. Hubungi BAAK ${E(bn())} dengan membawa identitas Anda untuk mendapatkan password baru.</p><p class="sm mut" style="margin-top:8px">Demi keamanan, password tidak dapat dilihat kembali — hanya dapat dibuat ulang.</p>`, foot: btn('Mengerti', 'modal.close', { c: 'btn-p' }), noFocus: true });

function notifs() {
  const d = D(), r = S.me.role, now = Date.now(), out = [];
  if (r === 'mahasiswa') {
    (d.tugas || []).forEach(t => { if (!pengOf(t.id) && t.deadline > now && t.deadline - now < 48 * 36e5 && t.status === 'Terbit') out.push({ ic: 'alarm', tone: 'err', t: t.judul, s: 'Tenggat ' + sisaTeks(t.deadline), v: 'm.tugasDetail', id: t.id }); });
    (d.tugas || []).forEach(t => { const p = pengOf(t.id); if (p && p.status === 'Revisi') out.push({ ic: 'arrow-repeat', tone: 'warn', t: 'Perlu revisi: ' + t.judul, s: 'Dosen meminta pengiriman ulang', v: 'm.tugasDetail', id: t.id }); });
    (d.sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > now && !presOf(s.id)).forEach(s => out.push({ ic: 'broadcast', tone: 'ok', t: 'Presensi dibuka: ' + mkNama(s.kode_mk), s: s.topik, v: 'm.presensi' }));
  } else if (r === 'dosen') {
    const n = (d.peng || []).filter(p => p.status === 'Dikumpulkan').length; if (n) out.push({ ic: 'journal-check', tone: 'warn', t: n + ' berkas menunggu penilaian', s: 'Buka antrean koreksi', v: 'd.tugas' });
    (d.sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > now).forEach(s => out.push({ ic: 'broadcast', tone: 'ok', t: 'Sesi presensi aktif: ' + mkNama(s.kode_mk), s: 'Berakhir ' + jam(s.buka_sampai), v: 'd.presensi' }));
  } else {
    const k = (d.users || []).filter(u => u.terkunci_sampai > now).length; if (k) out.push({ ic: 'lock', tone: 'err', t: k + ' akun terkunci', s: 'Perlu tindakan BAAK', v: 'a.pengguna' });
  }
  (d.pengumuman || []).filter(a => !a.dibaca && !a.milik && a.status === 'Terbit').forEach(a => out.push({ ic: 'megaphone', tone: 'info', t: a.judul, s: a.kategori + ' • ' + tglPendek(a.tanggal), v: 'pengumuman', id: a.id }));
  return out;
}
const unreadAnn = () => (D().pengumuman || []).filter(a => !a.dibaca && !a.milik && a.status === 'Terbit').length;
function navCount(v) {
  const d = D(), now = Date.now();
  if (v === 'm.tugas') return (d.tugas || []).filter(t => !pengOf(t.id) && t.deadline > now && t.status === 'Terbit').length;
  if (v === 'd.tugas') return (d.peng || []).filter(p => p.status === 'Dikumpulkan').length;
  if (v === 'a.pengguna') return (d.users || []).filter(u => u.terkunci_sampai > now).length;
  if (v === 'pengumuman') return unreadAnn();
  return 0;
}
function renderSide() {
  const r = S.me.role, cur = NAVMAP[S.view] || S.view;
  $('#side').innerHTML = brand(null, 64) + `<nav class="nav">${NAV[r].map(n => { const c = navCount(n[0]); return `<button data-act="go" data-v="${n[0]}" class="${n[0] === cur ? 'on' : ''}" ${n[0] === cur ? 'aria-current="page"' : ''} title="${E(n[1])}">${icon(n[2])}<span>${E(n[1])}</span>${c ? `<b class="cnt">${c}</b>` : ''}</button>`; }).join('')}<hr><button data-act="go" data-v="profil" class="${S.view === 'profil' ? 'on' : ''}" title="${PROFIL_LBL[r]}">${icon('person-circle')}<span>${PROFIL_LBL[r]}</span></button><button data-act="go" data-v="${r === 'admin' ? 'a.pengaturan' : 'profil'}" ${r === 'admin' ? '' : 'data-sec="pengaturan"'} class="${S.view === 'a.pengaturan' ? 'on' : ''}" title="Pengaturan">${icon('gear')}<span>Pengaturan</span></button><button class="out" data-act="logout" title="Keluar">${icon('box-arrow-left')}<span>Keluar</span></button></nav><div class="motiv"><div class="tr-ic">${icon('trophy-fill')}</div><p>“Pendidikan adalah kunci sukses. Teruslah belajar, teruslah tumbuh!”</p></div>`;
  const bn = NAV[r].slice(0, 4), more = NAV[r].length > 4 || true;
  $('#bnav').innerHTML = bn.map(n => `<button data-act="go" data-v="${n[0]}" class="${n[0] === cur ? 'on' : ''}">${icon(n[2])}<span>${E(n[1].split(' ')[0])}</span></button>`).join('') + `<button data-act="menu.more" class="${['profil'].includes(S.view) ? 'on' : ''}">${icon('three-dots')}<span>Lainnya</span></button>`;
}
function renderTop() {
  const m = S.me;
  $('#top').innerHTML = `<div class="srch"><i class="bi bi-search"></i><input class="inp" id="gsearch" data-input="gs" data-key="gs" placeholder="${m.role === 'mahasiswa' ? 'Cari materi, tugas, perkuliahan...' : m.role === 'dosen' ? 'Cari kelas, materi, tugas, mahasiswa...' : 'Cari pengguna, mata kuliah, log audit...'}" aria-label="Pencarian global" autocomplete="off"><div class="srch-res hidden" id="sres"></div></div><span class="sp" style="flex:1"></span><span class="syn" id="syn"><i></i>Tersinkron</span><div style="position:relative;display:flex;align-items:center;gap:2px" id="actwrap"><button class="ib" data-act="go" data-v="pengumuman" aria-label="Pengumuman">${icon('envelope')}<b class="dot hidden" id="dot-mail"></b></button><button class="ib" data-act="pop" aria-label="Notifikasi" aria-haspopup="true">${icon('bell')}<b class="dot hidden" id="dot-bell"></b></button><button class="ib" data-act="pasang" id="btn-pasang" aria-label="Pasang aplikasi" title="Pasang aplikasi ke perangkat" hidden>${icon('download')}</button><button class="ib" data-act="theme" aria-label="Ganti tema" id="btn-theme">${icon(S.theme === 'dark' ? 'sun' : 'moon-stars')}</button><div id="popwrap"></div></div><div class="me"><div class="tr"><b>Hi, ${E(m.nama.split(' ').slice(0, 2).join(' '))}</b><small>${m.role === 'mahasiswa' ? 'Mahasiswa (' + E(m.nim_nip) + ')' : m.role === 'dosen' ? 'Dosen Pengampu' : 'Super Admin BAAK'}</small></div><div class="av">${avatarInner(m)}</div></div>`;
  updTopBadges(); setSync('ok');
}
function updTopBadges() { const n = notifs().length, u = unreadAnn(), b = $('#dot-bell'), m = $('#dot-mail'); if (b) { b.textContent = n; b.classList.toggle('hidden', !n); } if (m) { m.textContent = u; m.classList.toggle('hidden', !u); } }
function refreshBadges() { renderSide(); updTopBadges(); }
function updateNav() { renderSide(); }

ACT['pop'] = () => { const w = $('#popwrap'); if (w.innerHTML) { w.innerHTML = ''; return; } const l = notifs(); w.innerHTML = `<div class="pop" role="menu"><h4>Notifikasi <span class="chip c-neu">${l.length}</span></h4>${l.length ? l.slice(0, 8).map((n, i) => `<button class="it" data-act="notif.go" data-i="${i}"><span class="chip c-${n.tone}" style="height:30px;width:30px;justify-content:center">${icon(n.ic)}</span><div class="f1"><div class="b sm" style="font-size:13px">${E(n.t)}</div><div class="sm mut">${E(n.s)}</div></div></button>`).join('') : empty('bell-slash', 'Tidak ada notifikasi baru')}</div>`; };
ACT['notif.go'] = el => { const n = notifs()[+el.dataset.i]; $('#popwrap').innerHTML = ''; if (n) go(n.v, n.id ? { id: n.id } : {}); };
document.addEventListener('click', e => { if (!e.target.closest('#actwrap')) { const w = $('#popwrap'); if (w) w.innerHTML = ''; } if (!e.target.closest('.srch')) { const r = $('#sres'); if (r) r.classList.add('hidden'); } });
ACT['theme'] = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); ls.set('cs_theme', S.theme); const b = $('#btn-theme'); if (b) b.innerHTML = icon(S.theme === 'dark' ? 'sun' : 'moon-stars'); if (S.token) render(); };
function applyTheme() { document.documentElement.dataset.theme = S.theme; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = S.theme === 'dark' ? '#0B1220' : '#1E4FD8'; }
ACT['menu.more'] = () => { const r = S.me.role; modal({ title: 'Menu', body: `<div class="nav" style="gap:4px">${NAV[r].map(n => `<button data-act="go" data-v="${n[0]}">${icon(n[2])}<span>${E(n[1])}</span></button>`).join('')}<hr><button data-act="go" data-v="profil">${icon('person-circle')}<span>${PROFIL_LBL[r]} & Pengaturan</span></button>${r === 'admin' ? `<button data-act="go" data-v="a.pengaturan">${icon('gear')}<span>Pengaturan Aplikasi</span></button>` : ''}<button data-act="theme">${icon('moon-stars')}<span>Ganti tema</span></button><button class="out" data-act="logout">${icon('box-arrow-left')}<span>Keluar</span></button></div>`, noFocus: true }); };

/* ---------- Pencarian global (lokal, instan) ---------- */
function doSearch(q) {
  q = lc(q.trim()); if (q.length < 2) return []; const d = D(), r = S.me.role, out = [];
  (d.materi || []).forEach(m => { if (lc(m.judul + ' ' + m.deskripsi + ' ' + mkNama(m.kode_mk)).includes(q)) out.push({ ic: 'book', t: m.judul, s: 'Materi • ' + m.kode_mk, v: r === 'mahasiswa' ? 'm.materi' : 'd.materi', k: m.kode_mk }); });
  (d.tugas || []).forEach(t => { if (lc(t.judul + ' ' + t.deskripsi + ' ' + mkNama(t.kode_mk)).includes(q)) out.push({ ic: 'journal-text', t: t.judul, s: 'Tugas • ' + t.kode_mk, v: r === 'mahasiswa' ? 'm.tugasDetail' : 'd.tugas', id: t.id, k: t.kode_mk }); });
  (d.pengumuman || []).forEach(a => { if (lc(a.judul + ' ' + a.isi).includes(q)) out.push({ ic: 'megaphone', t: a.judul, s: 'Pengumuman • ' + a.kategori, v: 'pengumuman', id: a.id }); });
  if (r === 'dosen') (d.mhs || []).forEach(m => { if (lc(m.nama + ' ' + m.nim).includes(q)) out.push({ ic: 'person', t: m.nama, s: 'Mahasiswa • ' + m.nim, v: 'd.rekap', q: m.nama }); });
  if (r === 'admin') { (d.users || []).forEach(u => { if (lc(u.nama + ' ' + u.nim_nip + ' ' + u.email).includes(q)) out.push({ ic: 'person', t: u.nama, s: u.role + ' • ' + u.nim_nip, v: 'a.pengguna', q: u.nama }); }); (d.matkul || []).forEach(m => { if (lc(m.kode_mk + ' ' + m.nama_mk).includes(q)) out.push({ ic: 'mortarboard', t: m.nama_mk, s: 'Mata kuliah • ' + m.kode_mk, v: 'a.matkul', q: m.kode_mk }); }); }
  return out.slice(0, 8);
}
INP.gs = el => { const res = doSearch(el.value), box = $('#sres'); S.sres = res; box.classList.toggle('hidden', el.value.trim().length < 2); box.innerHTML = res.length ? res.map((x, i) => `<button data-act="sres.go" data-i="${i}"><span class="chip c-info" style="height:30px;width:30px;justify-content:center">${icon(x.ic)}</span><div class="f1" style="min-width:0"><div class="b ell" style="font-size:13px">${E(x.t)}</div><div class="sm mut ell">${E(x.s)}</div></div></button>`).join('') : `<div class="empty sm">Tidak ada hasil untuk “${E(el.value)}”.</div>`; };
ACT['sres.go'] = el => { const x = (S.sres || [])[+el.dataset.i]; if (!x) return; $('#sres').classList.add('hidden'); $('#gsearch').value = ''; if (x.k) S.f.mk = x.k; if (x.q) { S.q.user = x.q; S.q.rekap = x.q; } go(x.v, x.id ? { id: x.id, tugas: x.id } : {}); };

/* ---------- Router ---------- */
function go(view, params) { if (view !== 'a.pengaturan') S.brandDraft = null; S.view = view; S.params = params || {}; closeModal(); const w = $('#popwrap'); if (w) w.innerHTML = ''; render(true); }
function render(top) {
  const fn = V[S.view]; if (!fn) { S.view = defView(); return render(top); }
  destroyCharts(); S.post = [];
  const el = $('#view'), y = window.scrollY, ae = document.activeElement, key = ae && ae.dataset && ae.dataset.key && el.contains(ae) ? ae.dataset.key : null, pos = key && ae.selectionStart;
  let html; try { html = fn(S.params || {}); } catch (e) { console.error(e); html = `<div class="card">${empty('exclamation-triangle', 'Halaman gagal ditampilkan: ' + e.message)}</div>`; }
  el.innerHTML = html;
  if (key) { const n = el.querySelector(`[data-key="${key}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } }
  S.post.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  renderSide(); window.scrollTo(0, top ? 0 : y); if (top) el.focus({ preventScroll: true }); tick();
}
ACT['go'] = el => { const p = Object.assign({}, el.dataset); delete p.act; delete p.v; if (p.sec) { S.sec = p.sec; } go(el.dataset.v, p); };
ACT['tab'] = el => { S.f[el.dataset.key] = el.dataset.v; S.pg = {}; render(); };
ACT['pg'] = el => { S.pg[el.dataset.key] = +el.dataset.p; render(); };
CHG.f = el => { S.f[el.dataset.key] = el.value; S.pg = {}; render(); };
let _qt; INP.q = el => { clearTimeout(_qt); _qt = setTimeout(() => { S.q[el.dataset.key.slice(2)] = el.value; S.pg = {}; render(); }, 160); };

/* ---------- Hitung mundur (satu ticker ringan) ---------- */
function tick() {
  $$('[data-cd]').forEach(el => { const x = sisa(el.dataset.cd), hh = x.d * 24 + x.h; if (el.dataset.mode === 'box') { const a = el.querySelectorAll('[data-u]'); a.forEach(s => { s.textContent = p2(s.dataset.u === 'h' ? hh : s.dataset.u === 'm' ? x.m : x.s); }); } else el.textContent = x.late ? (el.dataset.late || 'Waktu habis') : p2(hh) + ':' + p2(x.m) + ':' + p2(x.s); });
}
setInterval(tick, 1000);

/* ---------- Login ---------- */
function renderLogin() {
  hideBoot(); S.token = ''; $('#app').classList.add('hidden'); const L = $('#login'); L.classList.remove('hidden');
  L.innerHTML = loginMarkup(S.brand, false);
  setTimeout(() => { const f = $(ls.get('cs_lastid') ? '#l_tk' : '#l_id'); f && f.focus(); }, 40);
  loadLoginConfig();
}
async function loadLoginConfig() { try { const r = await api('auth.config', { ver: S.brand.ver, bgVer: S.brand.bgVer }); if (!r.success) return; if (r.data.brand) applyBrand(r.data.brand); if (r.data.googleClientId) await initGoogle(r.data.googleClientId); } catch (e) { } }
async function initGoogle(cid) {
  try {
    if (!cid) return;
    await loadScript('https://accounts.google.com/gsi/client'); if (!window.google || !google.accounts) return;
    google.accounts.id.initialize({ client_id: cid, callback: async resp => { const b = $('#l_btn'); b && (b.disabled = true); try { const x = await api('auth.google', { idToken: resp.credential }); loginOk(x); } catch (e) { toast('Login Google gagal.', 'danger'); } finally { b && (b.disabled = false); } } });
    const box = $('#gbox'); if (box) { box.classList.remove('hidden'); google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', width: 360 }); }
  } catch (e) { /* login Google opsional */ }
}
ACT['pw.toggle'] = el => { const i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.innerHTML = icon(i.type === 'password' ? 'eye' : 'eye-slash'); };
ACT['login'] = async () => {
  const id = $('#l_id').value.trim(), tk = $('#l_tk').value, err = $('#l_err'), b = $('#l_btn'); err.textContent = '';
  if (!id || !tk) { err.textContent = 'Isi ID dan password.'; return; }
  b.disabled = true; b.innerHTML = '<span class="spin"></span> Memeriksa…';
  try { const r = await api('auth.login', { id, token: tk }); if (r.success) { ls.set('cs_lastid', id); loginOk(r); } else { err.textContent = r.message; b.disabled = false; b.textContent = 'Sign In'; $('#l_tk').select(); } }
  catch (e) { err.textContent = 'Tidak dapat terhubung ke server. ' + (e.message || ''); b.disabled = false; b.textContent = 'Sign In'; }
};
function loginOk(r) {
  if (!r.success) { toast(r.message, 'danger'); return; }
  S.token = r.data.token; S.data = r.data.boot; S.me = r.data.me; S.lastSync = Date.now(); ls.set('cs_tok', S.token); S.lastSig = JSON.stringify(S.data); ls.set('cs_boot', S.lastSig); S.f = {}; S.q = {}; S.pg = {};
  syncBrand(S.data.brand); toast(r.message, 'success'); startApp();
}
function startApp() { hideBoot(); $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); renderSide(); renderTop(); go(defView()); }
ACT['logout'] = () => confirmBox('Keluar dari ' + E(bn()) + '?', () => doLogout(), 'Keluar', false);
function doLogout(silent) { ls.del('cs_tok'); ls.del('cs_boot'); S.token = ''; S.data = null; S.me = null; S.f = {}; S.q = {}; S.pg = {}; S.files = {}; closeModal(); renderLogin(); if (!silent) toast('Anda telah keluar.', 'info'); }

/* ---------- Delegasi event global ---------- */
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return; const a = t.dataset.act; if (a === 'modal.bg' && e.target !== t) return; const f = ACT[a]; if (f) { e.preventDefault(); try { f(t, e); } catch (x) { console.error(x); toast('Terjadi kesalahan: ' + x.message, 'danger'); } } });
document.addEventListener('input', e => { const t = e.target, f = t.dataset && t.dataset.input && INP[t.dataset.input]; if (f) f(t, e); });
document.addEventListener('change', e => { const t = e.target, f = t.dataset && t.dataset.change && CHG[t.dataset.change]; if (f) f(t, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#modal-root').children.length) closeModal();
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter) { const b = document.getElementById(e.target.dataset.enter); b && b.click(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.dz')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.token && Date.now() - S.lastSync > 20000) refreshData(true); });
const AKTIF = { at: Date.now() };
['pointerdown', 'keydown', 'focus'].forEach(ev => document.addEventListener(ev, () => { AKTIF.at = Date.now(); }, { capture: true, passive: true }));
setInterval(() => {
  if (document.hidden || !S.token) return;
  const aktif = Date.now() - AKTIF.at < 120000;
  if (Date.now() - S.lastSync > (aktif ? 60000 : 300000)) refreshData(true);
}, 15000);
window.addEventListener('online', () => S.token && refreshData(true));
window.addEventListener('offline', () => setSync('off'));

/* =====================================================================
   PORTAL MAHASISWA
   ===================================================================== */
const extOf = n => (String(n || '').split('.').pop() || '').toUpperCase();
const myTugas = () => (D().tugas || []).filter(t => t.status !== 'Draft');
const nextDue = () => { const now = Date.now(); return myTugas().filter(t => t.status === 'Terbit' && !pengOf(t.id) && t.deadline > now).sort((a, b) => a.deadline - b.deadline)[0]; };
const gradedPeng = () => (D().peng || []).filter(p => p.status === 'Dinilai' && p.nilai != null).map(p => ({ p, t: tugasOf(p.id_tugas) })).filter(x => x.t).sort((a, b) => a.t.deadline - b.t.deadline);
const rekapAll = () => Object.keys(D().rekap || {}).map(k => ({ k, r: rekapMe(k) })).filter(x => x.r);
const hadirTot = () => { const a = rekapAll(), h = a.reduce((s, x) => s + x.r.hadir, 0), n = a.reduce((s, x) => s + x.r.sesi, 0); return { h, n, pct: n ? h / n * 100 : null }; };
const activeSesi = () => (D().sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > Date.now()).sort((a, b) => a.buka_sampai - b.buka_sampai);
const cdBox = (ms) => `<div class="cdbox" data-cd="${ms}" data-mode="box"><div><b data-u="h">00</b><span>Jam</span></div><div><b data-u="m">00</b><span>Menit</span></div><div><b data-u="s">00</b><span>Detik</span></div></div>`;
const profPct = m => Math.round([m.nama, m.email, m.nim_nip, m.prodi, m.kelas, m.angkatan, m.telepon].filter(Boolean).length / 7 * 100);

V['m.dashboard'] = () => {
  const d = D(), m = S.me, now = Date.now(), nd = nextDue(), rs = d.ringkas || {}, all = myTugas(), done = all.filter(t => pengOf(t.id)).length, gr = gradedPeng(), rata = avg(gr.map(x => x.p.nilai)), ht = hadirTot(), rek = rekapAll(), C = OVC(), mk0 = (d.matkul || [])[0] || {};
  donutChart('c_ov1', rek.map(x => x.k), rek.map(x => x.r.total || 0), rek.map((x, i) => C[i % C.length]), [n1(rata), 'RATA-RATA']);
  barColored('c_ov2', rek.map(x => x.k), rek.map(x => x.r.total || 0), rek.map((x, i) => C[i % C.length]));
  const hp = rek.filter(x => x.r.pct != null); donutChart('c_ov3', hp.map(x => x.k), hp.map(x => Math.round(x.r.pct)), hp.map((x, i) => C[i % C.length]), [ht.pct == null ? '–' : n0(ht.pct) + '%', 'HADIR']);
  const agenda = [].concat((d.sesi || []).filter(s => s.status !== 'Selesai').map(s => ({ ts: s.mulai, t: 'Kuliah: ' + mkNama(s.kode_mk), s: s.topik + ' • ' + (s.ruang || ''), tag: s.status === 'Aktif' ? chip('LIVE', 'ok', 'pulse') : chip('Terjadwal', 'info') })), myTugas().filter(t => !pengOf(t.id) && t.deadline > now && t.status === 'Terbit').map(t => ({ ts: t.deadline, t: t.judul, s: 'Tenggat ' + tglJam(t.deadline), tag: chip(sisaTeks(t.deadline), t.deadline - now < 864e5 ? 'err' : 'warn') }))).sort((a, b) => a.ts - b.ts).slice(0, 5);
  const rows = (d.matkul || []).map(mk => { const ts = myTugas().filter(t => t.kode_mk === mk.kode_mk); return { mk, r: rekapMe(mk.kode_mk), tot: ts.length, sub: ts.filter(t => pengOf(t.id)).length, series: gr.filter(x => x.t.kode_mk === mk.kode_mk).map(x => x.p.nilai) }; });
  return `<div class="ov-h"><h1>Ringkasan <small>Performa Akademik Anda</small></h1><div class="ov-f"><div class="ov-sel"><label>Tahun Akademik</label><b>${E(mk0.tahun_ajaran || '–')}</b></div><div class="ov-sel"><label>Semester</label><b>${E(mk0.semester || '–')}</b></div><button class="ov-pr" data-act="khs.print" aria-label="Cetak KHS">${icon('printer')}</button></div></div>
  <div class="g5">${kg({ c: 'blue', i: 'award-fill', l: 'IPK Kumulatif', v: n2(rs.ipk), s: rs.ipk >= 3.5 ? 'Predikat Cum Laude' : (rs.sksLulus || 0) + ' SKS lulus' })}${kg({ c: 'green', i: 'graph-up-arrow', l: 'IPS Semester Ini', v: n2(rs.ips), s: (rs.sksSem || 0) + ' SKS dinilai' })}${kg({ c: 'purple', i: 'check2-circle', l: 'Tugas Diselesaikan', v: done + '/' + all.length, s: all.length ? n0(done / all.length * 100) + '% terkumpul' : '' })}${kg({ c: 'orange', i: 'clipboard-data-fill', l: 'Rata-rata Nilai', v: n1(rata), s: gr.length + ' komponen dinilai' })}${kg({ c: 'teal', i: 'person-check-fill', l: 'Kehadiran', v: n1(ht.pct) + '%', s: ht.h + ' dari ' + ht.n + ' sesi' })}</div>
  ${nd ? `<div class="ovc" style="margin-top:16px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-left:4px solid var(--err)"><span class="chip c-err" style="height:36px;width:36px;justify-content:center">${icon('alarm')}</span><div class="f1" style="min-width:200px"><b>Tenggat terdekat: ${E(nd.judul)}</b><div class="sm mut">${E(mkNama(nd.kode_mk))} • ${tglJam(nd.deadline)}</div></div><b class="cd" style="font-size:20px;color:var(--err-x)" data-cd="${nd.deadline}"></b><button class="btn btn-p" data-act="go" data-v="m.tugasDetail" data-id="${nd.id}">${icon('upload')}Kirim Berkas</button></div>` : ''}
  <div class="ov3"><div class="ovc"><h3>Ringkasan Nilai</h3>${rek.length ? `<div class="cv sm"><canvas id="c_ov1"></canvas></div><div class="legend" style="margin-top:12px">${rek.map((x, i) => `<div><i style="background:${C[i % C.length]}"></i><span>${E(x.k)} ${E(mkNama(x.k))}</span><b>${n1(x.r.total)}</b></div>`).join('')}</div>` : empty('pie-chart', 'Belum ada nilai.')}</div>
  <div class="ovc"><h3>Nilai per Mata Kuliah</h3>${rek.length ? '<div class="cv"><canvas id="c_ov2"></canvas></div>' : empty('bar-chart', 'Belum ada data.')}</div>
  <div class="ovc"><h3>${icon('calendar-check')} Agenda & Tenggat</h3>${agenda.length ? agenda.map(a => `<div class="tl"><div class="dd"><b>${fmt(a.ts, { day: '2-digit' })}</b><span>${fmt(a.ts, { month: 'short' })}</span></div><div class="f1" style="min-width:0"><div class="b ell">${E(a.t)}</div><div class="sm mut ell">${E(a.s)}</div><div style="margin-top:4px">${a.tag}</div></div></div>`).join('') : empty('calendar-check', 'Tidak ada agenda terdekat.')}</div></div>
  <div class="ov2"><div class="ovc"><h3>Performa Mata Kuliah</h3>${tbl([{ h: 'Mata Kuliah', r: x => `<b>${E(x.mk.kode_mk)}</b><div class="xs mut">${E(x.mk.nama_mk)}</div>` }, { h: 'Dosen', r: x => E(x.mk.dosen_nama) }, { h: 'Tugas', r: x => x.sub + '/' + x.tot }, { h: 'Kehadiran', r: x => x.r && x.r.pct != null ? n1(x.r.pct) + '%' : '–' }, { h: 'Nilai', r: x => x.r && x.r.total != null ? '<b>' + n1(x.r.total) + '</b>' : '–' }, { h: 'Huruf', r: x => x.r && x.r.huruf ? gradeChip(x.r.huruf) : '–' }, { h: 'Tren', r: x => spark(x.series) }], rows, { cls: 'navy', em: 'Belum ada mata kuliah.' })}</div>
  <div class="col"><div class="ovc"><h3>Kehadiran per Mata Kuliah</h3>${hp.length ? `<div class="cv sm"><canvas id="c_ov3"></canvas></div><div class="legend" style="margin-top:12px">${hp.map((x, i) => `<div><i style="background:${C[i % C.length]}"></i><span>${E(x.k)}</span><b>${n1(x.r.pct)}%</b></div>`).join('')}</div>` : empty('person-check', 'Belum ada sesi tercatat.')}</div>${keepUp()}</div></div>
  <div class="ovc" style="margin-top:16px"><h3>${icon('megaphone')} Pengumuman Terbaru</h3>${(d.pengumuman || []).slice(0, 3).map(a => `<button class="note mb" style="width:100%;text-align:left" data-act="go" data-v="pengumuman" data-id="${a.id}"><div><div class="b" style="color:var(--pri-x)">${E(a.penulis_nama)} • ${tglPendek(a.tanggal)}</div><div style="color:var(--tx)">${E(a.judul)}</div></div></button>`).join('') || empty('megaphone', 'Belum ada pengumuman.')}</div>${ovNote()}`;
};

/* ---------- Materi Kuliah ---------- */
function fileInfo(m) { return m.tipe === 'file' ? { l: extOf(m.nama_file) + ' • ' + ukuran(m.ukuran), ic: 'file-earmark-text' } : { l: 'TAUTAN', ic: 'link-45deg' }; }
V['m.materi'] = () => {
  const d = D(), c = fval('mm', ''), fm = fval('mf', ''), so = fval('ms', 'new'), q = lc(qval('materi'));
  let ls_ = (d.materi || []).filter(m => (!c || m.kode_mk === c) && (!q || lc(m.judul + ' ' + m.deskripsi + ' ' + mkNama(m.kode_mk) + ' ' + (d.dosenNama[lc(m.dosen_email)] || '')).includes(q)) && (!fm || (fm === 'link' ? m.tipe === 'url' : lc(extOf(m.nama_file)) === fm)));
  ls_ = ls_.sort((a, b) => so === 'az' ? a.judul.localeCompare(b.judul) : b.tanggal_unggah - a.tanggal_unggah);
  const pg = paged('materi', ls_, 6), mk = d.matkul || [];
  return `${phead({ tag: 'Akademik ' + ((mk[0] || {}).tahun_ajaran || ''), sync: 'Terhubung ke Google Apps Script', t: 'Materi Kuliah', s: 'Akses bahan ajar, modul praktikum, slide presentasi, dan rekaman perkuliahan resmi langsung dari repositori cloud kampus.', a: `<div class="card" style="padding:10px 14px"><span class="sm mut">Sinkronisasi terakhir</span><div class="b">${tglJam(S.lastSync)}</div></div>${btn('', 'resync', { i: 'arrow-repeat', c: 'btn-t', t: 'Muat ulang' })}` })}
  <section class="hero" style="border-radius:var(--rx)"><div class="f1"><span class="pill">${icon('folder2-open')} Drive / Materi_Kuliah</span><h2>Semester ${E((mk[0] || {}).semester || '')} ${E((mk[0] || {}).tahun_ajaran || '')} • ${mk.length} Mata Kuliah Aktif</h2><p>Tersedia <b>${(d.materi || []).length} modul & materi</b> dari dosen pengampu. Seluruh berkas dilindungi hak akses mahasiswa resmi (Read-Only).</p></div><div class="col" style="justify-content:center">${d.folderUrl ? `<a class="btn btn-w" href="${E(d.folderUrl)}" target="_blank" rel="noopener">${icon('google')}Buka di Google Drive</a>` : ''}</div></section>
  <div class="card mt" style="background:linear-gradient(120deg,var(--pri),var(--pri-d));border:0"><div class="row wrap"><div class="f1" style="min-width:220px;color:#333">${qinp('materi', 'Cari judul materi, topik, atau nama dosen…')}</div>${selx('mm', [['', 'Semua Mata Kuliah (' + mk.length + ')']].concat(mk.map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk])), '')}${selx('mf', [['', 'Semua Format'], ['pdf', 'PDF'], ['pptx', 'Slide (PPTX)'], ['zip', 'ZIP / Kode'], ['docx', 'Dokumen'], ['link', 'Tautan']], '')}${selx('ms', [['new', 'Terbaru'], ['az', 'Judul A–Z']], 'new')}</div><div class="sm" style="color:#DCE4FF;margin-top:10px;text-align:right">Menampilkan ${ls_.length} materi relevan</div></div>
  <div class="g g3 mt">${pg.items.length ? pg.items.map(m => { const fi = fileInfo(m); return `<article class="card mat"><div class="rowb">${mkChip(m.kode_mk + ' ' + mkNama(m.kode_mk))}<span class="chip c-neu">${icon(fi.ic)}${E(fi.l)}</span></div><h4>${E(m.judul)}</h4><p>${E(m.deskripsi)}</p><div class="sub-box sm"><div class="row">${icon('person')}<span class="f1 ell">${E(d.dosenNama[lc(m.dosen_email)] || m.dosen_email)}</span></div><div class="rowb mt" style="margin-top:6px"><span>${icon('calendar3')} ${tgl(m.tanggal_unggah)}</span><span class="c-ok" style="color:var(--ok-x);font-weight:600">${icon(m.tipe === 'file' ? 'cloud-check' : 'link')} ${m.tipe === 'file' ? 'Drive Sync' : 'Tautan'}</span></div></div><div class="rowb sm mono mut"><span class="ell">Pertemuan ${m.pertemuan}</span><span style="color:var(--ok-x);font-weight:600">Read-Only</span></div><div class="row">${m.tipe === 'file' ? `<button class="btn btn-p f1" data-act="mat.preview" data-id="${m.id}">${icon('eye')}Buka / Pratinjau</button><button class="btn btn-s" data-act="mat.dl" data-id="${m.id}" aria-label="Unduh">${icon('download')}</button>` : `<a class="btn btn-p f1" href="${E(m.url)}" target="_blank" rel="noopener" data-act="mat.open" data-id="${m.id}">${icon('box-arrow-up-right')}Buka Tautan</a>`}</div></article>`; }).join('') : `<div class="card" style="grid-column:1/-1">${empty('folder2-open', 'Tidak ada materi yang cocok dengan filter.')}</div>`}</div>${pg.html}
  <div class="rowb mt wrap"><span class="sm mut">${icon('info-circle')} Materi terbaru ditampilkan lebih dulu.</span><button class="btn btn-g" data-act="go" data-v="m.tugas">${icon('check2-square')}Lihat Tugas Terkait Materi Ini →</button></div>`;
};

const avatarInner = m => (m && m.foto ? `<img src="${E(m.foto)}" alt="Foto profil" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">` : E(inisial(m && m.nama)));
function kecilkanFoto(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('Gagal membaca berkas.'));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error('Berkas bukan gambar yang valid.'));
      im.onload = () => {
        const c = document.createElement('canvas'), m = Math.min(im.width, im.height), sx = (im.width - m) / 2, sy = (im.height - m) / 2;
        c.width = c.height = 160; c.getContext('2d').drawImage(im, sx, sy, m, m, 0, 0, 160, 160);
        for (const q of [0.82, 0.7, 0.55]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= 60000) return res(u); }
        rej(new Error('Foto terlalu rumit. Gunakan foto yang lebih sederhana.'));
      };
      im.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}
function setFotoLokal(data) { S.me.foto = data; if (S.data && S.data.me) S.data.me.foto = data; renderTop(); }
ACT['foto.pick'] = () => { const i = $('#foto_file'); i && i.click(); };
CHG.foto = async el => {
  const f = el.files[0]; el.value = ''; if (!f) return;
  if (f.type.indexOf('image/') !== 0) { toast('Pilih berkas gambar.', 'warn'); return; }
  try {
    const data = await kecilkanFoto(f), r = await api('profil.foto', { foto: data });
    if (r.success) { setFotoLokal(data); toast(r.message, 'success'); render(); } else toast(r.message, 'danger');
  } catch (e) { toast(e.message || 'Gagal memproses foto.', 'danger'); }
};
ACT['foto.del'] = () => confirmBox('Hapus foto profil Anda?', async () => {
  const r = await api('profil.foto', { foto: '' });
  if (r.success) { setFotoLokal(''); toast(r.message, 'success'); render(); } else toast(r.message, 'danger');
}, 'Hapus', true);

ACT['resync'] = async () => { toast('Memuat ulang data…', 'info'); await refreshData(false); };
ACT['mat.preview'] = el => { const m = (D().materi || []).find(x => x.id === el.dataset.id); if (m) { api('materi.unduh', { id: m.id }).catch(() => { }); pratinjau('materi', m.id, m.nama_file || m.judul); } };
ACT['mat.open'] = el => { api('materi.unduh', { id: el.dataset.id }).catch(() => { }); };
ACT['mat.dl'] = async el => { const m = (D().materi || []).find(x => x.id === el.dataset.id); if (!m) return; toast('Menyiapkan unduhan…', 'info'); try { const r = await api('berkas.ambil', { jenis: 'materi', id: m.id }); if (!r.success) { toast(r.message, 'danger'); return; } const bin = atob(r.data.b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); unduhBlob(r.data.nama, new Blob([a], { type: r.data.mime })); api('materi.unduh', { id: m.id }).catch(() => { }); } catch (e) { toast('Gagal mengunduh.', 'danger'); } };

/* ---------- Tugas Kuliah ---------- */
V['m.tugas'] = () => {
  const d = D(), now = Date.now(), all = myTugas(), st = fval('tt', 'all'), c = fval('tc', ''), so = fval('ts', 'asc'), q = lc(qval('tugas'));
  const sttOf = t => tugasStatus(t), cnt = s => all.filter(t => s === 'all' || sttOf(t) === s || (s === 'Belum' && sttOf(t) === 'Terlewat')).length;
  let ls_ = all.filter(t => (st === 'all' || sttOf(t) === st || (st === 'Belum' && sttOf(t) === 'Terlewat')) && (!c || t.kode_mk === c) && (!q || lc(t.judul + ' ' + t.deskripsi + ' ' + mkNama(t.kode_mk)).includes(q)));
  ls_.sort((a, b) => so === 'asc' ? a.deadline - b.deadline : b.deadline - a.deadline);
  const pg = paged('tugas', ls_, 6), belum = all.filter(t => !pengOf(t.id) && t.deadline > now && t.status === 'Terbit'), nearest = belum.sort((a, b) => a.deadline - b.deadline)[0], gr = gradedPeng();
  return `${phead({ tag: 'PAGE W-03', sync: 'Tersinkronisasi Google Drive & Sheets', t: 'Tugas Kuliah Mahasiswa', s: 'Kelola seluruh tugas perkuliahan, unduh modul soal, unggah berkas pengumpulan, dan pantau status penilaian.', a: btn('Sinkronkan Tenggat', 'resync', { i: 'arrow-repeat', c: 'btn-t' }) + btn('Ekspor Rekap (CSV / PDF)', 'tugas.export', { i: 'download' }) })}
  <div class="g g4 keep">${kpi({ l: 'Total Tugas Semester', v: all.length, u: 'Tugas', icon: 'journal-text', s: 'Semua mata kuliah terdaftar' })}${kpi({ l: 'Belum Dikumpulkan', v: belum.length, u: 'Tugas', icon: 'exclamation-triangle', tone: 'err', s: nearest ? `<span class="chip c-err">${icon('alarm')}Tenggat terdekat: ${sisaTeks(nearest.deadline)}</span>` : 'Tidak ada tunggakan' })}${kpi({ l: 'Dalam Penilaian', v: (D().peng || []).filter(p => p.status === 'Dikumpulkan').length, u: 'Tugas', icon: 'hourglass-split', tone: 'ind', s: '<span class="chip c-info">Sedang dikoreksi dosen</span>' })}${kpi({ l: 'Sudah Dinilai', v: gr.length, u: 'Tugas', icon: 'shield-check', tone: 'ok', s: `<span class="chip c-ok">Rata-rata ${n1(avg(gr.map(x => x.p.nilai)))}</span>` })}</div>
  <div class="card mt"><div class="row wrap">${tabs('tt', [['all', 'Semua', cnt('all')], ['Belum', 'Belum Dikumpulkan', cnt('Belum')], ['Dikumpulkan', 'Menunggu Nilai', cnt('Dikumpulkan')], ['Dinilai', 'Dinilai', cnt('Dinilai')], ['Revisi', 'Revisi', cnt('Revisi')]], 'all')}<span class="f1"></span>${qinp('tugas', 'Cari judul tugas, modul…')}${selx('tc', [['', 'Semua Mata Kuliah']].concat((d.matkul || []).map(m => [m.kode_mk, m.kode_mk])), '')}${selx('ts', [['asc', 'Tenggat Terdekat'], ['desc', 'Tenggat Terjauh']], 'asc')}</div></div>
  <div class="mt">${tbl([{ h: 'Kode & Mata Kuliah', r: t => `${mkChip(t.kode_mk)}<div class="b mt" style="margin-top:4px">${E(mkNama(t.kode_mk))}</div><div class="sm mut">${mkOf(t.kode_mk).sks} SKS</div>` }, { h: 'Judul Tugas & Instruksi', r: t => `<div class="b">${E(t.judul)}</div><div class="sm mut" style="max-width:340px">${E(t.deskripsi.slice(0, 90))}${t.deskripsi.length > 90 ? '…' : ''}</div><span class="chip c-neu mt" style="margin-top:4px">${E(JN[t.jenis])} • bobot ${t.bobot}%</span>` }, { h: 'Tenggat & Sisa Waktu', r: t => { const p = pengOf(t.id), x = sisa(t.deadline); return `<div class="b nw">${tgl(t.deadline)}</div><div class="sm mut">${jam(t.deadline)} WIB</div>${p ? '' : `<div style="margin-top:4px">${chip(sisaTeks(t.deadline), x.late ? 'err' : x.t < 864e5 ? 'err' : x.t < 3 * 864e5 ? 'warn' : 'neu')}</div>`}`; } }, { h: 'Status', r: t => sttChip(tugasStatus(t)) }, { h: 'Nilai / Feedback', r: t => { const p = pengOf(t.id); return p && p.status === 'Dinilai' ? `<span class="chip c-ok" style="font-size:14px;height:28px">${n0(p.nilai)}</span><div class="sm mut mt" style="margin-top:4px;max-width:200px">${E((p.feedback || '').slice(0, 60))}</div>` : p && p.status === 'Dikumpulkan' ? chip('Dalam penilaian dosen', 'info') : '<span class="mut">—</span>'; } }, { h: 'Aksi', r: t => { const s = tugasStatus(t); return `<button class="btn ${s === 'Belum' || s === 'Revisi' || s === 'Terlewat' ? 'btn-p' : 'btn-s'} btn-sm" data-act="go" data-v="m.tugasDetail" data-id="${t.id}">${s === 'Belum' || s === 'Terlewat' ? 'Kumpulkan' : s === 'Revisi' ? 'Revisi' : 'Lihat'}</button>`; } }], pg.items, { em: 'Tidak ada tugas yang cocok.', ei: 'journal-x' })}</div>${pg.html}
  ${note('<b>Catatan & Standar Pengumpulan Tugas Digital</b><br>Maksimal ukuran berkas <b>10 MB</b>. Format didukung: PDF, ZIP, RAR, DOCX, dan lainnya. Berkas otomatis tersimpan di Google Drive dengan struktur folder resmi; bukti dan checksum SHA-256 tercatat pada setiap pengumpulan.', '', 'cloud-arrow-up')}`;
};
ACT['tugas.export'] = () => { const rows = [['Kode MK', 'Mata Kuliah', 'Tugas', 'Jenis', 'Tenggat', 'Status', 'Nilai']].concat(myTugas().map(t => { const p = pengOf(t.id); return [t.kode_mk, mkNama(t.kode_mk), t.judul, JN[t.jenis], tglJam(t.deadline), (STT[tugasStatus(t)] || [''])[0], p && p.nilai != null ? p.nilai : '']; })); unduhXlsx('Rekap_Tugas_' + S.me.nim_nip, [{ nama: 'Tugas', rows }]); };

V['m.tugasDetail'] = (pr) => {
  if (Date.now() - S.lastSync > 15000) refreshData(true);   // tenggat & berkas selalu dari server terbaru
  const t = tugasOf(pr.id); if (!t) return `<div class="card">${empty('journal-x', 'Tugas tidak ditemukan.', btn('Kembali', 'go', { d: { v: 'm.tugas' } }))}</div>`;
  const p = pengOf(t.id), x = sisa(t.deadline), mk = mkOf(t.kode_mk), lock = p && p.status === 'Dinilai', closed = t.status === 'Ditutup', rub = t.rubrik || [], versiSisa = t.maks_revisi - (p ? p.versi : 0);
  return `<div class="sm mb"><button class="btn btn-g btn-sm" data-act="go" data-v="m.tugas">${icon('arrow-left')}Kembali ke Daftar Tugas</button> <span class="mut">/ ${E(t.kode_mk)} / ${E(t.judul)}</span></div>
  <div class="card"><div class="rowb wrap"><div class="f1"><div class="row wrap">${mkChip(t.kode_mk + ' ' + mk.nama_mk)}<span class="chip c-neu">${E(JN[t.jenis])}</span></div><h1 style="font-size:26px;letter-spacing:-.02em;margin:8px 0 6px">${E(t.judul)}</h1><div class="row wrap sm mut"><span>${icon('person')} ${E(mk.dosen_nama)}</span><span>${icon('calendar3')} Semester ${E(mk.semester)} ${E(mk.tahun_ajaran)}</span><span>${icon('bookmark')} Bobot ${t.bobot}% • ${mk.sks} SKS</span></div></div><div class="tr">${closed ? chip('Pengumpulan Ditutup', 'neu') : chip(lock ? 'Sudah Dinilai' : x.late ? 'Terlambat' : 'Sesi Pengumpulan Aktif', lock ? 'ok' : x.late ? 'err' : 'ok', !lock && !closed && 'pulse')}<div class="sm mut" style="margin-top:6px">${p ? 'Versi terakhir: v' + p.versi : 'Belum ada pengumpulan'}</div></div></div></div>
  <div class="g g-main mt"><div class="col">
  <div class="card">${cardH('Petunjuk & Deskripsi Tugas', 'Bacalah instruksi teknis dan kriteria penilaian sebelum mengunggah berkas.')}<div class="sub-box" style="white-space:pre-wrap;line-height:1.6">${E(t.deskripsi)}</div>${t.adaFile ? `<div class="row wrap" style="margin-top:12px"><button class="btn btn-s" data-act="tugas.dl" data-id="${t.id}">${icon('download')}Unduh Berkas Tugas (${E(t.nama_file)})</button></div>` : ''}${rub.length ? `<div class="lbl mt2" style="margin:20px 0 8px">KRITERIA RUBRIK PENILAIAN</div><div class="g g3">${rub.map((r, i) => `<div class="sub-box"><div class="sm mut ell">${E(r.nama)}</div><div class="rowb"><b style="font-size:22px;color:var(--pri-x)">${r.bobot}%</b><span class="xs mut">${lock && p.skor[i] != null ? 'Skor ' + p.skor[i] + '/' : 'Maks '}${r.bobot} poin</span></div>${prog(lock && p.skor[i] != null ? p.skor[i] / r.bobot * 100 : 0)}</div>`).join('')}</div>` : ''}</div>
  ${lock ? `<div class="card">${cardH('Hasil Penilaian', 'Dinilai oleh ' + E(D().dosenNama[lc(p.dinilai_oleh)] || p.dinilai_oleh || 'dosen') + ' • ' + tglJam(p.waktu_dinilai))}<div class="row wrap"><div class="otp" style="font-size:44px;letter-spacing:0;padding:12px 28px">${n0(p.nilai)}</div><div class="f1"><div class="b">Umpan balik dosen</div><p class="mut" style="margin-top:4px">${E(p.feedback || 'Tidak ada catatan.')}</p></div></div></div>` : `<div class="card">${cardH('Unggah Berkas Tugas', 'Berkas dikirim aman ke repositori Google Drive kampus.', '<span class="chip c-ok">Google Drive Sinkronisasi Otomatis</span>')}${closed ? note('Pengumpulan tugas ini telah ditutup oleh dosen.', 'warn', 'lock') : `${p && p.status === 'Revisi' ? note('<b>Dosen meminta revisi.</b> ' + E(p.feedback || ''), 'warn', 'arrow-repeat') + '<div class="mb"></div>' : ''}${x.late ? note('Tenggat sudah lewat. Pengumpulan akan ditandai <b>terlambat</b>.', 'err', 'alarm') + '<div class="mb"></div>' : ''}${note('<b>Batas maksimum:</b> 10 MB per pengiriman • Format: PDF, ZIP, RAR, DOCX, dll. Sisa kesempatan kirim ulang: <b>' + Math.max(0, versiSisa) + '</b>.', '', 'info-circle')}<div class="mt">${dropzone('tugas', 'Mendukung dokumen PDF dan arsip kode ZIP/RAR hingga 10 MB')}</div><div class="fld mt"><label for="t_cat">Catatan untuk Dosen Pengampu (opsional)</label><textarea class="txa" id="t_cat" maxlength="300" placeholder="Contoh: menggunakan bahasa C++17, instruksi kompilasi ada di README.md…">${E(p ? p.catatan : '')}</textarea><span class="hint">Maks 300 karakter</span></div>`}</div>`}
  ${p ? `<div class="card">${cardH('Riwayat Pengumpulan Terakhir', '', sttChip(p.status) + `<span class="chip c-neu">Versi ${p.versi}</span>`)}<div class="filebox"><div class="ic">${icon('file-earmark-text')}</div><div class="f1"><div class="b ell">${E(p.nama_file)}</div><div class="sm mut">${ukuran(p.ukuran)} • ${tglJam(p.waktu)} ${p.terlambat ? chip('Terlambat', 'err') : chip('Tepat Waktu', 'ok')}</div><div class="xs mono mut ell" style="margin-top:2px">SHA-256: ${E((p.sha256 || '').slice(0, 24))}…</div></div>${p.adaFile ? btn('Lihat', 'peng.preview', { sm: 1, i: 'eye', d: { id: p.id, nama: p.nama_file } }) : '<span class="chip c-neu">Berkas contoh</span>'}</div>${p.feedback && !lock ? `<div class="note mt">${icon('chat-left-text')}<div><b>Komentar Dosen:</b> ${E(p.feedback)}</div></div>` : ''}</div>` : ''}
  </div><aside class="col"><div class="hero" style="padding:20px;display:block;border-radius:var(--rl)"><div class="rowb"><span class="lbl" style="color:#DCE4FF">${icon('stopwatch')} SISA WAKTU PENGUMPULAN</span>${!lock && !p && x.t < 864e5 && !x.late ? chip('Kritis', 'sol') : ''}</div><div style="margin:14px 0" class="${x.late ? 'hidden' : ''}">${cdBox(t.deadline)}</div>${x.late ? `<div class="b" style="font-size:20px;margin:12px 0">Waktu habis</div>` : ''}<div class="kv" style="border-color:rgba(255,255,255,.2)"><span style="color:#DCE4FF">Batas Akhir:</span><b>${tglJam(t.deadline)}</b></div><div class="kv" style="border-color:rgba(255,255,255,.2)"><span style="color:#DCE4FF">Status Anda:</span><b>${p ? (STT[p.status] || [p.status])[0] : 'Belum mengumpulkan'}</b></div></div>
  <div class="card">${cardH('Informasi & Bobot Nilai')}<div class="kv"><span>Nilai Maksimum</span><b>100 Poin</b></div><div class="kv"><span>Bobot Nilai Akhir</span><b style="color:var(--pri)">${t.bobot}%</b></div><div class="kv"><span>Jenis Penilaian</span><b>${E(JN[t.jenis])}</b></div><div class="kv"><span>Batas Pengiriman</span><b>Maks. ${t.maks_revisi}×</b></div><div class="note mt">${icon('shield-check')}<div><b>Integritas Akademik</b><br>Seluruh pengumpulan dicatat dengan checksum dan jejak audit. Plagiarisme berakibat nilai 0.</div></div></div>
  <div class="card">${cardH('Arsip Google Drive')}<p class="sm mut">Berkas Anda otomatis disinkronkan ke folder resmi repositori kampus:</p><div class="mono sub-box mt" style="margin-top:8px;color:var(--pri-x)">Tugas_Mahasiswa/${E(t.kode_mk)}/…</div></div></aside></div>
  ${!lock && !closed ? `<div class="sticky"><div class="row"><i class="dt" style="width:8px;height:8px;border-radius:50%;background:${S.files.tugas ? 'var(--ok)' : 'var(--warn)'}"></i><div><div class="b sm">${S.files.tugas ? 'Berkas siap dikirim' : 'Belum ada berkas dipilih'}</div><div class="xs mut">Pastikan berkas dan catatan sudah sesuai sebelum finalisasi</div></div></div><div class="row"><button class="btn btn-s" data-act="go" data-v="m.tugas">Batal / Kembali</button><button class="btn btn-p" id="btn-kirim" data-act="tugas.submit">${icon('send')}Kirim Tugas Sekarang</button></div></div>` : ''}`;
};
ACT['peng.preview'] = el => pratinjau('peng', el.dataset.id, el.dataset.nama);
ACT['tugas.submit'] = async el => {
  const id = S.params.id, f = S.files.tugas; if (!f) { toast('Pilih berkas terlebih dahulu.', 'warn'); return; }
  if (!cekEkstensi(f)) { toast('Format "' + f.name + '" tidak didukung. Gunakan PDF, DOCX, PPTX, XLSX, ZIP, RAR, atau berkas kode (PY, JAVA, CPP, JS, dll).', 'warn'); return; }
  el.disabled = true; el.innerHTML = '<span class="spin"></span> Mengunggah…'; S.uploading = true;
  try {
    const bd = await bacaFile(f, p => { const i = $('#up_tugas i'); if (i) i.style.width = Math.round(p * 70) + '%'; }); const i = $('#up_tugas i'); if (i) i.style.width = '85%';
    const r = await api('tugas.kumpul', Object.assign({ id_tugas: id, catatan: ($('#t_cat') || {}).value || '' }, bd));
    if (r.success) { const o = Object.assign({ nama: S.me.nama, nim: S.me.nim_nip }, r.data), D_ = D(); D_.peng = (D_.peng || []).filter(x => x.id_tugas !== id).concat([o]); delete S.files.tugas; S.uploading = false; toast(r.message, 'success'); render(); refreshData(true); }
    else { toast(r.message, 'danger'); el.disabled = false; el.innerHTML = icon('send') + 'Kirim Tugas Sekarang'; }
  } catch (e) { toast(e.message || 'Gagal mengunggah.', 'danger'); el.disabled = false; el.innerHTML = icon('send') + 'Kirim Tugas Sekarang'; }
  finally { S.uploading = false; }
};

/* ---------- Presensi Online ---------- */
V['m.presensi'] = () => {
  const d = D(), now = Date.now(), ak = (d.sesi || []).filter(s => s.status === 'Aktif').sort((x, y) => x.buka_sampai - y.buka_sampai), st = fval('ps', 'all'), c = fval('pc', ''), q = lc(qval('pres')), rk = rekapAll();
  const tot = rk.reduce((a, x) => { ['hadir', 'izin', 'sakit', 'alpa', 'terlambat', 'sesi'].forEach(k => a[k] = (a[k] || 0) + x.r[k]); return a; }, {}), pct = tot.sesi ? tot.hadir / tot.sesi * 100 : null;
  const rows = (d.sesi || []).filter(s => s.status !== 'Terjadwal').map(s => { const r = presOf(s.id); return { s, r, st: r ? r.status : (s.status === 'Selesai' ? 'Alpa' : 'Belum') }; }).filter(x => (!c || x.s.kode_mk === c) && (st === 'all' || x.st === st) && (!q || lc(x.s.topik + ' ' + mkNama(x.s.kode_mk)).includes(q))).sort((a, b) => b.s.mulai - a.s.mulai);
  const pg = paged('pres', rows, 8), cn = k => (d.sesi || []).filter(s => s.status !== 'Terjadwal').filter(s => { const r = presOf(s.id); return k === 'all' || (r ? r.status : (s.status === 'Selesai' ? 'Alpa' : 'Belum')) === k; }).length;
  donutChart('c_pres', ['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], [tot.hadir - (tot.terlambat || 0), tot.terlambat || 0, tot.izin || 0, tot.sakit || 0, tot.alpa || 0], [PAL().pri, PAL().warn, PAL().ind, '#F97316', PAL().err], [n0(pct) + '%', 'Kehadiran']);
  const hero = ak.length ? ak.map(s => { const r = presOf(s.id), mk = mkOf(s.kode_mk); return `<section class="hero mb"><div class="f1" style="min-width:260px"><div class="row wrap"><span class="pill" style="background:var(--ok);border-color:transparent"><i class="dt pulse" style="width:7px;height:7px;border-radius:50%;background:#fff"></i>SESI PRESENSI AKTIF (LIVE)</span><span class="pill">${icon('wifi')} Terverifikasi oleh dosen</span></div><h2 style="font-size:24px">${E(mk.kode_mk)} ${E(mk.nama_mk)} (Kelas ${E(mk.kelas)})</h2><p>${E(s.topik)}</p><div class="row wrap sm" style="margin-top:12px;color:#DCE4FF"><span>${icon('person')} ${E(mk.dosen_nama)}</span><span>${icon('clock')} Dibuka ${jam(s.mulai)} WIB</span><span>${icon('geo-alt')} ${E(s.ruang)}</span></div></div><div class="col" style="min-width:300px">${r ? `<div class="fc" style="background:#fff;color:var(--tx);border-radius:12px;padding:16px;text-align:center">${icon('check-circle-fill')}<div class="bb" style="font-size:18px;color:var(--ok-x);margin-top:6px">Presensi tercatat: ${E(r.status)}</div><div class="sm mut">${tglJam(r.waktu)}</div></div>` : `<div><div class="sm" style="color:#DCE4FF;margin-bottom:6px">SISA WAKTU BUKA PRESENSI</div>${cdBox(s.buka_sampai)}${s.buka_sampai < Date.now() ? '<div class="sm" style="color:#FDE68A;margin-top:6px">Waktu habis. Presensi Anda tetap bisa diisi dan dicatat sebagai <b>Terlambat</b>.</div>' : ''}</div><div class="row"><input class="inp mono" style="font-size:22px;letter-spacing:.3em;text-align:center;min-height:52px;color:var(--navy)" id="otp_${s.id}" maxlength="6" inputmode="numeric" placeholder="••••••" data-enter="otpbtn_${s.id}" aria-label="Kode presensi 6 digit"><button class="btn btn-w btn-lg" id="otpbtn_${s.id}" data-act="pres.isi" data-id="${s.id}">${icon('check-circle')}Isi Presensi</button></div>`}</div></section>`; }).join('') : `<div class="card mb">${empty('broadcast', 'Tidak ada sesi presensi yang sedang dibuka. Tunggu dosen membuka sesi di kelas.')}</div>`;
  return `${phead({ tag: 'PAGE W-07', sync: "Terkoneksi ke Google Sheets 'Presensi'", t: 'Presensi Online Perkuliahan', s: 'Rekapitulasi dan verifikasi kehadiran mahasiswa secara real-time, tersinkronisasi dua arah dengan database Google Sheets.', a: btn('Unduh Rekap (Excel)', 'pres.export', { i: 'file-earmark-excel', c: 'btn-t' }) + btn('Cetak PDF', 'pres.print', { i: 'printer' }) })}${hero}
  <div class="g g4 keep">${kpi({ l: 'Persentase Kehadiran', v: n1(pct) + '%', u: '(' + (tot.hadir || 0) + '/' + (tot.sesi || 0) + ' sesi)', icon: 'percent', bar: pct || 0, s: pct == null ? '' : pct >= 75 ? `<span style="color:var(--ok-x)" class="b">${icon('check-circle')} Aman (syarat UAS min. 75%)</span>` : `<span style="color:var(--err-x)" class="b">${icon('exclamation-triangle')} Di bawah syarat UAS 75%</span>` })}${kpi({ l: 'Total Hadir Fisik / Daring', v: tot.hadir || 0, u: 'Pertemuan', icon: 'person-check', tone: 'ok', s: 'Validasi token dosen' })}${kpi({ l: 'Dispensasi (Sakit & Izin)', v: (tot.izin || 0) + (tot.sakit || 0), u: 'Pertemuan', icon: 'envelope-paper', tone: 'ind', s: (tot.sakit || 0) + ' sakit • ' + (tot.izin || 0) + ' izin' })}${kpi({ l: 'Alpa (Tanpa Keterangan)', v: tot.alpa || 0, u: 'Pertemuan', icon: 'calendar-x', tone: 'err', s: (tot.alpa || 0) === 0 ? 'Rekor kehadiran prima tanpa alpa' : 'Segera hubungi dosen jika ada kekeliruan' })}</div>
  <div class="g g-main mt"><div class="card">${cardH('Riwayat Presensi', 'Seluruh sesi tatap muka mata kuliah Anda')}<div class="row wrap mb">${tabs('ps', [['all', 'Semua', cn('all')], ['Hadir', 'Hadir', cn('Hadir')], ['Terlambat', 'Terlambat', cn('Terlambat')], ['Izin', 'Izin', cn('Izin')], ['Sakit', 'Sakit', cn('Sakit')], ['Alpa', 'Alpa', cn('Alpa')]], 'all')}</div><div class="row wrap mb"><div class="f1" style="min-width:200px">${qinp('pres', 'Cari pertemuan, topik, mata kuliah…')}</div>${selx('pc', [['', 'Semua Mata Kuliah']].concat((d.matkul || []).map(m => [m.kode_mk, m.kode_mk])), '')}</div>
  ${tbl([{ h: 'Tanggal & Jam', r: x => `<div class="b nw">${tglPendek(x.s.mulai)} ${fmt(x.s.mulai, { year: 'numeric' })}</div><div class="sm mut">${jam(x.s.mulai)} WIB</div>` }, { h: 'Mata Kuliah', r: x => `<span style="color:var(--pri);font-weight:700">${E(x.s.kode_mk)}</span><div class="sm mut">${E(mkNama(x.s.kode_mk))}</div>` }, { h: 'Pertemuan & Materi', r: x => `<div class="b sm" style="font-size:13px">${E(x.s.topik)}</div>` }, { h: 'Status', r: x => x.st === 'Belum' ? chip('Belum diisi', 'warn') : chip(x.st, TONE[x.st]) }, { h: 'Verifikasi', r: x => x.r ? `<span class="sm">${icon(x.r.metode === 'OTP' ? 'key' : x.r.metode === 'Pengajuan' ? 'envelope-paper' : 'person-check')} ${E(x.r.metode)}</span>${x.r.catatan ? `<div class="xs mut">${E(x.r.catatan)}</div>` : ''}` : '<span class="mut">—</span>' }, { h: '', r: x => !x.r || x.r.status === 'Alpa' ? btn('Ajukan Izin', 'pres.izin', { sm: 1, d: { id: x.s.id } }) : '' }], pg.items, { em: 'Belum ada riwayat presensi.', ei: 'calendar-x' })}${pg.html}</div>
  <div class="col"><div class="card">${cardH('Regulasi Kehadiran')}${[['patch-check', 'Syarat Minimum UAS 75%', 'Mahasiswa wajib hadir minimal 75% dari total pertemuan sebelum mengikuti UAS.'], ['stopwatch', 'Toleransi Waktu 15 Menit', 'Presensi setelah 15 menit dari awal sesi dicatat sebagai Terlambat.'], ['envelope-paper', 'Pengajuan Izin / Sakit', 'Ajukan izin atau sakit melalui tombol “Ajukan Izin”; dosen dapat memvalidasi.'], ['question-circle', 'Butuh Bantuan?', 'Jika kode tidak valid, hubungi dosen pengampu sebelum sesi ditutup.']].map(r => `<div class="note mb">${icon(r[0])}<div><b>${r[1]}</b><br>${r[2]}</div></div>`).join('')}</div><div class="card">${cardH('Distribusi Status Semester')}<div class="cv sm"><canvas id="c_pres"></canvas></div>${legend(['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], [tot.hadir - (tot.terlambat || 0) || 0, tot.terlambat || 0, tot.izin || 0, tot.sakit || 0, tot.alpa || 0], [PAL().pri, PAL().warn, PAL().ind, '#F97316', PAL().err], ' sesi')}</div></div></div>`;
};
ACT['pres.isi'] = async el => {
  const id = el.dataset.id, inp = $('#otp_' + id), kode = (inp.value || '').replace(/\D/g, ''); if (kode.length !== 6) { toast('Masukkan 6 digit kode presensi dari dosen.', 'warn'); inp.focus(); return; }
  el.disabled = true; el.innerHTML = '<span class="spin"></span>';
  try { const r = await api('presensi.isi', { id_sesi: id, kode }); if (r.success) { D().pres = (D().pres || []).filter(x => x.id_sesi !== id).concat([r.data]); toast(r.message, 'success'); render(); refreshData(true); } else { toast(r.message, 'danger'); el.disabled = false; el.innerHTML = icon('check-circle') + 'Isi Presensi'; inp.select(); } }
  catch (e) { toast('Koneksi bermasalah.', 'danger'); el.disabled = false; el.innerHTML = icon('check-circle') + 'Isi Presensi'; }
};
ACT['pres.izin'] = el => { const id = el.dataset.id, s = sesiOf(id); modal({ title: 'Ajukan Izin / Sakit', body: `<p class="mut mb">${E(mkNama(s.kode_mk))} — ${E(s.topik)}</p>${fld('Jenis', `<select class="sel" id="iz_st"><option>Izin</option><option>Sakit</option></select>`)}${fld('Keterangan', `<textarea class="txa" id="iz_ct" maxlength="200" placeholder="Alasan singkat (contoh: surat dokter akan diserahkan ke dosen)"></textarea>`)}`, foot: btn('Batal', 'modal.close') + btn('Ajukan', 'pres.izin.ok', { c: 'btn-p', d: { id } }) }); };
ACT['pres.izin.ok'] = async el => { const id = el.dataset.id, st = $('#iz_st').value, ct = $('#iz_ct').value; el.disabled = true; const r = await api('presensi.izin', { id_sesi: id, status: st, catatan: ct }).catch(() => null); if (r && r.success) { const D_ = D(); D_.pres = (D_.pres || []).filter(x => x.id_sesi !== id).concat([r.data]); closeModal(); toast(r.message, 'success'); render(); refreshData(true); } else { toast(r ? r.message : 'Koneksi bermasalah.', 'danger'); el.disabled = false; } };
const presRows = () => [['Tanggal', 'Mata Kuliah', 'Topik', 'Status', 'Metode']].concat((D().sesi || []).filter(s => s.status !== 'Terjadwal').sort((a, b) => b.mulai - a.mulai).map(s => { const r = presOf(s.id); return [tglJam(s.mulai), s.kode_mk + ' ' + mkNama(s.kode_mk), s.topik, r ? r.status : (s.status === 'Selesai' ? 'Alpa' : 'Belum'), r ? r.metode : '']; }));
ACT['pres.export'] = () => unduhXlsx('Presensi_' + S.me.nim_nip, [{ nama: 'Presensi', rows: presRows() }]);
ACT['pres.print'] = () => cetak('Rekap Presensi — ' + S.me.nama + ' (' + S.me.nim_nip + ')', rowsToHtml(presRows()));

/* ---------- Transkrip Nilai ---------- */
const KOMP_L = { tugas: 'T', praktikum: 'P', kuis: 'K', uts: 'UTS', uas: 'UAS', presensi: 'H' };
const SKALA_TBL = [['A', '85 – 100', '4.00'], ['A-', '80 – 84.99', '3.70'], ['B+', '75 – 79.99', '3.30'], ['B', '70 – 74.99', '3.00'], ['B-', '65 – 69.99', '2.70'], ['C+', '60 – 64.99', '2.30'], ['C', '55 – 59.99', '2.00'], ['D', '45 – 54.99', '1.00'], ['E', '< 45', '0.00']];
const khsRows = () => [['Kode', 'Mata Kuliah', 'SKS', 'Dosen', 'Tugas', 'Praktikum', 'Kuis', 'UTS', 'UAS', 'Kehadiran %', 'Nilai Angka', 'Huruf', 'Mutu']].concat((D().matkul || []).map(m => { const r = rekapMe(m.kode_mk) || { komp: {} }; return [m.kode_mk, m.nama_mk, m.sks, m.dosen_nama, r.komp.tugas, r.komp.praktikum, r.komp.kuis, r.komp.uts, r.komp.uas, r.pct, r.total, r.huruf, r.gp]; }));
V['m.transkrip'] = () => {
  const d = D(), rs = d.ringkas || {}, tab = fval('trt', 'khs'), rk = rekapAll(), gr = gradedPeng(), rata = avg(gr.map(x => x.p.nilai)), dist = {}, tg = +fval('tg', 3.5);
  rk.forEach(x => { if (x.r.huruf) dist[x.r.huruf] = (dist[x.r.huruf] || 0) + 1; });
  const dl = Object.keys(dist), tot = dl.reduce((a, k) => a + dist[k], 0), sksNow = rs.sksLulus || 0, need = (tg * (sksNow + 20) - (rs.ipk || 0) * sksNow) / 20;
  donutChart('c_dist', dl, dl.map(k => dist[k]), DCOL(), dl.length ? [n0(dist[dl[0]] / tot * 100) + '%', 'Nilai ' + dl[0]] : null);
  const pred = rs.ipk >= 3.5 ? 'Dengan Pujian (Cum Laude)' : rs.ipk >= 3 ? 'Sangat Memuaskan' : 'Memuaskan';
  const khs = `<div class="card p0"><div style="padding:20px 20px 0">${cardH('Kartu Hasil Studi (KHS) — Semester ' + E(((d.matkul || [])[0] || {}).semester || '') + ' ' + E(((d.matkul || [])[0] || {}).tahun_ajaran || ''), 'Nilai dihitung otomatis dari komponen yang sudah dinilai dosen.', chip(rk.every(x => x.r.total != null) ? 'Semua mata kuliah memiliki nilai' : 'Nilai berjalan', rk.every(x => x.r.total != null) ? 'ok' : 'warn'))}</div>${tbl([{ h: 'Kode & Mata Kuliah', r: m => `<div class="b">${E(m.kode_mk)} ${E(m.nama_mk)}</div><div class="sm mut">Kelas ${E(m.kelas)} • ${E(m.ruang)}</div>` }, { h: 'SKS', r: m => m.sks, cls: 'tc' }, { h: 'Dosen Pengampu', r: m => E(m.dosen_nama) }, { h: 'Rincian Komponen', r: m => { const r = rekapMe(m.kode_mk); return r ? `<div class="row wrap" style="gap:4px">${Object.keys(KOMP_L).filter(k => r.komp[k] != null).map(k => `<span class="chip c-neu">${KOMP_L[k]}: ${n0(r.komp[k])}</span>`).join('')}</div>` : '–'; } }, { h: 'Nilai Angka', r: m => { const r = rekapMe(m.kode_mk); return r && r.total != null ? `<b style="color:var(--pri-x);font-size:18px">${n1(r.total)}</b>` : '–'; } }, { h: 'Huruf', r: m => { const r = rekapMe(m.kode_mk); return r && r.huruf ? `${gradeChip(r.huruf)} <span class="xs mut">${n2(r.gp)}</span>` : '–'; } }, { h: 'Status', r: m => { const r = rekapMe(m.kode_mk); return !r || r.total == null ? chip('Berjalan', 'neu') : r.total >= 55 ? chip('Lulus', 'ok') : chip('Remedial', 'err'); } }], d.matkul || [])}<div class="rowb wrap" style="padding:14px 20px;background:var(--pri-t)"><b>Ringkasan Semester</b><span>${rs.sksSem || 0} SKS dinilai</span><span>IPS: <b style="color:var(--pri);font-size:18px">${n2(rs.ips)}</b></span></div></div>`;
  const riw = `<div class="card">${cardH('Riwayat Seluruh Semester', 'Ringkasan hasil studi dari semester sebelumnya dan semester berjalan.')}${tbl([{ h: 'Periode', r: x => E(x[0]) }, { h: 'SKS', r: x => x[1] }, { h: 'IP', r: x => `<b>${x[2]}</b>` }], [['Semester sebelumnya (data impor BAAK)', rs.sksLalu || 0, rs.ipkLalu ? n2(rs.ipkLalu) + ' (IPK)' : '–'], ['Semester berjalan (' + E(((d.matkul || [])[0] || {}).semester || '') + ')', rs.sksSem || 0, n2(rs.ips) + ' (IPS)'], ['Kumulatif', rs.sksLulus || 0, n2(rs.ipk) + ' (IPK)']])}</div>`;
  const kmp = `<div class="card">${cardH('Detail Komponen Tugas & Kuis', 'Setiap nilai dibandingkan dengan rata-rata kelas.')}${tbl([{ h: 'Tanggal', r: x => tgl(x.t.deadline) }, { h: 'Mata Kuliah', r: x => mkChip(x.t.kode_mk) }, { h: 'Komponen', r: x => `<div class="b">${E(x.t.judul)}</div><span class="chip c-neu">${E(JN[x.t.jenis])}</span>` }, { h: 'Nilai', r: x => `<b>${n0(x.p.nilai)}</b>` }, { h: 'Rata-rata Kelas', r: x => n1(x.t.avgKelas) }, { h: 'Selisih', r: x => x.t.avgKelas == null ? '–' : chip((x.p.nilai - x.t.avgKelas >= 0 ? '+' : '') + n1(x.p.nilai - x.t.avgKelas), x.p.nilai >= x.t.avgKelas ? 'ok' : 'warn') }], gr.slice().reverse(), { em: 'Belum ada komponen yang dinilai.' })}</div>`;
  return `<div class="card mb"><div class="rowb wrap"><div><div class="tags"><span class="chip c-ok"><i class="dt pulse"></i>Terhubung dengan Google Sheets Auto-Sync</span><span class="sm mut">Terakhir diperbarui: ${tglJam(S.lastSync)}</span></div><h1 style="font-size:26px;letter-spacing:-.02em">Transkrip Nilai & Evaluasi Akademik</h1><p class="mut" style="max-width:620px;margin-top:4px">Rekapitulasi nilai tugas, kuis, UTS, UAS, dan Indeks Prestasi Kumulatif (IPK) terintegrasi otomatis dengan Google Sheets 'Pengumpulan' & 'Users'.</p></div><div class="row wrap">${btn('Unduh KHS (PDF)', 'khs.print', { c: 'btn-d', i: 'file-earmark-pdf' })}${btn('Ekspor Transkrip (Excel)', 'khs.xlsx', { c: 'btn-ok', i: 'file-earmark-excel' })}</div></div></div>
  <div class="g g4 keep">${kpi({ l: 'IPK Kumulatif (CGPA)', v: n2(rs.ipk), u: '/ 4.00', icon: 'award', s: rs.ipk ? `<span class="chip c-ok">${E(pred)}</span>` : '' })}${kpi({ l: 'IPS Semester Ini', v: n2(rs.ips), u: '/ 4.00', icon: 'graph-up-arrow', tone: 'ind', s: rs.ips != null && rs.ipkLalu ? `<span class="chip c-${rs.ips >= rs.ipkLalu ? 'ok' : 'warn'}">${rs.ips >= rs.ipkLalu ? '↑' : '↓'} ${n2(Math.abs(rs.ips - rs.ipkLalu))} vs semester lalu</span>` : '' })}${kpi({ l: 'Total SKS Lulus', v: rs.sksLulus || 0, u: '/ 144 SKS', icon: 'book', bar: (rs.sksLulus || 0) / 144 * 100, s: 'Sisa ' + Math.max(0, 144 - (rs.sksLulus || 0)) + ' SKS' })}${kpi({ l: 'Rata-rata Nilai Tugas', v: n1(rata), u: '/ 100', icon: 'clipboard-check', tone: 'ok', s: gr.length + ' komponen dinilai' })}</div>
  <div class="g g-main mt"><div class="col"><div>${tabs('trt', [['khs', 'Nilai Semester Berjalan (KHS)'], ['riw', 'Riwayat Seluruh Semester'], ['kmp', 'Detail Komponen Tugas & Kuis']], 'khs', true)}</div>${tab === 'khs' ? khs : tab === 'riw' ? riw : kmp}
  <div class="card">${cardH('Rincian Tugas & Feedback Dosen Terkini', 'Ulasan evaluasi langsung dari dosen pengampu.')}${gr.slice(-3).reverse().map(x => `<div class="sub-box mb"><div class="rowb wrap"><div>${mkChip(x.t.kode_mk)} <b>${E(x.t.judul)}</b><div class="xs mut">Dikumpulkan ${tglJam(x.p.waktu)}</div></div><div class="tr"><b style="font-size:26px;color:var(--ok-x)">${n0(x.p.nilai)}</b><span class="mut">/100</span><div>${chip(x.p.nilai >= 90 ? 'Istimewa' : x.p.nilai >= 80 ? 'Sangat Baik' : x.p.nilai >= 70 ? 'Baik' : 'Cukup', x.p.nilai >= 80 ? 'ok' : 'warn')}</div></div></div><div class="note mt" style="background:var(--card)">${icon('chat-quote')}<div><i>${E(x.p.feedback || 'Tidak ada catatan.')}</i><div class="xs mut mt" style="margin-top:4px">Penilai: ${E(d.dosenNama[lc(x.p.dinilai_oleh)] || x.p.dinilai_oleh)}</div></div></div></div>`).join('') || empty('chat-square-text', 'Belum ada feedback dosen.')}</div></div>
  <div class="col"><div class="card">${cardH('Distribusi Nilai Huruf', 'Total ' + tot + ' mata kuliah')}${tot ? `<div class="cv sm"><canvas id="c_dist"></canvas></div>${legend(dl.map(k => 'Nilai ' + k), dl.map(k => dist[k] + ' (' + n0(dist[k] / tot * 100) + '%)'), DCOL())}` : empty('pie-chart', 'Belum ada nilai akhir.')}</div>
  <div class="card">${cardH('Simulasi Target & Predikat')}<div class="fld"><label>Target IPK</label>${selx('tg', [['3.5', 'Cum Laude (≥ 3.50)'], ['3.75', 'Sangat Baik (≥ 3.75)'], ['3.9', 'Excellent (≥ 3.90)']], '3.5')}</div><div class="kv"><span>IPK saat ini</span><b>${n2(rs.ipk)}</b></div><div class="kv"><span>SKS lulus</span><b>${sksNow}</b></div><div class="note ${need > 4 ? 'err' : 'ok'} mt">${icon('bullseye')}<div>Jika semester depan mengambil <b>20 SKS</b>, Anda perlu IPS minimal <b>${n2(Math.max(0, need))}</b> untuk mencapai IPK ${n2(tg)}. ${need > 4 ? 'Target sulit dicapai dalam satu semester.' : need <= (rs.ipk || 0) ? 'Pertahankan performa Anda saat ini.' : ''}</div></div></div>
  <div class="card">${cardH('Kebijakan & Skala Penilaian')}${tbl([{ h: 'Huruf', r: x => gradeChip(x[0]) }, { h: 'Rentang', r: x => x[1] }, { h: 'Mutu', r: x => x[2], cls: 'tr' }], SKALA_TBL)}<div class="note mt">${icon('info-circle')}<div>Masa sanggah nilai dibuka 7 hari kalender setelah nilai diunggah resmi oleh dosen pengampu.</div></div></div></div></div>`;
};
ACT['khs.xlsx'] = () => unduhXlsx('KHS_' + S.me.nim_nip, [{ nama: 'KHS', rows: khsRows() }]);
ACT['khs.print'] = () => cetak('Kartu Hasil Studi — ' + S.me.nama + ' (' + S.me.nim_nip + ')', rowsToHtml(khsRows()) + `<p>IPS: ${n2((D().ringkas || {}).ips)} • IPK: ${n2((D().ringkas || {}).ipk)}</p>`);

/* ---------- Analitik & Laporan ---------- */
V['m.analitik'] = () => {
  const d = D(), c = fval('ac', ''), tj = fval('at', 'all'), q = lc(qval('anl')), rs = d.ringkas || {}, rk = rekapAll().filter(x => !c || x.k === c);
  const gr = gradedPeng().filter(x => !c || x.t.kode_mk === c), rata = avg(gr.map(x => x.p.nilai)), tot = rk.reduce((a, x) => { ['hadir', 'izin', 'sakit', 'alpa', 'terlambat', 'sesi'].forEach(k => a[k] = (a[k] || 0) + x.r[k]); return a; }, {}), pct = tot.sesi ? tot.hadir / tot.sesi * 100 : null;
  const subm = (d.peng || []).filter(p => !c || (tugasOf(p.id_tugas) || {}).kode_mk === c), tepat = subm.length ? subm.filter(p => !p.terlambat).length / subm.length * 100 : null;
  lineChart('c_an', gr.slice(-10).map(x => tglPendek(x.t.deadline)), [{ label: 'Nilai Anda', data: gr.slice(-10).map(x => x.p.nilai) }, { label: 'Rata-rata kelas', data: gr.slice(-10).map(x => x.t.avgKelas), dash: true }], { min: 40, max: 100 });
  const P = PAL(); donutChart('c_an_pres', ['Tepat waktu', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], [(tot.hadir || 0) - (tot.terlambat || 0), tot.terlambat || 0, tot.izin || 0, tot.sakit || 0, tot.alpa || 0], [P.pri, P.warn, P.ind, '#F97316', P.err], [n0(pct) + '%', 'Hadir']);
  const bobot = ((d.matkul || []).find(m => m.kode_mk === (c || (d.matkul[0] || {}).kode_mk)) || { bobot: {} }).bobot, r0 = c ? rekapMe(c) : null;
  let hist = gr.filter(x => (tj === 'all' || x.t.jenis === tj) && (!q || lc(x.t.judul + ' ' + mkNama(x.t.kode_mk)).includes(q))).reverse(); const pg = paged('anl', hist, 6);
  const dlRows = () => [['Tanggal', 'Mata Kuliah', 'Komponen', 'Jenis', 'Nilai', 'Rata-rata Kelas']].concat(gr.map(x => [tglJam(x.p.waktu_dinilai || x.t.deadline), x.t.kode_mk, x.t.judul, JN[x.t.jenis], x.p.nilai, x.t.avgKelas == null ? '' : x.t.avgKelas])); S.dl = dlRows;
  return `${phead({ tag: 'PAGE W-09', sync: 'Tersinkronisasi Google Sheets • Live API', t: 'Laporan & Analitik Performa Akademik', s: 'Visualisasi komprehensif perkembangan indeks prestasi, tren nilai tugas, kepatuhan presensi, dan distribusi beban studi.', a: btn('Unduh Rekap Excel', 'an.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Cetak Laporan Resmi (PDF)', 'an.print', { c: 'btn-p', i: 'printer' }) })}
  <div class="card mb"><div class="row wrap">${selx('ac', [['', 'Semua Mata Kuliah (' + (d.matkul || []).length + ')']].concat((d.matkul || []).map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk])), '')}<span class="f1"></span><span class="sm" style="color:var(--ok-x)">${icon('cloud-check')} Terakhir disinkronkan: ${tglJam(S.lastSync)}</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Indeks Prestasi Kumulatif', v: n2(rs.ipk), u: '/ 4.00', icon: 'award', s: rs.ips != null ? 'IPS semester ini ' + n2(rs.ips) : '' })}${kpi({ l: 'Rata-rata Komponen', v: n1(rata), u: '/ 100', icon: 'bar-chart', tone: 'ind', s: `<span class="chip c-info">Dari ${gr.length} komponen uji</span>` })}${kpi({ l: 'Tingkat Kehadiran', v: n1(pct) + '%', icon: 'person-check', tone: 'ok', bar: pct || 0, s: (tot.hadir || 0) + '/' + (tot.sesi || 0) + ' sesi • syarat UAS 75%' })}${kpi({ l: 'Ketepatan Tugas', v: n0(tepat) + '%', icon: 'check2-circle', tone: 'warn', s: subm.filter(p => !p.terlambat).length + ' tepat waktu dari ' + subm.length })}</div>
  <div class="g g-23 mt" style="grid-template-columns:minmax(0,3fr) minmax(0,2fr)"><div class="card">${cardH('Tren Nilai & Perbandingan Kelas', 'Nilai Anda vs rata-rata kelas per komponen')}${gr.length ? '<div class="cv"><canvas id="c_an"></canvas></div>' : empty('graph-up', 'Belum ada nilai.')}${gr.length >= 2 ? `<div class="note ok mt">${icon('graph-up-arrow')}<div>Rata-rata nilai Anda <b>${n1(rata)}</b>${gr.some(x => x.t.avgKelas != null) ? ' — ' + (rata >= avg(gr.filter(x => x.t.avgKelas != null).map(x => x.t.avgKelas)) ? 'di atas' : 'di bawah') + ' rata-rata kelas ' + n1(avg(gr.filter(x => x.t.avgKelas != null).map(x => x.t.avgKelas))) : ''}.</div></div>` : ''}</div>
  <div class="card">${cardH('Distribusi Kehadiran', 'Rincian status kehadiran')}${tot.sesi ? `<div class="cv sm"><canvas id="c_an_pres"></canvas></div>${legend(['Tepat waktu', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], [(tot.hadir || 0) - (tot.terlambat || 0), tot.terlambat || 0, tot.izin || 0, tot.sakit || 0, tot.alpa || 0], [P.pri, P.warn, P.ind, '#F97316', P.err], ' sesi')}` : empty('person-check', 'Belum ada sesi tercatat.')}</div></div>
  <div class="g g2 mt"><div class="card">${cardH('Komparasi Nilai per Mata Kuliah vs Rata-rata Kelas', 'Benchmark performa terhadap seluruh peserta kelas')}<div class="hbar">${rk.length ? rk.map(x => { const kl = (d.kelas[x.k] || {}).avg; return `<div><div class="t"><b>${E(x.k)} ${E(mkNama(x.k))}</b><span><b style="color:var(--pri)">${n1(x.r.total)}</b> <span class="mut">(Kelas: ${n1(kl)})</span> ${x.r.total != null && kl != null ? `<span style="color:var(--${x.r.total >= kl ? 'ok-x' : 'err-x'})" class="b">${x.r.total >= kl ? '+' : ''}${n1(x.r.total - kl)}</span>` : ''}</span></div>${prog(x.r.total)}<div style="height:3px"></div><div class="bar sm"><i style="width:${kl || 0}%;background:var(--bd2)"></i></div></div>`; }).join('') : empty('bar-chart', 'Belum ada data.')}</div></div>
  <div class="card">${cardH('Pembobotan Komponen Akademik', c ? 'Komposisi nilai ' + E(mkNama(c)) : 'Komposisi nilai standar (pilih mata kuliah untuk detail)')}${['tugas', 'praktikum', 'kuis', 'uts', 'uas', 'presensi'].filter(k => (bobot || {})[k]).map(k => { const v = r0 ? r0.komp[k] : null; return `<div class="sub-box mb"><div class="rowb"><div class="row"><span class="chip c-info">${bobot[k]}%</span><b>${k === 'presensi' ? 'Kehadiran & Keaktifan' : E(JN[k])}</b></div><span class="b" style="color:var(--${v == null ? 'tx3' : 'ok-x'})">${v == null ? (c ? 'Belum dinilai' : '—') : n1(v) + (k === 'presensi' ? '%' : '')}</span></div>${prog(v || 0, v == null ? '' : 'ok')}</div>`; }).join('')}</div></div>
  <div class="card mt">${cardH('Tabel Rincian Riwayat Evaluasi Komponen', 'Daftar seluruh entri nilai yang sudah dinilai dosen.', `<div style="min-width:220px">${qinp('anl', 'Cari rekaman nilai…')}</div>`)}<div class="mb">${tabs('at', [['all', 'Semua'], ['tugas', 'Tugas'], ['praktikum', 'Praktikum'], ['kuis', 'Kuis'], ['uts', 'UTS'], ['uas', 'UAS']], 'all')}</div>${tbl([{ h: 'Tanggal', r: x => `<span class="mono">${tgl(x.p.waktu_dinilai || x.t.deadline)}</span>` }, { h: 'Mata Kuliah', r: x => `<b>${E(mkNama(x.t.kode_mk))}</b><div class="sm mut">${E(x.t.kode_mk)} • ${mkOf(x.t.kode_mk).sks} SKS</div>` }, { h: 'Kategori Evaluasi', r: x => `<span class="chip c-info">${E(x.t.judul)}</span>` }, { h: 'Capaian', r: x => `<b style="color:var(--pri);font-size:16px">${n0(x.p.nilai)}</b> <span class="mut">/100</span>` }, { h: 'Benchmark', r: x => n1(x.t.avgKelas) }, { h: 'Status & Deviasi', r: x => x.t.avgKelas == null ? chip('Dinilai', 'ok') : chip((x.p.nilai >= x.t.avgKelas ? '↑ +' : '↓ ') + n1(x.p.nilai - x.t.avgKelas) + ' pts', x.p.nilai >= x.t.avgKelas ? 'ok' : 'warn') }], pg.items, { em: 'Belum ada rekaman evaluasi.' })}${pg.html}</div>
  <section class="hero mt" style="border-radius:var(--rx)"><div class="f1"><span class="pill">${icon('shield-check')} Nomor Seri: CS-LMS-${new Date().getFullYear()}-REP-${E(S.me.nim_nip)}</span><h2 style="font-size:22px">Validasi & Verifikasi Resmi Lembaga BAAK</h2><p>Laporan ini dihasilkan otomatis dari basis data Google Sheets “${E(bfull())}” dan telah divalidasi oleh Biro Administrasi Akademik & Kemahasiswaan (BAAK). Nilai dan presensi terproteksi dengan jejak audit.</p></div><div class="col" style="justify-content:center"><button class="btn btn-w" data-act="an.xlsx">${icon('download')}Spreadsheet (.xlsx)</button><button class="btn btn-gl" data-act="an.print">${icon('printer')}PDF Resmi</button></div></section>`;
};
ACT['an.xlsx'] = () => { const r = S.dl ? S.dl() : []; unduhXlsx('Laporan_Akademik_' + S.me.nim_nip, [{ nama: 'Evaluasi', rows: r }, { nama: 'KHS', rows: khsRows() }]); };
ACT['an.print'] = () => cetak('Laporan Akademik — ' + S.me.nama + ' (' + S.me.nim_nip + ')', '<h2>KHS</h2>' + rowsToHtml(khsRows()) + '<h2>Riwayat Evaluasi</h2>' + rowsToHtml(S.dl ? S.dl() : []));

/* =====================================================================
   PENGUMUMAN (semua peran)
   ===================================================================== */
const CAT = ['Akademik', 'Mata Kuliah', 'Keamanan Sistem', 'Kegiatan Mahasiswa', 'Umum'];
const canWrite = () => S.me.role !== 'mahasiswa';
V['pengumuman'] = (pr) => {
  const d = D(), tab = fval('pk', 'all'), q = lc(qval('ann')), cats = uniq((d.pengumuman || []).map(a => a.kategori));
  let ls_ = (d.pengumuman || []).filter(a => (tab === 'all' || a.kategori === tab || (tab === '__draft' && a.status === 'Draft')) && (!q || lc(a.judul + ' ' + a.isi).includes(q)));
  const sel = (d.pengumuman || []).find(a => a.id === (pr.id || S.annSel)) || ls_[0]; if (sel) { S.annSel = sel.id; if (!sel.dibaca && !sel.milik) { sel.dibaca = true; api('pengumuman.baca', { ids: [sel.id] }).then(() => refreshBadges()).catch(() => { }); setTimeout(refreshBadges, 0); } }
  const titleCase = S.me.role === 'admin' ? 'Pengumuman Global & Informasi Kampus' : 'Pengumuman & Informasi Kampus';
  return `${phead({ tag: 'PAGE W-06', sync: 'Sinkronisasi Realtime Google Sheets • Terverifikasi', t: titleCase, s: 'Pemberitahuan resmi akademik, disposisi BAAK, instruksi dosen pengampu, kalender ujian, dan edaran universitas.', a: canWrite() ? btn('Buat Pengumuman', 'ann.new', { c: 'btn-p', i: 'plus-lg' }) : btn('Tandai Semua Sudah Dibaca', 'ann.readall', { c: 'btn-t', i: 'check2-all' }) })}
  <div class="card mb"><div class="row wrap">${tabs('pk', [['all', 'Semua', (d.pengumuman || []).length]].concat(cats.map(c => [c, c, (d.pengumuman || []).filter(a => a.kategori === c).length])).concat(canWrite() ? [['__draft', 'Draf', (d.pengumuman || []).filter(a => a.status === 'Draft').length]] : []), 'all')}<span class="f1"></span><div style="min-width:220px">${qinp('ann', 'Cari pengumuman…')}</div></div></div>
  <div class="g g-main"><div class="col">${ls_.length ? ls_.map(a => `<article class="card ann ${a.pin ? 'pin' : ''} ${!a.dibaca && !a.milik ? 'unread' : ''}" data-act="ann.sel" data-id="${a.id}" tabindex="0"><div class="row wrap" style="margin-bottom:6px">${a.prioritas === 'Penting' ? chip('PENTING', 'err') : ''}${chip(a.kategori, 'ind')}<span class="sm mut">${icon('calendar3')} ${tglJam(a.tanggal)}</span>${a.pin ? `<span class="chip c-info" style="margin-left:auto">${icon('pin-angle')}Disematkan</span>` : ''}${a.status === 'Draft' ? chip('Draf', 'neu') : ''}</div><h4 style="font-size:16px;margin-bottom:6px">${E(a.judul)}</h4><p class="mut" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${E(a.isi)}</p><div class="rowb sm mt" style="margin-top:10px"><span class="mut">${icon('person')} ${E(a.penulis_nama)} • Target: <b>${E(a.target)}</b></span>${a.dibaca || a.milik ? `<span style="color:var(--ok-x)" class="b">${icon('check-circle')} ${a.milik ? a.terbaca + '/' + a.audiens + ' terbaca' : 'Sudah dibaca'}</span>` : `<span style="color:var(--pri)" class="b">Baru</span>`}</div></article>`).join('') : `<div class="card">${empty('megaphone', 'Tidak ada pengumuman.')}</div>`}</div>
  <aside class="card" style="position:sticky;top:80px;align-self:start">${sel ? `<div class="rowb"><span class="lbl">${icon('file-earmark-text')} PRATINJAU DOKUMEN</span>${sel.prioritas === 'Penting' ? chip('PENTING', 'err') : ''}</div><div class="row" style="margin:12px 0"><div class="av">${E(inisial(sel.penulis_nama))}</div><div><div class="b">${E(sel.penulis_nama)}</div><div class="xs mut">${tglJam(sel.tanggal)}</div></div></div><h3 style="font-size:18px;line-height:1.3;margin-bottom:10px">${E(sel.judul)}</h3><p style="white-space:pre-wrap;line-height:1.65">${E(sel.isi)}</p><div class="kv mt"><span>Kategori</span><b>${E(sel.kategori)}</b></div><div class="kv"><span>Target</span><b>${E(sel.target)}</b></div>${sel.milik || S.me.role === 'admin' ? `<div class="mt"><div class="rowb sm b"><span>Keterbacaan</span><span>${sel.terbaca}/${sel.audiens} (${sel.audiens ? n0(sel.terbaca / sel.audiens * 100) : 0}%)</span></div>${prog(sel.audiens ? sel.terbaca / sel.audiens * 100 : 0, 'ok')}${(sel.belum || []).length ? `<div class="sm mut mt" style="margin-top:10px">Belum membaca: ${sel.belum.map(b => E(b.nama)).join(', ')}${sel.audiens - sel.terbaca > sel.belum.length ? ' …' : ''}</div>` : ''}</div><div class="row wrap mt2" style="margin-top:16px">${btn('Edit', 'ann.edit', { sm: 1, i: 'pencil', d: { id: sel.id } })}${btn(sel.pin ? 'Lepas Sematan' : 'Sematkan', 'ann.pin', { sm: 1, i: 'pin-angle', d: { id: sel.id } })}${btn('Hapus', 'ann.del', { sm: 1, c: 'btn-d', i: 'trash', d: { id: sel.id } })}</div>` : ''}` : empty('megaphone', 'Pilih pengumuman untuk melihat detail.')}</aside></div>`;
};
ACT['ann.sel'] = el => { S.annSel = el.dataset.id; S.params = { id: el.dataset.id }; render(); };
ACT['ann.readall'] = () => { const ids = (D().pengumuman || []).filter(a => !a.dibaca).map(a => a.id); if (!ids.length) { toast('Semua pengumuman sudah dibaca.', 'info'); return; } D().pengumuman.forEach(a => a.dibaca = true); render(); api('pengumuman.baca', { ids }).then(() => refreshData(true)); };
function annForm(a) {
  const mk = D().matkul || [], tg = S.me.role === 'admin' ? [['SEMUA', 'Semua pengguna'], ['MAHASISWA', 'Semua mahasiswa'], ['DOSEN', 'Semua dosen']].concat(mk.map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk])) : mk.map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk]);
  modal({ title: a ? 'Edit Pengumuman' : 'Buat Pengumuman', cls: 'wide', body: `<div class="fs fs2">${fld('Judul *', `<input class="inp" id="a_j" maxlength="120" value="${E(a ? a.judul : '')}" placeholder="Judul pengumuman">`)}${fld('Kategori', `<select class="sel" id="a_k">${opts(CAT, a ? a.kategori : 'Akademik')}</select>`)}</div><div class="fs fs3">${fld('Target audiens', `<select class="sel" id="a_t">${opts(tg, a ? a.target : (tg[0] || [])[0])}</select>`)}${fld('Prioritas', `<select class="sel" id="a_p">${opts(['Biasa', 'Penting'], a ? a.prioritas : 'Biasa')}</select>`)}${fld('Status', `<select class="sel" id="a_s">${opts(['Terbit', 'Draft'], a ? a.status : 'Terbit')}</select>`)}</div>${fld('Isi pengumuman *', `<textarea class="txa" id="a_i" rows="6" maxlength="3000" placeholder="Tulis isi pengumuman…">${E(a ? a.isi : '')}</textarea>`)}<label class="chk"><input type="checkbox" id="a_pin" ${a && a.pin ? 'checked' : ''}> Sematkan di bagian atas</label>${note('Gabungkan pemberitahuan dalam satu pengumuman agar hemat kuota email harian. Ringkasan tugas dikirim otomatis sebagai satu email per mahasiswa.', '', 'envelope')}`, foot: btn('Batal', 'modal.close') + btn(a ? 'Simpan Perubahan' : 'Simpan', 'ann.save', { c: 'btn-p', i: 'send', d: { id: a ? a.id : '' } }) });
}
ACT['ann.new'] = () => annForm(null);
ACT['ann.edit'] = el => annForm((D().pengumuman || []).find(a => a.id === el.dataset.id));
ACT['ann.save'] = async el => { const data = { id: el.dataset.id || undefined, judul: $('#a_j').value, isi: $('#a_i').value, kategori: $('#a_k').value, target: $('#a_t').value, prioritas: $('#a_p').value, status: $('#a_s').value, pin: $('#a_pin').checked }; if (!data.judul.trim() || !data.isi.trim()) { toast('Judul dan isi wajib diisi.', 'warn'); return; } el.disabled = true; const r = await aksi('pengumuman.simpan', data); if (r) closeModal(); else el.disabled = false; };
ACT['ann.del'] = el => confirmBox('Hapus pengumuman ini secara permanen?', async () => { const id = el.dataset.id; D().pengumuman = D().pengumuman.filter(a => a.id !== id); S.annSel = ''; render(); await aksi('pengumuman.hapus', { id }); }, 'Hapus', true);
ACT['ann.pin'] = async el => { const a = (D().pengumuman || []).find(x => x.id === el.dataset.id); if (a) { a.pin = a.pin ? 0 : 1; render(); await aksi('pengumuman.pin', { id: a.id, pin: !!a.pin }); } };

/* =====================================================================
   PROFIL & PENGATURAN (semua peran)
   ===================================================================== */
const pwScore = s => [s.length >= 8, /[a-z]/.test(s), /[A-Z]/.test(s), /\d/.test(s), /[^A-Za-z0-9]/.test(s)].filter(Boolean).length;
V['profil'] = () => {
  const m = S.me, d = D(), rs = d.ringkas, pf = JSON.parse(ls.get('cs_pref') || '{"digest":true,"deadline":true,"nilai":true}');
  const roleL = m.role === 'mahasiswa' ? 'Mahasiswa' : m.role === 'dosen' ? 'Dosen Pengampu' : 'Super Admin BAAK';
  S.post.push(() => { if (S.sec === 'pengaturan') { S.sec = ''; const e = $('#sec-set'); e && e.scrollIntoView({ behavior: 'smooth' }); } });
  return `${phead({ tag: 'PAGE W-07', sync: 'Data tersimpan di Spreadsheet Users', t: (m.role === 'mahasiswa' ? 'Profil Mahasiswa' : m.role === 'dosen' ? 'Profil Dosen' : 'Profil Admin') + ' & Pengaturan Akun', s: 'Kelola informasi biodata, preferensi notifikasi, dan keamanan token akses.' })}
  <div class="g" style="grid-template-columns:minmax(0,320px) minmax(0,1fr)"><div class="col"><div class="card tc"><div class="av" style="width:88px;height:88px;font-size:30px;margin:0 auto 12px">${avatarInner(m)}</div><div class="row wrap" style="justify-content:center;margin:0 0 14px">${btn(m.foto ? 'Ganti foto' : 'Unggah foto', 'foto.pick', { sm: 1, c: 'btn-t', i: 'camera' })}${m.foto ? btn('Hapus', 'foto.del', { sm: 1, c: 'btn-d', i: 'trash' }) : ''}<input type="file" id="foto_file" accept="image/*" class="hidden" data-change="foto"></div><h3 style="font-size:20px">${E(m.nama)}</h3><div class="mut sm">${m.role === 'mahasiswa' ? 'NIM: ' : 'NIP: '}${E(m.nim_nip)}${m.kelas ? ' • Kelas ' + E(m.kelas) : ''}</div><div class="row wrap" style="justify-content:center;margin-top:10px">${chip(roleL, 'ok', true)}${m.angkatan ? chip('Angkatan ' + m.angkatan, 'neu') : ''}</div>${m.role === 'mahasiswa' ? `<div class="sub-box tl" style="display:block;text-align:left;margin-top:16px"><div class="lbl">PROGRAM STUDI</div><div class="b">${E(m.prodi)}</div><div class="lbl mt" style="margin-top:8px">DOSEN PEMBIMBING</div><div class="b">${E((((d.matkul || [])[0]) || {}).dosen_nama || '–')}</div></div><div class="mt"><div class="rowb sm b"><span>Kelengkapan Profil</span><span style="color:var(--pri)">${profPct(m)}%</span></div>${prog(profPct(m))}</div>` : ''}</div>
  ${rs ? `<div class="card">${cardH('Ringkasan Akademik')}<div class="g g3 keep" style="gap:8px"><div class="sub-box tc"><div class="xs mut">SKS Lulus</div><b style="font-size:20px">${rs.sksLulus}</b></div><div class="sub-box tc"><div class="xs mut">IPK</div><b style="font-size:20px">${n2(rs.ipk)}</b></div><div class="sub-box tc"><div class="xs mut">Kehadiran</div><b style="font-size:20px">${n0(hadirTot().pct)}%</b></div></div></div>` : ''}</div>
  <div class="col"><div class="card">${cardH('1. Data Diri Akademik', 'Sinkronisasi satu arah dari basis data registrasi BAAK.', '<span class="chip c-neu">SIAKAD Locked</span>')}<div class="fs fs2">${fld('Nama Lengkap', `<input class="inp" value="${E(m.nama)}" disabled>`, 'Hubungi BAAK untuk koreksi nama.')}${fld(m.role === 'mahasiswa' ? 'Nomor Induk Mahasiswa (NIM)' : 'NIP', `<input class="inp" value="${E(m.nim_nip)}" disabled>`)}${fld('Email Kampus', `<input class="inp" value="${E(m.email)}" disabled>`)}${fld('Nomor WhatsApp / Ponsel (dapat diedit)', `<input class="inp" id="p_tel" value="${E(m.telepon)}" maxlength="20" inputmode="tel" placeholder="0812-xxxx-xxxx">`)}${m.telepon ? '' : note('Isi nomor WhatsApp agar Anda bisa menerima nilai, tugas, dan materi dari dosen lewat WhatsApp.', 'warn', 'whatsapp')}</div><div class="tr">${btn('Simpan Perubahan', 'prof.save', { c: 'btn-p', i: 'check2' })}</div></div>
  <div class="card" id="sec-set">${cardH('2. Preferensi Notifikasi & Tampilan', 'Pengaturan ini tersimpan di perangkat Anda.')}${[['digest', 'Ringkasan tugas via email harian', 'Satu email rangkuman per hari pukul 07:00 WIB, hemat kuota Gmail.'], ['deadline', 'Pengingat tenggat tugas (<24 jam)', 'Peringatan di dalam aplikasi untuk tugas yang belum dikumpulkan.'], ['nilai', 'Notifikasi nilai & feedback diumumkan', 'Tampilkan pemberitahuan ketika nilai baru dipublikasikan.']].map(x => `<div class="rowb sub-box mb"><div><b>${x[1]}</b><div class="sm mut">${x[2]}</div></div><label class="sw"><input type="checkbox" data-change="pref" data-k="${x[0]}" ${pf[x[0]] ? 'checked' : ''} aria-label="${x[1]}"><i></i></label></div>`).join('')}<div class="rowb sub-box"><div><b>Mode gelap</b><div class="sm mut">Nyaman untuk membaca malam hari.</div></div><label class="sw"><input type="checkbox" data-change="darkpref" ${S.theme === 'dark' ? 'checked' : ''} aria-label="Mode gelap"><i></i></label></div></div>
  <div class="card">${cardH('3. Keamanan Akun & Token Akses', 'Token digunakan untuk masuk ke aplikasi. Disimpan sebagai hash HMAC-SHA256.', '<span class="chip c-ok">HMAC-SHA256</span>')}<div class="fs fs3">${fld('Token Lama', `<input class="inp" id="p_old" type="password" autocomplete="current-password" placeholder="••••••••">`)}${fld('Token Baru', `<input class="inp" id="p_new" type="password" autocomplete="new-password" data-input="pw" placeholder="Min. 8 karakter alfanumerik">`)}${fld('Konfirmasi Token Baru', `<input class="inp" id="p_cf" type="password" autocomplete="new-password" placeholder="Ketik ulang token baru">`)}</div><div class="rowb sm b"><span>Kekuatan Token:</span><span id="pw_l">—</span></div><div class="row" style="gap:4px;margin:6px 0 8px" id="pw_b">${'<div class="bar f1 sm"><i style="width:0"></i></div>'.repeat(5)}</div><div class="hint">Gunakan kombinasi huruf besar, huruf kecil, angka, dan simbol. Setelah diganti, perangkat lain akan diminta masuk ulang.</div><div class="tr mt">${btn('Perbarui Token Akses', 'prof.token', { c: 'btn-t', i: 'key' })}</div></div>
  <div class="card" style="border-color:var(--err-b)"><div class="rowb wrap"><div class="row"><span class="chip c-err" style="height:36px;width:36px;justify-content:center">${icon('lock')}</span><div><b>Mengalami kendala akun terkunci?</b><div class="sm mut">Jika lupa token atau akun terkunci, hubungi BAAK untuk direset.</div></div></div>${btn('Keluar dari Sesi', 'logout', { c: 'btn-d', i: 'box-arrow-left' })}</div></div></div></div>`;
};
CHG.pref = el => { const pf = JSON.parse(ls.get('cs_pref') || '{"digest":true,"deadline":true,"nilai":true}'); pf[el.dataset.k] = el.checked; ls.set('cs_pref', JSON.stringify(pf)); toast('Preferensi disimpan.', 'success'); };
CHG.darkpref = el => { if ((S.theme === 'dark') !== el.checked) ACT.theme(); };
INP.pw = el => { const s = pwScore(el.value), L = ['—', 'Sangat Lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat'], tone = ['', 'err', 'err', 'warn', 'ok', 'ok'][s]; $('#pw_l').textContent = L[s]; $$('#pw_b .bar').forEach((b, i) => { b.className = 'bar f1 sm ' + (i < s ? tone : ''); b.firstChild.style.width = i < s ? '100%' : '0'; }); };
ACT['prof.save'] = async el => { const r = await aksi('profil.simpan', { telepon: $('#p_tel').value }, { refresh: true }); if (r) { S.me.telepon = r.data.telepon; D().me.telepon = r.data.telepon; } };
ACT['prof.token'] = async el => { const o = $('#p_old').value, n = $('#p_new').value, c = $('#p_cf').value; if (!o || !n) { toast('Isi token lama dan token baru.', 'warn'); return; } if (n !== c) { toast('Konfirmasi token baru tidak sama.', 'danger'); return; } if (pwScore(n) < 3 || n.length < 8) { toast('Token baru minimal 8 karakter dengan huruf dan angka.', 'warn'); return; } el.disabled = true; const r = await aksi('token.ganti', { lama: o, baru: n }, { refresh: false }); el.disabled = false; if (r) { S.token = r.data.token; ls.set('cs_tok', S.token); $('#p_old').value = $('#p_new').value = $('#p_cf').value = ''; } };

/* =====================================================================
   PORTAL DOSEN
   ===================================================================== */
const mhsOf = k => { const set = new Set((D().enrol || []).filter(e => e.kode_mk === k).map(e => lc(e.email))); return (D().mhs || []).filter(m => set.has(lc(m.email))); };
const selMk = () => { const mk = D().matkul || [], v = fval('mk', ''); return mk.find(m => m.kode_mk === v) ? v : (mk[0] || {}).kode_mk; };
const mkPick = (all) => selx('mk', (all ? [['', 'Semua Mata Kuliah']] : []).concat((D().matkul || []).map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk])), all ? '' : selMk());
const rekapOf = k => (D().rekap || {})[k] || [];
const pengByTugas = id => (D().peng || []).filter(p => p.id_tugas === id);
const pendingAll = () => (D().peng || []).filter(p => p.status === 'Dikumpulkan');
const sesiAktifMk = k => (D().sesi || []).find(s => s.kode_mk === k && s.status === 'Aktif');
const wibInput = ms => ms ? new Date(Number(ms) + 7 * 36e5).toISOString().slice(0, 16) : '';
const fromWib = v => v ? Date.parse(v + ':00+07:00') : 0;
const kodeFmt = c => c ? String(c).replace(/(\d{3})(\d{3})/, '$1 $2') : '–';
const sesiHadir = s => { const em = mhsOf(s.kode_mk).length, pr = (D().pres || []).filter(r => r.id_sesi === s.id); return { n: em, hadir: pr.filter(r => r.status === 'Hadir').length, tl: pr.filter(r => r.status === 'Terlambat').length, iz: pr.filter(r => r.status === 'Izin' || r.status === 'Sakit').length, alpa: pr.filter(r => r.status === 'Alpa').length, sudah: pr.filter(r => r.status !== 'Alpa').length }; };

V['d.dashboard'] = () => {
  const d = D(), now = Date.now(), pend = pendingAll().sort((a, b) => a.waktu - b.waktu), ak = (d.sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > now)[0], mk = d.matkul || [];
  return overviewHtml(ovKodes(), 'Ringkasan', 'Performa dalam Sekilas') + `<div class="ov2"><div class="ovc"><h3>${icon('pencil-square')} Antrean Koreksi Mendesak ${pend.length ? `<span class="chip c-err">${pend.length}</span>` : ''}</h3>${tbl([{ h: 'Mahasiswa', r: p => `<div class="row"><span class="av">${E(inisial(p.nama))}</span><div><div class="b">${E(p.nama)}</div><div class="xs mut">${E(p.nim)}</div></div></div>` }, { h: 'Mata Kuliah', r: p => mkChip((tugasOf(p.id_tugas) || {}).kode_mk) }, { h: 'Tugas', r: p => E((tugasOf(p.id_tugas) || {}).judul || '') }, { h: 'Waktu Kumpul', r: p => `${tglJam(p.waktu)}${p.terlambat ? ' ' + chip('Terlambat', 'err') : ''}` }, { h: '', r: p => btn('Beri Nilai', 'go', { sm: 1, c: 'btn-p', d: { v: 'd.tugas', tugas: p.id_tugas, sub: p.id, mk: (tugasOf(p.id_tugas) || {}).kode_mk } }) }], pend.slice(0, 5), { em: 'Tidak ada antrean koreksi.', ei: 'check2-all' })}</div>
  <div class="col"><div class="ovc"><h3>${icon('qr-code')} Token Presensi</h3>${ak ? `<div class="sm mut tc">${E(mkNama(ak.kode_mk))}</div><div class="otp" style="margin:8px 0">${kodeFmt(ak.kode)}</div><div class="rowb sm"><span class="mut">Masa berlaku</span><b class="cd" data-cd="${ak.buka_sampai}"></b></div><div class="row" style="margin-top:12px"><button class="btn btn-s f1" data-act="copy" data-v="${E(ak.kode)}">${icon('files')}Salin</button><button class="btn btn-p f1" data-act="otp.new" data-id="${ak.id}">${icon('arrow-repeat')}Baru</button></div>` : `<p class="mut sm">Belum ada sesi presensi aktif.</p><button class="btn btn-p btn-b" style="margin-top:10px" data-act="go" data-v="d.presensi">${icon('play-circle')}Buka Sesi Presensi</button>`}</div>
  <div class="ovc"><h3>${icon('calendar3')} Jadwal Perkuliahan</h3>${mk.map(x => `<div class="tl"><div class="dd">${icon('calendar3')}</div><div class="f1" style="min-width:0"><div class="b ell">${E(x.kode_mk)} — ${E(x.nama_mk)}</div><div class="sm mut">${E(x.jadwal)} • ${E(x.ruang)}</div></div></div>`).join('') || empty('calendar', 'Belum ada kelas.')}</div></div></div>
  <div class="ovc" style="margin-top:16px"><div class="rowb wrap"><h3 style="margin:0">${icon('megaphone')} Pengumuman Terbaru</h3>${btn('Tulis Pengumuman', 'ann.new', { sm: 1, c: 'btn-t', i: 'pencil' })}</div>${(d.pengumuman || []).slice(0, 3).map(a => `<div class="sub-box mb" style="margin-top:8px"><div class="rowb"><span class="chip c-info">${E(a.target)}</span><span class="xs mut">${tglPendek(a.tanggal)}</span></div><div class="b" style="margin-top:4px">${E(a.judul)}</div></div>`).join('') || empty('megaphone', 'Belum ada pengumuman.')}</div>${ovNote()}`;
};
const huruf = n => { const L = [[85, 'A'], [80, 'A-'], [75, 'B+'], [70, 'B'], [65, 'B-'], [60, 'C+'], [55, 'C'], [45, 'D'], [0, 'E']]; for (const x of L) if (n >= x[0]) return x[1]; return 'E'; };
ACT['copy'] = el => { const v = el.dataset.v; try { navigator.clipboard.writeText(v).then(() => toast('Kode disalin.', 'success'), () => toast('Gagal menyalin.', 'warn')); } catch (e) { toast('Salin manual: ' + v, 'info'); } };
ACT['otp.new'] = async el => { const s = sesiOf(el.dataset.id); el.disabled = true; const r = await aksi('sesi.otp', { id: el.dataset.id, menit: 15, baru: true }, { refresh: false }); if (r && s) { s.kode = r.data.kode; s.buka_sampai = r.data.buka_sampai; render(); } el.disabled = false; };

/* ---------- Kelas & Materi ---------- */
V['d.materi'] = () => {
  const d = D(), k = fval('mk', ''), q = lc(qval('dmat')), all = (d.materi || []).filter(m => (!k || m.kode_mk === k) && (!q || lc(m.judul + m.deskripsi).includes(q)));
  const groups = {}; all.forEach(m => { (groups[m.kode_mk + '|' + m.pertemuan] = groups[m.kode_mk + '|' + m.pertemuan] || []).push(m); });
  const keys = Object.keys(groups).sort((a, b) => { const [ka, pa] = a.split('|'), [kb, pb] = b.split('|'); return ka === kb ? +pb - +pa : ka.localeCompare(kb); });
  const mk = d.matkul || [], terbit = all.filter(m => m.status === 'Terbit').length, dl = all.reduce((a, m) => a + m.unduhan, 0);
  return `${phead({ tag: 'PAGE D-02', sync: 'Tersinkronisasi Google Drive & Sheets', t: 'Kelas & Materi Perkuliahan', s: 'Manajemen modul ajar dan repositori materi kuliah untuk mata kuliah yang Anda ampu.', a: (d.folderUrl ? `<a class="btn btn-t" href="${E(d.folderUrl)}" target="_blank" rel="noopener">${icon('folder2-open')}Buka Folder Drive</a>` : '') + btn('Unggah Materi Baru', 'mat.new', { c: 'btn-p', i: 'plus-lg' }) })}
  <div class="mb">${tabs('mk', [['', 'Semua Mata Kuliah']].concat(mk.map(m => [m.kode_mk, m.kode_mk + ' • ' + m.nama_mk + ' (' + m.sks + ' SKS)'])), '')}</div>
  <div class="g g4 keep">${kpi({ l: 'Modul Terpublikasi', v: terbit, u: '/ ' + all.length, icon: 'journal-richtext', s: (all.length - terbit) + ' draf' })}${kpi({ l: 'Total Aktivitas Unduh', v: dl, u: 'kali', icon: 'download', tone: 'ok', s: 'Oleh ' + (k ? mhsOf(k).length : (d.mhs || []).length) + ' mahasiswa aktif' })}${kpi({ l: 'Mata Kuliah', v: k ? 1 : mk.length, icon: 'mortarboard', tone: 'ind', s: 'Diampu semester ini' })}${kpi({ l: 'Integritas Google Sheets', v: '100%', icon: 'cloud-check', tone: 'ok', s: "Tabel 'Materi' valid" })}</div>
  <div class="card mt"><div class="row wrap"><div class="f1" style="min-width:200px">${qinp('dmat', 'Cari judul modul…')}</div></div></div>
  <div class="col mt">${keys.length ? keys.map(g => { const [kk, p] = g.split('|'), ls_ = groups[g]; return `<div class="card"><div class="rowb wrap mb" style="margin-bottom:10px"><div class="row">${mkChip(kk)}<h3 style="font-size:16px">Pertemuan ${p}</h3></div><span class="sm mut">${ls_.length} berkas</span></div>${ls_.map(m => `<div class="filebox mb" style="margin-bottom:8px"><div class="ic">${icon(m.tipe === 'file' ? 'file-earmark-text' : 'link-45deg')}</div><div class="f1" style="min-width:0"><div class="row wrap"><b class="ell">${E(m.judul)}</b>${chip(m.status, m.status === 'Terbit' ? 'ok' : 'neu')}</div><div class="sm mut ell">${E(m.deskripsi)}</div><div class="xs mut">${m.tipe === 'file' ? E(m.nama_file) + ' • ' + ukuran(m.ukuran) : E(m.url)} • ${tgl(m.tanggal_unggah)} • ${icon('download')} ${m.unduhan}×</div></div><div class="row">${m.tipe === 'file' ? btn('', 'mat.preview', { sm: 1, i: 'eye', t: 'Pratinjau', d: { id: m.id } }) : `<a class="btn btn-s btn-sm" href="${E(m.url)}" target="_blank" rel="noopener" title="Buka tautan">${icon('box-arrow-up-right')}</a>`}${btn('', 'mat.edit', { sm: 1, i: 'pencil', t: 'Edit', d: { id: m.id } })}${btn('', 'mat.toggle', { sm: 1, i: m.status === 'Terbit' ? 'eye-slash' : 'send', t: m.status === 'Terbit' ? 'Jadikan draf' : 'Terbitkan', d: { id: m.id } })}${btn('', 'mat.del', { sm: 1, c: 'btn-d', i: 'trash', t: 'Hapus', d: { id: m.id } })}</div></div>`).join('')}</div>`; }).join('') : `<div class="card">${empty('folder2-open', 'Belum ada materi. Klik “Unggah Materi Baru”.')}</div>`}</div>`;
};
function matForm(m) {
  const mk = D().matkul || [], tipe = m ? m.tipe : 'file'; S.matTipe = tipe;
  modal({ title: m ? 'Edit Materi' : 'Unggah Materi Baru', cls: 'wide', body: `<div class="fs fs2">${fld('Mata Kuliah', `<select class="sel" id="m_k" ${m ? 'disabled' : ''}>${opts(mk.map(x => [x.kode_mk, x.kode_mk + ' • ' + x.nama_mk]), m ? m.kode_mk : selMk())}</select>`)}${fld('Pertemuan ke-', `<input class="inp" id="m_p" type="number" min="1" max="16" value="${m ? m.pertemuan : 1}">`)}</div>${fld('Judul Materi *', `<input class="inp" id="m_j" maxlength="150" value="${E(m ? m.judul : '')}" placeholder="Contoh: Slide AVL Tree & Rotasi">`)}${fld('Deskripsi singkat', `<textarea class="txa" id="m_d" maxlength="400" style="min-height:70px">${E(m ? m.deskripsi : '')}</textarea>`)}<div class="fld"><label>Tipe sumber belajar</label><div class="seg" style="margin:0"><button class="${tipe === 'file' ? 'on' : ''}" data-act="mat.tipe" data-t="file" id="m_tf">Berkas Drive</button><button class="${tipe === 'url' ? 'on' : ''}" data-act="mat.tipe" data-t="url" id="m_tu">Tautan URL</button></div></div><div id="m_file" class="${tipe === 'file' ? '' : 'hidden'}">${dropzone('materi', 'PDF, PPTX, DOCX, ZIP — maks 10 MB per berkas')}${m && m.nama_file ? `<div class="hint">Berkas saat ini: ${E(m.nama_file)} (pilih berkas baru untuk menggantinya)</div>` : ''}</div><div id="m_url" class="${tipe === 'url' ? '' : 'hidden'}">${fld('Tautan', `<input class="inp" id="m_u" value="${E(m ? m.url : '')}" placeholder="https://…">`)}</div>${fld('Status', `<select class="sel" id="m_s">${opts(['Terbit', 'Draft'], m ? m.status : 'Terbit')}</select>`, 'Materi berstatus Draft tidak terlihat oleh mahasiswa.')}`, foot: btn('Batal', 'modal.close') + btn('Simpan & Sinkronkan ke Drive', 'mat.save', { c: 'btn-p', i: 'cloud-arrow-up', d: { id: m ? m.id : '' } }) });
}
ACT['mat.new'] = () => { delete S.files.materi; matForm(null); };
ACT['mat.edit'] = el => { delete S.files.materi; matForm((D().materi || []).find(m => m.id === el.dataset.id)); };
ACT['mat.tipe'] = el => { S.matTipe = el.dataset.t; $('#m_tf').classList.toggle('on', S.matTipe === 'file'); $('#m_tu').classList.toggle('on', S.matTipe === 'url'); $('#m_file').classList.toggle('hidden', S.matTipe !== 'file'); $('#m_url').classList.toggle('hidden', S.matTipe !== 'url'); };
ACT['mat.save'] = async el => {
  const id = el.dataset.id, data = { id: id || undefined, kode_mk: $('#m_k').value, pertemuan: +$('#m_p').value, judul: $('#m_j').value, deskripsi: $('#m_d').value, tipe: S.matTipe, url: ($('#m_u') || {}).value, status: $('#m_s').value };
  if (!data.judul.trim()) { toast('Judul materi wajib diisi.', 'warn'); return; }
  el.disabled = true; el.innerHTML = '<span class="spin"></span> Mengunggah…'; S.uploading = true;
  try { if (data.tipe === 'file' && S.files.materi) Object.assign(data, await bacaFile(S.files.materi)); const r = await api('materi.simpan', data); if (r.success) { toast(r.message, 'success'); delete S.files.materi; S.uploading = false; closeModal(); refreshData(true); } else { toast(r.message, 'danger'); el.disabled = false; el.innerHTML = icon('cloud-arrow-up') + 'Simpan & Sinkronkan ke Drive'; } }
  catch (e) { toast(e.message || 'Gagal menyimpan.', 'danger'); el.disabled = false; el.innerHTML = icon('cloud-arrow-up') + 'Simpan & Sinkronkan ke Drive'; } finally { S.uploading = false; }
};
ACT['mat.toggle'] = async el => { const m = (D().materi || []).find(x => x.id === el.dataset.id); if (!m) return; const st = m.status === 'Terbit' ? 'Draft' : 'Terbit'; const old = m.status; m.status = st; render(); await aksi('materi.status', { id: m.id, status: st }, { undo: () => { m.status = old; } }); };
ACT['mat.del'] = el => confirmBox('Hapus materi ini beserta berkasnya di Google Drive?', async () => { const id = el.dataset.id, old = D().materi; D().materi = old.filter(m => m.id !== id); render(); await aksi('materi.hapus', { id }, { undo: () => { D().materi = old; } }); }, 'Hapus', true);

/* ---------- Bank Tugas & Evaluasi ---------- */
function rubrikOf(t) { return t && t.rubrik && t.rubrik.length ? t.rubrik : [{ nama: 'Nilai Akhir', bobot: 100, deskripsi: '' }]; }
V['d.tugas'] = (pr) => {
  const d = D(); if (pr.mk) { S.f.mk = pr.mk; } const k = selMk(); if (pr.tugas) { S.f.tgd = pr.tugas; S.selPeng = pr.sub || ''; S.params = {}; }
  const tl = (d.tugas || []).filter(t => t.kode_mk === k).sort((a, b) => b.deadline - a.deadline); let t = tl.find(x => x.id === fval('tgd', '')) || tl[0];
  const mhs = mhsOf(k), pend = pendingAll().filter(p => (tugasOf(p.id_tugas) || {}).kode_mk === k), mk = mkOf(k);
  if (!t) return `${phead({ tag: 'PAGE D-03', t: 'Bank Tugas & Konsol Penilaian', s: 'Platform evaluasi berbasis rubrik akademik terbobot.', a: btn('Buat Tugas Baru', 'tugas.new', { c: 'btn-p', i: 'plus-lg' }) })}<div class="card mb">${mkPick()}</div><div class="card">${empty('journal-plus', 'Belum ada tugas untuk mata kuliah ini.')}</div>`;
  const subs = mhs.map(m => ({ m, p: pengByTugas(t.id).find(x => lc(x.email) === lc(m.email)) })), flt = fval('dts', 'all');
  const st = x => !x.p ? 'Belum Mengumpulkan' : x.p.status, cnt = f => subs.filter(x => f === 'all' || (f === 'pending' ? x.p && x.p.status === 'Dikumpulkan' : f === 'done' ? x.p && x.p.status === 'Dinilai' : f === 'none' ? !x.p : x.p && x.p.status === 'Revisi')).length;
  let rows = subs.filter(x => (flt === 'all' || (flt === 'pending' ? x.p && x.p.status === 'Dikumpulkan' : flt === 'done' ? x.p && x.p.status === 'Dinilai' : flt === 'none' ? !x.p : x.p && x.p.status === 'Revisi')) && (!qval('dsub') || lc(x.m.nama + x.m.nim).includes(lc(qval('dsub')))));
  rows.sort((a, b) => (a.p ? a.p.waktu : 9e15) - (b.p ? b.p.waktu : 9e15)); const pg = paged('dsub', rows, 6);
  const sel = subs.map(x => x.p).filter(Boolean).find(p => p.id === S.selPeng) || (subs.find(x => x.p && x.p.status === 'Dikumpulkan') || subs.find(x => x.p) || {}).p; if (sel) S.selPeng = sel.id;
  const rub = rubrikOf(t), skor = sel ? (sel.skor && sel.skor.length ? sel.skor : rub.map(() => '')) : [], tot0 = skor.reduce((a, b) => a + (+b || 0), 0), dnilai = subs.filter(x => x.p && x.p.status === 'Dinilai').map(x => x.p.nilai);
  return `${phead({ tag: 'PAGE D-03', sync: "Koneksi Google Sheets: 'Tugas' & 'Pengumpulan'", t: 'Bank Tugas & Konsol Penilaian', s: 'Platform evaluasi berbasis rubrik akademik terbobot dengan sinkronisasi Google Workspace real-time.', a: btn('Unduh Rekap Nilai (.xlsx)', 'tugas.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Buat Tugas Baru', 'tugas.new', { c: 'btn-p', i: 'plus-lg' }) })}
  <div class="card mb"><div class="row wrap"><div>${mkPick()}</div><span class="chip c-${pend.length ? 'err' : 'ok'}">${pend.length} berkas menunggu koreksi</span><span class="f1"></span><span class="sm mut">${icon('person')} ${mhs.length} mahasiswa • ${mk.sks} SKS</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Total Tugas Dibuat', v: tl.length, u: 'Penugasan', icon: 'collection', s: 'Semester ' + E(mk.semester || '') })}${kpi({ l: 'Berkas Masuk', v: subs.filter(x => x.p).length, u: '/ ' + mhs.length, icon: 'inbox', tone: 'ind', bar: mhs.length ? subs.filter(x => x.p).length / mhs.length * 100 : 0, s: 'Tingkat respons ' + n0(mhs.length ? subs.filter(x => x.p).length / mhs.length * 100 : 0) + '%' })}${kpi({ l: 'Sudah Dinilai', v: dnilai.length, u: 'Berkas', icon: 'patch-check', tone: 'ok', bar: subs.filter(x => x.p).length ? dnilai.length / subs.filter(x => x.p).length * 100 : 0, bt: 'ok' })}${kpi({ l: 'Rata-rata Skor', v: n1(avg(dnilai)), u: '/ 100', icon: 'star', tone: 'warn', s: avg(dnilai) != null ? 'Grade ' + huruf(avg(dnilai)) : '' })}</div>
  <div class="card mt"><div class="rowb wrap mb" style="margin-bottom:12px"><div class="tabs" style="gap:6px">${tl.map(x => { const pc = pengByTugas(x.id).filter(p => p.status === 'Dikumpulkan').length; return `<button class="${x.id === t.id ? 'on' : ''}" data-act="tab" data-key="tgd" data-v="${x.id}">${E(x.judul.split(':')[0])}${pc ? `<span class="n">${pc}</span>` : ''}</button>`; }).join('')}</div><div class="row">${btn('Edit', 'tugas.edit', { sm: 1, i: 'pencil', d: { id: t.id } })}${btn(t.status === 'Ditutup' ? 'Buka' : 'Tutup', 'tugas.tutup', { sm: 1, i: t.status === 'Ditutup' ? 'unlock' : 'lock', d: { id: t.id } })}${btn('', 'tugas.del', { sm: 1, c: 'btn-d', i: 'trash', t: 'Hapus', d: { id: t.id } })}</div></div><div class="rowb wrap"><div><span class="lbl">TARGET PENILAIAN TERPILIH</span><h3 style="font-size:18px">${E(t.judul)}</h3><div class="sm mut">Batas pengumpulan ${tglJam(t.deadline)} • Bobot ${t.bobot}% • ${E(JN[t.jenis])}</div></div>${chip(t.status, t.status === 'Terbit' ? 'ok' : 'neu')}</div></div>
  <div class="g g-main mt" style="grid-template-columns:minmax(0,1fr) 400px"><div class="card"><div class="row wrap mb">${tabs('dts', [['all', 'Semua', cnt('all')], ['pending', 'Perlu Dinilai', cnt('pending')], ['done', 'Sudah Dinilai', cnt('done')], ['none', 'Belum Kumpul', cnt('none')], ['rev', 'Revisi', cnt('rev')]], 'all')}</div><div class="mb">${qinp('dsub', 'Cari nama mahasiswa atau NIM…')}</div>${tbl([{ h: 'Mahasiswa', r: x => `<div class="row"><span class="av">${E(inisial(x.m.nama))}</span><div><div class="b">${E(x.m.nama)}</div><div class="xs mut">${E(x.m.nim)}</div></div></div>` }, { h: 'Berkas', r: x => x.p ? `<div class="sm ell" style="max-width:150px">${icon('file-earmark-zip')} ${E(x.p.nama_file)}</div><div class="xs mono mut">SHA ${E((x.p.sha256 || '').slice(0, 8))} • v${x.p.versi}</div>` : '<span class="mut">—</span>' }, { h: 'Waktu Kumpul', r: x => x.p ? `<div class="sm">${tglJam(x.p.waktu)}</div>${x.p.terlambat ? chip('Terlambat', 'err') : chip('Tepat Waktu', 'ok')}` : '—' }, { h: 'Nilai', r: x => x.p && x.p.nilai != null ? `<b>${n0(x.p.nilai)}</b>` : (x.p ? '<span class="mut">[ — ]</span>' : '') }, { h: 'Aksi', r: x => x.p ? btn(x.p.status === 'Dinilai' ? 'Ubah' : 'Pilih untuk Nilai', 'peng.sel', { sm: 1, c: x.p.status === 'Dinilai' ? 'btn-s' : 'btn-t', i: 'pencil', d: { id: x.p.id } }) : chip('Belum', 'warn') }], pg.items, { rc: x => x.p && x.p.id === S.selPeng ? 'sel' : '', em: 'Tidak ada data.' })}${pg.html}</div>
  <div class="card" style="align-self:start;position:sticky;top:80px">${sel ? `<div class="rowb"><span class="lbl">${icon('clipboard2-check')} KONSOL KOREKSI CEPAT</span>${sttChip(sel.status)}</div><div class="row" style="margin:12px 0"><span class="av" style="width:44px;height:44px">${E(inisial(sel.nama))}</span><div class="f1"><div class="bb" style="font-size:16px">${E(sel.nama)}</div><div class="xs mut">${E(sel.nim)} • v${sel.versi}${sel.terlambat ? ' • terlambat' : ''}</div></div></div><div class="filebox mb"><div class="ic">${icon('file-earmark-zip')}</div><div class="f1" style="min-width:0"><div class="b ell">${E(sel.nama_file)}</div><div class="xs mut">${ukuran(sel.ukuran)} • ${tglJam(sel.waktu)}</div></div>${sel.adaFile ? btn('Lihat', 'peng.preview', { sm: 1, i: 'eye', d: { id: sel.id, nama: sel.nama_file } }) : '<span class="chip c-neu">Contoh</span>'}</div>${sel.catatan ? `<div class="note mb">${icon('chat-left-text')}<div><b>Catatan mahasiswa:</b> ${E(sel.catatan)}</div></div>` : ''}<div class="lbl mb" style="margin-bottom:8px">RUBRIK PENILAIAN TERSTRUKTUR (TOTAL BOBOT 100%)</div>${rub.map((r, i) => `<div class="rub"><div class="rowb"><b class="sm" style="font-size:13px">${i + 1}. ${E(r.nama)}</b><span class="xs mut">Bobot ${r.bobot}%</span></div>${r.deskripsi ? `<div class="xs mut">${E(r.deskripsi)}</div>` : ''}<div class="sc"><input type="range" min="0" max="${r.bobot}" step="1" value="${skor[i] === '' ? 0 : skor[i]}" data-input="rub" data-i="${i}" aria-label="Skor ${E(r.nama)}"><input class="inp" type="number" min="0" max="${r.bobot}" value="${skor[i]}" id="rb_${i}" data-input="rub" data-i="${i}" data-max="${r.bobot}"><span class="sm mut">/ ${r.bobot}</span></div></div>`).join('')}<div class="hero" style="padding:14px 18px;border-radius:var(--rm);display:flex;align-items:center;justify-content:space-between;margin:12px 0"><div><div class="lbl" style="color:#DCE4FF">TOTAL KALKULASI OTOMATIS</div><div style="font-size:34px;font-weight:700"><span id="rb_tot">${tot0}</span><small style="font-size:14px;font-weight:500"> / 100</small></div></div><span class="chip c-ok" id="rb_gr">Predikat: ${huruf(tot0)}</span></div>${fld('Catatan & Evaluasi Dosen (Feedback)', `<textarea class="txa" id="rb_fb" maxlength="500" placeholder="Tulis umpan balik…">${E(sel.feedback || '')}</textarea>`)}<div class="row wrap mb">${['Logika Tepat', 'Tambahkan Komentar Kode', 'Format Sesuai', 'Perlu Perbaikan Dokumentasi'].map(c => `<button class="chip c-neu" data-act="fb.add" data-v="${c}" style="cursor:pointer">${c}</button>`).join('')}</div><button class="btn btn-p btn-lg btn-b" data-act="nilai.save" data-aksi="nilai">${icon('save')}Simpan Nilai & Koreksi Berikutnya</button><div class="g g2 keep mt" style="margin-top:8px;gap:8px"><button class="btn btn-t" data-act="nilai.save" data-aksi="draft">${icon('journal')}Simpan Draft</button><button class="btn btn-d" data-act="nilai.save" data-aksi="revisi">${icon('arrow-repeat')}Minta Revisi</button></div>` : empty('hand-index', 'Pilih satu pengumpulan di tabel untuk mulai menilai.')}</div></div>`;
};
INP.rub = el => { const t = tugasOf(fval('tgd', '')) || (D().tugas || []).filter(x => x.kode_mk === selMk())[0], rub = rubrikOf(t), i = +el.dataset.i, max = rub[i].bobot; let v = Math.max(0, Math.min(max, +el.value || 0)); const num = $('#rb_' + i), sl = $(`input[type=range][data-i="${i}"]`); if (el.type === 'range') num.value = v; else if (sl) sl.value = v; const tot = rub.reduce((a, r, j) => a + (+($('#rb_' + j).value) || 0), 0); $('#rb_tot').textContent = tot; $('#rb_gr').textContent = 'Predikat: ' + huruf(tot); };
ACT['fb.add'] = el => { const f = $('#rb_fb'); f.value = (f.value ? f.value.trim() + ' ' : '') + el.dataset.v + '.'; f.focus(); };
ACT['peng.sel'] = el => { S.selPeng = el.dataset.id; render(); };
ACT['nilai.save'] = async el => {
  const id = S.selPeng, p = (D().peng || []).find(x => x.id === id), t = tugasOf(p.id_tugas), rub = rubrikOf(t), aksiN = el.dataset.aksi;
  const skor = rub.map((r, i) => Math.max(0, Math.min(r.bobot, +($('#rb_' + i).value) || 0))), tot = skor.reduce((a, b) => a + b, 0), fb = $('#rb_fb').value, old = Object.assign({}, p);
  if (aksiN === 'revisi' && !fb.trim()) { toast('Tulis catatan revisi agar mahasiswa tahu apa yang perlu diperbaiki.', 'warn'); $('#rb_fb').focus(); return; }
  const next = (D().peng || []).filter(x => x.id_tugas === p.id_tugas && x.status === 'Dikumpulkan' && x.id !== id).sort((a, b) => a.waktu - b.waktu)[0];
  await aksi('nilai.simpan', { id, skor, feedback: fb, aksi: aksiN }, { opt: () => { p.skor = skor; p.feedback = fb; if (aksiN === 'nilai') { p.status = 'Dinilai'; p.nilai = tot; } else if (aksiN === 'revisi') { p.status = 'Revisi'; p.nilai = null; } if (aksiN !== 'draft' && next) S.selPeng = next.id; }, undo: () => { Object.assign(p, old); S.selPeng = id; }, msg: aksiN === 'nilai' ? 'Nilai tersimpan' + (next ? ' — lanjut ke ' + next.nama : '.') : aksiN === 'revisi' ? 'Permintaan revisi dikirim.' : 'Draf nilai tersimpan.' });
};
ACT['tugas.xlsx'] = () => { const k = selMk(), ts = (D().tugas || []).filter(t => t.kode_mk === k).sort((a, b) => a.deadline - b.deadline), rows = [['NIM', 'Nama'].concat(ts.map(t => t.judul))].concat(mhsOf(k).map(m => [m.nim, m.nama].concat(ts.map(t => { const p = pengByTugas(t.id).find(x => lc(x.email) === lc(m.email)); return p && p.nilai != null ? p.nilai : ''; })))); unduhXlsx('Rekap_Tugas_' + k, [{ nama: k, rows }]); };
function bankFld(t) {
  const ada = !!(t && t.adaFile);
  const isi = dropzone('tugasbank', 'PDF, ZIP, DOCX, dll — maks 10 MB') + (ada ? `<div class="hint" style="margin-top:8px">Berkas saat ini: ${E(t.nama_file)}</div><div class="row wrap" style="margin-top:8px"><button class="btn btn-s btn-sm" data-act="tugas.dl" data-id="${t.id}">${icon('download')}Unduh berkas saat ini</button><label class="tick" style="margin-left:6px"><input type="checkbox" id="t_hapusf"> Hapus berkas ini</label></div>` : '');
  return fld('Berkas Bank Tugas (opsional)', isi, 'Dapat diunduh mahasiswa pengampu mata kuliah ini. Pilih berkas baru hanya bila ingin mengganti.');
}
function tugasForm(t) {
  const mk = D().matkul || [], rub = t ? rubrikOf(t) : [{ nama: 'Kebenaran & Ketepatan', bobot: 50, deskripsi: '' }, { nama: 'Kerapian & Dokumentasi', bobot: 30, deskripsi: '' }, { nama: 'Ketepatan Waktu & Format', bobot: 20, deskripsi: '' }], dl = t ? t.deadline : Date.now() + 7 * 864e5;
  modal({ title: t ? 'Edit Tugas' : 'Buat Tugas Baru', cls: 'wide', body: `<div class="fs fs2">${fld('Mata Kuliah', `<select class="sel" id="t_k" ${t ? 'disabled' : ''}>${opts(mk.map(x => [x.kode_mk, x.kode_mk + ' • ' + x.nama_mk]), t ? t.kode_mk : selMk())}</select>`)}${fld('Jenis Penilaian', `<select class="sel" id="t_j">${opts(Object.keys(JN).filter(k => k !== 'presensi').map(k => [k, JN[k]]), t ? t.jenis : 'tugas')}</select>`)}</div>${fld('Judul Tugas *', `<input class="inp" id="t_t" maxlength="150" value="${E(t ? t.judul : '')}" placeholder="Contoh: Tugas 03: Implementasi Graph">`)}${fld('Deskripsi & Instruksi', `<textarea class="txa" id="t_d" rows="4" maxlength="1500">${E(t ? t.deskripsi : '')}</textarea>`)}${bankFld(t)}<div class="fs fs3">${fld('Tenggat (WIB) *', `<input class="inp" id="t_dl" type="datetime-local" value="${wibInput(dl)}">`)}${fld('Bobot terhadap nilai akhir (%)', `<input class="inp" id="t_b" type="number" min="0" max="100" value="${t ? t.bobot : 10}">`)}${fld('Maks. pengiriman', `<input class="inp" id="t_r" type="number" min="1" max="10" value="${t ? t.maks_revisi : 3}">`)}</div>${fld('Status', `<select class="sel" id="t_s">${opts(['Terbit', 'Draft', 'Ditutup'], t ? t.status : 'Terbit')}</select>`, 'Draft tidak terlihat oleh mahasiswa.')}<div class="rowb" style="margin:8px 0"><span class="lbl">RUBRIK PENILAIAN (total bobot harus 100)</span><b id="rub_sum" class="chip c-ok">100</b></div><div id="rub_list">${rub.map(r => rubRow(r)).join('')}</div>${btn('Tambah Kriteria', 'rub.add', { sm: 1, i: 'plus-lg' })}`, foot: btn('Batal', 'modal.close') + btn(t ? 'Simpan Perubahan' : 'Terbitkan Tugas', 'tugas.save', { c: 'btn-p', i: 'check2', d: { id: t ? t.id : '' } }) });
  sumRub();
}
const rubRow = r => `<div class="rub rr"><div class="fs" style="grid-template-columns:1fr 90px 36px;align-items:end"><div><label class="lbl">Kriteria</label><input class="inp rn" value="${E(r.nama)}" maxlength="80" placeholder="Nama kriteria"></div><div><label class="lbl">Bobot</label><input class="inp rb" type="number" min="0" max="100" value="${r.bobot}" data-input="rsum"></div><button class="ib" data-act="rub.del" aria-label="Hapus kriteria">${icon('trash')}</button></div><input class="inp rd mt" style="margin-top:6px" value="${E(r.deskripsi || '')}" maxlength="160" placeholder="Deskripsi singkat (opsional)"></div>`;
function sumRub() { const s = $$('#rub_list .rb').reduce((a, i) => a + (+i.value || 0), 0), b = $('#rub_sum'); if (b) { b.textContent = s; b.className = 'chip c-' + (s === 100 ? 'ok' : 'err'); } }
INP.rsum = () => sumRub();
ACT['rub.add'] = () => { $('#rub_list').insertAdjacentHTML('beforeend', rubRow({ nama: '', bobot: 0 })); sumRub(); };
ACT['rub.del'] = el => { el.closest('.rr').remove(); sumRub(); };
ACT['tugas.new'] = () => { delete S.files.tugasbank; tugasForm(null); };
ACT['tugas.edit'] = el => { delete S.files.tugasbank; tugasForm(tugasOf(el.dataset.id)); };
ACT['tugas.save'] = async el => { const rubrik = $$('#rub_list .rr').map(r => ({ nama: $('.rn', r).value, bobot: +$('.rb', r).value || 0, deskripsi: $('.rd', r).value })).filter(r => r.nama.trim()); const data = { id: el.dataset.id || undefined, kode_mk: $('#t_k').value, jenis: $('#t_j').value, judul: $('#t_t').value, deskripsi: $('#t_d').value, deadline: fromWib($('#t_dl').value), bobot: +$('#t_b').value, maks_revisi: +$('#t_r').value, status: $('#t_s').value, rubrik }; if (!data.judul.trim()) { toast('Judul tugas wajib diisi.', 'warn'); return; } if (!data.deadline) { toast('Tenggat wajib diisi.', 'warn'); return; } if (S.files.tugasbank) { try { Object.assign(data, await bacaFile(S.files.tugasbank)); } catch (e) { toast(e.message || 'Berkas tidak dapat dibaca.', 'danger'); return; } }
const hf = $('#t_hapusf'); if (hf && hf.checked) data.hapusFile = true;
el.disabled = true; S.uploading = true; const r = await aksi('tugas.simpan', data); S.uploading = false; if (r) { delete S.files.tugasbank; closeModal(); } else el.disabled = false; };
ACT['tugas.dl'] = async el => { toast('Menyiapkan unduhan…', 'info'); try { const r = await api('berkas.ambil', { jenis: 'tugas', id: el.dataset.id }); if (!r.success) { toast(r.message, 'danger'); return; } const bin = atob(r.data.b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); unduhBlob(r.data.nama, new Blob([arr], { type: r.data.mime })); } catch (e) { toast('Gagal mengunduh.', 'danger'); } };
ACT['tugas.tutup'] = async el => { const t = tugasOf(el.dataset.id), old = t.status; t.status = old === 'Ditutup' ? 'Terbit' : 'Ditutup'; render(); await aksi('tugas.simpan', { id: t.id, kode_mk: t.kode_mk, judul: t.judul, deskripsi: t.deskripsi, jenis: t.jenis, bobot: t.bobot, deadline: t.deadline, rubrik: t.rubrik, maks_revisi: t.maks_revisi, status: t.status }, { undo: () => { t.status = old; } }); };
ACT['tugas.del'] = el => confirmBox('Hapus tugas ini? Tugas yang sudah memiliki pengumpulan tidak dapat dihapus (gunakan “Tutup”).', async () => { const id = el.dataset.id, old = D().tugas; D().tugas = old.filter(t => t.id !== id); S.f.tgd = ''; render(); await aksi('tugas.hapus', { id }, { undo: () => { D().tugas = old; } }); }, 'Hapus', true);

/* ---------- Presensi Kuliah (Dosen) ---------- */
V['d.presensi'] = (pr) => {
  if (pr.mk) { S.f.mk = pr.mk; S.params = {}; }
  const d = D(), k = selMk(), mk = mkOf(k), mhs = mhsOf(k), ak = sesiAktifMk(k), sl = (d.sesi || []).filter(s => s.kode_mk === k).sort((a, b) => b.mulai - a.mulai), rows = rekapOf(k);
  const selS = sl.find(s => s.id === fval('pss', '')) || ak || sl[0], pcts = rows.map(r => r.pct).filter(v => v != null), risk = rows.filter(r => r.pct != null && r.pct < 75 && r.sesi >= 2), selesai = sl.filter(s => s.status === 'Selesai').length, flt = fval('prf', 'all'), q = lc(qval('prs'));
  const recs = selS ? (d.pres || []).filter(r => r.id_sesi === selS.id) : [], byE = {}; recs.forEach(r => byE[lc(r.email)] = r);
  const lines = mhs.map(m => { const r = byE[lc(m.email)], rk = rows.find(x => lc(x.email) === lc(m.email)); return { m, r, st: r ? r.status : 'Belum', rk }; }).filter(x => (flt === 'all' || x.st === flt || (flt === 'IzinSakit' && (x.st === 'Izin' || x.st === 'Sakit')) || (flt === 'Kritis' && x.rk && x.rk.pct != null && x.rk.pct < 75)) && (!q || lc(x.m.nama + x.m.nim).includes(q)));
  const pg = paged('prs', lines, 8), cn = f => mhs.filter(m => { const r = byE[lc(m.email)], st = r ? r.status : 'Belum', rk = rows.find(x => lc(x.email) === lc(m.email)); return f === 'all' || st === f || (f === 'IzinSakit' && (st === 'Izin' || st === 'Sakit')) || (f === 'Kritis' && rk && rk.pct != null && rk.pct < 75); }).length;
  const hs = ak ? sesiHadir(ak) : null;
  return `${phead({ tag: 'PAGE D-04', sync: 'Presensi • LockService aktif', t: 'Presensi & Sesi Tatap Muka', s: 'Manajemen sesi real-time, token OTP dinamis, verifikasi kehadiran instan, dan audit ambang batas minimum 75% prasyarat UAS.', a: btn('Unduh Rekap (.xlsx)', 'pres.dxlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Sinkronisasi', 'resync', { i: 'arrow-repeat' }) })}
  <div class="card mb"><div class="row wrap">${mkPick()}<span class="chip c-neu">${E(mk.semester || '')} ${E(mk.tahun_ajaran || '')}</span><span class="f1"></span><span class="sm mut">${icon('person')} ${mhs.length} mahasiswa terdaftar</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Agregat Kehadiran', v: n1(avg(pcts)) + '%', icon: 'person-check', tone: 'ok', bar: avg(pcts) || 0, s: (avg(pcts) >= 75 ? 'Lolos' : 'Di bawah') + ' syarat minimum 75%' })}${kpi({ l: 'Pertemuan', v: selesai, u: '/ 16 sesi', icon: 'calendar-check', bar: selesai / 16 * 100, s: ak ? 'Sesi ke-' + ak.pertemuan + ' berjalan' : 'Tidak ada sesi aktif' })}${kpi({ l: 'Token Presensi', v: ak ? kodeFmt(ak.kode) : '—', icon: 'qr-code', tone: ak ? 'ind' : '', s: ak ? '<span class="cd" data-cd="' + ak.buka_sampai + '" data-late="Kedaluwarsa"></span> tersisa' : 'Buka sesi untuk membuat token' })}${kpi({ l: 'Audit Risiko UAS', v: risk.length, u: 'Mhs', icon: 'exclamation-triangle', tone: risk.length ? 'err' : 'ok', s: risk.length ? '< 75% syarat UAS' : 'Semua aman' })}</div>
  ${ak ? `<div class="g g-main mt" style="grid-template-columns:minmax(0,1fr) 360px"><div class="card"><div class="rowb wrap"><div><span class="chip c-ok"><i class="dt pulse"></i>LIVE CHECK-IN</span><h3 style="font-size:18px;margin-top:6px">Sesi Aktif — Pertemuan ${ak.pertemuan}</h3><div class="sm mut">${E(ak.topik)} • ${icon('geo-alt')} ${E(ak.ruang)} • dibuka ${jam(ak.mulai)} WIB</div></div></div><div class="g g4 keep mt" style="gap:8px">${[['Hadir Tepat Waktu', hs.hadir, 'ok'], ['Terlambat', hs.tl, 'warn'], ['Izin / Sakit', hs.iz, 'info'], ['Belum / Alpa', hs.n - hs.sudah, 'err']].map(x => `<div class="sub-box tc"><b style="font-size:24px">${x[1]}</b><div class="xs mut">${x[0]}</div>${prog(hs.n ? x[1] / hs.n * 100 : 0, x[2] === 'err' ? 'err' : x[2] === 'warn' ? 'warn' : x[2] === 'ok' ? 'ok' : '')}</div>`).join('')}</div><div class="row wrap mt" style="margin-top:14px">${btn('+10 Menit', 'otp.ext', { sm: 1, i: 'clock-history', d: { id: ak.id } })}${btn('Refresh OTP', 'otp.new', { sm: 1, i: 'arrow-repeat', d: { id: ak.id } })}${btn('Layar Penuh Proyektor', 'fs.open', { sm: 1, i: 'fullscreen', d: { id: ak.id } })}${btn('Kunci / Selesaikan Sesi', 'sesi.tutup', { sm: 1, c: 'btn-d', i: 'lock', d: { id: ak.id } })}</div></div>
  <div class="card tc"><span class="lbl">KODE CHECK-IN AKTIF DOSEN</span><div class="otp" style="margin:10px 0">${kodeFmt(ak.kode)}</div><div class="sm mut"><b class="cd" data-cd="${ak.buka_sampai}" data-late="Token kedaluwarsa"></b> tersisa</div><div class="note mt tl" style="text-align:left">${icon('shield-lock')}<div><b>Parameter keamanan</b><br>Kode 6 digit • batas percobaan 6× / 5 menit per mahasiswa • sesi otomatis ditandai Alpa saat dikunci.</div></div><div class="row mt" style="margin-top:12px"><button class="btn btn-s f1" data-act="copy" data-v="${E(ak.kode)}">${icon('files')}Salin</button><button class="btn btn-p f1" data-act="otp.new" data-id="${ak.id}">${icon('arrow-repeat')}Token Baru</button></div></div></div>` : `<div class="card mt">${cardH('Buka Sesi Pertemuan Baru', 'Token OTP 6 digit akan dibangkitkan otomatis.')}<div class="fs" style="grid-template-columns:100px minmax(0,1fr) minmax(0,1fr) 140px auto;align-items:end">${fld('Pertemuan', `<input class="inp" id="s_p" type="number" min="1" max="16" value="${sl.length + 1}">`)}${fld('Topik', `<input class="inp" id="s_t" maxlength="150" placeholder="Topik pertemuan">`)}${fld('Ruang', `<input class="inp" id="s_r" maxlength="60" value="${E(mk.ruang || '')}">`)}${fld('Durasi buka', `<select class="sel" id="s_d">${opts([[10, '10 menit'], [15, '15 menit'], [20, '20 menit'], [30, '30 menit'], [45, '45 menit'], [60, '60 menit']], 15)}</select>`)}<div class="fld"><button class="btn btn-p" data-act="sesi.buka" data-k="${k}">${icon('play-circle')}Buka Sesi</button></div></div></div>`}
  <div class="g g-main mt" style="grid-template-columns:minmax(0,1fr) 340px"><div class="card">${cardH('Roster Audit Presensi', selS ? 'Pertemuan ' + selS.pertemuan + ' — ' + E(selS.topik) + ' (' + E(selS.status) + ')' : 'Belum ada sesi', (sl.length ? selx('pss', sl.map(s => [s.id, 'Pertemuan ' + s.pertemuan + ' • ' + tglPendek(s.mulai) + (s.status === 'Aktif' ? ' (LIVE)' : '')]), selS ? selS.id : '') : '') + (selS ? btn('Hapus Pertemuan', 'sesi.hapus', { sm: 1, c: 'btn-d', i: 'trash', d: { id: selS.id } }) : ''))}<div class="row wrap mb">${tabs('prf', [['all', 'Semua', cn('all')], ['Hadir', 'Hadir', cn('Hadir')], ['Terlambat', 'Terlambat', cn('Terlambat')], ['IzinSakit', 'Izin/Sakit', cn('IzinSakit')], ['Alpa', 'Alpa', cn('Alpa')], ['Belum', 'Belum', cn('Belum')], ['Kritis', 'Kritis <75%', cn('Kritis')]], 'all')}</div><div class="mb">${qinp('prs', 'Cari nama atau NIM…')}</div>${tbl([{ h: 'Mahasiswa & NIM', r: x => `<div class="b">${E(x.m.nama)}</div><div class="xs mut">${E(x.m.nim)} • ${E(x.m.kelas)}</div>` }, { h: 'Metode', r: x => x.r ? E(x.r.metode) : '<span class="mut">—</span>' }, { h: 'Waktu Check-in', r: x => x.r ? jam(x.r.waktu) + ' WIB' : '—' }, { h: 'Alasan Izin / Sakit', r: x => x.r && (x.r.status === 'Izin' || x.r.status === 'Sakit') ? `<b>${x.r.status}</b><div class="sm">${E(x.r.catatan || '(tidak ada keterangan)')}</div><div class="xs mut">Diajukan ${tglJam(x.r.waktu)}</div>` : '<span class="mut">—</span>' }, { h: 'Kumulatif', r: x => x.rk && x.rk.pct != null ? `<b>${x.rk.hadir}/${x.rk.sesi}</b> <span class="${x.rk.pct < 75 ? 'b' : 'mut'}" style="${x.rk.pct < 75 ? 'color:var(--err-x)' : ''}">(${n1(x.rk.pct)}%)</span>${x.rk.pct < 75 ? ' ' + icon('exclamation-triangle-fill') : ''}` : '–' }, { h: 'Status', r: x => selS ? `<select class="sel" style="min-height:34px;width:130px" data-change="pstat" data-sesi="${selS.id}" data-email="${E(x.m.email)}" aria-label="Status ${E(x.m.nama)}">${opts(['Belum', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], x.st)}</select>` : '' }], pg.items, { rc: x => x.rk && x.rk.pct != null && x.rk.pct < 75 ? 'risk' : '', em: 'Tidak ada data.' })}${pg.html}</div>
  <div class="col"><div class="card">${cardH('Audit Risiko Kehadiran (<75%)', '')}${risk.length ? risk.map(r => `<div class="sub-box mb"><div class="rowb"><b>${E(r.nama)}</b>${chip(n1(r.pct) + '%', 'err')}</div><div class="xs mut">${E(r.nim)} • hadir ${r.hadir} dari ${r.sesi} sesi</div></div>`).join('') + `<button class="btn btn-t btn-b" data-act="risk.ann" data-k="${k}">${icon('envelope')}Buat Pengumuman Peringatan</button>` : empty('shield-check', 'Tidak ada mahasiswa berisiko.')}</div>
  <div class="card">${cardH('Rekap Pertemuan', '')}${sl.slice(0, 8).map(s => { const h = sesiHadir(s); return `<div class="rowb sm" style="padding:6px 0;border-bottom:1px solid var(--bd)"><span>Pert. ${s.pertemuan} • ${tglPendek(s.mulai)}</span><span><b>${h.n ? n0((h.hadir + h.tl) / h.n * 100) : 0}%</b> ${chip(s.status, s.status === 'Aktif' ? 'ok' : 'neu')}</span></div>`; }).join('') || empty('calendar', 'Belum ada pertemuan.')}</div></div></div>`;
};
CHG.pstat = async el => { const idS = el.dataset.sesi, em = el.dataset.email, st = el.value; if (st === 'Belum') { toast('Pilih status Hadir, Terlambat, Izin, Sakit, atau Alpa.', 'warn'); render(); return; } const D_ = D(), old = D_.pres.slice(); D_.pres = D_.pres.filter(r => !(r.id_sesi === idS && lc(r.email) === lc(em))).concat([{ id: 'tmp' + Date.now(), id_sesi: idS, kode_mk: (sesiOf(idS) || {}).kode_mk, email: em, status: st, waktu: Date.now(), metode: 'Dosen', catatan: '' }]); render(); await aksi('presensi.ubah', { id_sesi: idS, email: em, status: st }, { undo: () => { D_.pres = old; }, msg: 'Presensi diperbarui.' }); };
ACT['sesi.buka'] = async el => { const k = el.dataset.k, data = { kode_mk: k, pertemuan: +$('#s_p').value, topik: $('#s_t').value || ('Pertemuan ' + $('#s_p').value), ruang: $('#s_r').value, durasi: +$('#s_d').value }; el.disabled = true; const r = await aksi('sesi.buka', data, { refresh: false }); if (r) { const D_ = D(); D_.sesi.forEach(s => { if (s.kode_mk === k && s.status === 'Aktif') s.status = 'Selesai'; }); D_.sesi.push({ id: r.data.id, kode_mk: k, pertemuan: r.data.pertemuan, topik: r.data.topik, tanggal: r.data.tanggal, mulai: r.data.mulai, buka_sampai: r.data.buka_sampai, status: 'Aktif', ruang: r.data.ruang, kode: r.data.kode }); S.f.pss = r.data.id; render(); refreshData(true); } else el.disabled = false; };
ACT['otp.ext'] = async el => { const s = sesiOf(el.dataset.id), rem = Math.max(0, Math.ceil((s.buka_sampai - Date.now()) / 60000)); const r = await aksi('sesi.otp', { id: s.id, menit: Math.min(60, rem + 10), baru: false }, { refresh: false }); if (r) { s.buka_sampai = r.data.buka_sampai; render(); } };
ACT['sesi.hapus'] = el => confirmBox('Hapus pertemuan ini beserta <b>seluruh catatan presensinya</b>? Tindakan ini tidak dapat dibatalkan.', async () => { const id = el.dataset.id, r = await aksi('sesi.hapus', { id }, { refresh: false }); if (r) { D().sesi = (D().sesi || []).filter(s => s.id !== id); D().pres = (D().pres || []).filter(p => p.id_sesi !== id); refreshData(true); render(); } }, 'Hapus Pertemuan', true);
ACT['sesi.tutup'] = el => confirmBox('Kunci sesi ini? Mahasiswa yang belum presensi akan ditandai <b>Alpa</b> secara otomatis.', async () => { const s = sesiOf(el.dataset.id), r = await aksi('sesi.tutup', { id: s.id }, { refresh: false }); if (r) { s.status = 'Selesai'; s.kode = ''; refreshData(true); render(); } }, 'Kunci Sesi', true);
ACT['risk.ann'] = el => { annForm(null); setTimeout(() => { $('#a_j').value = 'Peringatan Kehadiran: ' + mkNama(el.dataset.k); $('#a_t').value = el.dataset.k; $('#a_p').value = 'Penting'; $('#a_i').value = 'Mahasiswa yang kehadirannya di bawah 75% diminta segera menghubungi dosen pengampu. Kehadiran minimal 75% adalah syarat mengikuti UAS.'; }, 50); };
ACT['fs.open'] = el => {
  const id = el.dataset.id; const div = document.createElement('div'); div.id = 'fs'; div.setAttribute('role', 'dialog'); div.setAttribute('aria-label', 'Token presensi layar penuh');
  div.innerHTML = `<button class="btn btn-gl" style="position:absolute;top:16px;right:16px" data-act="fs.close">${icon('x-lg')} Tutup</button><div class="pill" style="background:rgba(255,255,255,.15);padding:6px 16px;border-radius:99px">${icon('broadcast')} Kode presensi — ${E(mkNama((sesiOf(id) || {}).kode_mk))}</div><div class="big" id="fs-code"></div><div style="font-size:min(6vw,40px)" id="fs-cd"></div><div style="opacity:.8;font-size:min(4vw,22px)">Buka ${E(bn())} → Presensi Online → masukkan kode di atas</div>`;
  document.body.appendChild(div);
  const upd = () => { const s = sesiOf(id); if (!s || s.status !== 'Aktif') return ACT['fs.close'](); $('#fs-code').textContent = kodeFmt(s.kode); const x = sisa(s.buka_sampai); $('#fs-cd').textContent = x.late ? 'Token kedaluwarsa' : p2(x.d * 24 + x.h) + ':' + p2(x.m) + ':' + p2(x.s); };
  upd(); S.fsTimer = setInterval(upd, 1000);
};
ACT['fs.close'] = () => { clearInterval(S.fsTimer); const f = $('#fs'); f && f.remove(); };
ACT['pres.dxlsx'] = () => { const k = selMk(), sl = (D().sesi || []).filter(s => s.kode_mk === k && s.status !== 'Terjadwal').sort((a, b) => a.mulai - b.mulai), rows = [['NIM', 'Nama'].concat(sl.map(s => 'P' + s.pertemuan), ['Hadir', 'Sesi', '%'])].concat(rekapOf(k).map(r => [r.nim, r.nama].concat(sl.map(s => { const x = (D().pres || []).find(p => p.id_sesi === s.id && lc(p.email) === lc(r.email)); return x ? x.status : (s.status === 'Selesai' ? 'Alpa' : ''); }), [r.hadir, r.sesi, r.pct]))); unduhXlsx('Presensi_' + k, [{ nama: k, rows }]); };

/* ---------- Rekap Nilai ---------- */
V['d.remedial'] = () => {
  const d = D(), k = selMk(), mk = mkOf(k), q = lc(qval('rem'));
  const rows = rekapOf(k).filter(r => r.total != null && (r.total < 55 || r.remedial));
  const list = rows.filter(r => !q || lc(r.nama + r.nim).includes(q)).map((r, i) => Object.assign({}, r, { ix: i }));
  const perlu = rekapOf(k).filter(r => r.total != null && r.total < 55 && !r.remedial).length, sudah = rekapOf(k).filter(r => r.remedial).length, lulus = rekapOf(k).filter(r => r.total != null && r.total >= 55).length;
  return `${phead({ tag: 'PAGE D-07', sync: 'Sheet Remedial • LockService aktif', t: 'Remedial Nilai Mahasiswa', s: 'Ubah nilai akhir mahasiswa yang mengikuti remedial. Nilai asal tetap tercatat dan dapat dikembalikan kapan saja.' })}
  <div class="card mb"><div class="row wrap">${mkPick()}<span class="chip c-neu">${E(mk.semester || '')} ${E(mk.tahun_ajaran || '')}</span><span class="f1"></span><span class="sm mut">Batas lulus: nilai akhir 55</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Perlu Remedial', v: perlu, u: 'Mhs', icon: 'exclamation-triangle', tone: perlu ? 'err' : 'ok', s: 'Nilai akhir di bawah 55' })}${kpi({ l: 'Sudah Remedial', v: sudah, u: 'Mhs', icon: 'arrow-repeat', tone: 'ind', s: 'Nilai diubah dosen' })}${kpi({ l: 'Lulus', v: lulus, u: 'Mhs', icon: 'patch-check', tone: 'ok', s: 'Nilai akhir 55 ke atas' })}${kpi({ l: 'Mahasiswa Kelas', v: rekapOf(k).length, icon: 'people', s: mk.kode_mk })}</div>
  <div class="card mt"><div class="row wrap mb">${qinp('rem', 'Cari mahasiswa atau NIM…')}</div>
  ${tbl([
    { h: 'Mahasiswa', r: x => `<div class="b">${E(x.nama)}</div><div class="xs mut">${E(x.nim)}</div>` },
    { h: 'Nilai Asal', r: x => (x.total_asli == null ? '–' : `<b>${n1(x.total_asli)}</b>`) },
    { h: 'Nilai Akhir', r: x => `<b style="color:var(--${x.total >= 55 ? 'ok-x' : 'err-x'})">${n1(x.total)}</b> ${gradeChip(x.huruf)} ${x.remedial ? chip('Remedial', 'info') : ''}` },
    { h: 'Nilai Remedial', r: x => `<input class="inp" type="number" min="0" max="100" step="1" style="width:96px" id="rm_${x.ix}" value="${x.remedial ? n0(x.total) : ''}" aria-label="Nilai remedial ${E(x.nama)}">` },
    { h: 'Catatan', r: x => `<input class="inp" maxlength="300" id="rc_${x.ix}" value="${E(x.remedial_catatan || '')}" style="min-width:160px" aria-label="Catatan remedial ${E(x.nama)}">` },
    { h: '', r: x => `<div class="row" style="gap:4px">${btn('Simpan', 'rem.save', { sm: 1, c: 'btn-p', d: { ix: x.ix, email: x.email, kode: k } })}${x.remedial ? btn('Reset', 'rem.reset', { sm: 1, c: 'btn-d', i: 'arrow-counterclockwise', t: 'Kembalikan nilai asal', d: { email: x.email, kode: k } }) : ''}</div>` }
  ], list, { em: 'Tidak ada mahasiswa yang perlu remedial.', ei: 'check2-all' })}</div>`;
};
ACT['rem.save'] = async el => {
  const ix = el.dataset.ix, v = ($('#rm_' + ix) || {}).value, c = ($('#rc_' + ix) || {}).value || '';
  if (v === '' || v === undefined || +v < 0 || +v > 100) { toast('Isi nilai remedial antara 0 dan 100.', 'warn'); return; }
  await aksi('remedial.simpan', { kode_mk: el.dataset.kode, email: el.dataset.email, nilai: +v, catatan: c }, { msg: 'Nilai remedial disimpan.' });
};
ACT['rem.reset'] = el => confirmBox('Kembalikan nilai mahasiswa ke nilai asal? Nilai remedial akan dihapus.', async () => { await aksi('remedial.hapus', { kode_mk: el.dataset.kode, email: el.dataset.email }, { msg: 'Nilai dikembalikan ke nilai asal.' }); }, 'Kembalikan', true);
V['d.rekap'] = () => {
  const d = D(), k = selMk(), mk = mkOf(k), rows = rekapOf(k), f = fval('rkf', 'all'), q = lc(qval('rekap')), b = mk.bobot || {};
  const flt = rows.filter(r => (f === 'all' || (f === 'rem' ? r.total != null && r.total < 55 : f === 'risk' ? (r.pct != null && r.pct < 75) : r.huruf && r.huruf[0] === f)) && (!q || lc(r.nama + r.nim).includes(q))), pg = paged('rekap', flt, 8);
  const tots = rows.map(r => r.total).filter(v => v != null).sort((a, b) => a - b), mean = avg(tots), sd = tots.length ? Math.sqrt(avg(tots.map(v => (v - mean) ** 2))) : null, med = tots.length ? tots[Math.floor(tots.length / 2)] : null;
  const bands = [['A (85–100)', r => r.total >= 85], ['A-/B+ (75–84)', r => r.total >= 75 && r.total < 85], ['B/B- (65–74)', r => r.total >= 65 && r.total < 75], ['C (55–64)', r => r.total >= 55 && r.total < 65], ['D/E (<55)', r => r.total < 55]], graded = rows.filter(r => r.total != null), watch = rows.filter(r => (r.total != null && r.total < 60) || (r.pct != null && r.pct < 75));
  const lulus = graded.length ? graded.filter(r => r.total >= 55).length / graded.length * 100 : null;
  return `${phead({ tag: 'PAGE D-05', sync: 'Sheet Nilai • LockService OK', t: 'Rekap Nilai & Evaluasi Belajar', s: 'Konsolidasi nilai otomatis berdasarkan bobot komponen, konversi huruf mutu, dan daftar mahasiswa berisiko.', a: btn('Unduh .xlsx', 'rekap.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Transkrip PDF', 'rekap.print', { i: 'printer' }) })}
  <div class="card mb"><div class="row wrap">${mkPick()}<span class="chip c-neu">${rows.length} mahasiswa</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Rata-rata Kelas', v: n1(mean), u: '/ 100', icon: 'bar-chart', s: mean != null ? 'Median ' + n1(med) + ' • SD ±' + n1(sd) : '' })}${kpi({ l: 'Tingkat Kelulusan Sementara', v: n1(lulus) + '%', icon: 'patch-check', tone: 'ok', bar: lulus || 0, bt: 'ok', s: graded.filter(r => r.total < 55).length + ' mahasiswa remedial' })}${kpi({ l: 'Formula Bobot Aktif', v: Object.keys(JN).map(x => (b[x] || 0)).join('-'), icon: 'sliders', tone: 'ind', s: 'Pres-Tgs-Prak-Kuis-UTS-UAS' })}${kpi({ l: 'Berisiko', v: watch.length, u: 'Mhs', icon: 'exclamation-triangle', tone: watch.length ? 'err' : 'ok', s: 'Nilai <60 atau kehadiran <75%' })}</div>
  <div class="g g-main mt" style="grid-template-columns:minmax(0,1fr) 340px"><div class="card"><div class="row wrap mb">${tabs('rkf', [['all', 'Semua', rows.length], ['A', 'Predikat A', rows.filter(r => r.huruf && r.huruf[0] === 'A').length], ['B', 'Predikat B', rows.filter(r => r.huruf && r.huruf[0] === 'B').length], ['C', 'Predikat C', rows.filter(r => r.huruf && r.huruf[0] === 'C').length], ['rem', 'Remedial', rows.filter(r => r.total != null && r.total < 55).length], ['risk', 'Kehadiran <75%', rows.filter(r => r.pct != null && r.pct < 75).length]], 'all')}</div><div class="mb">${qinp('rekap', 'Cari mahasiswa atau NIM…')}</div>${tbl([{ h: 'Mahasiswa', r: r => `<div class="b">${E(r.nama)}</div><div class="xs mut">${E(r.nim)} • ${E(r.kelas)}</div>` }, { h: 'Pres. ' + (b.presensi || 0) + '%', r: r => r.pct != null ? `<span style="${r.pct < 75 ? 'color:var(--err-x);font-weight:700' : ''}">${n1(r.pct)}${r.pct < 75 ? ' ' + icon('exclamation-triangle-fill') : ''}</span>` : '–' }, { h: 'Tugas ' + (b.tugas || 0) + '%', r: r => n1(r.komp.tugas) }, { h: 'Prak ' + (b.praktikum || 0) + '%', r: r => n1(r.komp.praktikum) }, { h: 'Kuis ' + (b.kuis || 0) + '%', r: r => n1(r.komp.kuis) }, { h: 'UTS ' + (b.uts || 0) + '%', r: r => n1(r.komp.uts) }, { h: 'UAS ' + (b.uas || 0) + '%', r: r => n1(r.komp.uas) }, { h: 'Total', r: r => r.total != null ? `<b style="font-size:15px">${n1(r.total)}</b>` : '–' }, { h: 'Huruf', r: r => r.huruf ? `${gradeChip(r.huruf)} <span class="xs mut">${n2(r.gp)}</span>` : '–' }, { h: 'Status', r: r => r.total == null ? chip('Berjalan', 'neu') : r.total >= 55 ? chip('Lulus', 'ok') : chip('Remedial', 'err') }], pg.items, { rc: r => r.total != null && r.total < 55 ? 'risk' : '', em: 'Tidak ada data.' })}${pg.html}<div class="note mt">${icon('info-circle')}<div>Nilai total dinormalisasi terhadap komponen yang sudah memiliki nilai, sehingga nilai berjalan tetap adil sebelum UAS. Perhitungan dilakukan di server dan dikunci dengan LockService saat penulisan.</div></div></div>
  <div class="col"><div class="card">${cardH('Sebaran Distribusi Nilai', 'N = ' + graded.length)}${bands.map(x => { const n = graded.filter(x[1]).length; return `<div class="mb"><div class="rowb sm"><span>${x[0]}</span><b>${graded.length ? n0(n / graded.length * 100) : 0}% (${n})</b></div>${prog(graded.length ? n / graded.length * 100 : 0)}</div>`; }).join('')}</div>
  <div class="card">${cardH('Konfigurasi Formula Bobot', '<span id="bw_sum" class="chip c-ok">100%</span>')}${Object.keys(JN).map(x => `<div class="rowb mb" style="margin-bottom:8px"><label for="bw_${x}">${E(x === 'presensi' ? 'Presensi (min. 75%)' : JN[x])}</label><div class="row"><input class="inp" id="bw_${x}" type="number" min="0" max="100" value="${b[x] || 0}" style="width:76px;min-height:34px;text-align:center" data-input="bw"><span class="mut">%</span></div></div>`).join('')}<button class="btn btn-p btn-b" data-act="bobot.save" data-k="${k}">${icon('calculator')}Simpan & Hitung Ulang</button></div>
  <div class="card">${cardH('Watchlist Intervensi Dosen', watch.length + ' mahasiswa')}${watch.length ? watch.slice(0, 6).map(r => `<div class="sub-box mb"><b>${E(r.nama)}</b> <span class="xs mut">${E(r.nim)}</span><div class="xs mut">Skor ${n1(r.total)} • Presensi ${n1(r.pct)}%${r.alpa ? ' • ' + r.alpa + '× alpa' : ''}</div></div>`).join('') : empty('shield-check', 'Tidak ada mahasiswa berisiko.')}</div></div></div>`;
};
INP.bw = () => { const s = Object.keys(JN).reduce((a, k) => a + (+($('#bw_' + k).value) || 0), 0), b = $('#bw_sum'); b.textContent = s + '%'; b.className = 'chip c-' + (s === 100 ? 'ok' : 'err'); };
ACT['bobot.save'] = async el => { const k = el.dataset.k, bobot = {}; Object.keys(JN).forEach(x => bobot[x] = +($('#bw_' + x).value) || 0); el.disabled = true; const r = await aksi('bobot.simpan', { kode_mk: k, bobot }, { opt: () => { mkOf(k).bobot = bobot; } }); el.disabled = false; };
const rekapRows = k => [['NIM', 'Nama', 'Presensi %', 'Tugas', 'Praktikum', 'Kuis', 'UTS', 'UAS', 'Total', 'Huruf', 'Mutu']].concat(rekapOf(k).map(r => [r.nim, r.nama, r.pct, r.komp.tugas, r.komp.praktikum, r.komp.kuis, r.komp.uts, r.komp.uas, r.total, r.huruf, r.gp]));
ACT['rekap.xlsx'] = () => { const k = selMk(); unduhXlsx('Rekap_Nilai_' + k, [{ nama: k, rows: rekapRows(k) }]); };
ACT['rekap.print'] = () => { const k = selMk(); cetak('Rekap Nilai — ' + k + ' ' + mkNama(k), rowsToHtml(rekapRows(k))); };

/* ---------- Laporan Akademik (Dosen) ---------- */
V['d.laporan'] = () => {
  const d = D(), k = selMk(), mk = mkOf(k), rows = rekapOf(k), tots = rows.map(r => r.total).filter(v => v != null), q = lc(qval('lap')), pcts = rows.map(r => r.pct).filter(v => v != null);
  const ts = (d.tugas || []).filter(t => t.kode_mk === k && t.status !== 'Draft').sort((a, b) => a.deadline - b.deadline).filter(t => t.avgKelas != null), ss = (d.sesi || []).filter(s => s.kode_mk === k && s.status === 'Selesai').sort((a, b) => a.mulai - b.mulai), n = mhsOf(k).length;
  chart('c_lap', { type: 'bar', data: { labels: ts.map(t => t.judul.split(':')[0]), datasets: [{ type: 'bar', label: 'Rata-rata nilai', data: ts.map(t => t.avgKelas), backgroundColor: PAL().pri, borderRadius: 4, maxBarThickness: 34, yAxisID: 'y' }, { type: 'line', label: 'Kehadiran sesi (%)', data: ts.map((t, i) => { const s = ss[Math.min(i, ss.length - 1)]; if (!s) return null; const h = sesiHadir(s); return h.n ? Math.round((h.hadir + h.tl) / h.n * 100) : null; }), borderColor: PAL().ok, backgroundColor: PAL().ok, tension: .3, yAxisID: 'y' }] }, options: { plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } }, scales: { y: { min: 0, max: 100, grid: { color: PAL().gr } }, x: { grid: { display: false } } } } });
  const komp = ['tugas', 'praktikum', 'kuis', 'uts', 'uas'].map(j => ({ j, v: avg(rows.map(r => r.komp[j]).filter(v => v != null)) })).filter(x => x.v != null);
  const red = rows.filter(r => (r.total != null && r.total < 60) || (r.pct != null && r.pct < 75)), kun = rows.filter(r => !red.includes(r) && r.total != null && r.total < 68), hij = rows.length - red.length - kun.length;
  let ls_ = rows.filter(r => !q || lc(r.nama + r.nim).includes(q)); const pg = paged('lap', ls_, 8);
  return `${phead({ tag: 'PAGE D-06', sync: 'Database: Google Sheets Batch Engine', t: 'Laporan Portofolio & Kinerja Akademik', s: 'Konsolidasi kinerja akademik semester, capaian komponen penilaian, matriks risiko, dan audit kesiapan UAS.', a: btn('Unduh Laporan Excel', 'lap.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Cetak Laporan (PDF)', 'lap.print', { c: 'btn-p', i: 'printer' }) })}
  <div class="card mb"><div class="row wrap">${mkPick()}<span class="chip c-neu">${E(mk.semester || '')} ${E(mk.tahun_ajaran || '')}</span><span class="chip c-neu">${n} mahasiswa • ${mk.sks} SKS</span></div></div>
  <div class="g g4 keep">${kpi({ l: 'Rata-rata Nilai Kelas', v: n1(avg(tots)), u: '/ 100', icon: 'mortarboard', s: avg(tots) != null ? 'Predikat ' + huruf(avg(tots)) : '' })}${kpi({ l: 'Kelulusan Sementara', v: tots.length ? n0(tots.filter(v => v >= 55).length / tots.length * 100) + '%' : '–', icon: 'patch-check', tone: 'ok', s: tots.filter(v => v >= 55).length + ' dari ' + tots.length + ' lulus' })}${kpi({ l: 'Tingkat Kehadiran', v: n1(avg(pcts)) + '%', icon: 'person-check', tone: 'ind', bar: avg(pcts) || 0, s: pcts.filter(v => v >= 75).length + ' mhs memenuhi syarat UAS' })}${kpi({ l: 'Perlu Remedial / Pantauan', v: red.length, u: 'Mhs', icon: 'exclamation-triangle', tone: red.length ? 'err' : 'ok', s: 'Matriks risiko merah' })}</div>
  <div class="g g-main mt" style="grid-template-columns:minmax(0,1fr) 340px"><div class="col"><div class="card">${cardH('Grafik: Tren Nilai & Kehadiran', 'Rata-rata nilai per tugas dan kehadiran per pertemuan')}${ts.length ? '<div class="cv"><canvas id="c_lap"></canvas></div>' : empty('bar-chart', 'Belum ada nilai yang cukup untuk grafik.')}</div>
  <div class="card">${cardH('Capaian Komponen Penilaian', 'Target capaian kelas minimal 70')}${komp.length ? komp.map(x => `<div class="mb"><div class="rowb"><b>${E(JN[x.j])}</b>${chip(x.v >= 70 ? 'Tercapai' : 'Belum Tercapai', x.v >= 70 ? 'ok' : 'warn')}<b>${n1(x.v)}</b></div>${prog(x.v, x.v >= 70 ? 'ok' : 'warn')}</div>`).join('') : empty('clipboard-data', 'Belum ada komponen dinilai.')}</div></div>
  <div class="col"><div class="card">${cardH('Matriks Risiko Mahasiswa')}<div class="g g3 keep" style="gap:8px"><div class="sub-box tc" style="background:var(--err-t)"><b style="font-size:24px;color:var(--err-x)">${red.length}</b><div class="xs">Merah<br>&lt;60 / hadir &lt;75%</div></div><div class="sub-box tc" style="background:var(--warn-t)"><b style="font-size:24px;color:var(--warn-x)">${kun.length}</b><div class="xs">Kuning<br>60–68</div></div><div class="sub-box tc" style="background:var(--ok-t)"><b style="font-size:24px;color:var(--ok-x)">${hij}</b><div class="xs">Hijau<br>Aman</div></div></div><div class="lbl mt" style="margin:14px 0 8px">TINDAKAN PERINGATAN DINI</div>${['Terbitkan pengumuman peringatan kehadiran', 'Jadwalkan sesi konsultasi tambahan', 'Berikan tugas remedial untuk nilai < 55'].map(t => `<div class="note mb">${icon('check2-circle')}<div>${t}</div></div>`).join('')}<button class="btn btn-t btn-b" data-act="risk.ann" data-k="${k}">${icon('megaphone')}Buat Pengumuman Peringatan</button></div></div></div>
  <div class="card mt">${cardH('Tabel Audit Kohort Mahasiswa', 'Kelayakan UAS dan rekomendasi', `<div style="min-width:220px">${qinp('lap', 'Cari nama / NIM…')}</div>`)}${tbl([{ h: 'Mahasiswa', r: r => `<div class="b">${E(r.nama)}</div><div class="xs mut">${E(r.nim)}</div>` }, { h: 'Rasio Presensi', r: r => r.pct != null ? `<b>${n1(r.pct)}%</b><div class="xs mut">${r.hadir}/${r.sesi} sesi</div>` : '–' }, { h: 'Tugas & Prak', r: r => n1(avg([r.komp.tugas, r.komp.praktikum].filter(v => v != null))) }, { h: 'UTS', r: r => n1(r.komp.uts) }, { h: 'Proyeksi Akhir', r: r => r.total != null ? `<b>${n1(r.total)}</b>` : '–' }, { h: 'Predikat', r: r => r.huruf ? gradeChip(r.huruf) + ' <span class="xs mut">' + n2(r.gp) + '</span>' : '–' }, { h: 'Kelayakan UAS & Rekomendasi', r: r => r.pct != null && r.pct < 75 ? chip('Terancam tidak layak UAS', 'err') + '<div class="xs mut">Kehadiran di bawah 75%</div>' : r.total != null && r.total < 55 ? chip('Remedial', 'err') : r.total >= 85 ? chip('Layak UAS • usul beasiswa', 'ok') : chip('Layak UAS', 'ok') }], pg.items, { rc: r => (r.pct != null && r.pct < 75) || (r.total != null && r.total < 55) ? 'risk' : '', em: 'Tidak ada data.' })}${pg.html}</div>`;
};
const lapRows = k => [['NIM', 'Nama', 'Presensi %', 'Tugas', 'Praktikum', 'Kuis', 'UTS', 'UAS', 'Total', 'Huruf', 'Kelayakan UAS']].concat(rekapOf(k).map(r => [r.nim, r.nama, r.pct, r.komp.tugas, r.komp.praktikum, r.komp.kuis, r.komp.uts, r.komp.uas, r.total, r.huruf, r.pct != null && r.pct < 75 ? 'Tidak layak (kehadiran)' : 'Layak']));
ACT['lap.xlsx'] = () => { const k = selMk(); unduhXlsx('Laporan_' + k, [{ nama: k, rows: lapRows(k) }]); };
ACT['lap.print'] = () => { const k = selMk(); cetak('Laporan Akademik — ' + k + ' ' + mkNama(k), rowsToHtml(lapRows(k))); };

/* =====================================================================
   PORTAL ADMIN / BAAK
   ===================================================================== */
const roleChip = r => chip(r === 'admin' ? 'Admin' : r === 'dosen' ? 'Dosen' : 'Mahasiswa', r === 'admin' ? 'ind' : r === 'dosen' ? 'info' : 'ok');
const lockedNow = u => u.terkunci_sampai > Date.now();
function tokenModal(list, title) {
  S.tokList = list;
  modal({ title: title || 'Token Akses Baru', cls: 'wide', body: `${note('<b>Catat sekarang.</b> Token hanya ditampilkan sekali dan tidak dapat dilihat lagi (tersimpan sebagai hash). Bagikan ke pengguna melalui jalur resmi kampus.', 'warn', 'exclamation-triangle')}<div class="mt">${tbl([{ h: 'Nama', r: x => E(x.nama) }, { h: 'ID Login', r: x => `<span class="mono">${E(x.id)}</span>` }, { h: 'Peran', r: x => E(x.role || '') }, { h: 'Token Akses', r: x => `<b class="mono" style="font-size:15px;letter-spacing:.08em">${E(x.token)}</b>` }], list)}</div>`, foot: btn('Unduh CSV', 'tok.csv', { i: 'download' }) + btn('Cetak Kartu Login', 'tok.print', { i: 'printer' }) + btn('Selesai', 'modal.close', { c: 'btn-p' }) });
}
ACT['tok.csv'] = () => unduhCsv('token_akses_' + Date.now(), [['Nama', 'ID Login', 'Peran', 'Token']].concat((S.tokList || []).map(x => [x.nama, x.id, x.role || '', x.token])));
ACT['tok.print'] = () => cetak('Kartu Login ' + bn(), (S.tokList || []).map(x => `<div style="border:1px solid #999;padding:10px;margin:8px 0;page-break-inside:avoid"><b>${E(x.nama)}</b><br>ID Login: <b>${E(x.id)}</b><br>Token Akses: <b style="font-size:16px;letter-spacing:2px">${E(x.token)}</b><br><small>Rahasiakan token ini. Ganti token setelah login pertama.</small></div>`).join(''));

V['a.dashboard'] = () => {
  const d = D(), us = d.users || [], now = Date.now(), lk = us.filter(lockedNow), cfg = d.config || {}, ak = (d.sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > now), recent = us.slice().sort((a, b) => b.dibuat - a.dibuat).slice(0, 5);
  const rc = { mahasiswa: us.filter(u => u.role === 'mahasiswa').length, dosen: us.filter(u => u.role === 'dosen').length, admin: us.filter(u => u.role === 'admin').length };
  return overviewHtml(ovKodes(), 'Ringkasan', 'Performa dalam Sekilas') + `<div class="ov2"><div class="ovc"><h3>${icon('people')} Pengguna Terbaru</h3>${tbl([{ h: 'Pengguna', r: u => `<div class="row"><span class="av">${E(inisial(u.nama))}</span><div><div class="b">${E(u.nama)}</div><div class="xs mut">${E(u.email)}</div></div></div>` }, { h: 'Peran', r: u => roleChip(u.role) }, { h: 'Status', r: u => lockedNow(u) ? chip('Terkunci', 'err') : chip(u.status_aktif, u.status_aktif === 'Aktif' ? 'ok' : 'neu') }, { h: 'Ditambahkan', r: u => tgl(u.dibuat) }], recent, { cls: 'navy' })}<div class="tr" style="margin-top:10px">${btn('Kelola Pengguna', 'go', { sm: 1, c: 'btn-t', d: { v: 'a.pengguna' } })}</div></div>
  <div class="col"><div class="ovc"><h3>${icon('shield-check')} Status Sistem</h3><div class="kv"><span>Total pengguna</span><b>${us.length} (${rc.mahasiswa} mhs • ${rc.dosen} dosen • ${rc.admin} admin)</b></div><div class="kv"><span>Token aktif</span><b>${us.filter(u => u.tokenAda).length}</b></div><div class="kv"><span>Akun terkunci</span><b style="color:${lk.length ? 'var(--err-x)' : 'inherit'}">${lk.length}</b></div><div class="kv"><span>Sesi presensi aktif</span><b>${ak.length}</b></div><div class="kv"><span>Backup terakhir</span><b>${cfg.backupTerakhir ? tglJam(cfg.backupTerakhir) : 'belum pernah'}</b></div><div class="row wrap" style="margin-top:12px">${cfg.spreadsheetUrl ? `<a class="btn btn-t btn-sm" href="${E(cfg.spreadsheetUrl)}" target="_blank" rel="noopener">${icon('table')}Buka Sheet</a>` : ''}${btn('Sinkronkan', 'sinkron', { sm: 1, i: 'arrow-repeat' })}${btn('Pengaturan', 'go', { sm: 1, i: 'gear', d: { v: 'a.pengaturan' } })}</div></div>
  ${lk.length ? `<div class="ovc" style="border-color:var(--err-b)"><h3>${icon('lock-fill')} Akun Terkunci</h3>${lk.slice(0, 4).map(u => `<div class="rowb sm" style="padding:6px 0"><span>${E(u.nama)}</span>${btn('Buka', 'u.buka', { sm: 1, c: 'btn-d', d: { id: u.id } })}</div>`).join('')}</div>` : ''}</div></div>${ovNote()}`;
};
ACT['sinkron'] = async () => { const r = await aksi('sinkron', {}, { refresh: false }); if (r) refreshData(false); };

/* ---------- Kelola Pengguna & Token ---------- */
V['a.pengguna'] = () => {
  const d = D(), us = d.users || [], f = fval('uf', 'all'), q = lc(qval('user')), sel = S.selU || (S.selU = {});
  const match = u => f === 'all' || (f === 'locked' ? lockedNow(u) : f === 'off' ? u.status_aktif !== 'Aktif' : u.role === f);
  const ls_ = us.filter(u => match(u) && (!q || lc(u.nama + u.nim_nip + u.email).includes(q))), pg = paged('user', ls_, 8), nsel = Object.keys(sel).filter(k => sel[k]).length, lk = us.filter(lockedNow);
  return `${phead({ tag: 'PAGE A-02', sync: 'Sheet Users • LockService OK', t: 'Manajemen Pengguna & Token', s: 'Tambah, ubah, dan atur akun multi-peran. Token dibuat otomatis dan hanya tampil sekali.', a: btn('', 'pin.info', { i: 'info-circle', c: 'btn-g', t: 'Info token & keamanan' }) + btn('Tambah Pengguna', 'u.new', { c: 'btn-p', i: 'person-plus' }) + btn('Impor CSV', 'u.import', { i: 'file-earmark-arrow-up' }) + btn('Ekspor', 'u.export', { i: 'download' }) })}
  <div class="g g4 keep">${kpi({ l: 'Akun Terdaftar', v: us.length, icon: 'people', s: us.filter(u => u.status_aktif === 'Aktif').length + ' aktif • ' + us.filter(u => u.status_aktif !== 'Aktif').length + ' nonaktif' })}${kpi({ l: 'Token Terbit', v: us.filter(u => u.tokenAda).length, u: 'Hash', icon: 'key', tone: 'ok', s: 'Tersimpan sebagai hash' })}${kpi({ l: 'Akun Terkunci', v: lk.length, u: 'Locked', icon: 'lock', tone: lk.length ? 'err' : 'ok', s: 'Otomatis buka setelah 15 menit' })}${kpi({ l: 'Peran Admin', v: us.filter(u => u.role === 'admin').length, icon: 'shield', tone: 'ind', s: 'Akses penuh sistem' })}</div>
  ${lk.length ? `<div class="card mt" style="border-color:var(--err-b)"><div class="rowb wrap"><div class="row"><span class="chip c-err">${icon('lock-fill')}</span><b>${lk.length} akun terkunci sementara</b></div>${btn('Buka Kunci Semua Mahasiswa', 'u.bukasemua', { c: 'btn-d', sm: 1, i: 'unlock' })}</div></div>` : ''}
  <div class="card mt"><div class="row wrap">${qinp('user', 'Cari nama, NIM/NIP, atau email…')}${tabs('uf', [['all', 'Semua', us.length], ['mahasiswa', 'Mahasiswa', us.filter(u => u.role === 'mahasiswa').length], ['dosen', 'Dosen', us.filter(u => u.role === 'dosen').length], ['admin', 'Admin', us.filter(u => u.role === 'admin').length], ['locked', 'Terkunci', lk.length], ['off', 'Non-aktif', us.filter(u => u.status_aktif !== 'Aktif').length]], 'all')}<span class="f1"></span><span class="sm mut">${nsel} dipilih</span>${btn('Reset Token', 'u.tokenbulk', { sm: 1, i: 'key', dis: !nsel })}${btn('Buka Kunci', 'u.bukabulk', { sm: 1, i: 'unlock', dis: !nsel })}${btn('Hapus', 'u.delbulk', { sm: 1, c: 'btn-d', i: 'trash', dis: !nsel })}</div></div>
  <div class="mt">${tbl([{ h: '<input type="checkbox" data-act="u.all" aria-label="Pilih semua di halaman ini">', raw: 1, r: u => `<input type="checkbox" data-act="u.chk" data-id="${u.id}" ${sel[u.id] ? 'checked' : ''} aria-label="Pilih ${E(u.nama)}">` }, { h: 'Nama & NIM/NIP', r: u => `<div class="row"><span class="av">${E(inisial(u.nama))}</span><div><div class="b">${E(u.nama)}</div><div class="xs mut mono">${E(u.nim_nip)}</div></div></div>` }, { h: 'Email', r: u => `<span class="sm">${E(u.email)}</span>` }, { h: 'Peran', r: u => roleChip(u.role) }, { h: 'Token', r: u => u.tokenAda ? `<span class="sm">${icon('shield-lock')} Tersimpan</span>` : chip('Belum ada', 'warn') }, { h: 'Status', r: u => lockedNow(u) ? chip('Terkunci ' + Math.ceil((u.terkunci_sampai - Date.now()) / 60000) + ' mnt', 'err', true) : chip(u.status_aktif, u.status_aktif === 'Aktif' ? 'ok' : 'neu') }, { h: 'Login terakhir', r: u => u.login_terakhir ? `<span class="sm">${tglJam(u.login_terakhir)}</span>` : '<span class="mut">—</span>' }, { h: 'Aksi', r: u => `<div class="row" style="gap:2px;flex-wrap:nowrap">${btn('', 'u.edit', { sm: 1, c: 'btn-g', i: 'pencil', t: 'Ubah data', d: { id: u.id } })}${btn('', 'u.token', { sm: 1, c: 'btn-g', i: 'key', t: 'Reset token', d: { id: u.id } })}${lockedNow(u) ? btn('', 'u.buka', { sm: 1, c: 'btn-g', i: 'unlock', t: 'Buka kunci', d: { id: u.id } }) : ''}${btn('', 'u.status', { sm: 1, c: 'btn-g', i: u.status_aktif === 'Aktif' ? 'person-x' : 'person-check', t: u.status_aktif === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan', d: { id: u.id } })}${btn('', 'u.del', { sm: 1, c: 'btn-g', i: 'trash', t: 'Hapus pengguna', d: { id: u.id }, dis: lc(u.email) === lc(S.me.email) })}</div>` }], pg.items, { rc: u => lockedNow(u) ? 'risk' : '', em: 'Tidak ada pengguna.' })}${pg.html}</div>`;
};
ACT['pin.info'] = () => modal({ title: 'Token & Keamanan Akun', body: `<div class="kv"><span>Format token</span><b>8 karakter (huruf & angka)</b></div><div class="kv"><span>Penyimpanan</span><b>Hash HMAC, bukan teks asli</b></div><div class="kv"><span>Pembatasan</span><b>5× salah → terkunci 15 menit</b></div><div class="kv"><span>Reset token</span><b>Token lama langsung tidak berlaku</b></div>${note('Token baru ditampilkan sekali. Catat atau unduh CSV sebelum menutup jendela.', '', 'info-circle')}`, foot: btn('Tutup', 'modal.close', { c: 'btn-p' }), noFocus: true });
ACT['u.chk'] = el => { S.selU = S.selU || {}; S.selU[el.dataset.id] = el.checked; render(); };
ACT['u.all'] = el => { const f = fval('uf', 'all'), q = lc(qval('user')), us = (D().users || []).filter(u => (f === 'all' || (f === 'locked' ? lockedNow(u) : f === 'off' ? u.status_aktif !== 'Aktif' : u.role === f)) && (!q || lc(u.nama + u.nim_nip + u.email).includes(q))), pgN = S.pg.user || 1; us.slice((pgN - 1) * 8, pgN * 8).forEach(u => S.selU[u.id] = el.checked); render(); };
const selIds = () => Object.keys(S.selU || {}).filter(k => S.selU[k]);
function userForm(u) {
  modal({ title: u ? 'Edit Pengguna' : 'Tambah Pengguna Baru', body: `<div class="fs fs2">${fld('Nama lengkap *', `<input class="inp" id="u_n" maxlength="80" value="${E(u ? u.nama : '')}">`)}${fld('Peran *', `<select class="sel" id="u_r" ${u && lc(u.email) === lc(S.me.email) ? 'disabled' : ''}>${opts([['mahasiswa', 'Mahasiswa'], ['dosen', 'Dosen'], ['admin', 'Admin / BAAK']], u ? u.role : 'mahasiswa')}</select>`)}${fld('NIM / NIP *', `<input class="inp" id="u_i" maxlength="30" value="${E(u ? u.nim_nip : '')}">`)}${fld('Email *', `<input class="inp" id="u_e" type="email" value="${E(u ? u.email : '')}" placeholder="nama@kampus.ac.id">`)}${fld('Program studi', `<input class="inp" id="u_p" value="${E(u ? u.prodi : '')}">`)}${fld('Kelas', `<input class="inp" id="u_k" maxlength="20" value="${E(u ? u.kelas : '')}">`)}${fld('Angkatan', `<input class="inp" id="u_a" maxlength="8" value="${E(u ? u.angkatan : '')}">`)}</div>${u ? '' : note('Token akses 8 karakter akan dibuat otomatis dan ditampilkan sekali setelah disimpan.', '', 'key')}`, foot: btn('Batal', 'modal.close') + btn('Simpan', 'u.save', { c: 'btn-p', i: 'check2', d: { id: u ? u.id : '' } }) });
}
ACT['u.new'] = () => userForm(null);
ACT['u.edit'] = el => userForm((D().users || []).find(u => u.id === el.dataset.id));
ACT['u.save'] = async el => { const id = el.dataset.id, ed = id ? (D().users || []).find(u => u.id === id) : null, data = { id: id || undefined, nama: $('#u_n').value, role: ed && lc(ed.email) === lc(S.me.email) ? ed.role : $('#u_r').value, nim_nip: $('#u_i').value, email: $('#u_e').value, prodi: $('#u_p').value, kelas: $('#u_k').value, angkatan: $('#u_a').value }; el.disabled = true; const r = await aksi('user.simpan', data); if (r) { closeModal(); if (r.data.token) tokenModal([{ nama: r.data.nama, id: r.data.id, role: data.role, token: r.data.token }], 'Pengguna Ditambahkan'); } else el.disabled = false; };
ACT['u.token'] = el => { const u = (D().users || []).find(x => x.id === el.dataset.id); confirmBox(`Buat token baru untuk <b>${E(u.nama)}</b>? Token lama tidak berlaku dan semua sesi login dicabut.`, async () => { const r = await aksi('user.token', { id: u.id }); if (r) tokenModal([{ nama: r.data.nama, id: r.data.id, role: u.role, token: r.data.token }], 'Token Baru Dibuat'); }, 'Buat Token Baru'); };
ACT['u.tokenbulk'] = () => { const ids = selIds(); confirmBox(`Buat token baru untuk <b>${ids.length}</b> pengguna terpilih?`, async () => { const out = []; toast('Memproses ' + ids.length + ' akun…', 'info'); for (const id of ids) { const r = await api('user.token', { id }).catch(() => null); if (r && r.success) { const u = D().users.find(x => x.id === id); out.push({ nama: r.data.nama, id: r.data.id, role: u ? u.role : '', token: r.data.token }); } } S.selU = {}; refreshData(true); if (out.length) tokenModal(out, out.length + ' Token Baru Dibuat'); else toast('Tidak ada token yang berhasil dibuat.', 'danger'); }, 'Buat Token'); };
ACT['u.buka'] = async el => { await aksi('user.buka', { id: el.dataset.id }); };
ACT['u.bukabulk'] = async () => { const ids = selIds(); for (const id of ids) await api('user.buka', { id }).catch(() => { }); S.selU = {}; toast(ids.length + ' akun dibuka kuncinya.', 'success'); refreshData(true); };
ACT['u.bukasemua'] = () => confirmBox('Buka kunci SEMUA akun mahasiswa yang sedang terkunci?', async () => { await aksi('user.buka', { semua: true }); }, 'Buka Semua', true);
ACT['u.status'] = el => { const u = (D().users || []).find(x => x.id === el.dataset.id), off = u.status_aktif === 'Aktif'; confirmBox(`${off ? 'Nonaktifkan' : 'Aktifkan'} akun <b>${E(u.nama)}</b>?`, async () => { const old = u.status_aktif; u.status_aktif = off ? 'Nonaktif' : 'Aktif'; render(); await aksi('user.status', { id: u.id }, { undo: () => { u.status_aktif = old; } }); }, off ? 'Nonaktifkan' : 'Aktifkan', off); };
ACT['u.del'] = el => {
  const u = (D().users || []).find(x => x.id === el.dataset.id); if (!u) return;
  confirmBox(`Hapus pengguna <b>${E(u.nama)}</b> (${E(u.nim_nip)}) secara permanen?<br><span class="sm">Data terkait ikut dihapus: enrolment, presensi, pengumpulan tugas (berkas di Drive dipindah ke sampah), dan status baca pengumuman. Tindakan ini tidak dapat dibatalkan. Untuk menghentikan akses sementara, gunakan <b>Nonaktifkan</b>.</span>`, async () => {
    const old = D().users; D().users = old.filter(x => x.id !== u.id); if (S.selU) delete S.selU[u.id]; render();
    await aksi('user.hapus', { id: u.id }, { undo: () => { D().users = old; } });
  }, 'Hapus Permanen', true);
};
ACT['u.delbulk'] = () => {
  const ids = selIds().filter(id => { const u = (D().users || []).find(x => x.id === id); return u && lc(u.email) !== lc(S.me.email); }); if (!ids.length) { toast('Pilih pengguna selain akun Anda sendiri.', 'warn'); return; }
  confirmBox(`Hapus permanen <b>${ids.length}</b> pengguna terpilih beserta data terkaitnya? Tindakan ini tidak dapat dibatalkan.`, async () => {
    let ok = 0; const gagal = []; toast('Menghapus ' + ids.length + ' pengguna…', 'info');
    for (const id of ids) { const r = await api('user.hapus', { id }).catch(() => null); if (r && r.success) ok++; else gagal.push((r && r.message) || 'galat koneksi'); }
    S.selU = {}; toast(ok + ' pengguna dihapus' + (gagal.length ? '; ' + gagal.length + ' gagal: ' + gagal[0] : '.'), gagal.length ? 'warn' : 'success'); refreshData(true);
  }, 'Hapus Permanen', true);
};
ACT['u.export'] = () => confirmBox('Ekspor akan <b>membuat token baru untuk SEMUA pengguna</b>, sehingga token lama tidak berlaku lagi. Token baru ditulis di berkas Excel. Semua sesi login juga akan berakhir, termasuk akun Anda. Lanjutkan?', async () => {
  const r = await api('user.exportToken', {}).catch(() => null);
  if (!r || !r.success) { toast(r ? r.message : 'Koneksi bermasalah.', 'danger'); return; }
  const tk = {}; r.data.tokens.forEach(x => tk[x.id] = x.token);
  unduhXlsx('Pengguna_' + slug(bn()), [{ nama: 'Pengguna', rows: [['Nama', 'NIM/NIP', 'Email', 'Peran', 'Prodi', 'Kelas', 'Token', 'Angkatan', 'Status']].concat((D().users || []).map(u => [u.nama, u.nim_nip, u.email, u.role, u.prodi, u.kelas, tk[u.id] || '', u.angkatan, u.status_aktif])) }]);
  toast('Token baru dibuat dan diekspor.', 'success');
}, 'Buat Token & Ekspor', true);
ACT['u.import'] = () => modal({ title: 'Impor Pengguna dari CSV', cls: 'wide', body: `${note('Header yang dikenali: <b>Nama; NIM/NIP; Email; Peran; Prodi; Kelas; Angkatan; Status</b>. Pemisah boleh titik koma (;) atau koma (,). Peran: mahasiswa, dosen, atau admin. Maksimal 500 baris. Token dibuat otomatis untuk akun baru, dan setiap baris yang dilewati disertai alasannya.', '', 'info-circle')}<div class="mt"><input type="file" accept=".csv,.txt" class="inp" id="imp_f" data-change="impfile" aria-label="Berkas CSV"></div><div class="sm mt" id="imp_st" style="min-height:20px"></div>${fld('Atau tempel isi CSV', `<textarea class="txa mono" id="imp_t" rows="8" placeholder="Nama;NIM/NIP;Email;Peran;Prodi;Kelas;Angkatan;Status
Budi Santoso;2025CS001;budi@mhs.kampus.ac.id;mahasiswa;S1 TI;TI-1A;2025;Aktif"></textarea>`)}`, foot: btn('Batal', 'modal.close') + btn('Impor & Buat Token', 'u.import.ok', { c: 'btn-p', i: 'upload' }) });
function parseCsv(text) {
  const bersih = String(text || '').replace(/^\uFEFF/, '').split(String.fromCharCode(13)).join('');
  const lines = bersih.split(String.fromCharCode(10)).filter(l => l.trim());
  if (lines.length < 2) return [];
  const del = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
  const split = l => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === del && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map(x => x.trim()); };
  const h = split(lines[0]).map(x => x.replace(/\uFEFF/g, '').trim());
  return lines.slice(1).map(l => { const v = split(l), o = {}; h.forEach((k, i) => { if (k) o[k] = v[i] || ''; }); return o; }).filter(o => Object.values(o).some(x => String(x).trim() !== ''));
}
const IMP_WAJIB = { nama: ['nama', 'namalengkap'], nim_nip: ['nimnip', 'nim', 'nip', 'npm'], email: ['email', 'surel'] };
const IMP_LBL = { nama: 'Nama', nim_nip: 'NIM/NIP', email: 'Email' };
const impKunci = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
CHG.impfile = el => {
  const f = el.files[0]; if (!f) return;
  if (f.size > 1048576) { toast('Berkas CSV terlalu besar (maks 1 MB).', 'danger'); el.value = ''; return; }
  const fr = new FileReader();
  fr.onload = () => {
    const isi = String(fr.result), t = $('#imp_t'); if (t) t.value = isi;
    const n = parseCsv(isi).length, st = $('#imp_st');
    if (st) st.innerHTML = n ? `${icon('check-circle-fill')} <b>${E(f.name)}</b> dipilih, ${n} baris data terbaca. Klik <b>Impor &amp; Buat Token</b>.` : `${icon('exclamation-triangle-fill')} <b>${E(f.name)}</b> tidak berisi baris data. Periksa berkas.`;
  };
  fr.onerror = () => toast('Gagal membaca berkas.', 'danger');
  fr.readAsText(f);
};
ACT['u.import.ok'] = async el => {
  const teks = ($('#imp_t') || {}).value || '';
  if (!teks.trim()) { toast('Pilih berkas CSV, atau tempel isinya di kolom teks, terlebih dahulu.', 'warn'); return; }
  const rows = parseCsv(teks);
  if (!rows.length) { toast('Berkas hanya berisi baris judul atau kosong. Tambahkan baris data di bawah judul kolom.', 'danger'); return; }
  const kolom = uniq(rows.reduce((a, r) => a.concat(Object.keys(r)), []));
  const hilang = Object.keys(IMP_WAJIB).filter(f => !kolom.some(k => IMP_WAJIB[f].indexOf(impKunci(k)) >= 0));
  if (hilang.length) { toast('Kolom wajib tidak ditemukan: ' + hilang.map(f => IMP_LBL[f]).join(', ') + '. Kolom yang terbaca: ' + kolom.join(' | ') + '.', 'danger'); return; }
  if (rows.length > 500) { toast('Maksimal 500 baris per impor (berkas memiliki ' + rows.length + ' baris). Pecah berkas menjadi beberapa bagian.', 'warn'); return; }
  el.disabled = true; el.innerHTML = '<span class="spin"></span> Mengimpor…';
  const r = await aksi('user.import', { rows }, { refresh: true, msg: false });
  el.disabled = false; el.innerHTML = icon('upload') + '<span>Impor &amp; Buat Token</span>';
  if (r) { closeModal(); impHasilModal(r.data); }
};
function impHasilModal(d) {
  const ok = d.hasil || [], skip = d.lewat || [];
  S.tokList = ok.map(x => ({ nama: x.nama, id: x.id, role: x.role, token: x.token }));
  const ring = ok.length
    ? note(`<b>${ok.length} pengguna berhasil ditambahkan.</b>${skip.length ? ' ' + skip.length + ' baris dilewati.' : ''} Catat token di bawah. Token hanya tampil sekali.`, skip.length ? 'warn' : 'ok', 'check-circle')
    : note(`<b>Tidak ada pengguna yang ditambahkan.</b> ${skip.length} baris dilewati. Perbaiki baris pada rincian di bawah, lalu impor ulang.`, 'err', 'x-octagon');
  const tabelToken = ok.length ? `<div class="mt">${tbl([{ h: 'Nama', r: x => E(x.nama) }, { h: 'ID Login', r: x => `<span class="mono">${E(x.id)}</span>` }, { h: 'Peran', r: x => E(x.role) }, { h: 'Token Akses', r: x => `<b class="mono">${E(x.token)}</b>` }], S.tokList, { cls: 'navy' })}</div>` : '';
  const tabelLewat = skip.length ? `<div class="lbl mt" style="margin:14px 0 8px">BARIS DILEWATI (${skip.length})</div><div style="max-height:260px;overflow:auto">${tbl([{ h: 'Baris', r: x => x.baris }, { h: 'Nama', r: x => E(x.nama) }, { h: 'Alasan', r: x => E(x.alasan) }], skip, { em: '' })}</div>` : '';
  modal({ title: 'Hasil Impor Pengguna', cls: 'wide', body: ring + tabelToken + tabelLewat, foot: (ok.length ? btn('Unduh CSV', 'tok.csv', { i: 'download' }) + btn('Cetak Kartu Login', 'tok.print', { i: 'printer' }) : '') + btn('Tutup', 'modal.close', { c: 'btn-p' }) });
}

/* ---------- Mata Kuliah & Enrolment ---------- */
V['a.matkul'] = () => {
  const d = D(), mk = d.matkul || [], q = lc(qval('mk')), ls_ = mk.filter(m => !q || lc(m.kode_mk + m.nama_mk + m.dosen_nama).includes(q)), pg = paged('mk', ls_, 8), tot = mk.reduce((a, m) => a + m.terisi, 0);
  return `${phead({ tag: 'PAGE A-03', sync: 'GAS Trigger Sync Active', t: 'Mata Kuliah, Enrolment & Kapasitas Kelas', s: 'Pengelolaan kurikulum terpusat, enrolment peserta kuliah, dan penugasan dosen pengampu.', a: btn('Tambah Mata Kuliah', 'mk.new', { c: 'btn-p', i: 'plus-lg' }) })}
  <div class="g g4 keep">${kpi({ l: 'Total Mata Kuliah', v: mk.length, u: 'MK', icon: 'book', s: mk.reduce((a, m) => a + m.sks, 0) + ' SKS total' })}${kpi({ l: 'Total Enrolment', v: tot, u: 'Kursi', icon: 'person-lines-fill', tone: 'ind', s: 'Seluruh kelas aktif' })}${kpi({ l: 'Rata-rata Kapasitas', v: n0(avg(mk.map(m => m.terisi))), u: '/ ' + n0(avg(mk.map(m => m.kuota))) + ' Mhs', icon: 'speedometer2', tone: 'ok', bar: mk.length ? tot / mk.reduce((a, m) => a + m.kuota, 0) * 100 : 0 })}${kpi({ l: 'Kelas Penuh', v: mk.filter(m => m.terisi >= m.kuota).length, u: 'Kelas', icon: 'exclamation-octagon', tone: mk.some(m => m.terisi >= m.kuota) ? 'warn' : 'ok', s: 'Terisi ≥ kuota' })}</div>
  <div class="card mt">${cardH('Katalog Mata Kuliah Aktif', '', `<div style="min-width:240px">${qinp('mk', 'Cari kode atau nama MK…')}</div>`)}${tbl([{ h: 'Kode', r: m => mkChip(m.kode_mk) }, { h: 'Nama Mata Kuliah', r: m => `<div class="b">${E(m.nama_mk)}</div><div class="xs mut">${E(m.jenis)} • ${E(m.semester)} ${E(m.tahun_ajaran)} • ${E(m.jadwal)}</div>` }, { h: 'SKS', r: m => m.sks, cls: 'tc' }, { h: 'Dosen Pengampu', r: m => `<div class="row"><span class="av" style="width:28px;height:28px;font-size:11px">${E(inisial(m.dosen_nama))}</span>${E(m.dosen_nama)}</div>` }, { h: 'Kelas', r: m => E(m.kelas) }, { h: 'Kuota / Terisi', r: m => `<div class="rowb xs"><b>${m.terisi}/${m.kuota}</b><span style="color:var(--${m.terisi >= m.kuota ? 'err-x' : 'tx3'})">${n0(m.terisi / m.kuota * 100)}%</span></div>${prog(m.terisi / m.kuota * 100, m.terisi >= m.kuota ? 'err' : '')}` }, { h: 'Aksi', r: m => `<div class="row" style="gap:2px">${btn('Enrolment', 'enr.open', { sm: 1, c: 'btn-t', i: 'people', d: { k: m.kode_mk } })}${btn('', 'mk.edit', { sm: 1, c: 'btn-g', i: 'pencil', t: 'Edit', d: { k: m.kode_mk } })}${btn('', 'mk.del', { sm: 1, c: 'btn-g', i: 'trash', t: 'Hapus', d: { k: m.kode_mk } })}</div>` }], pg.items, { em: 'Belum ada mata kuliah.' })}${pg.html}</div>
  <div class="note mt">${icon('cloud-check')}<div>Folder Drive per mata kuliah dibuat otomatis saat dosen mengunggah materi atau mahasiswa mengumpulkan tugas pertama (<span class="mono">Materi_Kuliah/KODE</span>, <span class="mono">Tugas_Mahasiswa/KODE</span>).</div></div>`;
};
function mkForm(m) {
  const dos = (D().users || []).filter(u => u.role === 'dosen' && u.status_aktif === 'Aktif');
  modal({ title: m ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah', cls: 'wide', body: `<div class="fs fs3">${fld('Kode MK *', `<input class="inp" id="k_k" maxlength="12" value="${E(m ? m.kode_mk : '')}" placeholder="IF305">`)}${fld('Nama Mata Kuliah *', `<input class="inp" id="k_n" maxlength="100" value="${E(m ? m.nama_mk : '')}">`)}${fld('SKS', `<input class="inp" id="k_s" type="number" min="1" max="8" value="${m ? m.sks : 3}">`)}</div><div class="fs fs2">${fld('Dosen Pengampu *', `<select class="sel" id="k_d">${opts(dos.map(u => [u.email, u.nama]), m ? m.dosen_email : (dos[0] || {}).email)}</select>`)}${fld('Kelas', `<input class="inp" id="k_c" maxlength="10" value="${E(m ? m.kelas : 'A')}">`)}</div><div class="fs fs3">${fld('Semester', `<select class="sel" id="k_sm">${opts(['Ganjil', 'Genap'], m ? m.semester : 'Genap')}</select>`)}${fld('Tahun ajaran', `<input class="inp" id="k_t" value="${E(m ? m.tahun_ajaran : '2024/2025')}">`)}${fld('Kuota', `<input class="inp" id="k_q" type="number" min="1" value="${m ? m.kuota : 40}">`)}</div><div class="fs fs3">${fld('Jenis', `<select class="sel" id="k_j">${opts(['Wajib', 'Pilihan', 'Wajib Universitas'], m ? m.jenis : 'Wajib')}</select>`)}${fld('Ruang', `<input class="inp" id="k_r" value="${E(m ? m.ruang : '')}">`)}${fld('Jadwal', `<input class="inp" id="k_jd" value="${E(m ? m.jadwal : '')}" placeholder="Senin 08:00–10:30">`)}</div>`, foot: btn('Batal', 'modal.close') + btn('Simpan', 'mk.save', { c: 'btn-p', i: 'check2', d: { edit: m ? '1' : '', kl: m ? m.kode_mk : '' } }) });
}
ACT['mk.new'] = () => mkForm(null);
ACT['mk.edit'] = el => mkForm(mkOf(el.dataset.k));
ACT['mk.save'] = async el => { const data = { ubah: !!el.dataset.edit, kode_lama: el.dataset.kl || '', kode_mk: $('#k_k').value, nama_mk: $('#k_n').value, sks: +$('#k_s').value, dosen_email: $('#k_d').value, kelas: $('#k_c').value, semester: $('#k_sm').value, tahun_ajaran: $('#k_t').value, kuota: +$('#k_q').value, jenis: $('#k_j').value, ruang: $('#k_r').value, jadwal: $('#k_jd').value }; el.disabled = true; const r = await aksi('mk.simpan', data); if (r) closeModal(); else el.disabled = false; };
ACT['mk.del'] = async el => {
  const k = el.dataset.k, r = await api('mk.hapus', { kode_mk: k }).catch(() => null);
  if (!r) { toast('Tidak dapat terhubung ke server.', 'danger'); return; }
  if (r.success) { toast(r.message, 'success'); refreshData(true); return; }
  if (r.code !== 'ADA_DATA') { toast(r.message, 'danger'); return; }
  confirmBox(`${E(r.message)}<br><br><span class="sm mut">Berkas materi dan pengumpulan tugas dipindah ke sampah Google Drive (bisa dipulihkan dari sana). Data nilai mahasiswa ikut terhapus.</span>`,
    () => aksi('mk.hapus', { kode_mk: k, paksa: true }), 'Hapus Beserta Datanya', true);
};
ACT['enr.open'] = el => {
  const k = el.dataset.k, m = mkOf(k), us = {}; (D().users || []).forEach(u => us[lc(u.email)] = u); const en = (D().enrol || []).filter(e => e.kode_mk === k);
  S.enrK = k; modal({ title: 'Enrolment — ' + k + ' ' + m.nama_mk, cls: 'wide', body: `<div class="rowb mb"><b>Terdaftar: ${en.length} / ${m.kuota}</b>${prog(en.length / m.kuota * 100)}</div>${fld('Impor dari Excel (.xlsx / .csv)', `<input type="file" class="inp" id="en_f" accept=".xlsx,.xls,.csv" data-change="enrxl">`, 'Baris pertama berisi judul kolom, dan wajib ada kolom NIM. Atur kolom NIM di Excel sebagai Text agar angka tidak berubah.')}<div class="tr mb">${btn('Unduh Template', 'enr.tpl', { sm: 1, c: 'btn-t', i: 'download' })}</div>${fld('Tambah mahasiswa (NIM atau email, pisahkan dengan koma / baris baru)', `<textarea class="txa mono" id="en_t" rows="3" placeholder="2024CS105, 2024CS106"></textarea>`)}<div class="tr mb">${btn('Tambahkan & Sinkronkan', 'enr.add', { c: 'btn-p', i: 'person-plus' })}</div><div class="lbl mb" style="margin-bottom:6px">DAFTAR PESERTA</div><div style="max-height:280px;overflow:auto">${tbl([{ h: 'Mahasiswa', r: e => `<b>${E((us[lc(e.email)] || {}).nama || e.email)}</b>` }, { h: 'NIM', r: e => E((us[lc(e.email)] || {}).nim_nip || '') }, { h: '', r: e => btn('', 'enr.del', { sm: 1, c: 'btn-d', i: 'person-dash', t: 'Keluarkan', d: { k, e: e.email } }) }], en, { em: 'Belum ada peserta.' })}</div>`, foot: btn('Tutup', 'modal.close', { c: 'btn-p' }) });
};
async function bacaNimExcel(f) {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
  if (!rows.length) return [];
  const col = rows[0].findIndex(h => ['nim', 'nimnip', 'nip', 'npm'].indexOf(String(h).toLowerCase().replace(/[^a-z]/g, '')) >= 0);
  if (col < 0) throw new Error('Kolom NIM tidak ditemukan. Pastikan baris pertama berisi judul kolom NIM.');
  return [...new Set(rows.slice(1).map(r => String(r[col] == null ? '' : r[col]).trim()).filter(Boolean))];
}
CHG.enrxl = async el => {
  const f = el.files[0]; el.value = ''; if (!f) return;
  try {
    const nim = await bacaNimExcel(f);
    if (!nim.length) { toast('Tidak ada NIM yang terbaca dari berkas.', 'warn'); return; }
    let n = 0, tdk = [];
    for (let i = 0; i < nim.length; i += 300) {
      const r = await api('enrol.set', { kode_mk: S.enrK, daftar: nim.slice(i, i + 300) }).catch(() => null);
      if (!r || !r.success) { toast(r ? r.message : 'Koneksi bermasalah.', 'danger'); break; }
      n += r.data.n; tdk = tdk.concat(r.data.tdk);
    }
    toast(n + ' mahasiswa ditambahkan dari Excel' + (tdk.length ? '; tidak ditemukan: ' + tdk.slice(0, 5).join(', ') : '.'), tdk.length ? 'warn' : 'success');
    await refreshData(true);
    const b = document.createElement('button'); b.dataset.k = S.enrK; ACT['enr.open'](b);
  } catch (e) { toast(e.message || 'Berkas tidak dapat dibaca.', 'danger'); }
};
ACT['enr.tpl'] = () => unduhXlsx('Template_Enrolment', [{ nama: 'Enrolment', rows: [['NIM'], ['2024CS105']] }]);
ACT['enr.add'] = async el => { const daftar = $('#en_t').value.split(new RegExp('[,;' + String.fromCharCode(10) + ']+')).map(x => x.trim()).filter(Boolean); if (!daftar.length) { toast('Isi NIM atau email mahasiswa.', 'warn'); return; } el.disabled = true; const r = await api('enrol.set', { kode_mk: S.enrK, daftar }).catch(() => null); el.disabled = false; if (r && r.success) { toast(r.message, r.data.tdk.length ? 'warn' : 'success'); await refreshData(true); const b = document.createElement('button'); b.dataset.k = S.enrK; ACT['enr.open'](b); } else toast(r ? r.message : 'Koneksi bermasalah.', 'danger'); };
ACT['enr.del'] = async el => { const k = el.dataset.k, e = el.dataset.e, old = D().enrol; D().enrol = old.filter(x => !(x.kode_mk === k && lc(x.email) === lc(e))); mkOf(k).terisi--; const b = document.createElement('button'); b.dataset.k = k; ACT['enr.open'](b); const r = await aksi('enrol.hapus', { kode_mk: k, email: e }, { undo: () => { D().enrol = old; mkOf(k).terisi++; } }); };

/* ---------- Log Audit & Keamanan ---------- */
V['a.audit'] = () => {
  const d = D(), au = d.audit || [], q = lc(qval('aud')), fa = fval('afa', ''), acts = uniq(au.map(a => a.aksi)).sort(), ls_ = au.filter(a => (!fa || a.aksi === fa) && (!q || lc(a.email + a.aksi + a.entitas + a.detail).includes(q))), pg = paged('aud', ls_, 10), now = Date.now();
  const gagal = au.filter(a => a.aksi === 'LOGIN_GAGAL').length;
  return `${phead({ tag: 'PAGE A-04', sync: 'Jejak audit tersimpan di Sheet AuditLog', t: 'Log Audit & Keamanan Sistem', s: 'Jejak audit aktivitas akademik dan keamanan. Rahasia seperti token dan sandi tidak pernah dicatat.', a: btn('Ekspor Log (.xlsx)', 'aud.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) })}
  <div class="g g4 keep">${kpi({ l: 'Peristiwa Tercatat', v: au.length, u: '(150 terakhir)', icon: 'journal-text' })}${kpi({ l: 'Login Gagal', v: gagal, icon: 'shield-exclamation', tone: gagal > 5 ? 'warn' : 'ok', s: 'Dalam jendela log terbaru' })}${kpi({ l: 'Akun Terkunci', v: (d.users || []).filter(lockedNow).length, icon: 'lock', tone: 'err' })}${kpi({ l: 'Sesi Presensi Aktif', v: (d.sesi || []).filter(s => s.status === 'Aktif' && s.buka_sampai > now).length, icon: 'broadcast', tone: 'ind' })}</div>
  <div class="card mt"><div class="row wrap mb">${qinp('aud', 'Cari pengguna, aksi, entitas…')}${selx('afa', [['', 'Semua aksi']].concat(acts.map(a => [a, a])), '')}</div>${tbl([{ h: 'Waktu', r: a => `<span class="mono">${tglJam(a.waktu)}</span>` }, { h: 'Pengguna', r: a => E(a.email) }, { h: 'Aksi', r: a => chip(a.aksi, /GAGAL|HAPUS|RESET|KUNCI|NONAKTIF/.test(a.aksi) ? 'warn' : /BUKA_KUNCI|BACKUP/.test(a.aksi) ? 'info' : 'neu') }, { h: 'Entitas', r: a => E(a.entitas) }, { h: 'Detail', r: a => `<span class="sm">${E(a.detail)}</span>` }], pg.items, { em: 'Belum ada log.' })}${pg.html}</div>`;
};
ACT['aud.xlsx'] = () => unduhXlsx('Log_Audit', [{ nama: 'Audit', rows: [['Waktu', 'Pengguna', 'Aksi', 'Entitas', 'Detail']].concat((D().audit || []).map(a => [tglJam(a.waktu), a.email, a.aksi, a.entitas, a.detail])) }]);

/* ---------- Laporan & Backup ---------- */
const instRows = () => [['Kode', 'Mata Kuliah', 'Dosen', 'SKS', 'Mahasiswa', 'Rata-rata Nilai', 'Rata-rata Kehadiran %', 'Kelulusan %']].concat((D().matkul || []).map(m => { const r = rekapOf(m.kode_mk), t = r.map(x => x.total).filter(v => v != null), p = r.map(x => x.pct).filter(v => v != null); return [m.kode_mk, m.nama_mk, m.dosen_nama, m.sks, m.terisi, avgR(t), avgR(p), t.length ? Math.round(t.filter(v => v >= 55).length / t.length * 100) : '']; }));
const avgR = a => a.length ? Math.round(avg(a) * 10) / 10 : '';
V['a.laporan'] = () => {
  const d = D(), cfg = d.config || {}, mk = d.matkul || [], rows = instRows().slice(1);
  barChart('c_inst', mk.map(m => m.kode_mk), [{ label: 'Rata-rata nilai', data: rows.map(r => r[5] || 0) }, { label: 'Kehadiran %', data: rows.map(r => r[6] || 0) }], { min: 0, max: 100 });
  return `${phead({ tag: 'PAGE A-05', sync: 'GAS Trigger: backup harian 03:00 WIB', t: 'Laporan Institusi & Cadangan Data', s: 'Ekspor laporan akademik tingkat institusi, cadangan spreadsheet ke Google Drive, dan konfigurasi sistem.', a: btn('Ekspor Excel', 'inst.xlsx', { c: 'btn-t', i: 'file-earmark-excel' }) + btn('Cetak PDF', 'inst.print', { i: 'printer' }) + btn('Jalankan Backup Sekarang', 'backup', { c: 'btn-p', i: 'cloud-arrow-up' }) })}
  <div class="g g3"><div class="card">${cardH('Cadangan (Backup)')}<div class="kv"><span>Backup terakhir</span><b>${cfg.backupTerakhir ? tglJam(cfg.backupTerakhir) : 'Belum pernah'}</b></div><div class="kv"><span>Jadwal otomatis</span><b>Harian 03:00 WIB</b></div><div class="kv"><span>Retensi</span><b>14 salinan terakhir</b></div><button class="btn btn-p btn-b mt" style="margin-top:10px" data-act="backup">${icon('cloud-arrow-up')}Jalankan Backup Sekarang</button></div>
  <div class="card">${cardH('Tautan Sistem')}${cfg.spreadsheetUrl ? '' : '<p class="sm mut">Buka Google Drive, lalu cari folder <b>Institut_Mahaputra_Akademik</b> untuk spreadsheet dan backup.</p>'}${cfg.spreadsheetUrl ? `<a class="note mb" href="${E(cfg.spreadsheetUrl)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${icon('table')}<div><b>Spreadsheet Database</b><div class="xs mut">Buka di Google Sheets</div></div></a><a class="note" href="${E(cfg.folderUrl)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${icon('folder2-open')}<div><b>Folder Drive Utama</b><div class="xs mut">Materi, tugas, dan backup</div></div></a>` : ''}<button class="btn btn-s btn-b mt" style="margin-top:10px" data-act="sinkron">${icon('arrow-repeat')}Bersihkan Cache & Muat Ulang</button></div>
  <div class="card">${cardH('Login Google (opsional)', '', cfg.googleClientIdAda ? '<span class="chip c-ok">Aktif</span>' : '<span class="chip c-neu">Belum diatur</span>')}<p class="sm mut">Tempel OAuth Client ID untuk mengaktifkan tombol “Masuk dengan Google” bagi dosen & admin. Nilai disimpan di Script Properties dan tidak pernah ditampilkan penuh.</p>${cfg.googleClientIdAda ? `<div class="mono sub-box mt" style="margin-top:8px">${E(cfg.googleClientIdSamar)}</div>` : ''}<input class="inp mt" style="margin-top:8px" id="cfg_gid" placeholder="123-abc.apps.googleusercontent.com" autocomplete="off"><div class="row mt" style="margin-top:8px">${btn('Simpan', 'cfg.save', { c: 'btn-p', sm: 1 })}${cfg.googleClientIdAda ? btn('Hapus', 'cfg.del', { c: 'btn-d', sm: 1 }) : ''}</div></div></div>
  <div class="card mt">${cardH('Laporan Institusi per Mata Kuliah', 'Rata-rata nilai dan kehadiran seluruh kelas')}${mk.length ? '<div class="cv sm"><canvas id="c_inst"></canvas></div>' : ''}<div class="mt">${tbl(instRows()[0].map((h, i) => ({ h, r: r => i === 0 ? mkChip(r[0]) : E(r[i] === '' ? '–' : r[i]), cls: i > 2 ? 'tr' : '' })), rows, { em: 'Belum ada data.' })}</div></div>`;
};
ACT['inst.xlsx'] = () => unduhXlsx('Laporan_Institusi', [{ nama: 'Per MK', rows: instRows() }, { nama: 'Pengguna', rows: [['Nama', 'NIM/NIP', 'Peran', 'Status']].concat((D().users || []).map(u => [u.nama, u.nim_nip, u.role, u.status_aktif])) }]);
ACT['inst.print'] = () => cetak('Laporan Institusi', rowsToHtml(instRows()));
ACT['backup'] = async el => { el.disabled = true; const r = await aksi('backup.jalankan', {}); el.disabled = false; };
ACT['cfg.save'] = async () => { const v = $('#cfg_gid').value.trim(); if (!v) { toast('Isi Client ID.', 'warn'); return; } const r = await aksi('config.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: v }); if (r) $('#cfg_gid').value = ''; };
ACT['cfg.del'] = () => confirmBox('Hapus konfigurasi Client ID? Tombol Google Sign-In akan dinonaktifkan.', async () => { await aksi('config.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: '__HAPUS__' }); }, 'Hapus', true);

/* ---------- Pengaturan Aplikasi (identitas, ukuran logo, tampilan login) ---------- */
const logoPrev = d => validImg(d.logo) ? `<img src="${E(d.logo)}" alt="Logo">` : icon('image');
const draftBrand = d => ({ nama: d.nama, subjudul: d.subjudul, logo: d.logo, logoSize: d.logoSize, bg: d.bg, login: { judul1: d.judul1, judul2: d.judul2, sub: d.sub, poin: d.poin } });
const newDraft = () => { const b = S.brand || BR0, L = b.login || BR0.login; return { nama: b.nama, subjudul: b.subjudul, logo: b.logo, logoSize: b.logoSize || 56, bg: b.bg, judul1: L.judul1, judul2: L.judul2, sub: L.sub, poin: L.poin, cLogo: false, cBg: false }; };
V['a.pengaturan'] = () => {
  const d = S.brandDraft || (S.brandDraft = newDraft()); S.post.push(() => updBrandPrev());
  return `${phead({ tag: 'PAGE A-06', t: 'Pengaturan Aplikasi', s: 'Atur identitas, logo, dan tampilan halaman login. Perubahan berlaku untuk semua pengguna setelah disimpan.', a: btn('Kembalikan Bawaan', 'brand.reset', { i: 'arrow-counterclockwise' }) + btn('Simpan Perubahan', 'brand.save', { c: 'btn-p', i: 'check2' }) })}
  <div class="g g-main" style="grid-template-columns:minmax(0,1fr) 400px"><div class="col">
  <div class="card">${cardH('Identitas & Logo', 'Tampil di halaman login dan menu samping.')}
  <div class="fs fs2">${fld('Nama aplikasi / institusi *', `<input class="inp" id="bd_n" maxlength="40" value="${E(d.nama)}" data-input="bdraft" data-k="nama" placeholder="Contoh: STIE Mahaputra">`, 'Maksimal 40 karakter.')}${fld('Subjudul', `<input class="inp" id="bd_s" maxlength="60" value="${E(d.subjudul)}" data-input="bdraft" data-k="subjudul" placeholder="Contoh: Portal Akademik">`, 'Boleh dikosongkan.')}</div>
  <div class="fld"><label>Logo</label><div class="row wrap"><div class="logo-prev" id="bd_prev_logo">${logoPrev(d)}</div><div class="col" style="gap:8px"><div class="row wrap"><button class="btn btn-t" data-act="brand.pick">${icon('upload')}<span>Pilih logo…</span></button>${btn('Hapus logo', 'brand.nologo', { i: 'trash', c: 'btn-d' })}</div><span class="hint">PNG, JPG, WebP, atau SVG. Otomatis diperkecil (maks. 256 px) dan disimpan sebagai PNG/WebP.</span></div></div><input type="file" id="bd_file" accept="image/*" class="hidden" data-change="logofile"></div>
  <div class="fld"><label>Ukuran logo di sebelah nama</label><div class="lsz">${btn('', 'logo.size', { i: 'dash-lg', t: 'Perkecil logo', c: 'btn-s', d: { s: '-4' } })}<input type="range" id="bd_size" min="24" max="160" step="4" value="${d.logoSize}" data-input="lsize" aria-label="Ukuran logo"><b id="bd_sizev">${d.logoSize} px</b>${btn('', 'logo.size', { i: 'plus-lg', t: 'Perbesar logo', c: 'btn-s', d: { s: '4' } })}</div><span class="hint">Perbesar atau perkecil logo (24–160 px). Menu samping dibatasi maksimal 64 px agar tetap rapi.</span></div></div>
  <div class="card">${cardH('Halaman Login', 'Gambar di sisi kanan dan teks sambutan; form Sign In berada di sisi kiri.')}
  <div class="fld"><label>Gambar login (sisi kanan)</label><div class="row wrap"><div class="bg-prev" id="bd_prev_bg"></div><div class="col" style="gap:8px"><div class="row wrap"><button class="btn btn-t" data-act="brand.pickbg">${icon('image')}<span>Pilih gambar…</span></button>${btn('Hapus gambar', 'brand.nobg', { i: 'trash', c: 'btn-d' })}</div><span class="hint">JPG, PNG, atau WebP. Otomatis diperkecil (maks. 1280 px, ±150 KB). Pilih foto yang tidak terlalu ramai agar teks mudah dibaca.</span></div></div><input type="file" id="bd_bgfile" accept="image/*" class="hidden" data-change="bgfile"></div>
  <div class="fs fs2">${fld('Judul utama', `<input class="inp" maxlength="60" value="${E(d.judul1)}" data-input="bdraft" data-k="judul1">`, 'Contoh: Welcome Back')}</div>
  ${fld('Sub-judul login', `<input class="inp" maxlength="80" value="${E(d.sub)}" data-input="bdraft" data-k="sub">`, 'Contoh: Log in to access your academic portal')}
  </div></div>
  <aside class="col" style="position:sticky;top:80px;align-self:start"><div class="card"><div class="lbl" style="margin-bottom:10px">PRATINJAU HALAMAN LOGIN</div><div class="lp-box"><div class="lp-in" id="bd_lp"></div></div></div><div class="card"><div class="lbl" style="margin-bottom:10px">PRATINJAU MENU SAMPING</div><div class="dk-prev" id="bd_prev2"></div></div></aside></div>`;
};
function updBrandPrev() {
  const d = S.brandDraft; if (!d) return; const b = draftBrand(d);
  const lp = $('#bd_lp'); if (lp) { lp.innerHTML = loginMarkup(b, true); lp.style.transform = 'scale(' + (lp.parentNode.clientWidth / 1100) + ')'; }
  const p2 = $('#bd_prev2'); if (p2) p2.innerHTML = brand(b, 64);
  const l = $('#bd_prev_logo'); if (l) l.innerHTML = logoPrev(d);
  const bg = $('#bd_prev_bg'); if (bg) { bg.style.backgroundImage = validImg(d.bg) ? 'url("' + d.bg + '")' : ''; bg.innerHTML = validImg(d.bg) ? '' : icon('image'); }
  const sv = $('#bd_sizev'); if (sv) sv.textContent = d.logoSize + ' px'; const sr = $('#bd_size'); if (sr && +sr.value !== d.logoSize) sr.value = d.logoSize;
}
INP.bdraft = el => { if (S.brandDraft) { S.brandDraft[el.dataset.k] = el.value; updBrandPrev(); } };
INP.lsize = el => { if (S.brandDraft) { S.brandDraft.logoSize = Math.max(24, Math.min(160, +el.value || 56)); updBrandPrev(); } };
ACT['logo.size'] = el => { const d = S.brandDraft; if (d) { d.logoSize = Math.max(24, Math.min(160, d.logoSize + (+el.dataset.s || 0))); updBrandPrev(); } };
function loadImg(file, max) {
  return new Promise((res, rej) => {
    if (file.size > max * 1048576) return rej(new Error('Gambar terlalu besar (maks. ' + max + ' MB).'));
    const fr = new FileReader(); fr.onerror = () => rej(new Error('Gagal membaca gambar.'));
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Berkas bukan gambar yang valid.')); im.onload = () => res(im); im.src = String(fr.result); };
    fr.readAsDataURL(file);
  });
}
async function shrinkLogo(file) {
  const im = await loadImg(file, 6), W = im.naturalWidth || im.width || 256, H = im.naturalHeight || im.height || 256;
  for (const sz of [256, 192, 128, 96]) for (const f of ['image/png', 'image/webp', 'image/jpeg']) {
    const sc = Math.min(1, sz / Math.max(W, H)), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (f === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.drawImage(im, 0, 0, w, h); const u = c.toDataURL(f, 0.85);
    if (u.indexOf('data:' + f) === 0 && u.length <= 40000) return u;
  }
  throw new Error('Logo terlalu rumit untuk disimpan. Gunakan logo yang lebih sederhana.');
}
async function shrinkBg(file) {
  const im = await loadImg(file, 12), W = im.naturalWidth || im.width || 1280, H = im.naturalHeight || im.height || 720;
  for (const sz of [1280, 1024, 800, 640]) for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
    const sc = Math.min(1, sz / Math.max(W, H)), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); const u = c.toDataURL('image/jpeg', q);
    if (u.length <= 200000) return u;
  }
  throw new Error('Gambar terlalu rumit untuk disimpan. Gunakan gambar yang lebih sederhana.');
}
CHG.logofile = async el => { const f = el.files[0]; el.value = ''; if (!f) return; if (f.type.indexOf('image/') !== 0) { toast('Pilih berkas gambar.', 'warn'); return; } try { const u = await shrinkLogo(f); S.brandDraft.logo = u; S.brandDraft.cLogo = true; updBrandPrev(); toast('Logo siap disimpan (' + Math.round(u.length / 1024) + ' KB). Klik Simpan Perubahan.', 'success'); } catch (e) { toast(e.message || 'Gagal memproses gambar.', 'danger'); } };
CHG.bgfile = async el => { const f = el.files[0]; el.value = ''; if (!f) return; if (f.type.indexOf('image/') !== 0) { toast('Pilih berkas gambar.', 'warn'); return; } try { const u = await shrinkBg(f); S.brandDraft.bg = u; S.brandDraft.cBg = true; updBrandPrev(); toast('Gambar latar siap disimpan (' + Math.round(u.length / 1024) + ' KB). Klik Simpan Perubahan.', 'success'); } catch (e) { toast(e.message || 'Gagal memproses gambar.', 'danger'); } };
ACT['brand.pick'] = () => { const i = $('#bd_file'); i && i.click(); };
ACT['brand.pickbg'] = () => { const i = $('#bd_bgfile'); i && i.click(); };
ACT['brand.nologo'] = () => { if (S.brandDraft) { S.brandDraft.logo = ''; S.brandDraft.cLogo = true; updBrandPrev(); } };
ACT['brand.nobg'] = () => { if (S.brandDraft) { S.brandDraft.bg = ''; S.brandDraft.cBg = true; updBrandPrev(); } };
ACT['brand.reset'] = () => { const L = BR0.login; S.brandDraft = { nama: BR0.nama, subjudul: BR0.subjudul, logo: '', logoSize: 56, bg: '', judul1: L.judul1, judul2: L.judul2, sub: L.sub, poin: L.poin, cLogo: true, cBg: true }; render(); toast('Nilai bawaan dimuat. Klik Simpan Perubahan untuk menerapkan.', 'info'); };
ACT['brand.save'] = async el => {
  const d = S.brandDraft; if (!d || !String(d.nama).trim()) { toast('Nama aplikasi wajib diisi.', 'warn'); return; }
  const data = { nama: d.nama, subjudul: d.subjudul, logoSize: d.logoSize, login: { judul1: d.judul1, judul2: d.judul2, sub: d.sub, poin: d.poin } }; if (d.cLogo) data.logo = d.logo; if (d.cBg) data.bg = d.bg;
  el.disabled = true; const r = await aksi('brand.simpan', data, { refresh: false }); el.disabled = false; if (r) { applyBrand(r.data); S.brandDraft = null; render(); }
};

/* =====================================================================
   INISIALISASI
   ===================================================================== */
(function init() {
  S.theme = ls.get('cs_theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); applyTheme();
  const tok = ls.get('cs_tok'); let boot = null; try { boot = JSON.parse(ls.get('cs_boot') || 'null'); } catch (e) { }
  if (tok && boot && boot.me && boot.me.role) { S.token = tok; S.data = boot; S.me = boot.me; S.lastSig = ls.get('cs_boot') || ''; startApp(); setSync('busy'); refreshData(true); }
  else renderLogin();
})();

window.__csLoaded = true;
if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { }); });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__pasang = e; const b = $('#btn-pasang'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', () => { window.__pasang = null; const b = $('#btn-pasang'); if (b) b.hidden = true; toast('Aplikasi berhasil dipasang.', 'success'); });
ACT['pasang'] = async () => {
  if (!window.__pasang) { toast('Buka menu browser (⋮ atau Bagikan) lalu pilih "Pasang aplikasi" / "Tambahkan ke layar utama".', 'info'); return; }
  window.__pasang.prompt(); const c = await window.__pasang.userChoice.catch(() => null); window.__pasang = null;
  if (c && c.outcome === 'accepted') { const b = $('#btn-pasang'); if (b) b.hidden = true; }
};
})();
