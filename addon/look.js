/* =====================================================================
   The look (December 2026): five steps for every inspection, calmer pages,
   the same blue and orange. Styles are in look.css.
   ===================================================================== */
document.documentElement.classList.add(M ? 'lk-m' : 'lk-d');
Object.assign(ICON, {
  calendar: ICON.cal, pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', dollar: '<path d="M12 2v20M17 6.5C16 5 14.3 4.5 12 4.5c-2.8 0-4.8 1.3-4.8 3.600 0 5 10 2.5 10 7.600 0 2.400-2.200 3.8-5.200 3.8-2.600 0-4.5-.8-5.5-2.5"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>', alert: '<path d="M12 3L2 20h20z"/><path d="M12 10v4M12 17.2v.1"/>', pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>', building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2"/>'
});

/* one blue everywhere, unless another colour was chosen on purpose */
applyAccent = () => { const c = DB.company.accent; document.documentElement.style.setProperty('--accent', c && !['#1f6feb', '#3451d1'].includes(c.toLowerCase()) ? c : 'var(--brand)'); };

const _drawChartsLk = drawCharts; drawCharts = function () { if (window._mdata?.rev) _mdata.rev = _mdata.rev.map(Math.round); return _drawChartsLk(); };

/* ---------- the five steps of an inspection ---------- */
function lkSteps(i) {
  const p = pricing(i), rs = reportStats(i), past = !!i.datetime && dayOf(i.datetime) < todayStr(), id = i.id, off = i.cancelled || i.deleted;
  const paid = p.due <= 0, late = past && !off;
  return [
    { k: 'conf', icon: 'check', t: 'Confirmed', s: i.confirmed ? 'Yes' : 'Not yet', st: i.confirmed ? 'ok' : 'wait', go: i.confirmed ? `confirmBox('Mark this inspection as not confirmed?',()=>toggleConfirm('${id}'),'Not confirmed')` : `hsConfirm('${id}')` },
    { k: 'sign', icon: 'pen', t: 'Agreement', s: i.agreementSigned ? `Signed${i.agreementSigned.name ? ' by ' + i.agreementSigned.name : ''}` : 'Not signed', st: i.agreementSigned ? 'ok' : late ? 'late' : 'wait', go: `signModal('${id}')` },
    { k: 'paid', icon: 'dollar', t: 'Payment', s: !p.total ? 'No fee' : paid ? 'Paid' : `${money(p.due)} due`, st: paid ? 'ok' : p.paid > 0 ? 'part' : i.published || late ? 'late' : 'wait', go: `payModal('${id}')` },
    { k: 'rep', icon: 'tpl', t: 'Report', s: i.published ? 'Finished' : !i.report ? 'Not started' : `${rs.pct}% done`, st: i.published || (i.report && rs.pct >= 100) ? 'ok' : i.report && rs.done ? 'part' : late ? 'late' : 'wait', go: `startReport('${id}')` },
    { k: 'pub', icon: 'send', t: 'Sent to client', s: i.published ? (i.publishedAt ? fmtDate(i.publishedAt) : 'Yes') : 'Not yet', st: i.published ? 'ok' : late ? 'late' : 'wait', go: i.report ? `go('view/${id}')` : `startReport('${id}')` }];
}
const lkDots = i => { const L = lkSteps(i); return `<span class="lk-dots" role="img" aria-label="${esc(L.map(s => `${s.t}: ${s.s}`).join(', '))}">${L.map(s => `<i class="${s.st}" title="${esc(`${s.t}: ${s.s}`)}">${ic(s.icon, 13)}</i>`).join('')}</span>`; };
const lkServices = i => (i.services || []).map(x => service(x.serviceId)?.name).filter(Boolean).map(n => n.replace(/ (Inspection|Testing)$/, '')).join(', ');
const lkClient = i => (i.clients || []).map(c => cname(contact(c))).filter(Boolean).join(', ');
const lkPill = i => { const s = inspStatus(i); return ['unconfirmed', 'draft', 'cancelled', 'deleted'].includes(s.k) ? `<span class="pill ${s.k}">${i.quote && s.k === 'draft' ? 'Quote' : s.t}</span>` : ''; };

inspRow = function (i) {
  const st = inspStatus(i), p = pricing(i), d = i.datetime ? new Date(i.datetime) : null, today = d && dayOf(i.datetime) === todayStr();
  return `<a class="irow st-${st.k}" href="#/inspection/${i.id}"><div class="irow-date ${today ? 'now' : ''}"><small>${d ? d.toLocaleDateString(undefined, { month: 'short' }) : ''}</small><b>${d ? d.getDate() : '–'}</b><small>${d ? d.toLocaleDateString(undefined, { weekday: 'short' }) : ''}</small></div>
    <div class="irow-main"><div class="irow-t"><span>${esc([i.address || 'No address', i.unit && 'unit ' + i.unit].filter(Boolean).join(', '))}</span>${lkPill(i)}</div>
    <div class="irow-s">${esc([d && fmtTime(i.datetime), lkClient(i), lkServices(i) || i.city].filter(Boolean).join(' · '))}</div>${lkDots(i)}</div>
    <div class="irow-r">${p.total ? money(p.total) : ''}${i.cancelled ? '' : p.due > 0 && p.total > 0 ? `<small class="due">${p.paid > 0 ? money(p.due) + ' due' : 'not paid'}</small>` : p.total ? '<small class="paidt">paid</small>' : ''}</div></a>`;
};

/* ---------- dashboard ---------- */
vDashboard = function () {
  const L = liveInspections().filter(i => !i.cancelled), t = todayStr(), list = (a, msg) => a.length ? a.map(i => inspRow(i)).join('') : `<div class="empty sm-e"><p>${msg}</p></div>`;
  const today = L.filter(i => dayOf(i.datetime) === t && !i.draft).sort(byDate), upcoming = L.filter(i => dayOf(i.datetime) > t && !i.draft).sort(byDate);
  const prog = L.filter(i => inspStatus(i).k === 'progress' && dayOf(i.datetime) !== t).sort(byDate), drafts = L.filter(i => i.draft), unconf = upcoming.slice(6).filter(i => !i.confirmed && !hsWeb(i));
  const need = L.filter(i => !i.draft).map(i => ({ i, a: alertsFor(i).filter(a => a.lvl === 'err' || (a.lvl === 'warn' && dayOf(i.datetime) <= t)) })).filter(x => x.a.length).sort((x, y) => byDate(y.i, x.i));
  const month = L.filter(i => dayOf(i.datetime).startsWith(t.slice(0, 7)) && !i.draft), rev = month.reduce((a, i) => a + pricing(i).total, 0), out = L.reduce((a, i) => a + (i.published || dayOf(i.datetime) < t ? pricing(i).due : 0), 0);
  const tasks = DB.tasks.filter(x => !x.done).sort((a, b) => (a.due || '9') > (b.due || '9') ? 1 : -1).slice(0, 5), ob = outbox();
  const hr = new Date().getHours(), hello = `${hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'}, ${(DB.company.inspector || '').split(' ')[0]}`, date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const kpi = (href, icon, label, v, cls = '', click = '') => `<a class="kpi ${cls}" href="${href}" ${click ? `onclick="${click}"` : ''}><i>${ic(icon, 19)}</i><span><small>${label}</small><b>${v}</b></span></a>`;
  const more = (href, l) => `<a class="link" href="${href}">${l}</a>`, onRoute = today.length ? `<a class="btn sm" href="#/route">${ic('route', 15)} Today's route</a>` : '';
  const body = `${M ? `<div class="lk-hello"><h2>${esc(hello)}</h2><p>${date}</p></div>` : ''}${leadsCard()}${hsNewCard()}
    <div class="kpis">${kpi('#/calendar', 'cal', 'Today', today.length)}${kpi('#/inspections', 'list', 'This month', month.length, '', "UI.filter='all'")}${kpi('#/metrics', 'chart', 'Income this month', money(rev))}${kpi('#/inspections', 'dollar', 'Still to be paid', money(out), out > 0 ? 'warn' : '', "UI.filter='unpaid'")}</div>
    <div class="lk-2"><div class="stack">
      ${card('Today', list(today, 'No inspections today.'), onRoute, 'lk-today')}
      ${card('Coming up', list(upcoming.slice(0, 6), 'Nothing is booked after today.'), upcoming.length > 6 ? more('#/inspections', `All ${upcoming.length}`) : '')}
      ${prog.length ? card('Reports to finish', list(prog, '')) : ''}${unconf.length ? card('Not confirmed yet', list(unconf, '')) : ''}${drafts.length ? card('Drafts and quotes', list(drafts, '')) : ''}</div>
    <div class="stack">
      ${card('Needs your attention', need.length ? need.slice(0, 6).map(x => `<a class="lk-need" href="#/inspection/${x.i.id}"><b>${esc(x.i.address || 'No address')}</b><small>${fmtDate(x.i.datetime)}</small><span>${x.a.map(a => `<em class="${a.lvl}">${esc(a.t)}</em>`).join('')}</span></a>`).join('') + (need.length > 6 ? `<p class="muted sm">and ${need.length - 6} more</p>` : '') : `<div class="lk-good">${ic('check', 18)} Everything is in order.</div>`, need.length ? `<span class="count">${need.length}</span>` : '')}
      ${card('Calendar', calendarHTML(), more('#/calendar', 'Open'))}
      ${card('Tasks', tasks.length ? tasks.map(taskRow).join('') : '<div class="empty sm-e"><p>No open tasks.</p></div>', `<button class="link" onclick="addTask()">Add a task</button>`)}
      ${ob.length ? card('Messages to send', ob.slice(0, 4).map(q => `<a class="lk-need" href="#/automations"><b>${esc(q.r.name)}</b><small>${esc(q.i.address)} · to ${esc(q.rc.map(cname).join(', '))}</small></a>`).join(''), more('#/automations', `All ${ob.length}`)) : ''}</div></div>
    ${card('Where you inspect', `<div id="dmap" class="dmap"><p class="muted sm pad">Loading the map…</p></div>`, `<span class="row gap"><button class="btn sm" onclick="UI.mapZ=(UI.mapZ||0)+1;drawDashMap()" aria-label="Closer">+</button><button class="btn sm" onclick="UI.mapZ=(UI.mapZ||0)-1;drawDashMap()" aria-label="Further away">−</button></span>`)}`;
  return shell(body, M ? 'Home' : hello, M ? {} : { right: `<span class="lk-date">${date}</span><button class="btn" onclick="newInspection({quote:true})">New quote</button>` });
};

/* ---------- list of inspections ---------- */
vInspections = function () {
  const t = todayStr(), day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }, on = i => !i.deleted, dy = i => dayOf(i.datetime);
  const F = { all: ['All', on], today: ['Today', i => on(i) && dy(i) === t], tomorrow: ['Tomorrow', i => on(i) && dy(i) === day(1)], future: ['Upcoming', i => on(i) && dy(i) > t], past: ['Past', i => on(i) && dy(i) < t], yesterday: ['Yesterday', i => on(i) && dy(i) === day(-1)], unconfirmed: ['Not confirmed', i => on(i) && !i.confirmed && !i.cancelled], progress: ['Report started', i => on(i) && inspStatus(i).k === 'progress'], unpaid: ['Not paid', i => on(i) && !i.cancelled && pricing(i).due > 0], published: ['Sent', i => on(i) && i.published], deleted: ['Trash', i => i.deleted] };
  const f = F[UI.filter] ? UI.filter : 'all', q = UI.q.toLowerCase(), hit = i => !q || JSON.stringify([i.address, i.city, i.orderId, i.postal, (i.clients || []).map(c => cname(contact(c))), cname(contact(i.buyerAgent)), cname(contact(i.listingAgent))]).toLowerCase().includes(q);
  const rows = DB.inspections.filter(F[f][1]).filter(hit).sort((a, b) => ['past', 'all', 'deleted', 'published', 'unpaid'].includes(f) ? -byDate(a, b) : byDate(a, b)), trash = f === 'deleted';
  const chips = Object.entries(F).map(([k, [l, fn]]) => { const n = DB.inspections.filter(fn).length; return n || k === f || k === 'all' ? `<button class="chip ${f === k ? 'on' : ''}" aria-pressed="${f === k}" onclick="UI.filter='${k}';render()">${l} <small>${n}</small></button>` : ''; }).join('');
  const tools = `<div class="toolbar"><div class="search-in">${ic('search', 16)}<input placeholder="Search address, client, agent or number" aria-label="Search inspections" value="${esc(UI.q)}" oninput="UI.q=this.value;clearTimeout(window._qt);window._qt=setTimeout(()=>{render();const e=$('.search-in input');e.focus();e.setSelectionRange(e.value.length,e.value.length)},250)"></div>${M ? '' : `<button class="btn" onclick="exportInspections()">Export (CSV)</button>`}</div><div class="chips">${chips}</div>`;
  const back = i => `<button class="btn sm" onclick="event.stopPropagation();undelete('${i.id}')">Restore</button>`;
  const list = !rows.length ? empty(trash ? 'The trash is empty.' : q ? 'Nothing found. Try another word.' : 'No inspections here.', trash || q ? '' : `<button class="btn primary" onclick="newInspection()">New inspection</button>`)
    : M ? rows.map(i => trash ? `<div class="irow"><div class="irow-main"><div class="irow-t"><span>${esc(i.address || 'No address')}</span></div><div class="irow-s">${fmtDate(i.datetime)}</div></div>${back(i)}</div>` : inspRow(i)).join('')
      : `<table class="tbl lk-list"><thead><tr><th>Date</th><th>Property</th><th>Client and agent</th><th>Services</th><th>Progress</th><th class="r">Price</th></tr></thead><tbody>${rows.map(i => { const p = pricing(i), ag = cname(contact(i.buyerAgent)); return `<tr class="st-${inspStatus(i).k}" ${trash ? '' : `onclick="go('inspection/${i.id}')"`}><td><b>${fmtDate(i.datetime)}</b><small>${fmtTime(i.datetime)}</small></td><td>${trash ? `<b>${esc(i.address || 'No address')}</b>` : `<a href="#/inspection/${i.id}"><b>${esc(i.address || 'No address')}</b></a>`} ${lkPill(i)}<small>${esc([i.unit && 'Unit ' + i.unit, i.city, i.orderId && '#' + i.orderId].filter(Boolean).join(' · '))}</small></td><td>${esc(lkClient(i)) || '<span class="muted">No client</span>'}${ag ? `<small>Agent: ${esc(ag)}</small>` : ''}</td><td>${esc(lkServices(i)) || '<span class="muted">–</span>'}</td><td>${trash ? back(i) : lkDots(i)}</td><td class="r"><b>${money(p.total)}</b><small class="${p.due > 0 ? 'due' : 'paidt'}">${i.cancelled ? '' : p.due > 0 ? (p.paid > 0 ? money(p.due) + ' due' : 'not paid') : p.total ? 'paid' : ''}</small></td></tr>`; }).join('')}</tbody></table>`;
  return shell(`${tools}<section class="card flush lk-lc"><div class="card-b">${list}</div></section>${trash || !rows.length ? '' : `<p class="lk-key">${[['ok', 'done'], ['part', 'started'], ['wait', 'still to do'], ['late', 'late']].map(([k, l]) => `<span><i class="${k}"></i>${l}</span>`).join('')}</p>`}`, 'Inspections');
};

/* ---------- one inspection ---------- */
vInspection = function (r) {
  const i = insp(r.id); if (!i) return shell(empty('Inspection not found.'), 'Inspection', { back: "go('inspections')" });
  const p = pricing(i), rs = reportStats(i), id = i.id, cv = coverPhotoId(i), src = i.re && insp(i.re.from), addr = fullAddr(i);
  const ppl = (lbl, cid) => { const c = contact(cid); return c ? `<div class="person"><div class="avatar">${esc(((c.first || '')[0] || '') + ((c.last || '')[0] || '')) || '?'}</div><div><small>${lbl}</small><a href="#/contact/${c.id}"><b>${esc(cname(c))}</b></a>${c.email ? `<span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></span>` : ''}</div><div class="person-r">${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ''}</div></div>` : ''; };
  const people = [...(i.clients || []).map((c, k) => ppl(k ? 'Additional client' : 'Client', c)), ppl("Client's agent", i.buyerAgent), ppl('Listing agent', i.listingAgent), ...(i.others || []).map(o => ppl(o.role || 'Other', o.id))].join('');
  const b = (icon, label, fn, cls = '') => `<button class="btn ${cls}" onclick="${fn}">${ic(icon, 17)} ${label}</button>`;
  const actions = `<div class="actions"><button class="btn cta" onclick="startReport('${id}')">${ic('tpl', 17)} ${i.report ? `Continue report · ${rs.pct}%` : 'Start report'}</button>${i.report ? b('eye', 'View report', `go('view/${id}')`) : ''}${i.published && reSource(i).length ? b('check', 'Re-inspection', `reStart('${id}')`) : ''}${b('pen', 'Edit', `go('edit/${id}')`)}${b('mail', 'E-mail or text', `commsModal('${id}')`)}${addr ? b('pin', 'Directions', `openExternal('https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr).replace(/'/g, '%27')}')`) : ''}${b('more', 'More', `moreInspActions('${id}')`)}</div>`;
  const head = `<section class="card lk-head"><button class="lk-photo" onclick="${i.report ? `coverModal('${id}')` : cv ? `viewPhoto('${cv}')` : `document.getElementById('lk-pic').click()`}" aria-label="${cv ? 'Photo of the home' : 'Add a photo of the home'}">${cv ? `<img data-photo="${cv}" alt="Photo of the home">` : `${ic('home', 34)}<span>Add a photo</span>`}</button><input type="file" id="lk-pic" accept="image/*" hidden onchange="setPropPhoto('${id}',this.files[0])">
    <div class="lk-hm"><div class="lk-tags">${lkPill(i)}${i.quote && !i.draft ? '<span class="pill draft">Quote</span>' : ''}${i.re ? '<span class="pill scheduled">Re-inspection</span>' : ''}${hsWeb(i) ? '<span class="pill scheduled">Booked online</span>' : ''}</div><h2>${esc([i.address || 'No address', i.unit && 'unit ' + i.unit].filter(Boolean).join(', '))}</h2><p class="muted">${esc([i.city, i.province, i.postal].filter(Boolean).join(', '))}</p>
    <ul class="lk-facts"><li>${ic('cal', 16)} <b>${fmtDate(i.datetime)}</b></li><li>${ic('clock', 16)} <b>${fmtTime(i.datetime)}</b>${p.hours ? ` · ${p.hours} hours` : ''}</li><li>${ic('user', 16)} ${esc(i.inspector || '')}</li>${i.orderId ? `<li class="muted">#${esc(i.orderId)}</li>` : ''}${i.weather ? `<li class="muted">${esc(i.weather)}</li>` : ''}</ul></div>${actions}
    <div class="lk-steps">${lkSteps(i).map(s => `<button class="${s.st}" onclick="${s.go}"><i>${ic(s.icon, 17)}</i><span><b>${s.t}</b><small>${esc(s.s)}</small></span></button>`).join('')}</div></section>
    ${i.re ? `<p class="ok-note">Re-inspection of the inspection on ${fmtDate(i.re.date)}${src ? ` (<a href="#/inspection/${src.id}">open it</a>)` : ''}. The report covers only its deficiencies.</p>` : ''}`;
  const secs = (i.report?.sections || []).map(s => ({ s, n: secProgress(s) })), started = i.report ? `<div class="lk-rep"><div class="prog big"><span style="width:${rs.pct}%"></span></div><p><b>${rs.done}</b> of ${rs.total} items done</p></div><div class="lk-sev"><div class="s3"><b>${rs.defects[3]}</b>Safety</div><div class="s2"><b>${rs.defects[2]}</b>Recommended</div><div class="s1"><b>${rs.defects[1]}</b>Maintenance</div></div>
      ${isRe(i) ? '' : `<div class="lk-secs">${secs.map(({ s, n }, k) => `<button class="${n.d >= n.t && n.t ? 'done' : n.d ? 'part' : ''}" onclick="UI.rsec=${k};UI.ritem=0;UI.mview='items';go('report/${id}')"><span>${esc(s.name)}</span><small>${n.def ? `<b class="sev2t">${n.def} found</b> · ` : ''}${n.d}/${n.t}</small></button>`).join('')}</div>`}
      <p class="sm lk-portal">${ic('globe', 15)} Client portal: <a href="#" onclick="event.preventDefault();portalModal('${id}')">${i.portalUrl ? 'online since ' + fmtDate(i.portalAt) : portalOn() ? 'not online yet' : 'set up'}</a></p>` : empty('The report is not started yet.', `<button class="btn cta" onclick="startReport('${id}')">Start report</button>`);
  const fees = `<table class="fees">${p.lines.map(l => `<tr><td>${esc(l.label)}</td><td class="r">${money(l.amt)}</td></tr>`).join('')}${p.disc ? `<tr><td>Discount (${esc(i.discountCode)})</td><td class="r">−${money(p.disc)}</td></tr>` : ''}<tr><td>${esc(DB.company.taxName)} ${DB.company.taxRate}%</td><td class="r">${money(p.tax)}</td></tr><tr class="tot"><td>Total</td><td class="r">${money(p.total)}</td></tr>${p.paid ? `<tr><td>Paid</td><td class="r">${money(p.paid)}</td></tr>` : ''}<tr class="${p.due > 0 ? 'due' : 'lk-paid'}"><td>${p.due > 0 ? 'Still to be paid' : 'Paid in full'}</td><td class="r">${money(p.due)}</td></tr></table>${i.requirePayment && p.due > 0 ? '<p class="muted sm">The report is released after payment.</p>' : ''}`;
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '', tplName = i.report?.templateName || template(service(i.services?.[0]?.serviceId)?.templateId)?.name;
  const body = `${head}${(() => { try { return hsBookingCard(i); } catch (e) { console.error(e); return ''; } })()}<div class="lk-2"><div class="stack">
      ${card('Report', started, i.report ? `<button class="link" onclick="startReport('${id}')">Open</button>` : '')}
      ${card('People', people || empty('No people added.'), `<button class="link" onclick="go('edit/${id}')">Change</button>`)}
      ${card('Notes', `<label class="lbl" for="lk-n1">Notes the client can see</label><textarea class="in auto" id="lk-n1" oninput="insp('${id}').notes=this.value;saveSoon();autoGrow(this)">${esc(i.notes)}</textarea><label class="lbl" for="lk-n2">Notes only for you</label><textarea class="in auto" id="lk-n2" oninput="insp('${id}').internalNotes=this.value;saveSoon();autoGrow(this)">${esc(i.internalNotes)}</textarea>`)}</div>
    <div class="stack">
      ${card('Fees', fees, `<button class="btn sm" onclick="payModal('${id}')">Payment</button>`)}
      ${card('Property', `<dl class="dl">${row('Square feet', i.sqft)}${row('Year built', i.yearBuilt)}${row('Foundation', i.foundation)}${row('Unit', i.unit)}${row('Heard about us', i.referral)}${row('Template', tplName)}</dl>${propPhotoBlock(i)}`, '', 'lk-prop')}
      ${card('What happened', (i.log || []).length ? `<ul class="log">${i.log.slice(0, 30).map(l => `<li><span>${esc(l.t)}</span><small>${fmtDT(l.at)}</small></li>`).join('')}</ul>` : empty('Nothing yet.'))}</div></div>`;
  return shell(body, 'Inspection', { back: M ? "go('inspections')" : '' });
};

/* ---------- frame ---------- */
const _shellLk = shell;
shell = function (content, title, opts = {}) {
  const h = _shellLk(content, title, opts); if (M) return h;
  const who = DB.company.inspector || DB.company.name || '', ini = who.split(/\s+/).map(w => w[0] || '').slice(0, 2).join('').toUpperCase();
  return h.replace(/<div class="sp-user"[\s\S]*?<\/div><\/div><\/header>/, () => `<button class="btn cta lk-new" onclick="newInspection()">${ic('plus', 16)} New inspection</button><button class="lk-user" onclick="UI.stab='profile';go('settings')" title="${esc(who)}: settings">${DB.company.inspectorPhoto ? `<img src="${DB.company.inspectorPhoto}" alt="">` : esc(ini)}</button></div></header>`).replace(/<span class="sp-nav-r">[\s\S]*?<\/span>(?=<\/div><\/nav>)/, '').replace('<button class="round-btn"', () => `<button class="round-btn" onclick="toggleTheme()" title="Dark or light">${ic('moon', 18)}</button><button class="round-btn"`);
};
vMore = function () {
  const n = outboxCount(), item = (k, icon, l, s, extra = '') => `<a href="#/${k}"><i>${ic(icon, 21)}</i><span><b>${l}</b><small>${s}</small></span>${extra}</a>`, act = (fn, icon, l, s) => `<a href="#" onclick="event.preventDefault();${fn}"><i>${ic(icon, 21)}</i><span><b>${l}</b><small>${s}</small></span></a>`;
  return shell(`<div class="lk-more">${item('route', 'route', "Today's route", 'The best order for your visits')}${item('calendar', 'cal', 'Calendar', 'Month view and open times')}${item('tasks', 'task', 'Tasks', 'Your own reminders', taskBadge())}${item('messages', 'chat', 'Messages', 'Texts with clients')}${item('automations', 'bolt', 'Automations', 'Messages waiting to be sent', n ? `<em class="badge orange">${n}</em>` : '')}${item('templates', 'tpl', 'Templates', 'Sections and comments of your reports')}${item('metrics', 'chart', 'Metrics', 'Income, services, agents')}${item('settings', 'gear', 'Settings', 'Company, prices, booking, devices')}${act('toggleTheme()', 'moon', 'Dark or light', 'Change the colours of the screen')}${act('backupNow()', 'inbox', 'Back up now', 'Save a copy of everything')}</div><p class="center muted sm">${esc(DB.company.name)}</p>`, 'More');
};

/* ---------- settings in groups ---------- */
const LK_SET = [['Business', ['Company', 'Services & Fees', 'Discount codes', 'Payments', 'Contracts']], ['Bookings', ['Website & Booking', 'Availability', 'Booking alerts', 'Quote widget']], ['Reports', ['Report', 'Lists & Tags', 'AI assistant']], ['Messages', ['E-mail sending', 'Text messaging', 'Client portal']], ['Your data', ['Sync devices', 'Import from Spectora', 'Backup & Data']]];
const _vSettingsLk = vSettings;
vSettings = function (r) {
  return _vSettingsLk(r).replace(/<div class="stabs">([\s\S]*?)<\/div>/, (m, list) => {
    const B = [...list.matchAll(/<button[\s\S]*?<\/button>/g)].map(x => ({ h: x[0], l: x[0].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() })), left = new Set(B), take = l => { const b = B.find(x => x.l === l); if (b) left.delete(b); return b ? b.h : ''; };
    const out = LK_SET.map(([g, L]) => { const h = L.map(take).join(''); return h ? `<h4>${g}</h4>${h}` : ''; }).join(''); return `<div class="stabs">${out}${left.size ? `<h4>More</h4>${[...left].map(b => b.h).join('')}` : ''}</div>`;
  });
};
