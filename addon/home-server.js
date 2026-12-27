/* =====================================================================
   Home server (December 2026)
   - Online bookings go straight to the home server and arrive here complete: every service and
     extra, all details of the client, the price they saw and their signature
   - "New online bookings" on the dashboard, with one tap to confirm
   - This device can connect straight to the home server; GitHub is then only its backup
   - A sync that has nothing new to fetch no longer downloads everything again
   ===================================================================== */
const HS_BOOK = 'https://dvpropertyinspections-blip.github.io/inspectpro/booking.html';
const hsServer = () => String(DB.sync?.server || '').replace(/\/+$/, '');
const hsWeb = i => !!i.booking || /^bk/.test(i.id);

/* ---------- the booking on the inspection page ---------- */
function hsBookingCard(i) {
  const b = i.booking, s = i.agreementSigned; if (!b && !(s && s.sig)) return '';
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', tel = p => `<a href="tel:${esc(String(p).replace(/[^\d+]/g, ''))}">${esc(p)}</a>`, mail = m => `<a href="#" onclick="openExternal('mailto:${encodeURIComponent(m).replace(/%40/g, '@').replace(/'/g, '%27')}');return false">${esc(m)}</a>`;
  const signed = s ? `<div class="hs-sign"><p><b>${esc(s.agreement || 'Agreement')}</b><br>Signed by ${esc(s.name)}, ${fmtDT(s.at)}</p>${s.sig ? `<img src="${esc(s.sig)}" alt="Signature of ${esc(s.name)}">` : ''}<button class="btn sm" onclick="signModal('${i.id}')">Read the signed agreement</button></div>` : '';
  if (!b) return card('Signed agreement', signed, '', 'hs-card');
  const svc = (b.services || []).map(x => `<li><b>${esc(x.name)}</b>${(x.addons || []).map(a => `<br>+ ${esc(a)}`).join('')}</li>`).join('');
  return card('Online booking', `<div class="hs-cols"><div>
      <h5>Services the client chose</h5><ul class="hs-svc">${svc}</ul>
      <table class="fees">${(b.lines || []).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${money(v)}</td></tr>`).join('')}${b.disc ? `<tr><td>Discount (${esc(b.code)})</td><td class="r">−${money(b.disc)}</td></tr>` : ''}<tr><td>${esc(b.taxName)} ${esc(b.taxRate)}%</td><td class="r">${money(b.tax)}</td></tr><tr class="tot"><td>Price shown to the client</td><td class="r">${money(b.total)}</td></tr></table></div>
    <div><h5>Client</h5><dl class="dl">${row('Name', esc([b.first, b.last].filter(Boolean).join(' ')))}${row('Phone', b.phone && tel(b.phone))}${row('E-mail', b.email && mail(b.email))}${row('Home address', esc(b.clientAddress))}${row('Text messages', b.smsOk ? 'Yes' : 'No')}${row('Asked for', b.date && `${fmtDate(b.date + 'T12:00')}, ${t12(b.time)}`)}${row('Agent', esc(b.agentName))}${row("Agent's contact", b.agentContact && (/@/.test(b.agentContact) ? mail(b.agentContact) : tel(b.agentContact)))}${row('Heard from', esc(b.referral))}${row('Notes', esc(b.notes).replace(/\n/g, '<br>'))}${row('Booked', fmtDT(b.at))}</dl></div>
    <div>${(b.choices || []).length ? `<h5>Questions in the agreement</h5><dl class="dl hs-q">${b.choices.map(c => `<dt>${esc(c.q)}</dt><dd class="${c.yes ? 'yes' : ''}">${c.yes ? 'Yes' : 'No'}</dd>`).join('')}${b.initials ? `<dt>Initials</dt><dd>${esc(b.initials)}</dd>` : ''}</dl>` : ''}
    ${signed ? `<h5>Signature</h5>${signed}` : ''}</div></div>`, i.confirmed || i.cancelled ? '' : `<button class="btn cta sm" onclick="hsConfirm('${i.id}')">Confirm this booking</button>`, 'hs-card');
}
function hsConfirm(id) { const i = insp(id); if (!i || i.confirmed) return; i.confirmed = true; i.updated = new Date().toISOString(); logEv(i, 'Confirmed'); save(); toast('Booking confirmed'); render(); }

/* ---------- contracts that came from Spectora use other field names: they are filled in too ---------- */
const HS_ALIAS = { current_date: 'today', inspection_date: 'date', inspection_time: 'time', client_full_name: 'client_name', client_first_name: 'client_first', property_address: 'address', inspector_name: 'inspector', company_name: 'company', price: 'total', total_price: 'total', fee: 'total' };
const _mergeFieldsHs = mergeFields;
mergeFields = function (i, text, html) {
  return _mergeFieldsHs(i, String(text || '').replace(/(\$?)\{\{(\w+)\}\}/g, (m, s, k) => {
    const l = k.toLowerCase(); if (/^service_\d+$/.test(l)) { /* the price of the services this contract is for */
      const a = DB.agreements.find(x => agreementHTML(x).includes(`{{${k}}}`)), own = a?.services || [], p = pricing(i), part = own.some(x => (i.services || []).some(y => y.serviceId === x)) ? pricing({ ...i, extraFees: [], services: i.services.filter(x => own.includes(x.serviceId)) }).sub : p.sub;
      return money(p.sub ? part * (p.sub - p.disc) / p.sub : 0);
    }
    return HS_ALIAS[l] || l !== k ? `${s}{{${HS_ALIAS[l] || l}}}` : m;
  }), html);
};

/* ---------- new bookings on the dashboard ---------- */
function hsNewCard() {
  const L = liveInspections().filter(i => hsWeb(i) && !i.confirmed && !i.cancelled && !i.published && dayOf(i.datetime) >= todayStr()).sort(byDate); if (!L.length) return '';
  return card(`New online bookings (${L.length})`, L.map(i => { const c = contact(i.clients?.[0]), s = (i.services || []).map(x => service(x.serviceId)?.name).filter(Boolean).join(', ') || (i.booking?.services || []).map(x => x.name).join(', ');
    return `<div class="lead-row"><div><b>${fmtDT(i.datetime)}</b><div>${esc(fullAddr(i))}</div><div class="muted sm">${esc([cname(c), s, money(pricing(i).total)].filter(Boolean).join(' · '))}</div></div><div class="row gap wrap"><button class="btn sm primary" onclick="hsConfirm('${i.id}')">Confirm</button>${c?.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}">Call</a>` : ''}<button class="btn sm" onclick="go('inspection/${i.id}')">Open</button></div></div>`; }).join(''), '', 'leads-card');
}

/* ---------- talking straight to the home server ---------- */
const _ghHs = gh;
gh = async function (method, p, body) {
  if (!hsServer()) return _ghHs(method, p, body);
  const r = await httpReq(`${hsServer()}/_sync/${p}`, { method, headers: { Authorization: 'Bearer ' + DB.sync.token.trim(), 'X-Home-App': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 404) return null; if (r.status === 409 || r.status === 422) { const e = new Error('conflict'); e.conflict = true; throw e; }
  if (r.status === 401) throw new Error('This device is no longer connected to the home server. Connect it again: InspectPro on the server, Settings, Sync devices.');
  if (r.status >= 300 || !r.json) throw new Error((r.json && r.json.message) || 'The home server did not answer (' + r.status + ')'); return r.json;
};
/* nothing changed here and nothing changed there: a small question instead of the whole download */
let hsSha = '', hsEdits = 0, hsClean = -1;
const _saveHs = save; save = function () { if (!syncQuiet) hsEdits++; return _saveHs(); };
const _ghFileHs = ghFile; ghFile = async function (p) { const r = await _ghFileHs(p); if (p === 'inspectpro-data.json') hsSha = r?.sha || ''; return r; };
const _ghPutHs = ghPut; ghPut = async function (p, ...a) { const r = await _ghPutHs(p, ...a); if (p === 'inspectpro-data.json') hsSha = r?.content?.sha || ''; return r; };
const _syncNowHs = syncNow;
syncNow = async function (quiet, retry) {
  if (quiet && !retry && syncOn() && !syncBusy && !syncTimer && navigator.onLine && hsSha && hsClean === hsEdits) {
    syncBusy = true; updateSyncPill();
    try { const t = await gh('GET', `git/trees/${DB.sync.branch || 'main'}?recursive=1`), same = t?.tree?.find(x => x.path === 'inspectpro-data.json')?.sha === hsSha;
      if (same) { if (DB.syncState) DB.syncState.at = new Date().toISOString(); setSyncStatus('Synced ' + fmtTime(new Date().toISOString())); return; } }
    catch (e) { /* the normal sync below tells what is wrong */ } finally { syncBusy = false; updateSyncPill(); if (syncAgain) { syncAgain = false; setTimeout(() => syncNow(true), 1500); } }
    if (hsClean !== hsEdits && syncTimer) return; /* typed something meanwhile: its own sync follows */
  }
  const edits = hsEdits, had = new Set(DB.inspections.map(i => i.id)), at = DB.syncState?.at; await _syncNowHs(quiet, retry);
  if (!UI.syncErr && DB.syncState?.at && DB.syncState.at !== at) hsClean = edits;
  if (had.size) DB.inspections.filter(i => !had.has(i.id) && !i.deleted && hsWeb(i) && Date.now() - Date.parse(i.created || 0) < 3 * 864e5).forEach((i, n) => setTimeout(() => bnAlert('New booking: ' + cname(contact(i.clients?.[0])), `${i.address}, ${fmtDT(i.datetime)}`, '#/inspection/' + i.id), 600 + n * 3500));
};
/* the code from "Connect a device" on the server */
const _applyPairHs = applyPair;
applyPair = async function (text) {
  const m = String(text || '').trim().match(/IPSYNC2:([A-Za-z0-9_-]+)/); if (!m) { await _applyPairHs(text); if (DB.sync?.server) { delete DB.sync.server; save(); } return; }
  const c = JSON.parse(pairDec(m[1])); if (!c.t || !/^https:\/\/[a-z0-9.-]+\.ts\.net(:\d+)?\/inspect$/.test(c.s || '')) throw new Error('That code is not complete');
  const old = { ...(DB.sync || {}) }; DB.sync = { repo: 'home-server', token: c.t, branch: 'main', auto: true, server: c.s }; UI.syncErr = ''; hsSha = '';
  try { await gh('GET', ''); } catch (e) { DB.sync = old; throw new Error('The home server could not be reached: ' + (e.message || e)); }
  save(); toast('Connected to the home server', 'info'); await syncNow(false); render();
};
const _syncDisconnectHs = syncDisconnect;
syncDisconnect = function () { if (!hsServer()) return _syncDisconnectHs(); confirmBox('Disconnect this device from the home server? Your data stays on this device.', () => { DB.sync = { repo: '', token: '', branch: 'main', auto: true }; DB.syncState = null; UI.syncErr = ''; save(); render(); updateSyncPill(); }, 'Disconnect'); };
const _syncSettingsHs = syncSettings;
syncSettings = function () {
  const st = syncState();
  if (hsServer()) return card('Connected to your home server', `<p class="sync-big ${st.k}"><i></i>${esc(st.t)}</p><p>Everything goes straight to your own server and from there to your other devices. Without internet you can keep working; changes are sent when the connection is back.</p>${UI.syncErr ? `<p class="warn-note">${esc(UI.syncErr)}</p>` : ''}<div class="row gap wrap"><button class="btn primary" onclick="syncNow()">Sync now</button><button class="btn danger" onclick="syncDisconnect()">Disconnect</button></div>`);
  return card('Connect to your home server', `<p>This device can sync straight with your own server instead of through GitHub.</p><ol class="sm"><li>At home, open <b>InspectPro on the server</b>: Settings, <b>Sync devices</b>, <b>Connect a device</b>.</li><li>${M ? 'Scan the code it shows.' : 'Copy the code it shows and paste it here.'}</li></ol>
    <div class="row gap wrap">${M ? `<label class="btn primary">${ic('cam', 18)} Scan the code<input type="file" accept="image/*" capture="environment" hidden onchange="scanPairPhoto(this.files[0])"></label>` : ''}<button class="btn ${M ? '' : 'primary'}" onclick="hsPaste()">Paste the code</button></div>`) + _syncSettingsHs();
};
function hsPaste() { modal('Connect to the home server', '<label class="lbl" for="pairtxt">Code from the server</label><textarea class="in" id="pairtxt" rows="5" placeholder="IPSYNC2:…"></textarea>', [{ label: 'Cancel' }, { label: 'Connect', cls: 'primary', fn: () => { applyPair($('#pairtxt').value).catch(e => toast(e.message, 'err')); } }]); }

/* ---------- the booking page lives on the website and reads everything from the server ---------- */
bookingPage = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Book a home inspection</title><meta http-equiv="refresh" content="0;url=${HS_BOOK}"></head><body><p><a href="${HS_BOOK}">Book your home inspection</a></p></body></html>`;
embedCode = () => `<iframe src="${HS_BOOK}" style="width:100%;height:1150px;border:0" title="Book an inspection"></iframe>`;
previewBooking = () => openExternal(HS_BOOK);
websiteSettings = function () {
  const A = availCfg(), svc = DB.services.map(s => `<li><b>${esc(s.name)}</b>, from ${money(s.base)}${(s.addons || []).length ? ` (extras: ${s.addons.map(a => esc(a.name)).join(', ')})` : ''}</li>`).join('');
  return card('Online booking page', `<p>Clients book here: <a href="#" onclick="openExternal('${HS_BOOK}');return false">${HS_BOOK.replace('https://', '')}</a></p>
    <p>The page always shows your current services, prices, contract and open times. Change them here in InspectPro and the page follows by itself. A booking goes straight to your home server, shows up in InspectPro, and you get an e-mail.</p>
    <div class="row gap wrap"><button class="btn primary" onclick="previewBooking()">Open the booking page</button><button class="btn" onclick="navigator.clipboard?.writeText('${HS_BOOK}');toast('Link copied')">Copy the link</button><button class="btn" onclick="navigator.clipboard?.writeText(embedCode());toast('Code copied')">Copy the code for your own website</button></div>`) +
    card('What clients see now', `<h5>Services</h5><ul>${svc || '<li>No services yet</li>'}</ul><h5>Open times</h5><p>Up to ${esc(A.max)} inspections a day at ${A.slots.map(t12).join(' and ') || 'no times yet'}, up to ${esc(A.horizon)} days ahead.</p><div class="row gap wrap"><button class="btn" onclick="UI.stab='services';render()">Change services and prices</button><button class="btn" onclick="UI.stab='agreements';render()">Change the contract</button><button class="btn" onclick="availManager()">Change open times</button></div>`);
};
availBar = () => { const A = availCfg(); return `<div class="av-bar"><div><b>Online booking:</b> up to <b>${esc(A.max)}</b> inspection${A.max == 1 ? '' : 's'} a day, at ${A.slots.map(t12).join(' and ') || 'no times yet'}, up to ${esc(A.horizon)} days ahead. <span class="muted">The booking page shows changes at once.</span></div><button class="btn sm" onclick="availManager()">${ic('cal', 16)} Change open times</button></div>`; };
const _notifySettingsHs = notifySettings;
notifySettings = function () {
  return card('Online bookings', '<p>New bookings arrive through your home server: here in InspectPro and by e-mail. If somebody stops half way, you see it on the dashboard and get an e-mail too.</p>')
    + _notifySettingsHs().replace('<h2>Booking alerts</h2>', '<h2>Alerts for contracts signed through a link</h2>').replace(/<p class="ok-note">Booking alerts are ON\.[^<]*<\/p>/, '<p class="ok-note">These alerts are on.</p>').replace(/<label class="chk"><input type="checkbox"[^>]*DB\.notify\.emailOn[\s\S]*?<\/label>/, '');
};
(() => { const st = document.createElement('style'); st.textContent = `.row.wrap{max-width:none;padding-left:0;padding-right:0;margin-left:0;margin-right:0}[onclick="importBooking()"]{display:none!important}.lead-row>div:first-child{flex:1;min-width:0}.hs-card{margin-bottom:16px}.hs-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:8px 28px}.hs-cols h5{margin:4px 0 8px}.hs-svc{margin:0 0 12px;padding-left:18px}.hs-svc li{margin-bottom:6px}.hs-sign img{display:block;width:100%;max-width:360px;background:#fff;border:1px solid var(--line);border-radius:6px;margin:10px 0}.hs-cols .dl dd{overflow-wrap:anywhere}`; document.head.appendChild(st); })();
