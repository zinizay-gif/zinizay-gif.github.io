
(() => {
const TA = "text"+"area";
const TAGS = ["좋음","제품 안 보임","라벨·용기 틀림","제형 틀림","훅 약함","비주얼 어색","손·얼굴 이상","자막·문구 문제","BGM·템포","기타"];
const S = { fbEdit:{}, fbBase:{}, accounts:[], rows:[], fb:{}, notes:{}, noteEdit:null, sel:null, draft:{}, loaded:false, agg:{}, country:"", me:"", saving:false };
const $ = (q, el=document) => el.querySelector(q);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const todayKST = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul"}).format(new Date());
const md = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)}` : "";
const addDays = (s,n) => { const d=new Date(s+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const weekStart = s => { const d=new Date(s+"T00:00:00Z"); return addDays(s, -((d.getUTCDay()+6)%7)); };
const when = iso => iso ? new Date(iso).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "";
const who = e => e ? String(e).replace(/@mixsoon\.kr$/,"") : "누군가";
function note(msg, err){ const n=$("#globalNote"); if(!msg){n.hidden=true;return;} n.hidden=false; n.className="notice"+(err?" err":""); n.textContent=msg; }
const run = (fn, ...args) => new Promise((ok, no) => google.script.run.withSuccessHandler(ok).withFailureHandler(no)[fn](...args));

/* ---------- routing ---------- */
let view = "status";
function route(v){
  view = ["status","videos","vars"].includes(v) ? v : "status";
  if(view === "vars" && typeof loadVars === "function") loadVars();
  document.querySelectorAll("section[data-view]").forEach(s => s.hidden = s.dataset.view !== view);
  document.querySelectorAll("[data-nav]").forEach(a => { if(a.dataset.nav===view) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
}
document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => route(b.dataset.nav));
route("status");

/* ---------- status ---------- */
const isBad = (s, memo) => /실패|보류/.test(s||"") && !/사용자\s*지시/.test(memo||"");
const countryOf = acc => { const a = S.accounts.find(x=>x["계정"]===acc); return (a && a["국가"]) || "기타"; };
const MANUAL = new Set(["ethan.skinstop","ask.mateo","yoona.and.you","sunkissed_maria"]);
/* 12/9: 계정 탭에 "12/10~12/16 용도" 같은 칸이 있고 값이 적혀 있으면, 그 기간엔 다른 용도(예: 갤럭시 계정 무속인 영상 · 동욱님 자동화)로 보고 이상 판정에서 빼요 */
function altUse(a, d){
  for(const k of Object.keys(a)){
    const m = /(\d{1,2})\/(\d{1,2})\s*~\s*(\d{1,2})\/(\d{1,2})\s*용도/.exec(k), v = String(a[k]||"").trim();
    if(!m || !v) continue;
    const y = d.slice(0,4), p = n => String(n).padStart(2,"0"), from = `${y}-${p(m[1])}-${p(m[2])}`, to = `${y}-${p(m[3])}-${p(m[4])}`;
    if(d >= from && d <= to) return `${k.replace(/\s*용도/,"")} · ${v}`;
  }
  return "";
}
const isManual = a => MANUAL.has(a["계정"]) || Object.values(a).some(v => /수동/.test(String(v||"")));
const inCountry = acc => !S.country || countryOf(acc) === S.country;
/* 12/2: 담당자별 보기 — 틱톡 자동화 시트 계정 탭의 담당자 열 */
const ownerOf = acc => { if(MANUAL.has(acc)) return "모팩"; const a = S.accounts.find(x=>x["계정"]===acc); return (a && String(a["담당자"]||"").trim()) || "미지정"; };
const whoSort = (a,b) => (a==="모팩")-(b==="모팩") || (a==="미지정")-(b==="미지정") || a.localeCompare(b,"ko");
function fillCountry(){
  const sel = $("#country");
  const cs = [...new Set(S.accounts.map(a=>a["국가"]).filter(Boolean))].sort();
  sel.innerHTML = `<option value="">전체 국가</option>` + cs.map(c=>`<option ${c===S.country?"selected":""}>${esc(c)}</option>`).join("");
}
/* ---------- month calendar: blue = OK, red = 확인 필요, gray = 아직 채우는 중 ---------- */
const LV = {bad:0, pend:1, ok:2, skip:3};
const todayIn = tz => { try { return new Intl.DateTimeFormat("en-CA",{timeZone:tz}).format(new Date()); } catch(e){ return todayKST(); } };
// 발행일은 각 나라 날짜 기준이라, '지난 날/오늘'도 계정 시간대(계정 탭 '시간대')로 판단해요.
// 보류(발행중지)는 일부러 멈춘 것 → 이상 아님. 하루 발행 수보다 많이 넣은 영상이 안 올라간 것도 이상 아님.
/* 12/1: 11/23 추가 계정은 12/6까지 하루 1개, 12/7(12월 2주차)부터 2개. 지난 날 판정이 새 하루 발행 수로 빨개지지 않게 날짜별로 봐요 */
const Q_FROM = "2026-12-07";
function quotaOn(a, d){
  const q = +a["하루 발행 수"]||4;
  /* 12/2: 2차 계정은 12/7부터 2개 — 시트 값을 12/7 오후에 2로 바꾸기 전에도 2개 기준으로 판정 (초과로 빨개지지 않게) */
  if(/계정추가 2026-11-23/.test(a["메모"]||"")) return d < Q_FROM ? Math.min(q, 1) : Math.max(q, 2);
  return q;
}
function dayIssues(d){
  const t = todayKST(), items = []; let n = 0, done = 0, any = false; const C = {A:[0,0], M:[0,0], I:[0,0,0]};
  S.accounts.filter(a=>a["계정"] && inCountry(a["계정"])).forEach(a=>{
    const acc = a["계정"], use = (a["사용"]||"").toUpperCase()==="Y", quota = quotaOn(a, d), manual = isManual(a);
    const ta = todayIn(a["시간대"] || "Asia/Seoul");
    const b = ((S.agg[acc]||{}).d||{})[d] || [0,0,0];
    const it = {acc, n:b[0], done:b[1], quota, manual};
    const alt = altUse(a, d);
    if(alt){ items.push(Object.assign(it, {lvl:"skip", chip:"다른 용도", txt: alt + (b[0] ? ` · 믹순 영상 ${b[1]}/${b[0]} 발행` : "")})); return; }
    if(!use){ if(b[0]) items.push(Object.assign(it, {lvl:"skip", chip:"이상 아님", txt:"사용 N으로 꺼둔 계정이라 발행 안 함"})); return; }
    if(b[0]) any = true; n += b[0]; done += b[1]; const k = manual ? "M" : "A"; C[k][0] += b[0]; C[k][1] += b[1];
    const rows = S.rows.filter(r=>r.acc===acc && r.date===d && !r.excluded && !r.out);
    // 보류 중 '사용자 지시'·'하루 발행 수 채움'만 일부러 멈춘 것. '지난 날짜 — 밀린 영상' 자동 보류는 발행 실패로 봐요 (11/16).
    const isLapse = r => /보류/.test(r.status||"") && /지난 날짜|밀린 영상/.test(r.memo||"");
    const hold = rows.filter(r=>/보류/.test(r.status||"") && !isLapse(r)).length, lapse = rows.filter(isLapse).length;
    const sched = rows.filter(r=>/예약됨|발행중/.test(r.status||"")).length;
    const fails = rows.filter(r=>/실패/.test(r.status||"") && !(manual && /파일|없음|no file|not found/i.test(r.memo||"")));
    const expected = Math.min(quota, Math.max(0, b[0]-hold));
    const missing = Math.max(0, expected - b[1] - fails.length);
    const holdTxt = (lapse ? ` · 기한 지나 자동 보류 ${lapse}개 (발행 안 됨)` : "") + (hold ? ` · 발행중지 ${hold}개(이상 아님)` : "");
    if(fails.length){
      const why = [...new Set(fails.map(r=>r.memo||"이유 미기록"))];
      items.push(Object.assign(it, {lvl:"bad", chip:"확인 필요", txt:`실패 ${fails.length}개 — ${why.join(" / ")}${holdTxt}`})); return;
    }
    // 11/16: 지난 날은 AI 계정의 '하루 발행 수' 기준으로 판정 — 영상이 모자라거나(제작 부족) 안 올라간 것(발행 실패)도 빨간색. 계정 시작 전 날짜는 제외.
    const days = Object.keys((S.agg[acc]||{}).d||{}).filter(Boolean).sort(), firstDay = days[0] || "";
    const short = Math.max(0, quota - hold - Math.max(b[0]-hold, 0));   // 시트에 넣은 영상 자체가 모자란 수
    if(!b[0]){
      if(d >= ta && !manual) items.push(Object.assign(it, {lvl:"pend", chip:"채우는 중", txt:`채우는 중 0/${quota}`}));
      else if(!manual && d < ta && firstDay && d >= firstDay) items.push(Object.assign(it, {lvl:"bad", chip:"확인 필요", txt:`발행 0/${quota} · 이날 영상이 없음 (제작 안 됨)`}));
      else items.push(Object.assign(it, {lvl:"skip", chip:"이상 아님", txt: manual ? "수동 계정 · 넣은 영상 없음" : firstDay && d < firstDay ? "계정 시작 전" : "이날 영상 없음"})); return; }
    if(d < ta){
      const need = manual ? expected : Math.max(0, quota - hold), lack = Math.max(0, need - b[1]);
      if(lack > 0) items.push(Object.assign(it, {lvl:"bad", chip:"확인 필요", txt:`발행 ${b[1]}/${need}${missing > 0 ? ` · 올라가지 않음 ${missing}개` : ""}${!manual && short > 0 ? ` · 영상 부족 ${short}개 (제작 안 됨)` : ""}${holdTxt}`}));
      else items.push(Object.assign(it, {lvl:"ok", chip:"정상", txt:`발행 ${b[1]}/${need}${holdTxt}${b[0]-hold>need?` · 하루 ${quota}개 초과분 ${b[0]-hold-need}개는 안 올림`:""}`}));
      return;
    }
    // 11/25: 오늘·앞날에 하루 발행 수보다 많이 들어가 있으면 빨간색 (이월하다 겹친 경우 등). 넘는 건 '하루 발행 수 채움'으로 보류돼요.
    const over = (b[0] - hold) - quota;
    if(!manual && over > 0){ items.push(Object.assign(it, {lvl:"bad", chip:"초과", txt:`이날 영상 ${b[0]-hold}개 = 이미 발행 ${b[1]} + 아직 안 올라감 ${b[0]-hold-b[1]} · 하루 ${quota}개라 ${over}개는 안 올라가요${b[1] ? ' (이미 올린 날에 영상을 바꿔 넣거나 더 넣으면 발행된 것도 하루 수에 들어가요)' : ' — 빼거나 다른 날로 옮겨 주세요'}${holdTxt}`})); return; }
    if(d === ta){
      if(missing > 0) items.push(Object.assign(it, {lvl:"pend", chip:"예약 중", txt:`오늘(${a["국가"]||""} 날짜) 발행 진행 중 ${b[1]}/${expected}${sched?` · 예약 ${sched}개`:""}${holdTxt}`}));
      else items.push(Object.assign(it, {lvl:"ok", chip:"정상", txt:`발행 ${b[1]}/${expected}${holdTxt}`}));
      return;
    }
    if(!manual && b[0] - hold < quota) items.push(Object.assign(it, {lvl:"pend", chip:"채우는 중", txt:`채우는 중 ${b[0]-hold}/${quota} · 자리 ${quota-(b[0]-hold)}개 남음`}));
    else items.push(Object.assign(it, {lvl:"pend", chip:"발행 전", txt:`${expected}개 준비됨 · 아직 발행 전${sched?` · 예약 ${sched}개`:""}${holdTxt}`}));
  });
  const igI = igDay(d, C); if(igI.length) any = true; items.push(...igI);
  items.sort((x,y)=>LV[x.lvl]-LV[y.lvl] || (y.ig==="*")-(x.ig==="*") || x.acc.localeCompare(y.acc) || (x.ig?1:0)-(y.ig?1:0));
  const list = items.filter(x=>x.lvl==="bad"), pend = items.filter(x=>x.lvl==="pend");
  const judged = any || (d >= t && d <= addDays(t,7));
  const stamp = list.length ? "bad" : !judged ? "none" : pend.length ? "pend" : "ok";
  return { items, list, pend, n, done, judged, stamp, C };
}
function renderCal(){
  const t = todayKST(), [Y, M] = S.calMonth.split("-").map(Number);
  $("#calTitle").textContent = `${Y}년 ${M}월`;
  const first = `${S.calMonth}-01`, start = addDays(weekStart(addDays(first,1)),-1); /* 일요일 시작 */
  const nextMonth = M===12 ? `${Y+1}-01-01` : `${Y}-${String(M+1).padStart(2,"0")}-01`;
  let html = `<div class="calrow head">${"일월화수목금토".split("").map((x,i)=>`<span${i===0||i===6?' class="we"':""}>${x}</span>`).join("")}</div>`;
  for(let w = start; w < nextMonth; w = addDays(w,7)){
    const cells = [0,1,2,3,4,5,6].map(i=>{ const d = addDays(w,i), out = d.slice(0,7) !== S.calMonth, r = dayIssues(d);
      const tip = md(d) + (r.list.length ? "\n확인 필요\n" + r.list.map(x=>`${x.ig ? "[인스타] " : ""}${x.acc} ${x.txt}`).join("\n") : r.pend.length ? "\n아직 발행 전\n" + r.pend.map(x=>`${x.acc} ${x.txt}`).join("\n") : r.judged ? "\n이상 없음" : "");
      /* 12/9: 표시 이름 TT(틱톡 AI 계정) · IG(인스타 AI 계정) · M(모팩) — 안쪽 키는 A·I·M 그대로 */
      const LB = {A:"TT", I:"IG", M:"M"};
      const meta = ["A","I","M"].map(k=>{ if(k==="I" && !r.C.I[0] && !r.C.I[3] && r.C.I[4]) return `<span class="meta"><b>IG</b><i class="igblk">제한 ${r.C.I[4]}</i></span>`; if(k==="I" && !r.C.I[0] && r.C.I[3]) return `<span class="meta"><b>IG</b>예정 ${r.C.I[3]}</span>`; if(k==="I" && !r.C.I[0] && r.C.I[2]) return `<span class="meta igoff"><b>IG</b>멈춤</span>`; if(!r.C[k][0]) return ""; return `<span class="meta${k==="I"&&r.C.I[1]<r.C.I[0]&&d<t?" igbad":""}"><b>${LB[k]}</b>${r.C[k][1]}/${r.C[k][0]}${k==="I"&&r.C.I[3]?` · 예정 ${r.C.I[3]}`:""}${k==="I"&&r.C.I[4]?` <i class="igblk">제한 ${r.C.I[4]}</i>`:""}</span>`; }).join("");
      const nn = Object.keys(S.notes).filter(k=>k.startsWith(d+"|")).length;
      return `<div class="cell${i===0||i===6?" we":""}${out?" out":""}${d===t?" today":""}${d===S.day?" sel":""}" role="button" tabindex="0" data-d="${d}" title="${esc(tip)}"><span class="dn">${+d.slice(8)}</span>${nn ? `<span class="nmk" title="비고 ${nn}개">✎</span>` : ""}<span class="st ${r.stamp}">${r.stamp==="bad" ? r.list.length : ""}</span>${meta}</div>`; }).join("");
    html += `<div class="calrow">${cells}</div>`;
  }
  $("#cal").innerHTML = html; renderCalSide();
  $("#cal").querySelectorAll(".cell[data-d]").forEach(c=>{ const go=()=>{ S.day = c.dataset.d; S.week = weekStart(S.day); S.noteEdit = null; renderStatus(); const side = $("#calSide"); if(!(side && side.offsetParent && getComputedStyle($("#calBody")).gridTemplateColumns.split(" ").length > 1)) (side||$("#calPanel")).scrollIntoView({behavior:"smooth", block:"start"}); }; c.onclick=go; c.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }; });
}
/* 캘린더 오른쪽: 고른 날의 확인 필요 · 비고 */
function renderCalSide(){
  const el = $("#calSide"); if(!el) return;
  const d = S.day, r = dayIssues(d), t = todayKST(), day = S.notes[d+"|*"];
  const noteBox = (acc, label) => { const k = d+"|"+acc, n = S.notes[k], on = S.noteEdit === k;
    if(on) return `<div class="nbox edit"><textarea id="noteTa" rows="3" placeholder="${esc(label)} — 왜 안 됐는지, 어떻게 처리했는지">${esc(n ? n.text : "")}</textarea><div class="nact"><span class="sub" id="noteMsg"></span><button class="ghost" data-nc="1">취소</button><button class="pri" data-ns="${esc(acc)}">저장</button></div></div>`;
    return n ? `<div class="nbox"><p>${esc(n.text)}</p><div class="nmeta">${esc((n.by||"").split("@")[0])} · ${n.at ? md(n.at.slice(0,10)) + " " + n.at.slice(11,16) : ""} <button class="lnk" data-ne="${esc(acc)}">고치기</button></div></div>`
      : `<button class="lnk add" data-ne="${esc(acc)}">+ 비고 쓰기</button>`; };
  const head = `<div class="csh"><b>${+d.slice(5,7)}월 ${+d.slice(8,10)}일</b><span class="st ${r.stamp}"></span><span class="sub">${r.list.length ? `확인 필요 ${r.list.length}개 계정` : r.pend.length ? "아직 발행 전" : r.judged ? "이상 없음" : "데이터 없음"}</span></div>`;
  const dayNote = `<div class="csec"><div class="cl">그날 전체 비고</div>${noteBox("*", "그날 전체 비고")}</div>`;
  const nk = x => x.nk || x.acc;
  const badL = [...r.list].sort((a,b)=>(b.ig==="*")-(a.ig==="*") || (S.notes[d+"|"+nk(b)]?1:0)-(S.notes[d+"|"+nk(a)]?1:0)); /* 비고 있는 계정 먼저 */
  const bad = r.list.length ? `<div class="csec"><div class="cl">확인 필요</div>${badL.map(x=>`<div class="ci bad"><div class="cit"><b>${esc(x.acc)}</b>${x.ig ? ' <span class="pf ig">인스타</span>' : ' <span class="pf tt">틱톡</span>'}${x.manual ? ' <span class="sub">수동</span>' : ""}</div>${noteBox(nk(x), x.acc + (x.ig ? " 인스타" : "") + " 비고")}<div class="cix">${esc(x.txt)}</div></div>`).join("")}</div>` : "";
  const others = Object.keys(S.notes).filter(k=>k.startsWith(d+"|") && k !== d+"|*" && !r.list.some(x=>d+"|"+nk(x)===k));
  const extra = others.length ? `<div class="csec"><div class="cl">다른 계정 비고</div>${others.map(k=>`<div class="ci"><div class="cit"><b>${esc(k.split("|")[1])}</b></div>${noteBox(k.split("|")[1], "")}</div>`).join("")}</div>` : "";
  const pend = !r.list.length && r.pend.length ? `<div class="csec"><div class="cl">진행 중</div>${r.pend.slice(0,6).map(x=>`<div class="ci"><div class="cit"><b>${esc(x.acc)}</b>${x.ig ? ' <span class="pf ig">인스타</span>' : ""}</div><div class="cix">${esc(x.txt)}</div></div>`).join("")}${r.pend.length>6?`<div class="sub">외 ${r.pend.length-6}개 계정</div>`:""}</div>` : "";
  el.innerHTML = head + dayNote + bad + extra + pend; /* 11/23: 비고 맨 위 */
  el.querySelectorAll("[data-ne]").forEach(b=>b.onclick=()=>{ S.noteEdit = d+"|"+b.dataset.ne; renderCalSide(); const ta=$("#noteTa"); if(ta){ ta.focus(); ta.selectionStart = ta.value.length; } });
  el.querySelectorAll("[data-nc]").forEach(b=>b.onclick=()=>{ S.noteEdit = null; renderCalSide(); });
  el.querySelectorAll("[data-ns]").forEach(b=>b.onclick=()=>saveNote(d, b.dataset.ns));
}
async function saveNote(d, acc){
  const ta = $("#noteTa"), msg = $("#noteMsg"); if(!ta) return;
  const k = d+"|"+acc, base = (S.notes[k]||{}).at || "";
  if(msg) msg.textContent = "저장 중…";
  try {
    const res = JSON.parse(await run("saveNote", JSON.stringify({date:d, acc, text:ta.value.trim(), base})));
    S.notes = res.notes || S.notes;
    if(res.conflict){ if(msg) msg.textContent = "다른 분이 방금 고쳤어요. 새 내용을 보고 다시 써 주세요."; return; }
    S.noteEdit = null; renderCal(); renderCalSide(); renderDay();
  } catch(e){ if(msg) msg.textContent = "저장 못 했어요: " + (e && e.message || e); }
}
function renderDay(){
  if(!$("#dayPanel")) return; /* 11/23: 그날 계정별 내용 패널 뺌 */
  const d = S.day, r = dayIssues(d);
  $("#dayTitle").textContent = `${+d.slice(5,7)}월 ${+d.slice(8,10)}일 계정별 내용`;
  const cnt = ["A","I","M"].filter(k=>r.C[k][0]).map(k=>`${({A:"TT",I:"IG",M:"모팩"})[k]} 발행 ${r.C[k][1]}/${r.C[k][0]}`).join(" · ");
  $("#daySum").textContent = [r.list.length ? `확인 필요 ${r.list.length}개 계정` : r.pend.length ? `아직 발행 전 ${r.pend.length}개 계정` : r.judged ? "발행 끝 · 이상 없음" : "", cnt].filter(Boolean).join(" · ");
  const cls = {bad:"chip bad", pend:"chip", ok:"chip good", skip:"chip mute"};
  $("#dayTable tbody").innerHTML = r.items.map(x=>`<tr${x.lvl==="skip"?' class="off"':""}><td><b>${esc(x.acc)}</b>${x.manual?' <span class="sub">수동</span>':""}</td><td class="n">${x.n}/${x.quota}</td><td class="n">${x.done}</td><td><span class="${cls[x.lvl]}">${esc(x.chip)}</span></td><td class="why">${esc(x.txt)}${S.notes[d+"|"+x.acc] ? `<div class="dn2">✎ ${esc(S.notes[d+"|"+x.acc].text)}</div>` : ""}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">이날은 계정 데이터가 없어요.</td></tr>`;
}
const onlyIssue = () => { const cb = $("#onlyIssue"); return !!(cb && cb.checked); };
function renderStatus(){
  try{ renderAlerts(); }catch(e){}
  const t = todayKST(), ws = weekStart(t), mon = t.slice(0,7);
  const accs = Object.keys(S.agg).filter(inCountry);
  /* 11/23: 기간 직접 고르기 · 틱톡 발행완료 × 2 (같은 영상이 인스타그램에도 올라감) */
  if(!S.from){ S.from = ws; S.to = t; }
  const from = S.from <= S.to ? S.from : S.to, to = S.from <= S.to ? S.to : S.from;
  let tt=0, wait=0, bad=0; const perDay = {};
  accs.forEach(acc=>{ const a=S.agg[acc]; for(const d in a.p){ if(d>=from && d<=to){ tt+=a.p[d]; perDay[d]=(perDay[d]||0)+a.p[d]; } } wait+=a.w; bad+=a.b; });
  const nDays = Math.max(1, Math.round((new Date(to)-new Date(from))/864e5) + 1), where = S.country ? `${S.country} · ` : "";
  const rng = from===to ? md(from) : `${md(from)}~${md(to)}`;
  /* 12/1: 하루 평균 자리에 운영 중 계정 수 (계정 탭 사용 Y, 국가 필터 따름) */
  const live = S.accounts.filter(a=>a["계정"] && inCountry(a["계정"]) && /^[YG]$/i.test((a["사용"]||"").trim()));
  const liveG = live.filter(a=>(a["사용"]||"").trim().toUpperCase()==="G").length, liveM = live.filter(a=>(a["사용"]||"").trim().toUpperCase()==="Y" && isManual(a)).length, liveA = live.length - liveM - liveG;
  /* 12/7: 인스타그램은 인스타 시트 '발행완료' 실제 수 (읽기 전엔 틱톡 수로 대신) */
  const igN = IG.loaded ? igCount(from, to, S.country, r=>/발행완료/.test(r.status)) : null, igF = IG.loaded ? igCount(from, to, S.country, igReal) : 0;
  /* 12/11: 인스타 = 작업장·갤럭시 (발행로그로 계속 발행 중) + 아이폰 (메타 앱 제한으로 중단) */
  const igG = IG.loaded ? igCount(from, to, S.country, r=>/발행완료/.test(r.status) && igGal(r.ig)) : 0, igB = IG.loaded ? igCount(from, to, S.country, r=>igBlk(r) || igLate(r)) : 0;
  const tiles = [
    ["기간 발행 (틱톡 + 인스타)", igN === null ? tt*2 : tt + igN, `${where}${rng} · ${nDays}일${igN === null ? " · 인스타는 읽는 중이라 틱톡 수로" : ""}`],
    ["틱톡", tt, "발행완료"],
    ["인스타그램", igN === null ? "…" : igN, igN === null ? (IG.err ? "인스타 시트를 못 읽었어요" : "인스타 시트 읽는 중") : `발행완료${igF ? ` · 실패 ${igF}개` : ""}${igB ? ` · 제한 ${igB}개` : ""}`, igF > 0,
      igN === null ? "" : `<div class="igsplit"><span><b>${igG.toLocaleString()}</b>작업장 · 갤럭시</span><span class="off"><b>${(igN-igG).toLocaleString()}</b>아이폰 · 중단</span></div>`],
    ["운영 중 계정", live.length, `${where}자동 발행 ${liveA} · 작업장 ${liveG} · 모팩 ${liveM}`],
    ["발행 대기", wait, "드라이브에 있고 아직 안 올라감"], ["실패 · 보류", bad, "캘린더 날짜를 누르면 이유가 나와요"],
  ];
  $("#tiles").innerHTML = tiles.map(([l,n,s,al,ex],i)=>`<div class="tile${(i===5&&n)||al?" alert":""}"><div class="lbl">${l}</div><div class="num">${n.toLocaleString()}</div>${ex||""}<div class="lbl">${esc(s)}</div></div>`).join("");
  renderClocks();
  { const f=$("#pFrom"), e=$("#pTo"); if(f){ f.value=S.from; e.value=S.to; f.max=t; e.max=t; }
    const pre = {today:[t,t], week:[ws,t], last:[addDays(ws,-7),addDays(ws,-1)], month:[t.slice(0,8)+"01",t]};
    document.querySelectorAll("#pQuick button").forEach(b=>{ const p=pre[b.dataset.p]; b.setAttribute("aria-pressed", p[0]===S.from && p[1]===S.to); b.onclick=()=>{ [S.from,S.to]=p; renderStatus(); }; });
    if(f && !f.dataset.init){ f.dataset.init=1; const ch=()=>{ if(f.value && e.value){ S.from=f.value; S.to=e.value; renderStatus(); } }; f.onchange=ch; e.onchange=ch; } }
  if(!S.week) S.week = weekStart(t);
  if(!S.calMonth) S.calMonth = t.slice(0,7);
  if(!S.day) S.day = t;
  const days=[]; for(let i=0;i<7;i++) days.push(addDays(S.week,i));
  /* 11/23: 계정별 진행 = 캘린더에서 고른 날의 문제 계정만 (확인 필요 · 채우는 중), 이상 없는 계정은 안 보임 */
  const d0 = S.day, R = dayIssues(d0), W = "일월화수목금토"[new Date(d0+"T00:00:00").getDay()];
  const probs = R.items.filter(x=>x.lvl==="bad" || (x.lvl==="pend" && x.chip==="채우는 중"));
  const nb = probs.filter(x=>x.lvl==="bad").length, nf = probs.length - nb;
  $("#weekTitle").textContent = `계정별 진행 · ${+d0.slice(5,7)}월 ${+d0.slice(8,10)}일 (${W})`;
  $("#weekSum").textContent = probs.length ? [nb ? `확인 필요 ${nb}개 계정` : "", nf ? `채우는 중 ${nf}개 계정` : ""].filter(Boolean).join(" · ") : "";
  $("#weekDaysHead").innerHTML = days.map(d=>`<span${d===d0?' class="on"':""}>${"월화수목금토일"[days.indexOf(d)]}</span>`).join("");
  const acct = {}; S.accounts.forEach(a=>{ if(a["계정"]) acct[a["계정"]] = a; });
  const groups = {};
  probs.forEach(x=>{
    const a = acct[x.acc] || {}, g = a["국가"] || "기타", byDate = x.ig ? igByDate(x.ig) : ((S.agg[x.acc]||{}).d || {});
    const cells = days.map(d=>{ const b=byDate[d]; const cls = !b ? "" : (b[1]>=b[0] ? "pub" : b[0]>=x.quota ? "full" : "part"); return `<i class="${cls}${d===t?" today":""}${d===d0?" on":""}" title="${md(d)} · ${b?`${b[0]}개 (발행 ${b[1]})`:"없음"}"></i>`; }).join("");
    const memos = x.ig ? [] : [...new Set(S.rows.filter(r=>r.acc===x.acc && r.date===d0 && !r.excluded && !r.out && /실패|보류/.test(r.status||"") && r.memo).map(r=>`${r.status}: ${r.memo}`))];
    const nt = S.notes[d0+"|"+(x.nk||x.acc)];
    const chip = x.lvl==="bad" ? `<span class="chip bad">${x.chip==="초과"?"하루 발행 수 초과":x.ig?x.chip:"확인 필요"}</span>` : `<span class="chip warn">채우는 중</span>`;
    (groups[g] = groups[g] || []).push(`<tr><td><b>${esc(x.acc)}</b> ${x.ig ? '<span class="pf ig">인스타</span>' : '<span class="pf tt">틱톡</span>'}<div class="sub">${x.ig==="*" ? "같은 이유로 실패" : `${x.ig ? `@${esc(x.ig)} · ` : ""}하루 ${x.quota}개${x.manual?" · 수동":""}`}</div></td><td><div class="days">${cells}</div></td><td class="n">${x.done}/${x.n}</td><td>${chip}</td><td class="why">${esc(x.txt)}${memos.length?`<div class="sub">${memos.map(esc).join("<br>")}</div>`:""}${nt?`<div class="dn2">✎ ${esc(nt.text)}</div>`:""}</td></tr>`);
  });
  const order = Object.keys(groups).sort((a,b)=>groups[b].length-groups[a].length);
  $("#accTable tbody").innerHTML = order.map(g=>`<tr class="grp"><td colspan="5"><b>${esc(g)}</b> <span class="sub">${groups[g].length}개 계정</span></td></tr>` + groups[g].join("")).join("")
    || `<tr><td colspan="5" class="empty">${R.judged ? "이날은 문제 있는 계정이 없어요." : "이날은 발행 데이터가 없어요."} 캘린더에서 다른 날짜를 눌러 보세요.</td></tr>`;
  renderCal();
}

/* ---------- loading ---------- */
function table(values){
  const [h, ...rest] = values || []; if(!h) return [];
  return rest.filter(r=>r.some(c=>String(c).trim())).map(r=>Object.fromEntries(h.map((k,i)=>[String(k).trim(), String(r[i]??"").trim()])));
}
function useData(d){
    S.accounts = table(d.acc).filter(a=>a["계정"]); S.agg = d.agg || {}; S.rows = d.rows || []; S.fb = d.fb || {}; S.notes = d.notes || {}; S.me = d.me || ""; S.alerts = d.alerts8 || d.alerts || S.alerts || null;
    if(d.ig) useIg(d.ig); else if(d.igErr) IG.err = d.igErr;
    $("#me").textContent = S.me; S.loaded = true; note("");
    { const h = +new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Seoul",hour:"numeric",hourCycle:"h23"}).format(new Date());
      $("#hiLine").textContent = `${S.me ? who(S.me)+"님, " : ""}${h < 11 ? "좋은 아침이에요" : h < 18 ? "좋은 오후예요" : "좋은 저녁이에요"}`; }
    fillCountry(); renderClocks(); renderStatus(); fillFilters(); renderList(); renderDetail(); stamp(d.at); if(V.loaded) renderVars();
}
/* 빠른 로딩: 저장해 둔 데이터를 먼저 보여주고, 뒤에서 시트를 새로 읽어 바꿔 끼워요 */
async function load(){
  let shown = false;
  try { const c = await run("getDataFast"); if(c){ useData(JSON.parse(c)); shown = true; } } catch(e) {}
  if(!shown) note("발행 시트를 읽는 중이에요…");
  try{
    const d = JSON.parse(await run("getData")); useData(d); if(!d.ig && !d.igErr) loadIg(); return;
  }catch(e){ if(!shown) note("발행 시트를 읽지 못했어요. 잠시 뒤 새로고침해 주세요. ("+(e && e.message || e)+")", true); }
}
/* ---------- 나라별 지금 시각 (계정 탭 '시간대' 기준) ---------- */
const CNAME = {KR:"한국", US:"미국", MX:"멕시코", DE:"독일"};
const FLAGSVG = {
  KR:'<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="5" fill="#0047a0"/><path d="M10 10a5 5 0 0 1 10 0a2.5 2.5 0 0 1-5 0a2.5 2.5 0 0 0-5 0z" fill="#cd2e3a" transform="rotate(33.7 15 10)"/><g fill="#000"><g transform="rotate(-56.3 5.5 4.2)"><rect x="3.5" y="3.4" width="4" height=".7"/><rect x="3.5" y="4.4" width="4" height=".7"/><rect x="3.5" y="5.4" width="4" height=".7"/></g><g transform="rotate(56.3 24.5 4.2)"><rect x="22.5" y="3.4" width="4" height=".7"/><rect x="22.5" y="4.4" width="4" height=".7"/><rect x="22.5" y="5.4" width="4" height=".7"/></g><g transform="rotate(56.3 5.5 15.8)"><rect x="3.5" y="14.6" width="4" height=".7"/><rect x="3.5" y="15.6" width="4" height=".7"/><rect x="3.5" y="16.6" width="4" height=".7"/></g><g transform="rotate(-56.3 24.5 15.8)"><rect x="22.5" y="14.6" width="4" height=".7"/><rect x="22.5" y="15.6" width="4" height=".7"/><rect x="22.5" y="16.6" width="4" height=".7"/></g></g></svg>',
  US:'<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#b22234"/><g fill="#fff">'+[1,3,5,7,9,11].map(i=>`<rect y="${(i*20/13).toFixed(2)}" width="30" height="${(20/13).toFixed(2)}"/>`).join("")+'</g><rect width="12" height="10.77" fill="#3c3b6e"/><g fill="#fff">'+[[2,2],[5,2],[8,2],[3.5,4.5],[6.5,4.5],[9.5,4.5],[2,7],[5,7],[8,7]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".7"/>`).join("")+'</g></svg>',
  MX:'<svg viewBox="0 0 30 20"><rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce1126"/><circle cx="15" cy="10" r="2.6" fill="#8c5a2b"/><path d="M12.6 11.6q2.4 2 4.8 0" stroke="#006847" stroke-width=".8" fill="none"/></svg>',
  DE:'<svg viewBox="0 0 30 20"><rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/></svg>'
};
const FLAG = c => FLAGSVG[c] || "";
function renderClocks(){
  const el = $("#clocks"); if(!el) return;
  const zones = [["KR","Asia/Seoul"]], seen = new Set(["Asia/Seoul"]);
  const src = S.accounts.length ? S.accounts.filter(a=>(a["사용"]||"").toUpperCase()==="Y") : [{"국가":"US","시간대":"America/Los_Angeles"},{"국가":"MX","시간대":"America/Mexico_City"},{"국가":"DE","시간대":"Europe/Berlin"}];
  src.forEach(a=>{ const tz=a["시간대"], c=a["국가"]; if(tz && c && !seen.has(tz)){ seen.add(tz); zones.push([c,tz]); } });
  const now = new Date();
  el.innerHTML = zones.map(([c,tz])=>{
    try{
      const f = new Intl.DateTimeFormat("ko-KR",{timeZone:tz,month:"numeric",day:"numeric",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(now);
      const g = k => (f.find(x=>x.type===k)||{}).value||"";
      const city = tz.split("/").pop().replace(/_/g," ");
      const cv = c==="KR" ? "" : c, on = (S.country||"") === cv, cnt = pubCount(cv);
      return `<button type="button" class="ck${on?" on":""}" data-c="${esc(cv)}" aria-pressed="${on}" title="${c==="KR"?"전체 국가 발행량 보기":esc(CNAME[c]||c)+" 발행량 보기"} · ${esc(tz)}"><span class="fl" aria-hidden="true">${FLAG(c)}</span><b>${esc(CNAME[c]||c)}</b><span class="tm">${g("month")}/${g("day")}(${g("weekday")}) ${g("hour")}:${g("minute")}</span>${c!=="KR"?`<span class="sub">${esc(city)}</span>`:""}${cnt!==null?`<span class="pc">${c==="KR"?"전체 ":""}발행 ${cnt.toLocaleString()}</span>`:""}</button>`;
    }catch(e){ return ""; }
  }).join("");
  el.querySelectorAll("button[data-c]").forEach(b=>b.onclick=()=>{ const sel=$("#country"); S.country = b.dataset.c; if(sel){ sel.value = S.country; sel.dispatchEvent(new Event("change")); } else renderStatus(); });
}
/* 11/23: 시계 칩 = 국가 버튼. 고른 기간의 발행 수 (틱톡 발행완료 × 2), 한국 = 전체 */
function pubCount(c){
  if(!S.from || !S.agg) return null; const from = S.from <= S.to ? S.from : S.to, to = S.from <= S.to ? S.to : S.from; let n = 0;
  Object.keys(S.agg).forEach(acc=>{ if(c && countryOf(acc)!==c) return; const p=S.agg[acc].p||{}; for(const d in p) if(d>=from && d<=to) n+=p[d]; });
  return IG.loaded ? n + igCount(from, to, c, r=>/발행완료/.test(r.status)) : n*2;
}
/* ======================= 12/7 인스타그램 ('Instagram 자동 업로드 관리 시트' · 같은 드라이브 영상을 릴스로 발행) ======================= */
const IG = { loaded:false, acc:[], extra:[], rows:[], byTT:{}, byIg:{}, at:"", err:"" };
const igTT = a => a["틱톡 계정(드라이브 폴더)"] || a["인스타 계정"];
const igOn = a => (a["사용"]||"").trim().toUpperCase()==="Y";
const igCountry = a => a["국가"] || countryOf(igTT(a));
const igIn = a => !S.country || igCountry(a)===S.country;
const igFailS = s => /실패|오류/.test(s||"");
/* 12/11: 메타 앱 제한(앱 삭제·제한 190)과 그 여파로 기한 지나 자동 미게시된 건 = 우리 쪽 실패 아님 → '제한'으로 따로 */
const igBlk = r => igFailS(r.status) && /Application has been deleted|Error validating a\+?pplication|App restricted|restricted/i.test(r.memo||"");
const igLate = r => igFailS(r.status) && /늦은 게시 기한/.test(r.memo||"");
const igReal = r => igFailS(r.status) && !igBlk(r) && !igLate(r);
const igGal = ig => !!(IG.recent && IG.recent.has(ig)) || !!(IG.byIg[ig] && IG.byIg[ig]["작업장"]);
const igLapse = r => /보류/.test(r.status||"") && /지난 날짜|밀린/.test(r.memo||"");
function useIg(d){
  IG.acc = table(d.acc).filter(a=>a["인스타 계정"]);
  const C = d.cols || [];
  IG.rows = (d.rows||[]).map(r=>{ const o = {}; C.forEach((k,i)=>o[k]=r[i]); return { date:o["발행일"]||"", ig:o["계정"]||"", file:o["파일명"]||"", excluded:/^true$/i.test(o["제외"]||""), kst:o["예정시각_한국"]||"", status:o["상태"]||"", post:o["게시물ID"]||"", memo:o["메모"]||"" }; });
  /* 12/11: '발행로그' 탭(실제 발행 결과)을 합쳐요 — 갤럭시 · 작업장 자동화로 올라간 인스타도 여기 기록돼요. 파일별 마지막 상태(발행완료가 한 번이라도 있으면 발행완료) */
  const LC = (d.log && d.log.cols) || [], fin = {};
  ((d.log && d.log.rows) || []).forEach(r=>{ const o = {}; LC.forEach((k,i)=>o[k]=r[i]); if(!o["계정"] || !o["발행일"]) return;
    const key = o["계정"]+"|"+o["파일명"]+"|"+o["발행일"], prev = fin[key];
    if(!prev || !/발행완료/.test(prev.status)) fin[key] = { date:o["발행일"], ig:o["계정"], file:o["파일명"]||"", status:o["상태"]||"", err:o["오류"]||"" }; });
  const byKey = {}; IG.rows.forEach(r=>{ byKey[r.ig+"|"+r.file+"|"+r.date] = r; });
  Object.entries(fin).forEach(([key, L])=>{ const r = byKey[key];
    if(r){ r.logged = true; if(/발행완료/.test(L.status)) r.status = "발행완료"; else if(igFailS(L.status) && !/발행완료/.test(r.status)){ r.status = L.status; r.memo = r.memo || L.err; } return; }
    IG.rows.push({ date:L.date, ig:L.ig, file:L.file, excluded:false, kst:"", status:L.status, post:"", memo:L.err, logged:true, fromLog:true }); });
  IG.byTT = {}; IG.byIg = {}; IG.acc.forEach(a=>{ IG.byTT[igTT(a)] = a; IG.byIg[a["인스타 계정"]] = a; });
  /* 계정 탭에 없는데 발행로그에만 있는 계정(작업장 G 계정 등)은 같은 이름의 틱톡 계정으로 붙여요 */
  IG.extra = [...new Set(Object.values(fin).map(L=>L.ig))].filter(ig=>!IG.byIg[ig]).map(ig=>({ "인스타 계정": ig, "틱톡 계정(드라이브 폴더)": ig, "사용": "", "작업장": true }));
  IG.extra.forEach(a=>{ IG.byIg[a["인스타 계정"]] = a; if(!IG.byTT[igTT(a)]) IG.byTT[igTT(a)] = a; });
  /* 12/11: 최근 3일 발행로그에 기록 있는 계정 = 작업장(갤럭시) 자동화로 도는 계정 → 앞으로 날짜도 '멈춤' 아님 */
  { const t0 = todayKST(), lo = new Date(Date.parse(t0+"T00:00:00Z") - 3*864e5).toISOString().slice(0,10);
    IG.recent = new Set(Object.values(fin).filter(L=>L.date>=lo && L.date<=t0).map(L=>L.ig)); }
  IG.loaded = true; IG.err = ""; IG.at = d.at || "";
}
async function loadIg(){
  try{ useIg(JSON.parse(await run("getIg"))); }
  catch(e){ IG.err = String(e && e.message || e); }
  if(S.loaded){ renderStatus(); }
}
const igByDate = ig => { const o = {}; IG.rows.forEach(r=>{ if(r.ig!==ig || r.excluded) return; const b = o[r.date] = o[r.date] || [0,0,0]; b[0]++; if(/발행완료/.test(r.status)) b[1]++; }); return o; };
function igCount(from, to, c, test){ let n = 0;
  IG.rows.forEach(r=>{ if(r.excluded || r.date < from || r.date > to || !test(r)) return; const a = IG.byIg[r.ig]; if(c && (!a || igCountry(a)!==c)) return; n++; }); return n; }
const igQuota = (a, d) => { const t = S.accounts.find(x=>x["계정"]===igTT(a)); return t ? quotaOn(t, d) : (+a["하루 발행 수"]||4); };
/* 그날 인스타 계정별 판정 → dayIssues 항목 (acc = 틱톡 계정, ig = 인스타 계정) */
function igDay(d, C){
  const out = []; if(!IG.loaded) return out;
  const PZ = [], BK = [];
  IG.acc.concat(IG.extra).filter(a=>igIn(a)).forEach(a=>{
    const ig = a["인스타 계정"], tt = igTT(a), ta = todayIn(a["시간대"] || (S.accounts.find(x=>x["계정"]===tt)||{})["시간대"] || "Asia/Seoul"), quota = igQuota(a, d);
    const rows = IG.rows.filter(r=>r.ig===ig && r.date===d && !r.excluded);
    if(!rows.length) return;
    /* 12/9: 시트에서 사용 N(멈춤)으로 바꾼 계정 — 실제로 시도한 것(발행완료·실패)만 기록으로 남기고, 나머지는 '멈춤'으로 따로 묶어요 */
    if(!igOn(a)){
      const att = rows.filter(r=>/발행완료/.test(r.status) || igReal(r)), dn = att.filter(r=>/발행완료/.test(r.status)).length, fl = att.filter(igReal), bk = rows.filter(r=>igBlk(r) || igLate(r));
      const viaLog = rows.some(r=>r.logged), wkp = !viaLog && d >= todayKST() && IG.recent && IG.recent.has(ig);
      if(wkp){ C.I[3] = (C.I[3]||0) + rows.length; out.push({ acc: tt, ig, nk:"ig:"+ig, n: rows.length, done:0, quota:"-", manual:false, lvl:"pend", chip:"작업장 예정", txt:`인스타 @${ig} 작업장 자동화로 발행 예정 ${rows.length}개 — 발행되면 발행로그로 확인` }); return; }   /* 12/11: 발행로그에 그날 기록이 있으면 작업장(갤럭시) 자동화로 발행 중 — 멈춤 아님 */
      C.I[0] += att.length; C.I[1] += dn; C.I[4] = (C.I[4]||0) + bk.length; if(bk.length) BK.push({ ig, n: bk.length, late: bk.filter(igLate).length }); const pz = viaLog ? 0 : rows.length - att.length - bk.length; C.I[2] += pz;
      const it0 = { acc: tt, ig, nk: "ig:" + ig, n: att.length || rows.length, done: dn, quota: viaLog ? att.length : quota, manual:false };
      if(fl.length){ const why = [...new Set(fl.map(r=>r.memo||"이유 미기록"))]; out.push(Object.assign(it0, {lvl:"bad", chip:"인스타 실패", txt:`인스타 @${ig}${viaLog ? " (작업장)" : ""} 실패 ${fl.length}개 — ${why.join(" / ")}`})); }
      else if(viaLog && dn) out.push(Object.assign(it0, {lvl:"ok", chip:"정상", txt:`인스타 @${ig} 작업장 발행 ${dn}개`}));
      if(pz) PZ.push({ ig, tt, n: pz });
      return;
    }
    const hold = rows.filter(r=>/보류/.test(r.status) && !igLapse(r)).length, lapse = rows.filter(igLapse).length;
    const done = rows.filter(r=>/발행완료/.test(r.status)).length, fails = rows.filter(igReal), bk = rows.filter(r=>igBlk(r) || igLate(r));
    const need = Math.max(0, Math.min(quota, rows.length - hold) - bk.length);
    C.I[0] += need; C.I[1] += done; C.I[4] = (C.I[4]||0) + bk.length; if(bk.length) BK.push({ ig, n: bk.length, late: bk.filter(igLate).length });
    const it = { acc: tt, ig, nk: "ig:" + ig, n: rows.length, done, quota, manual:false };
    if(fails.length){ const why = [...new Set(fails.map(r=>r.memo||"이유 미기록"))]; out.push(Object.assign(it, {lvl:"bad", chip:"인스타 실패", txt:`인스타 @${ig} 실패 ${fails.length}개 — ${why.join(" / ")}`})); return; }
    if(d < ta){
      if(done < need) out.push(Object.assign(it, {lvl:"bad", chip:"인스타 확인 필요", txt:`인스타 @${ig} 발행 ${done}/${need}${lapse ? ` · 기한 지나 자동 보류 ${lapse}개` : ""}`}));
      else out.push(Object.assign(it, {lvl:"ok", chip:"정상", txt:`인스타 @${ig} 발행 ${done}/${need}`}));
      return; }
    if(d === ta && done < need){ const sched = rows.filter(r=>/예약됨|발행중/.test(r.status)).length; out.push(Object.assign(it, {lvl:"pend", chip:"인스타 예약 중", txt:`인스타 @${ig} 오늘 발행 ${done}/${need}${sched ? ` · 예약 ${sched}개` : ""}`})); return; }
    if(d === ta) out.push(Object.assign(it, {lvl:"ok", chip:"정상", txt:`인스타 @${ig} 발행 ${done}/${need}`}));
  });
  if(BK.length){ const n = BK.reduce((k,x)=>k+x.n,0), lt = BK.reduce((k,x)=>k+x.late,0);
    out.push({ acc:`인스타 제한 ${BK.length}개 계정`, ig:"blk", nk:"ig:blk", n, done:0, quota:"-", manual:false, lvl:"skip", chip:"메타 제한",
      txt:`메타 앱 제한으로 못 올라간 영상 ${n}개 (${BK.length}개 계정${lt ? ` · 그중 ${lt}개는 제한 동안 밀려 게시 기한 지나 자동 미게시` : ""}) — 우리 쪽 실패 아님, 실패 수에서 뺌 · ${BK.map(x=>"@"+x.ig).join(" ")}` }); }
  if(PZ.length){ const n = PZ.reduce((k,x)=>k+x.n,0);
    out.push({ acc:`인스타 멈춤 ${PZ.length}개 계정`, ig:"off", nk:"ig:off", n, done:0, quota:"-", manual:false, lvl:"skip", chip:"인스타 멈춤",
      txt:`인스타 ${PZ.length}개 계정 멈춤 · 영상 ${n}개 발행 안 함 — 인스타 시트 사용 N이고 발행로그에도 그날 기록 없음 (Meta 앱 제한 · 아이폰 계정은 제한 풀릴 때까지 중단, 갤럭시 계정은 작업장 자동화로 발행) · ${PZ.map(x=>"@"+x.ig).join(" ")}` }); }
  /* 같은 이유로 5개 계정 넘게 실패하면 한 줄로 묶어요 (앱·토큰 문제처럼 전체가 멈춘 경우) */
  const G = {}; out.filter(x=>x.chip==="인스타 실패").forEach(x=>{ const why = x.txt.split(" — ").slice(1).join(" — "); (G[why] = G[why] || []).push(x); });
  Object.entries(G).forEach(([why, L])=>{ if(L.length < 5) return;
    const n = L.reduce((k,x)=>k+x.n,0), dn = L.reduce((k,x)=>k+x.done,0), fl = L.reduce((k,x)=>k + (+(/실패 (\d+)개/.exec(x.txt)||[])[1]||0),0);
    out.splice(0, out.length, ...out.filter(x=>!L.includes(x)), { acc:`인스타 ${L.length}개 계정`, ig:"*", nk:"ig:*", n, done:dn, quota:"-", manual:false, lvl:"bad", chip:"인스타 실패",
      txt:`인스타 ${L.length}개 계정 실패 ${fl}개 — ${why} · ${L.map(x=>"@"+x.ig).join(" ")}` }); });
  return out;
}
/* 연속 실패 감지: 최근 시도(발행완료·실패)가 5번 넘게 연달아 실패면 빨간 띠 */
function igStreak(){
  const L = IG.rows.filter(r=>r.kst && (/발행완료/.test(r.status) || igFailS(r.status)) && (!S.country || (IG.byIg[r.ig] && igCountry(IG.byIg[r.ig])===S.country))).sort((a,b)=>b.kst.localeCompare(a.kst));
  let k = 0; while(k < L.length && igFailS(L[k].status)) k++;
  if(k < 5) return null;
  const memo = {}; L.slice(0,k).forEach(r=>{ const m = r.memo || "이유 미기록"; memo[m] = (memo[m]||0) + 1; });
  const top = Object.entries(memo).sort((a,b)=>b[1]-a[1])[0][0];
  const lastOk = L[k] ? L[k].kst : "";
  return { n:k, since: L[k-1].kst, lastOk, memo: top, dead: /Application has been deleted|access blocked|190\//i.test(top) };
}
function renderIg(){
  const box = $("#igPanel"); if(!box) return;
  if(!IG.loaded){ $("#igBody").innerHTML = `<p class="sub">${IG.err ? "인스타 시트를 읽지 못했어요: " + esc(IG.err) : "인스타 시트를 읽는 중이에요…"}</p>`; return; }
  const t = todayKST(), from7 = addDays(t, -7), st = igStreak();
  const on = IG.acc.filter(a=>igOn(a) && igIn(a)), off = IG.acc.filter(a=>!igOn(a) && igIn(a) && S.accounts.some(x=>x["계정"]===igTT(a) && /^[YG]$/i.test((x["사용"]||"").trim())));
  const rowsOf = ig => IG.rows.filter(r=>r.ig===ig && !r.excluded);
  const L = on.map(a=>{ const ig = a["인스타 계정"], ta = todayIn(a["시간대"]||"Asia/Seoul"), R = rowsOf(ig);
    const today = R.filter(r=>r.date===ta), tDone = today.filter(r=>/발행완료/.test(r.status)).length, tNeed = Math.min(igQuota(a, ta), today.filter(r=>!/보류/.test(r.status) || igLapse(r)).length);
    let wNeed = 0, wDone = 0; for(let d = addDays(ta,-7); d < ta; d = addDays(d,1)){ const X = R.filter(r=>r.date===d); if(!X.length) continue; wNeed += Math.min(igQuota(a, d), X.filter(r=>!/보류/.test(r.status) || igLapse(r)).length); wDone += X.filter(r=>/발행완료/.test(r.status)).length; }
    const ok = R.filter(r=>/발행완료/.test(r.status) && r.kst).sort((x,y)=>y.kst.localeCompare(x.kst))[0];
    const tried = R.filter(r=>r.kst && (/발행완료/.test(r.status) || igFailS(r.status))).sort((x,y)=>y.kst.localeCompare(x.kst));
    const lastFail = tried[0] && igFailS(tried[0].status) ? tried[0] : null;
    const lvl = lastFail ? "bad" : wDone < wNeed ? "warn" : "good";
    return { a, ig, tt: igTT(a), tDone, tNeed, wDone, wNeed, ok, lastFail, lvl }; }).sort((x,y)=>({bad:0,warn:1,good:2})[x.lvl]-({bad:0,warn:1,good:2})[y.lvl] || x.ig.localeCompare(y.ig));
  const nBad = L.filter(x=>x.lvl==="bad").length;
  $("#igSum").textContent = `사용 Y ${on.length}개 계정${nBad ? ` · 최근 시도 실패 ${nBad}개` : ""}${off.length ? ` · 인스타 미연결 ${off.length}개` : ""}`;
  const banner = st ? `<div class="igalert"><b>${st.dead ? "인스타 발행이 멈췄어요" : "인스타 발행이 연달아 실패하고 있어요"}</b> — ${esc(st.since.slice(5).replace("-","/"))} KST부터 ${st.n}번 연속 실패${st.lastOk ? ` · 마지막 성공 ${esc(st.lastOk.slice(5).replace("-","/"))}` : ""}<div class="sub">오류: ${esc(st.memo)}</div>${st.dead ? `<div class="sub">발행 스크립트가 쓰는 Meta(인스타) 앱 쪽 문제예요. 영상·계정 문제가 아니라서 앱 관리자가 복구해야 해요.</div>` : ""}</div>` : "";
  const chip = { bad:`<span class="chip bad">실패</span>`, warn:`<span class="chip warn">일부 안 올라감</span>`, good:`<span class="chip good">정상</span>` };
  const kst = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)} ${s.slice(11,16)}` : "–";
  $("#igBody").innerHTML = banner + `<div class="scroll"><table class="tbl igt"><thead><tr><th>인스타 계정</th><th>오늘(현지)</th><th>최근 7일</th><th>마지막 성공 (KST)</th><th>상태</th><th>최근 오류</th></tr></thead><tbody>${L.map(x=>`<tr><td><b>@${esc(x.ig)}</b><div class="sub">${esc(igCountry(x.a))} · ${x.tt!==x.ig ? `틱톡 ${esc(x.tt)} · ` : ""}${esc(x.a["담당자"]||"")}</div></td><td class="n">${x.tDone}/${x.tNeed}</td><td class="n">${x.wDone}/${x.wNeed}</td><td class="n">${kst(x.ok && x.ok.kst)}</td><td>${chip[x.lvl]}</td><td class="why">${x.lastFail ? `${esc(kst(x.lastFail.kst))} · ${esc(x.lastFail.memo||"이유 미기록")}` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="empty">인스타 사용 Y 계정이 없어요.</td></tr>`}</tbody></table></div>`
    + (off.length ? `<p class="sub" style="margin-top:8px">인스타 사용 N (틱톡은 운영 중): ${off.map(a=>`@${esc(a["인스타 계정"])}`).join(" · ")}</p>` : "");
}
/* ======================= 변수 테스트 ======================= */
const V = { loaded:false, loading:false, vars:[], own:[], accWho:{}, pers:{}, owner:"", aper:"w", sales:[], ads:[], defs:[], rows:[], fx:73, sel:null, at:"" };
/* 11/13: 성과보드와 같은 '최종본_raw_데이터' 기준 광고비(매출 난 날) → 소재·훅별 ROAS */
const adKey = u => postIdOf(u) || String(u||"").split("?")[0];
const adSum = (keys, from, to) => { let n = 0; V.ads.forEach(a=>{ if(keys.has(a.key) && (!from || a.date >= from) && (!to || a.date <= to)) n += a.krw; }); return n; };
const roasS = (k, ad) => ad > 0 ? `${Math.round(100*k/ad).toLocaleString()}%` : "–";
const WHO_ORDER = ["세은","은진","주아","유리"];
const wkInfo = ws => { const th = addDays(ws,3), we = addDays(ws,6), M = +th.slice(5,7), n = Math.ceil(+th.slice(8,10)/7);
  return { M, n, r: ws.slice(0,7)===we.slice(0,7) ? `${+ws.slice(8,10)}~${+we.slice(8,10)}일` : `${md(ws)}~${md(we)}` }; };
const wkName = ws => { const w = wkInfo(ws); return `${w.M}월 ${w.n}주차`; };
const isoDay = s => { const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(s||"")); return m ? `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}` : ""; };
const numOf = s => parseFloat(String(s||"").replace(/[^\d.\-]/g,"")) || 0;
const wonS = v => "₩" + Math.round(v).toLocaleString("ko-KR");
const manS = v => v >= 10000 ? `${(v/10000).toFixed(v >= 1e6 ? 0 : 1)}만원` : wonS(v);
const postIdOf = u => (/\/video\/(\d+)/.exec(u||"") || [])[1] || "";
const VAR_START = "2026-10-05", AUTO_START = "2026-11-02";
const RES = { "매출 발생":"good", "조회 양호":"warn", "미흡":"bad", "중단":"bad", "진행 중":"" };
const NEXT = { "유지":"good", "확산":"good", "승격":"acc", "교체":"warn", "중단":"bad", "결정 전":"" };

function parseVars(d){
  V.vars = table(d.vars).filter(r=>r["id"]).map(r=>({ id:r["id"], week:r["주차 시작일(월)"], who:r["담당자"], name:r["변수"], q:r["테스트 질문"], accs:r["계정"], result:r["결과"], views:r["최고 조회수"], next:r["다음"], memo:r["메모"], by:r["작성자"], at:r["작성시각"] }));
}
async function loadVars(force){
  if(V.loading || (V.loaded && !force)) return; V.loading = true;
  $("#varSales").innerHTML = `<li class="empty">매출 시트와 변수 기록을 읽는 중이에요…</li>`;
  try{
    const d = JSON.parse(await run("getVarData"));
    parseVars(d); V.fx = d.mxnKrw || 73; V.at = d.at;
    /* MX 환율: 그 달 1일 기준 (성과보드와 같음 · 10월 76 · 11월 11/1 70.95 · 12월 12/1 67.35) */
    const FXM = {"2026-10":76, "2026-11":70.95, "2026-12":67.35}, fxOn = dt => FXM[String(dt||"").slice(0,7)] || V.fx;
    V.own = table(d.own).filter(r=>r["담당자"]).map(r=>({ who:r["담당자"], accs:String(r["계정 (쉼표로 구분)"]||r["계정"]||"").split(/[,\s]+/).filter(Boolean) }));
    V.accWho = {}; V.own.forEach(o=>o.accs.forEach(a=>V.accWho[a]=o.who));
    const sv = table(d.sales);
    V.sales = sv.map(r=>{ const us = numOf(r["일자별_매출_US"]), mx = numOf(r["일자별_매출_MX"]), url = r["콘텐츠_url"]||"";
      return { date: isoDay(r["매출_발생일"]), acc: r["계정명"]||"", platform: r["플랫폼"]||"", url, post: postIdOf(url), us, mx, krw: us + mx*fxOn(isoDay(r["매출_발생일"])) }; }).filter(s=>s.date && s.krw);
    V.ads = (d.ads || []).map(r=>{ const [dt, c, acc, url, cost] = r; return { date: isoDay(dt), acc: acc||"", key: adKey(url), krw: (+cost||0) * (c==="MX" ? fxOn(isoDay(dt)) : 1) }; }).filter(a=>a.date && a.krw);
    V.defs = table(d.defs || []).filter(r=>r["주차 시작일(월)"] && r["번호"]).map(r=>({ week: isoDay(r["주차 시작일(월)"]), slot: String(r["번호"]).trim(), name: r["콘셉트"]||"", how: r["만드는 법 (영상 쪽 지시)"]||"", ctrl: /^y/i.test(r["대조군"]||""), memo: r["메모"]||"" }));
    V.pers = {}; V.persLive = !!(d.persona && d.persona.length); ((d.persona && d.persona.length) ? d.persona : PERS_DEFAULT).forEach(([acc, owner, axis, c])=>{ if(!acc) return; const o = { owner: owner || "미지정", axis: axis || "", c: c || "" }; V.pers[acc] = o; V.pers["~"+nAcc(acc)] = o; });
    /* 12/11: '축별 변수' 탭 = 노션 🎬 이번 주 변수 테스트 계획 (화 10시 반영) · 금 10시 중간 점검 · 월 10시 확정 */
    V.axv = table(d.axv || []).filter(r=>r["주차 시작일(월)"] && r["축"]).map(r=>({ week: isoDay(r["주차 시작일(월)"]), who: String(r["담당자"]||"").trim(), ax: String(r["축"]||"").trim(),
      plan: r["변수 (노션 🎬 이번 주 계획)"] || r["변수"] || "", pub: r["발행"]||"", sale: r["매출"]||"", next: r["다음"]||"", stage: r["단계"]||"", at: r["작성시각"]||"" }));
    V.rows = d.rows || []; V.loaded = true;
    renderVars();
  }catch(e){ $("#varSales").innerHTML = `<li class="empty">변수 기록이나 매출 시트를 읽지 못했어요. (${esc(e && e.message || e)})</li>`; }
  V.loading = false;
}
const whoOf = acc => V.accWho[acc] || "";
const rowByPost = () => { const m = {}; V.rows.forEach(r=>m[r.postId]=r); return m; };
function weeksShown(){ const t = todayKST(), last = addDays(weekStart(t), 7), out = []; for(let w = VAR_START; w <= last; w = addDays(w,7)) out.push(w); return out; }
function varOf(week, who){ return V.vars.find(v=>v.week===week && v.who===who); }
function weekAuto(week, who){
  const accs = (V.own.find(o=>o.who===who)||{accs:[]}).accs, end = addDays(week,6);
  let pub = 0; accs.forEach(a=>{ const p = ((S.agg[a]||{}).p)||{}; for(const d in p) if(d>=week && d<=end) pub += p[d]; });
  const RB = rowByPost(), posts = new Set(V.rows.filter(r=>accs.includes(r.acc) && (r.date||r.kstDate)>=week && (r.date||r.kstDate)<=end).map(r=>r.postId));
  let krw = 0, n = new Set(); V.sales.forEach(s=>{ if(posts.has(s.post)){ krw += s.krw; n.add(s.post); } });
  return { pub, krw, hits: n.size };
}
function renderVars(){
  if(!V.loaded) return;
  renderVarSales(); renderAuto();
}
/* ---------- 자동화 변수: 계정 × 주차 (발행 시트 기준, 홀수 번호 = A 문구 훅, 짝수 = B 할인율 훅) ---------- */
const varOfN = n => n ? (n % 2 ? "A" : "B") : "";
/* 11/16~: 계정당 하루 영상 1~4번 = 콘셉트 1~4 ('변수 테스트 기록' 시트 '변형' 탭). 그 전 주는 홀/짝 = 훅 A/B */
const NEW_START = "2026-11-16";
const varKey = r => { const n = +r.n || 0, d = r.date || r.kstDate || ""; if(!n) return ""; return d >= NEW_START ? "C" + (((n-1) % 4) + 1) : (n % 2 ? "A" : "B"); };
const keysFor = w => w >= NEW_START ? ["C1","C2","C3","C4"] : ["A","B"];
const defOf = (key, week) => { if(key[0] !== "C") return null; const L = V.defs.filter(d=>"C"+d.slot===key && d.week <= (week || "9999")).sort((a,b)=>a.week.localeCompare(b.week)); return L.pop() || null; };
const varName = (key, week) => key==="A" ? "문구 훅" : key==="B" ? "할인율 훅" : ((defOf(key, week)||{}).name || ("콘셉트 " + key.slice(1)));
const vBadge = key => key ? `<span class="abk ${key.toLowerCase()}">${key[0]==="C" ? key.slice(1) : key}</span>` : "";
const shortProd = s => String(s||"").replace(/^mixsoon\s+/i,"").replace(/\s*(Set|Duo|Trio)$/i, m=>m);
/* ---------- 12/1~: 운영자별 · 콘텐츠 축(밈/트렌드/매출) — 핸들별 페르소나 시트 '운영 담당'·'콘텐츠 축' 열 ---------- */
/* 12/4 기본값 = 핸들별 페르소나 시트 (서버가 시트를 읽어 오면 그걸 우선) */
const PERS_DEFAULT = [["by_valentina_55", "김세은", "매출", "US"], ["zoom.in.jumi", "김세은", "트렌드", "US"], ["nyla_vibe", "김세은", "트렌드", "US"], ["imdaisy111", "김세은", "매출", "US"], ["mae__bennett", "홍유리", "매출", "US"], ["seeyou.soondy", "홍유리", "트렌드", "US"], ["texturelab111", "홍유리", "매출", "US"], ["the.deal.counter", "홍유리", "매출", "US"], ["bareskin.stories", "양주아", "매출", "MX"], ["ximena____solis", "양주아", "트렌드", "MX"], ["shopwithevelyn", "양주아", "매출", "MX"], ["maddie.reyes25", "이현진", "TTS 리메이크", "US"], ["jakeyb.94", "이현진", "TTS 리메이크", "US"], ["itsbrookelynn_0", "이현진", "TTS 리메이크", "US"], ["tyler_does_stuff4", "이현진", "TTS 리메이크", "US"], ["hannahgracexo_", "이현진", "TTS 리메이크", "US"], ["ka.yla.marie", "이현진", "TTS 리메이크", "US"], ["_chris.orteo", "홍유리", "트렌드", "US"], ["emilyinbk_", "이현진", "TTS 리메이크", "US"], ["ave_rynguyen", "홍유리", "트렌드", "US"], ["soph.daily3", "이현진", "TTS 리메이크", "US"], ["marcus.lifts77", "김세은", "밈", "US"], ["lexi.inthe.city", "김세은", "밈", "US"], ["danny.c.review0", "김세은", "매출", "US"], ["vale.hdz68", "양주아", "트렌드", "MX"], ["cami_rdz.03", "양주아", "밈", "MX"], ["fer_rmrz.02", "김세은", "밈", "MX"], ["vale_grcia.m", "홍유리", "밈", "MX"], ["dani_schz.99", "김세은", "밈", "MX"], ["andre_gnzlz.m", "양주아", "밈", "MX"], ["sofi_mrls.00", "양주아", "밈", "MX"], ["mari_prz.01", "양주아", "밈", "MX"], ["lucii.hdz_", "양주아", "매출", "MX"], ["ale.vzqz.98", "양주아", "트렌드", "MX"], ["camila.velvetkin", "김세은", "트렌드", "MX"], ["regi.cstll.02", "홍유리", "밈", "MX"], ["daniela.dewmx", "김세은", "트렌드", "MX"], ["paloma.glazed", "홍유리", "트렌드", "MX"], ["las.reinasol", "홍유리", "밈", "MX"], ["renata.dewlab4", "홍유리", "매출", "MX"], ["sofia.glowrita", "양주아", "트렌드", "MX"]];
const AXIS_START = "2026-12-01";
const OWN_ORDER = ["김세은","홍유리","양주아","이현진"];
const AX = { "밈":{ic:"😂",cls:"meme",col:"밈"}, "트렌드":{ic:"🔥",cls:"trend",col:"트렌드"}, "매출":{ic:"💰",cls:"sale",col:"매출"}, "TTS 리메이크":{ic:"🎬",cls:"tts",col:"TTS 리메이크"} };
const AX_COLS = ["밈","트렌드","매출","TTS 리메이크"];
const nAcc = s => String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const ACC_ALIAS = { "seeyousoondi":"seeyou.soondy" };
const persOf = acc => V.pers[acc] || V.pers["~"+nAcc(acc)] || V.pers[ACC_ALIAS[acc]] || null;
const axisOf = acc => (persOf(acc)||{}).axis || "";
const axBadge = ax => { const a = AX[ax]; return a ? `<span class="axb ${a.cls}">${a.ic} ${esc(a.sub || ax)}</span>` : (ax ? `<span class="axb">${esc(ax)}</span>` : `<span class="axb none">축 없음</span>`); };
const ownersOf = accs => { const s = new Set(accs.map(ownerOf)); return [...OWN_ORDER.filter(o=>s.has(o)), ...[...s].filter(o=>!OWN_ORDER.includes(o)).sort(whoSort)]; };
function axPeriod(){ const t = todayKST(), w = weekStart(t);
  if(V.aper === "pw") return [addDays(w,-7), addDays(w,-1), `지난 주 · ${wkName(addDays(w,-7))} (${md(addDays(w,-7))}~${md(addDays(w,-1))}) · 끝난 주`];
  if(V.aper === "all") return [AXIS_START, t, `${md(AXIS_START)}부터`];
  return [w < AXIS_START ? AXIS_START : w, addDays(w,6), `이번 주 · ${wkName(w)} (${md(w)}~${md(addDays(w,6))}) · 진행 중`]; }
function axStat(accs, rows, salesBy, from, to){
  /* 매출·광고비는 매출 시트 날짜 기준으로 계정별 합산 (작업장 발행 G 계정도 포함), 발행은 발행 시트 */
  const N = new Set(accs.map(nAcc)), o = { accs: accs.length, n:0, pub:0, hit:0, krw:0, ad:0, by:{}, posts:new Set() };
  const back = {}; accs.forEach(a=>back[nAcc(a)] = a);
  /* 12/11: 변수 테스트 매출 = 그 기간에 올린 영상에서 난 매출만 (틱톡 영상 ID 안의 게시 시각으로 판단). 예전에 올린 영상 매출은 o.old로 따로 */
  o.old = 0; o.oldBy = {};
  V.sales.forEach(s=>{ const k = nAcc(s.acc); if(!N.has(k) || s.date < from || s.date > to) return; const pd = postDay(s.post);
    if(!pd || pd < from || pd > to){ o.old += s.krw; o.oldBy[back[k]] = (o.oldBy[back[k]]||0) + s.krw; return; }
    o.krw += s.krw; o.posts.add(s.post || s.url); o.by[back[k]] = (o.by[back[k]]||0) + s.krw; });
  V.ads.forEach(a=>{ const pd = postDay(a.key); if(N.has(nAcc(a.acc)) && a.date >= from && a.date <= to && pd && pd >= from && pd <= to) o.ad += a.krw; });
  rows.forEach(r=>{ if(!accs.includes(r.acc) || r.date < from || r.date > to) return; o.n++; if(/발행완료/.test(r.status)) o.pub++; });
  o.hit = o.posts.size; return o; }
const axLine = o => `계정 ${o.accs} · 발행 ${o.pub}${o.n > o.pub ? `/${o.n}` : ""} · 매출 소재 ${o.hit}${o.ad ? ` · ROAS <b>${roasS(o.krw, o.ad)}</b>` : ""}${o.old ? `<span class="axold">이전에 올린 영상 매출 ${manS(o.old)} · 변수 결과에서 뺌</span>` : ""}`;
/* 틱톡 영상 ID → 게시일 (KST). ID 앞 32비트 = 게시 시각(초) */
const postDay = id => { if(!/^\d{15,20}$/.test(id||"")) return ""; try { const sec = Number(BigInt(id) >> 32n); return sec > 1.5e9 ? new Date((sec + 9*3600)*1000).toISOString().slice(0,10) : ""; } catch(e){ return ""; } };
const axvOf = (own, ax, week) => (V.axv||[]).find(r=>r.week===week && r.ax===ax && own && (own===r.who || own.endsWith(r.who)));
const axvWeek = () => { const t = todayKST(), w = weekStart(t); return V.aper === "pw" ? addDays(w,-7) : w; };
function axvHTML(own, ax, compact){
  const w = axvWeek(), r = axvOf(own, ax, w); if(!r) return "";
  const t = todayKST(), fri = addDays(w,4), plan = r.plan && !/^\(미작성\)$/.test(r.plan) ? r.plan : "";
  const st = /^확정/.test(r.stage) || (!r.stage && w < weekStart(t) && (r.pub || r.sale)) ? `<span class="axst fix">확정</span>` : /^중간/.test(r.stage) ? `<span class="axst mid">금 중간 점검</span>` : (t >= fri && w === weekStart(t) ? `<span class="axst mid">중간 점검 중 · ${md(addDays(w,7))}(월) 확정</span>` : `<span class="axst">이번 주 진행 중 · ${md(addDays(w,7))}(월) 확정</span>`);
  const res = (r.pub || r.sale) ? `<div class="axres">${esc([r.pub, r.sale && "매출 " + r.sale].filter(Boolean).join(" · "))}</div>` : "";
  return `<div class="axv${compact ? " c" : ""}"><div>🎬 ${plan ? esc(plan) : `<span class="na">노션 🎬 미작성</span>`} ${st}</div>${res}${r.next && !compact ? `<div class="axres">다음 : ${esc(r.next)}</div>` : ""}</div>`;
}
function renderAuto(){
  const t = todayKST(), W = []; for(let w = AUTO_START; w <= weekStart(t); w = addDays(w,7)) W.push(w);
  const salesBy = {}; V.sales.forEach(s=>{ if(s.post) salesBy[s.post] = (salesBy[s.post]||0) + s.krw; });
  const useOf = acc => ((S.accounts.find(x=>x["계정"]===acc)||{})["사용"]||"").trim().toUpperCase();
  const ai = S.accounts.filter(a=>/^[YG]$/.test((a["사용"]||"").trim().toUpperCase()) && !isManual(a) && inCountry(a["계정"])).map(a=>a["계정"]);
  const rows = V.rows.filter(r=>ai.includes(r.acc) && r.date >= AUTO_START);
  const owners = ownersOf(ai); if(V.owner && !owners.includes(V.owner)) V.owner = "";
  const [from, to, plabel] = axPeriod();
  /* 위: 운영자 · 기간 선택 */
  $("#ownSeg").innerHTML = [["","전체"], ...owners.map(o=>[o,o])].map(([k,l])=>`<button data-o="${esc(k)}" aria-pressed="${(V.owner||"")===k}">${esc(l)}</button>`).join("");
  $("#ownSeg").querySelectorAll("button").forEach(b=>b.onclick = () => { V.owner = b.dataset.o; V.asel = null; V.ascrolled = false; renderAuto(); });
  $("#perSeg").innerHTML = [["w","이번 주"],["pw","지난 주"],["all",`${md(AXIS_START)}부터`]].map(([k,l])=>`<button data-p="${k}" aria-pressed="${(V.aper||"w")===k}">${l}</button>`).join("");
  $("#perSeg").querySelectorAll("button").forEach(b=>b.onclick = () => { V.aper = b.dataset.p; renderAuto(); });
  if(!Object.keys(V.pers).length){ $("#abSum").innerHTML = `<div class="tile"><div class="sub">핸들별 페르소나 시트를 읽지 못해서 운영자·콘텐츠 축을 나눌 수 없어요.</div></div>`; }
  else if(!V.owner){
    /* 전체: 운영자 × 축 표 */
    const cell = (accs, own, col) => { if(!accs.length) return `<td class="na">–</td>`; const o = axStat(accs, rows, salesBy, from, to);
      return `<td><div class="am">${o.krw ? manS(o.krw) : "₩0"}</div><div class="sub">${axLine(o)}</div>${V.aper === "all" ? "" : axvHTML(own, col, true)}</td>`; };
    const colAccs = (own, col) => ai.filter(a=>ownerOf(a)===own && (AX[axisOf(a)]||{}).col===col);
    let h = `<table class="oxt"><thead><tr><th>운영자 · ${esc(plabel)}</th>${AX_COLS.map(c=>`<th>${AX[c].ic} ${c}</th>`).join("")}<th>합계</th></tr></thead><tbody>`;
    owners.forEach(own=>{ const mine = ai.filter(a=>ownerOf(a)===own), tot = axStat(mine, rows, salesBy, from, to);
      h += `<tr><th><button class="olink" data-o="${esc(own)}">${esc(own)}</button><small>계정 ${mine.length}개</small></th>${AX_COLS.map(c=>cell(colAccs(own,c), own, c)).join("")}<td class="tot"><div class="am">${tot.krw ? manS(tot.krw) : "₩0"}</div><div class="sub">발행 ${tot.pub}${tot.ad ? ` · ROAS <b>${roasS(tot.krw, tot.ad)}</b>` : ""}</div></td></tr>`; });
    const all = axStat(ai, rows, salesBy, from, to);
    h += `</tbody><tfoot><tr><th>합계</th>${AX_COLS.map(c=>{ const L = ai.filter(a=>(AX[axisOf(a)]||{}).col===c), o = axStat(L, rows, salesBy, from, to); return `<td><div class="am">${o.krw ? manS(o.krw) : "₩0"}</div><div class="sub">계정 ${o.accs} · 발행 ${o.pub}${o.ad ? ` · ROAS <b>${roasS(o.krw, o.ad)}</b>` : ""}</div></td>`; }).join("")}<td class="tot"><div class="am">${all.krw ? manS(all.krw) : "₩0"}</div><div class="sub">발행 ${all.pub}${all.ad ? ` · ROAS <b>${roasS(all.krw, all.ad)}</b>` : ""}</div></td></tr></tfoot></table>`;
    $("#abSum").innerHTML = `<div class="scroll">${h}</div>`;
    $("#abSum").querySelectorAll(".olink").forEach(b=>b.onclick = () => { V.owner = b.dataset.o; V.asel = null; V.ascrolled = false; renderAuto(); });
  } else {
    /* 운영자 한 명: 축별 카드 */
    const mine = ai.filter(a=>ownerOf(a)===V.owner), axes = Object.keys(AX).filter(x=>mine.some(a=>axisOf(a)===x));
    if(mine.some(a=>!AX[axisOf(a)])) axes.push("");
    $("#abSum").innerHTML = `<div class="axcards">${axes.map(ax=>{ const accs = mine.filter(a=>axisOf(a)===ax || (!ax && !AX[axisOf(a)])), o = axStat(accs, rows, salesBy, from, to);
      const top = Math.max(0, ...accs.map(a=>o.by[a]||0));
      return `<div class="tile axc ${(AX[ax]||{}).cls||""}"><div class="lbl">${axBadge(ax)} <span class="sub">${esc(plabel)}</span></div><div class="num">${o.krw ? manS(o.krw) : "₩0"}</div><div class="sub">${axLine(o)}</div>${V.aper === "all" ? "" : axvHTML(V.owner, ax, false)}
        <ul class="axacc">${accs.slice().sort((a,b)=>(o.by[b]||0)-(o.by[a]||0) || a.localeCompare(b)).map(a=>`<li><span>${esc(a)} <small>${esc(countryOf(a))}</small></span><span class="n">${o.by[a] ? `${o.by[a]===top ? "🏆 " : ""}${manS(o.by[a])}` : "–"}</span></li>`).join("")}</ul></div>`; }).join("")}</div>`;
  }
  /* 아래: 계정 × 주차 (운영자 → 축 순으로 묶음) */
  const shown = (V.owner ? ai.filter(a=>ownerOf(a)===V.owner) : ai).slice();
  const axIdx = a => { const i = Object.keys(AX).indexOf(axisOf(a)); return i < 0 ? 9 : i; };
  shown.sort((a,b)=>owners.indexOf(ownerOf(a))-owners.indexOf(ownerOf(b)) || axIdx(a)-axIdx(b) || countryOf(a).localeCompare(countryOf(b)) || a.localeCompare(b));
  const g = $("#autoMap"); g.style.gridTemplateColumns = `170px repeat(${W.length}, 230px)`;
  let h = `<div class="stk"></div>` + W.map(w=>`<div class="vh"><b>${esc(wkName(w))}</b>${esc(wkInfo(w).r)}${w===weekStart(t)?" · 이번 주":""}</div>`).join("");
  let prevO = null, prevA = null;
  shown.forEach(acc=>{
    const own = ownerOf(acc), ax = axisOf(acc);
    if(!V.owner && own !== prevO){ h += `<div class="ghd own"><span>${esc(own)} <small>${shown.filter(a=>ownerOf(a)===own).length}개 계정</small></span></div>`; prevA = null; }
    if(ax !== prevA || own !== prevO){ h += `<div class="ghd ax"><span>${axBadge(ax)}</span></div>`; }
    prevO = own; prevA = ax;
    h += `<div class="who stk">${esc(acc)}<small>${esc(countryOf(acc))}${useOf(acc)==="G" ? " · 작업장" : ""}</small></div>`;
    W.forEach(w=>{
      const end = addDays(w,6), R = rows.filter(r=>r.acc===acc && r.date>=w && r.date<=end), sel = V.asel && V.asel.acc===acc && V.asel.week===w;
      if(!R.length){
        if(useOf(acc)==="G"){ const k = nAcc(acc); let kr = 0; V.sales.forEach(s=>{ if(nAcc(s.acc)===k && s.date>=w && s.date<=end) kr += s.krw; });
          h += `<div class="ac g${kr ? " win" : ""}"><span class="sub">작업장 발행 · 발행 시트 밖</span><span class="tot">${kr ? `매출 <b>${manS(kr)}</b>` : (w > todayKST() ? "아직 전" : "매출 없음")}</span></div>`; return; }
        h += `<div class="ac off"><span class="sub">이 주 영상 없음</span></div>`; return; }
      const C = {}; R.forEach(r=>{ const k = r.pid || r.file; const c = C[k] = C[k] || { name: shortProd(r.product) || ("상품 " + String(r.pid).slice(-5)), A:{n:0,k:0}, B:{n:0,k:0} }; const v = varOfN(r.n); if(c[v]){ c[v].n++; c[v].k += salesBy[r.postId]||0; } });
      const tot = R.reduce((n,r)=>n+(salesBy[r.postId]||0),0), pub = R.filter(r=>/발행완료/.test(r.status)).length, adw = tot ? adSum(new Set(R.filter(r=>salesBy[r.postId]).map(r=>r.postId))) : 0;
      const lines = w >= NEW_START ? keysFor(w).map(k=>{ const L = R.filter(r=>varKey(r)===k), kk = L.reduce((n,r)=>n+(salesBy[r.postId]||0),0);
          return L.length ? `<span class="pn" title="${esc(varName(k, w))}">${vBadge(k)}${esc(varName(k, w))}</span><span class="ab">${L.length}${kk ? `·<b>${manS(kk)}</b>` : ""}</span>` : ""; }).join("")
        : Object.values(C).sort((a,b)=>(b.A.k+b.B.k)-(a.A.k+a.B.k)).slice(0,4).map(c=>{
        const ab = v => c[v].n ? `<span class="abk ${v.toLowerCase()}">${v}</span>${c[v].n}${c[v].k ? `·<b>${manS(c[v].k)}</b>` : ""}` : "";
        return `<span class="pn" title="${esc(c.name)}">${esc(c.name)}</span><span class="ab">${ab("A")} ${ab("B")}</span>`; }).join("");
      const more = w < NEW_START && Object.keys(C).length > 4 ? `<span class="sub">외 ${Object.keys(C).length-4}개 콘셉트</span>` : "";
      h += `<button class="ac ${tot ? "win" : "none"}" data-acc="${esc(acc)}" data-w="${w}" aria-pressed="${sel}"><span class="cp">${lines}</span>${more}<span class="tot">영상 ${R.length}개 · 발행 ${pub} · ${tot ? `매출 <b>${manS(tot)}</b>${adw ? ` · ROAS ${roasS(tot, adw)}` : ""}` : (w===weekStart(t) ? "진행 중" : "매출 없음")}</span></button>`;
    });
  });
  if(!shown.length) h += `<div class="ghd"><span class="sub">이 운영자에게 연결된 자동화 계정이 없어요.</span></div>`;
  g.innerHTML = h;
  g.querySelectorAll("button.ac").forEach(b=>b.onclick = () => { V.asel = { acc:b.dataset.acc, week:b.dataset.w }; renderAuto(); renderAutoDetail(); $("#autoDetail").scrollIntoView({behavior:"smooth", block:"nearest"}); });
  if(!V.ascrolled){ const wr = $("#autoWrap"); wr.scrollLeft = wr.scrollWidth; V.ascrolled = true; }
  renderAutoDetail();
}
function renderAutoDetail(){
  const box = $("#autoDetail"); if(!V.asel){ box.hidden = true; return; }
  const { acc, week } = V.asel, end = addDays(week,6), salesBy = {}; V.sales.forEach(s=>{ if(s.post) salesBy[s.post] = (salesBy[s.post]||0) + s.krw; });
  const R = V.rows.filter(r=>r.acc===acc && r.date>=week && r.date<=end).sort((a,b)=>a.date.localeCompare(b.date) || a.n-b.n);
  box.hidden = false;
  box.innerHTML = `<div class="panel" style="background:var(--bg)"><div class="row" style="justify-content:space-between"><b>${esc(acc)} · ${esc(wkName(week))} (${esc(wkInfo(week).r)})</b><button class="ghost" id="adClose">닫기</button></div>
    <div class="scroll"><table class="tbl" style="margin-top:8px"><thead><tr><th>발행일</th><th>${week >= NEW_START ? "콘셉트" : "훅"}</th><th>제품 · 캡션 첫 줄</th><th>상태</th><th style="text-align:right">매출</th><th style="text-align:right">광고비</th><th style="text-align:right">ROAS</th></tr></thead><tbody>${R.map(r=>{
      const v = varKey(r), k = salesBy[r.postId]||0, ad = k && r.postId ? adSum(new Set([r.postId])) : 0, url = r.postId ? `https://www.tiktok.com/@${r.acc}/video/${r.postId}` : "";
      return `<tr><td class="n">${md(r.date)}</td><td>${v ? `${vBadge(v)}${esc(varName(v, week))}` : ""}</td><td>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><span class="go">↗</span>` : ""}<b>${esc(shortProd(r.product)||r.file)}</b> · <span class="sub">${esc(r.hook||"")}</span>${url ? "</a>" : ""}</td><td>${esc(r.status||"")}</td><td class="n" style="text-align:right">${k ? wonS(k) : "–"}</td><td class="n" style="text-align:right">${ad ? wonS(ad) : "–"}</td><td class="n" style="text-align:right">${k && ad ? roasS(k, ad) : "–"}</td></tr>`; }).join("") || `<tr><td colspan="7" class="empty">영상이 없어요.</td></tr>`}</tbody></table></div></div>`;
  $("#adClose").onclick = () => { V.asel = null; renderAuto(); };
}

function renderVarSales(){
  const from = "2026-11-01", RB = rowByPost(), by = {};
  V.sales.filter(s=>s.date >= from && inCountry(s.acc)).forEach(s=>{
    const k = s.post || s.url || (s.acc+s.date); const o = by[k] = by[k] || { k, acc:s.acc, url:s.url, platform:s.platform, krw:0, us:0, mx:0, days:new Set(), last:"" };
    o.krw += s.krw; o.us += s.us; o.mx += s.mx; o.days.add(s.date); if(s.date > o.last) o.last = s.date; });
  const L = Object.values(by).sort((a,b)=>b.krw-a.krw), tot = L.reduce((n,o)=>n+o.krw,0);
  L.forEach(o=>{ o.ad = adSum(new Set([adKey(o.url) || o.k]), from); });
  const adT = L.reduce((n,o)=>n+o.ad,0);
  $("#varSalesSub").textContent = `${L.length}개 소재 · 매출 ${manS(tot)}${adT ? ` · 광고비 ${manS(adT)} · ROAS ${roasS(tot, adT)}` : ""} (MX 페소는 원화로 바꿔 더함) · 매출 시트 '최종본_raw_데이터' 기준`;
  $("#varSales").innerHTML = L.length ? L.map(o=>{
    const r = RB[o.k], pw = r ? weekStart(r.date || r.kstDate) : "", hv = r ? varKey(r) : "";
    const title = r ? (r.hook || r.product || r.file) : `${o.platform === "instagram" ? "인스타그램" : "틱톡"} 게시물${o.k && /^\d{6,}$/.test(o.k) ? " …" + o.k.slice(-6) : ""}`;
    const tags = [ r ? `<span class="chip acc">자동 발행 · ${md(r.date || r.kstDate)}</span>` : `<span class="chip mute">10월 이전·수동 게시</span>`,
      o.days.size >= 2 ? `<span class="chip good">${o.days.size}일 매출</span>` : "",
      r ? `<span class="chip">${esc(wkName(pw))} 변수 소재</span>` : "", hv ? `${vBadge(hv)}<span class="sub">${esc(varName(hv, pw))}</span>` : "" ].join(" ");
    return `<li class="srow"><div class="t">${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener"><span class="go">↗</span>${esc(title)}</a>` : esc(title)}</div>
      <div class="amt">${manS(o.krw)}<small>${o.mx ? "$"+o.mx.toLocaleString("en-US",{maximumFractionDigits:2})+" MX" : ""}${o.us && o.mx ? " · " : ""}${o.us ? wonS(o.us)+" US" : ""}</small></div>
      <div class="m">${esc(o.acc)}${r && r.product ? " · "+esc(r.product) : ""} · 마지막 매출 ${md(o.last)}${o.ad ? ` · 광고비 ${manS(o.ad)} · <b>ROAS ${roasS(o.krw, o.ad)}</b>` : ""} &nbsp;${tags}</div></li>`; }).join("")
    : `<li class="empty">11월에는 아직 매출 난 소재가 없어요.</li>`;
}
function renderVarMap(){
  const W = weeksShown(), t = weekStart(todayKST()), whos = [...new Set([...WHO_ORDER.filter(w=>V.own.some(o=>o.who===w)), ...V.own.map(o=>o.who)])];
  const g = $("#varMap"); g.style.gridTemplateColumns = `120px repeat(${W.length}, 200px)`;
  let h = `<div class="stk"></div>` + W.map((w,i)=>`<div class="vh"><b>${esc(wkName(w))}</b>${esc(wkInfo(w).r)}${w < AUTO_START ? ` · ${i+1}차` : ""}</div>`).join("");
  whos.forEach(who=>{
    h += `<div class="who stk">${esc(who)}<small>${esc(((V.own.find(o=>o.who===who)||{}).accs||[]).join(" · "))}</small></div>`;
    W.forEach(w=>{
      const v = varOf(w, who), a = w >= AUTO_START ? weekAuto(w, who) : null, sel = V.sel && V.sel.week===w && V.sel.who===who;
      const auto = a ? `<div class="auto">발행 <b>${a.pub}</b>개 · ${a.krw ? `매출 <b>${manS(a.krw)}</b> (${a.hits}개 영상)` : (w > t ? "아직 전" : "매출 아직 없음")}</div>` : "";
      if(!v){ h += `<button class="vc empty-c${w===t?" now":""}" data-w="${w}" data-who="${esc(who)}" aria-pressed="${sel}"><span>+ 변수 입력</span>${auto}</button>`; return; }
      const rc = RES[v.result] || "", nc = NEXT[v.next] ?? "";
      h += `<button class="vc${rc?" r-"+rc:""}${w===t?" now":""}" data-w="${w}" data-who="${esc(who)}" aria-pressed="${sel}">
        <span class="vn">${esc(v.name || "(변수 이름 없음)")}</span>
        <span class="va">${esc(v.accs || "")}</span>
        <span class="vrow2">${v.result ? `<span class="chip ${rc}">${esc(v.result)}</span>` : ""}${v.views ? `<span class="vnum">${Number(v.views).toLocaleString()}회</span>` : ""}</span>
        ${v.next ? `<span class="vrow2"><span class="sub">다음</span><span class="chip ${nc}">${esc(v.next)}</span></span>` : ""}${auto}</button>`;
    });
  });
  g.innerHTML = h;
  g.querySelectorAll(".vc").forEach(b=>b.onclick = () => { V.sel = { week:b.dataset.w, who:b.dataset.who }; renderVarMap(); renderVarEdit(); $("#varEdit").scrollIntoView({behavior:"smooth", block:"nearest"}); });
  if(!V.scrolled){ const wrap = $("#varMapWrap"); wrap.scrollLeft = wrap.scrollWidth; V.scrolled = true; }
}
function renderVarEdit(){
  const box = $("#varEdit"); if(!V.sel){ box.hidden = true; return; }
  const { week, who } = V.sel, v = varOf(week, who) || {}, accDef = ((V.own.find(o=>o.who===who)||{}).accs||[]).join(", ");
  const opt = (list, cur) => list.map(x=>`<option ${x===cur?"selected":""}>${esc(x)}</option>`).join("");
  box.hidden = false;
  box.innerHTML = `<div class="panel" style="background:var(--bg)">
    <div class="row" style="justify-content:space-between"><b>${esc(who)} · ${esc(wkName(week))} (${esc(wkInfo(week).r)})</b><span class="sub">${v.at ? `마지막 저장 ${esc(v.by||"")} · ${esc(String(v.at).slice(0,16).replace("T"," "))}` : "아직 기록 없음"}</span></div>
    <div class="vedit" style="margin-top:10px">
      <label>변수 (이번 주에 바꾼 것 하나)<input type="text" id="vName" value="${esc(v.name||"")}" placeholder="예: 루틴 + CTA"></label>
      <label>테스트 질문<input type="text" id="vQ" value="${esc(v.q||"")}" placeholder="예: 사용 순서를 보여주면 구매로 이어질까?"></label>
      <label>계정<input type="text" id="vAccs" value="${esc(v.accs||accDef)}"></label>
      <label>결과<select id="vResult">${opt(["진행 중","매출 발생","조회 양호","미흡","중단"], v.result||"진행 중")}</select></label>
      <label>최고 조회수<input type="text" id="vViews" value="${esc(v.views||"")}" placeholder="숫자만"></label>
      <label>다음<select id="vNext">${opt(["결정 전","유지","승격","교체","중단","확산"], v.next||"결정 전")}</select></label>
    </div>
    <label class="sub" style="display:grid;gap:4px;margin-top:10px">메모<textarea id="vMemo">${esc(v.memo||"")}</textarea></label>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><span class="sub" id="vMsg"></span><button id="vCancel" class="ghost">닫기</button><button id="vSave" class="primary">저장</button></div>
  </div>`;
  $("#vCancel").onclick = () => { V.sel = null; renderVarMap(); renderVarEdit(); };
  $("#vSave").onclick = async () => {
    const btn = $("#vSave"); btn.disabled = true; $("#vMsg").textContent = "저장하는 중…";
    try{
      const res = JSON.parse(await run("saveVar", JSON.stringify({ week, who, base: v.at || "", name: $("#vName").value.trim(), q: $("#vQ").value.trim(), accs: $("#vAccs").value.trim(),
        result: $("#vResult").value, views: $("#vViews").value.replace(/[^\d]/g,""), next: $("#vNext").value, memo: $("#vMemo").value.trim() })));
      parseVars({ vars: res.vars });
      if(res.conflict){ renderVarMap(); renderVarEdit(); $("#vMsg").textContent = "그 사이 다른 분이 이 칸을 고쳤어요. 최신 내용을 불러왔으니 확인하고 다시 저장해 주세요."; return; }
      renderVarMap(); renderVarEdit(); $("#vMsg").textContent = "저장했어요.";
    }catch(e){ $("#vMsg").textContent = "저장하지 못했어요: " + (e && e.message || e); btn.disabled = false; }
  };
}
$("#varReload").onclick = () => loadVars(true);
renderClocks(); setInterval(renderClocks, 30000);
/* ---------- 목차 (옆 여백 · 좁은 화면은 오른쪽 아래 '목차' 버튼) ---------- */
function buildToc(items){
  let nav = document.querySelector(".toc"); if(nav) nav.remove(); let btn = document.querySelector(".tocbtn"); if(btn) btn.remove();
  nav = document.createElement("nav"); nav.className = "toc"; nav.setAttribute("aria-label","목차");
  nav.innerHTML = `<div class="tt">목차</div>` + items.map((it,i)=>`<a data-i="${i}">${it.label}</a>`).join("");
  btn = document.createElement("button"); btn.className = "tocbtn"; btn.type = "button"; btn.textContent = "목차";
  btn.onclick = () => nav.classList.toggle("open");
  document.body.append(nav, btn);
  const links = [...nav.querySelectorAll("a")];
  links.forEach(a=>a.onclick = () => { const it = items[+a.dataset.i]; if(it.go) it.go(); const el = it.el && it.el(); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); nav.classList.remove("open"); });
  const sync = () => {
    items.forEach((it,i)=>{ const el = it.el && it.el(); links[i].hidden = !it.always && !!it.el && (!el || el.hidden || (el.offsetParent === null && !it.go)); });
    let cur = -1; items.forEach((it,i)=>{ const el = it.el && it.el(); if(el && el.offsetParent !== null && el.getBoundingClientRect().top < 140) cur = i; });
    if(cur < 0) cur = items.findIndex((it,i)=>{ const el = it.el && it.el(); return !links[i].hidden && el && el.offsetParent !== null; });
    links.forEach((a,i)=>a.setAttribute("aria-current", i===cur));
  };
  addEventListener("scroll", sync, {passive:true}); addEventListener("resize", sync); setInterval(sync, 1500); sync();
}
const toStatus = () => { if(view !== "status") route("status"); };
buildToc([
  {label:"자동화 발행 현황", el:()=>$('section[data-view="status"]'), go:toStatus},
  {label:"캘린더", el:()=>$("#calPanel"), go:toStatus},
  {label:"계정별 진행", el:()=>$("#weekPanel"), go:toStatus},
  {label:"영상 · 피드백", el:()=>$('section[data-view="videos"]'), go:()=>route("videos"), always:true},
  {label:"자동화 변수", el:()=>$("#autoPanel"), go:()=>route("vars")},
  {label:"11월 매출 소재", el:()=>$("#varSalesPanel"), go:()=>route("vars")},
  {label:"판정 기준", el:()=>$("#varRulesPanel"), go:()=>route("vars")},
]);
function stamp(at){ $("#live").textContent = at ? `피드백 ${when(at)} 기준 · 20초마다 새로 읽어요` : ""; }
async function poll(){
  if(document.hidden || !S.loaded || S.saving) return;
  try{
    const d = JSON.parse(await run("getFeedback"));
    applyFb(d.fb || {}); if(d.notes && !S.noteEdit){ const ch = JSON.stringify(d.notes) !== JSON.stringify(S.notes); S.notes = d.notes; if(ch && S.loaded){ renderCal(); renderDay(); } } stamp(d.at);
  }catch(e){}
}
function applyFb(fb){
  const before = S.sel && S.fb[S.sel] ? S.fb[S.sel].at : "";
  S.fb = fb; renderList();
  const after = S.sel && S.fb[S.sel] ? S.fb[S.sel].at : "";
  if(S.sel && before !== after){
    if(S.fbEdit[S.sel] && S.draft[S.sel]){ const m=$("#fbMsg"); if(m) m.textContent="다른 분이 방금 이 영상 피드백을 저장했어요. 지금 저장하면 막혀요. 취소하고 그분 내용을 먼저 확인해 주세요."; }
    else { delete S.fbEdit[S.sel]; renderDetail(); }
  }
}
setInterval(poll, 20000);
document.addEventListener("visibilitychange", () => { if(!document.hidden) poll(); });

/* ---------- videos view ---------- */
function exclChip(r){
  return r.out ? `<span class="chip gray" title="드라이브에서 날짜 폴더 밖으로 빠짐: ${esc(r.out)}">빠짐</span>` : r.excluded ? `<span class="chip gray" title="시트에서 제외 체크됨">제외</span>` : "";
}
function pubChip(r){
  const m = {"발행완료":"good","예약됨":"acc","발행중":"acc","대기":"","실패":"bad","보류":"bad"}[r.status];
  return `<span class="chip ${m??""}">${esc(r.status||"–")}</span>`;
}
function fillFilters(){
  const rs0 = S.rows.filter(r=>r.file && inCountry(r.acc));
  const fw=$("#fWho"), keepW=fw.value;
  const whos = [...new Set(rs0.map(r=>ownerOf(r.acc)))].sort(whoSort);
  fw.innerHTML = `<option value="">전체 담당자</option>` + whos.map(w=>`<option value="${esc(w)}">${esc(w)} (${new Set(rs0.filter(r=>ownerOf(r.acc)===w).map(r=>r.acc)).size}개 계정)</option>`).join("");
  if(whos.includes(keepW)) fw.value = keepW;
  const rs = rs0.filter(r=>!fw.value || ownerOf(r.acc)===fw.value);
  const dates = [...new Set(rs.map(r=>r.date))].filter(Boolean).sort().reverse();
  const accs = [...new Set(rs.map(r=>r.acc))].sort();
  const fd=$("#fDate"), fa=$("#fAcc"), keepD=fd.value, keepA=fa.value;
  const t=todayKST(), def = dates.includes(t) ? t : dates[0];
  fd.innerHTML = dates.map(d=>`<option value="${d}">${md(d)}${d===t?" (오늘)":""}</option>`).join("");
  fa.innerHTML = `<option value="">전체 계정</option>` + accs.map(a=>`<option value="${esc(a)}">${esc(a)}</option>`).join("");
  fd.value = dates.includes(keepD) ? keepD : (def||""); if(accs.includes(keepA)) fa.value=keepA;
}
["fDate","fAcc","fFb","fExcl"].forEach(id=>document.getElementById(id).addEventListener("change", renderList));
document.getElementById("fWho").addEventListener("change", ()=>{ fillFilters(); renderList(); });
function renderWhoAccs(){
  const box=$("#fWhoAccs"), w=$("#fWho").value; if(!box) return;
  if(!w){ box.innerHTML=""; return; }
  const own = S.accounts.filter(a=>ownerOf(a["계정"])===w && inCountry(a["계정"]));
  const on = own.filter(a=>(a["사용"]||"").toUpperCase()!=="N");
  box.innerHTML = `<b>${esc(w)}</b> 담당 ${on.length}개 계정 · ` + on.map(a=>`<button type="button" class="tiny" data-acc="${esc(a["계정"])}" aria-pressed="${$("#fAcc").value===a["계정"]}">${esc(a["국가"]||"")} ${esc(a["계정"])}</button>`).join(" ");
  box.querySelectorAll("button[data-acc]").forEach(b=>b.onclick=()=>{ const fa=$("#fAcc"); fa.value = fa.value===b.dataset.acc ? "" : b.dataset.acc; renderList(); });
}
/* 11/25: 제외 체크된 줄 · 날짜 폴더 밖(_제외 등)으로 뺀 영상은 기본으로 숨김 */
const isHidden = r => r.excluded || !!r.out;
const isDoneFb = fb => !!(fb.ok && fb.processedAt && fb.processedAt >= (fb.at||""));
function fbMatch(fb, f){
  return f==="none" ? !fb.ok : f==="todo" ? (!!fb.ok && !isDoneFb(fb)) : f==="done" ? isDoneFb(fb) : fb.ok===f;
}
function renderList(){
  const box=$("#vlist");
  if(!S.loaded) return;
  const d=$("#fDate").value, a=$("#fAcc").value, f=$("#fFb").value, inc=$("#fExcl").checked, w=$("#fWho").value;
  renderWhoAccs();
  const base = S.rows.filter(r=>r.file&&inCountry(r.acc)&&(!w||ownerOf(r.acc)===w)&&(!d||r.date===d)&&(!a||r.acc===a)&&(!f||fbMatch(S.fb[r.id]||{}, f)));
  const nHid = base.filter(isHidden).length; $("#fExclN").textContent = nHid ? `(${nHid})` : "";
  const list = base.filter(r=>inc || !isHidden(r))
    .sort((x,y)=>x.acc.localeCompare(y.acc)||x.n-y.n);
  box.innerHTML = list.map(r=>{
    const fb=S.fb[r.id]||{};
    const fbc = !fb.ok ? "" : isDoneFb(fb) ? `<span class="chip acc" title="${esc(fb.note||"")}">${fb.ok} 반영됨</span>` : fb.ok==="✓"?`<span class="chip good" title="${esc(fb.tag||"")}">✓ 피드백 완료</span>`:`<span class="chip bad" title="${esc(fb.tag||"")}">✗ 피드백 완료</span>`;
    return `<button class="vrow" data-id="${esc(r.id)}" aria-selected="${S.sel===r.id}"><span class="slot">#${r.n}</span><span class="t"><b>${esc(r.product || r.file)}</b><span>${esc(r.acc)} · ${md(r.date)}</span></span><span class="chips">${exclChip(r)}${pubChip(r)}${fbc}</span></button>`;
  }).join("") || `<div class="empty">조건에 맞는 영상이 없어요.${!inc && nHid ? ` 제외·빠짐 ${nHid}개는 숨겨져 있어요.` : ""}</div>`;
  box.querySelectorAll(".vrow").forEach(b=>b.addEventListener("click",()=>{ S.sel=b.dataset.id; renderList(); renderDetail(); if(innerWidth<860) $("#detail").scrollIntoView({behavior:"smooth",block:"start"}); }));
}

function renderDetail(){
  const box=$("#detail"), r=S.rows.find(x=>x.id===S.sel);
  if(!r){ box.innerHTML=`<div class="empty">왼쪽에서 영상을 고르세요.</div>`; return; }
  const saved = (S.fb[r.id] && S.fb[r.id].ok) ? S.fb[r.id] : null, editing = !!S.fbEdit[r.id];
  const fb={...(editing ? (S.fb[r.id]||{}) : {}), ...(S.draft[r.id]||{})};
  if(!saved && !S.fbEdit[r.id]){ S.fbEdit[r.id] = true; S.fbBase[r.id] = ""; }
  const post = r.postId ? `https://www.tiktok.com/@${encodeURIComponent(r.acc)}/video/${r.postId}` : "";
  const drive = r.driveId ? `https://drive.google.com/file/d/${r.driveId}/view` : "";
  const keepPlayer = box.dataset.vid === r.id && box.querySelector(".player");
  const player = r.driveId ? `<div class="player" data-drive="${esc(r.driveId)}"></div>` : `<div class="empty">드라이브 영상 ID가 없어요.</div>`;
  const form = saved && !S.fbEdit[r.id] ? `<div class="panel" style="display:grid;gap:8px">
      <div class="row" style="justify-content:space-between"><h3>피드백</h3><span class="chip ${saved.ok==="✓"?"good":"bad"}">${saved.ok} 피드백 완료</span></div>
      <div class="sub">${esc(who(saved.by))} · ${esc(when(saved.at))}${saved.tag?` · ${esc(saved.tag)}`:""}</div>
      ${saved.comment?`<div style="white-space:pre-wrap">${esc(saved.comment)}</div>`:""}
      ${isDoneFb(saved) ? `<div class="notice">Claude 반영 ${esc(when(saved.processedAt))}${saved.note?` · ${esc(saved.note)}`:""}</div>` : `<div class="sub">아직 반영 전이에요.</div>`}
      <div class="row"><button id="fbEdit">고쳐 쓰기</button><span class="sub" id="fbMsg"></span></div>
    </div>` : `<div class="panel" style="display:grid;gap:8px">
      <h3>피드백</h3>${saved?`<div class="notice">${esc(who(saved.by))}님이 ${esc(when(saved.at))}에 남긴 피드백을 고쳐 쓰는 중이에요. 저장하면 바뀌어요 (이전 내용은 기록으로 남아요).</div>`:""}
      <div class="row">
        <button id="fbOk" class="${fb.ok==="✓"?"on ok":""}">✓ 좋음</button>
        <button id="fbNo" class="${fb.ok==="✗"?"on no":""}">✗ 아쉬움</button>
        <label class="sub" for="fbTag">이유</label>
        <select id="fbTag"><option value="">선택</option>${TAGS.map(t=>`<option ${t===fb.tag?"selected":""}>${t}</option>`).join("")}</select>
      </div>
      <${TA} id="fbComment" placeholder="무엇이 좋았는지 / 아쉬운지 적어 주세요. 예: 제품이 손에 가려져요. 병을 더 크게, 라벨이 정면으로.">${esc(fb.comment||"")}</${TA}>
      <div class="row">
        <button class="primary" id="fbSave">피드백 저장</button>${saved?`<button class="ghost" id="fbCancel">취소</button>`:""}
        <span class="sub" id="fbMsg"></span>
      </div>
      <p class="sub">저장만 하면 돼요. 쌓인 피드백은 채팅에서 "피드백 작업해줘"라고 하면 Claude가 한 번에 모아서 다음 제작과 영상 수정에 반영해요.</p>
    </div>`;
  const info = `
    <div class="row" style="justify-content:space-between"><h3>${esc(r.acc)} #${r.n}${r.product?" · "+esc(r.product):""}</h3><span class="chips">${exclChip(r)}${pubChip(r)}</span></div>
    <dl class="kv">${r.out?`<dt>빠짐</dt><dd>드라이브 <b>${esc(r.out)}</b> 폴더로 옮겨져 발행 대상이 아니에요.</dd>`:r.excluded?`<dt>제외</dt><dd>시트에서 제외 체크된 영상이에요.</dd>`:""}
      <dt>발행일</dt><dd>${md(r.date)}${r.kst?` · 예정 ${esc(r.kst)} (한국)`:""}</dd>
      <dt>영상</dt><dd>${drive?`<a href="${esc(drive)}" target="_blank" rel="noopener">드라이브에서 보기</a>`:"–"}${post?` · <a href="${esc(post)}" target="_blank" rel="noopener">틱톡 게시물</a>`:""}</dd>
      ${r.memo?`<dt>시트 메모</dt><dd>${esc(r.memo)}</dd>`:""}
      ${r.cap1?`<dt>캡션</dt><dd class="muted">${esc(r.cap1)}</dd>`:""}
    </dl>`;
  if(keepPlayer){ $("#dInfo").innerHTML = info + form; }
  else {
    box.dataset.vid = r.id; box.innerHTML = `<div class="dwrap"><div>${player}</div><div id="dInfo" style="display:grid;gap:14px;min-width:0">${info}${form}</div></div>`;
    const pl = box.querySelector(".player[data-drive]");
    if(pl){ const f = document.createElement("ifr"+"ame"); f.src = "https://drive.google.com/file/d/" + encodeURIComponent(pl.dataset.drive) + "/preview"; f.allow = "autoplay; fullscreen"; f.title = "영상 미리보기"; pl.appendChild(f);
      const fit = () => { const w = pl.clientWidth; if(w) f.style.transform = "scale(" + (w/405) + ")"; };
      fit(); if(window.ResizeObserver) new ResizeObserver(fit).observe(pl); }
  }
  const setD = patch => { S.draft[r.id] = {...(S.draft[r.id]||{}), ...patch}; };
  const on = (id, ev, fn) => { const el=$("#"+id); if(el) el[ev]=fn; };
  on("fbOk","onclick",()=>{ setD({ok:"✓"}); renderDetail(); });
  on("fbNo","onclick",()=>{ setD({ok:"✗"}); renderDetail(); });
  on("fbTag","onchange",ev=>setD({tag:ev.target.value}));
  on("fbComment","oninput",ev=>setD({comment:ev.target.value}));
  on("fbSave","onclick",()=>saveFeedback(r));
  on("fbEdit","onclick",()=>{ S.fbEdit[r.id]=true; S.fbBase[r.id]=(S.fb[r.id]||{}).at||""; delete S.draft[r.id]; renderDetail(); });
  on("fbCancel","onclick",()=>{ delete S.fbEdit[r.id]; delete S.draft[r.id]; renderDetail(); });
}

async function saveFeedback(r){
  const prev = S.fb[r.id] || null;
  const fb={...(prev||{}), ...(S.draft[r.id]||{})}, msg=$("#fbMsg");
  if(!fb.ok){ msg.textContent="✓ 또는 ✗를 먼저 골라 주세요."; return; }
  const btn=$("#fbSave"); if(btn) btn.disabled=true;
  msg.textContent="저장 중…"; S.saving = true;
  try{
    const res = JSON.parse(await run("saveFeedback", JSON.stringify({id:r.id, date:r.date, acc:r.acc, file:r.file, n:r.n, pid:r.pid, ok:fb.ok, tag:fb.tag||"", comment:fb.comment||"", base:S.fbBase[r.id]||""})));
    if(res.conflict){
      S.fb = res.fb || S.fb; delete S.fbEdit[r.id]; renderList(); renderDetail();
      const m=$("#fbMsg"); if(m) m.textContent="방금 다른 분이 이 영상 피드백을 저장했어요. 위 내용을 확인하고, 더할 게 있으면 '고쳐 쓰기'로 다시 써 주세요.";
      return;
    }
    S.fb = res.fb || S.fb; delete S.draft[r.id]; delete S.fbEdit[r.id]; renderList(); renderDetail();
  }catch(e){
    const m=$("#fbMsg"); if(m) m.textContent = "저장하지 못했어요: " + (e && e.message || e); if(btn) btn.disabled=false;
  }finally{ S.saving = false; }
}

$("#reload").onclick = load;
const shiftMonth = k => { let [Y,M] = (S.calMonth||todayKST().slice(0,7)).split("-").map(Number); M += k; if(M<1){M=12;Y--;} if(M>12){M=1;Y++;} S.calMonth = `${Y}-${String(M).padStart(2,"0")}`; renderCal(); };
$("#calPrev").onclick = () => shiftMonth(-1); $("#calNext").onclick = () => shiftMonth(1);
$("#country").onchange = e => { S.country = e.target.value; renderStatus(); fillFilters(); renderList(); renderVars(); renderClocks(); };
/* 12/14 발행 이상 알림 (로그인 풀림 · 폰 연결 끊김 · 앱 제한 · 연속 실패) — 서버 alerts_()가 틱톡·인스타 발행로그 최근 48시간에서 계산 */
function renderAlerts(){
  const box = document.getElementById("alertBox"); if(!box) return;
  const A = S.alerts; if(!A || !A.list){ box.innerHTML = ""; return; }
  const K = { cable:["🔌","폰 연결 끊김","케이블·폰 연결 확인 (자동화 담당)"], login:["🔑","로그인 풀림","폰에서 다시 로그인 · 앱 재연결"], app:["⛔","앱 제한","메타 앱 관리자 복구 필요"], fail:["⚠️","연속 실패","오류 내용 확인"], musok:["🔁","무속인 끝 · 발행 꺼짐","계정 탭 '사용' 값 되돌리기"] };
  const t = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)} ${s.slice(11,16)}` : "–";
  const ranAt = A.ranAt || A.at; let stale = false;
  try { stale = !!ranAt && (Date.now() - new Date(ranAt.replace(" ","T") + ":00+09:00").getTime()) > 26*3600e3; } catch(e){}
  const W = (A.err ? `<div style="color:#f87171;font-size:12px;margin:2px 0 6px">⚠️ ${esc(A.err)}</div>` : "") + (stale ? `<div style="color:#f87171;font-size:12px;margin:2px 0 6px">⚠️ 매일 08:00 점검이 ${esc(t(ranAt))} 이후 안 돌았어요 — 운영실 스크립트 트리거(snapAlerts) 확인 필요</div>` : "");
  const L = A.list.filter(x=>!S.country || inCountry(x.acc) || !S.agg[x.acc]);
  if(!L.length){ box.innerHTML = W + `<div class="alok">✅ 로그인 · 폰 연결 이상 없음 <span class="sub">(매일 08:00 점검 · ${esc(t(A.at))} 기준 · 최근 48시간 발행로그)</span></div>`; return; }
  const nUrgent = L.filter(x=>x.kind==="cable" || x.kind==="login").length;
  box.innerHTML = W + `<div class="albox"><div class="alhead"><b>오늘 확인 필요 ${L.length}건</b>${nUrgent ? ` · 로그인 풀림·폰 연결 끊김 ${nUrgent}건 — 담당자가 바로 확인해 주세요` : ""}<span class="sub"> · 매일 08:00 점검 (${esc(t(A.at))} 기준) · 마지막 성공 이후 계속 실패 중인 계정만</span></div>
  <div class="scroll"><table class="tbl alt"><thead><tr><th>문제</th><th>계정</th><th>담당</th><th>언제부터</th><th>연속</th><th>할 일 · 오류</th></tr></thead><tbody>${L.map(x=>{ const k = K[x.kind] || K.fail;
    return `<tr class="k-${x.kind}"><td><span class="alchip">${k[0]} ${k[1]}</span></td><td><b>${esc(x.acc)}</b> <span class="pf ${x.pf==="인스타"?"ig":"tt"}">${esc(x.pf)}</span></td><td>${esc(x.owner||"–")}${x.auto ? `<div class="sub">자동화 ${esc(x.auto)}${x.dev ? ` · ${esc(x.dev)}` : ""}</div>` : ""}</td><td class="n">${t(x.first)}<div class="sub">마지막 ${t(x.last)}</div></td><td class="n">${x.n}회</td><td class="why"><b>${esc(k[2])}</b><div class="sub">${esc(x.err)}</div></td></tr>`; }).join("")}</tbody></table></div></div>`;
}
load();
})();
