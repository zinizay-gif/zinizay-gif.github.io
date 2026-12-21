function start(D){
const $ = (q, el=document) => el.querySelector(q);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const todayKST = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul"}).format(new Date());
const md = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)}` : "";
const addDays = (s,n) => { const d=new Date(s+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const weekStart = s => { const d=new Date(s+"T00:00:00Z"); return addDays(s, -((d.getUTCDay()+6)%7)); };
const clean = s => String(s ?? "").trim().replace(/^'/,"");
const num = s => parseFloat(String(s ?? "").replace(/[^\d.\-]/g,"")) || 0;
const isoDate = s => { const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(s||"")); return m ? `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}` : ""; };
const won = n => "₩" + Math.round(n).toLocaleString("ko-KR");
const man = n => (n/10000).toLocaleString("ko-KR",{maximumFractionDigits: n>=1e6?0:1});
const fx = () => +D.mxnKrw || 73;
/* MX 환율은 달마다 다름. 12/7 사용자 기준: 그 달 1일 환율 (11월 = 11/1 70.95원 · 12월 = 12/1 67.35원). 10월은 76원. 표에 없는 달은 운영실 설정값(MXN_KRW) 사용 */
const FXM = {"2026-10":76, "2026-11":70.95, "2026-12":67.35};
const fxOn = d => FXM[String(d||"").slice(0,7)] || fx();
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const COLOR = {US:"--us", MX:"--mx", DE:"--de", Meta:"--meta"};
const colorOf = c => `var(${COLOR[c]||"--ink-bar"})`;

/* ---------- 수동 반영: 시트에 없는 매출·광고비 (사용자가 알려주면 Claude가 여기에 추가) ----------
   { date:"YYYY-MM-DD", c:"US"|"MX"|"DE", kind:"광고비"|"매출", krw:원화 금액, group:"main"(자체)|"mofax", memo:"설명" } */
const ADJ = [
  { date:"2026-10-31", c:"US", kind:"매출", krw:1400000, group:"main", memo:"기획 계정 10월 매출 (10월 합계)", added:"2026-11-10" },
  /* META 11월 (11/27 결산 기준 확정). 필드: added = 수동 반영한 날 · est = 추정치. 광고비 없는 매출(1주차 기여 전환 · 아마존 계정)은 ROAS에서 빠져요 */
  { date:"2026-11-07", from:"2026-11-01", to:"2026-11-07", c:"US", kind:"매출",   krw:4955163, group:"main", pf:"meta", src:"meta-w1", memo:"META 쇼피파이 11월 1주차 (12/7 광고관리자 재조회) · AI 소재 구매 47건 · ROAS 213% (ALL_A01 41건 4,263,836 · 퍼포팀 BFCM 캠페인 · ALL_A02 255,777 · PTM A04 195,668 · A02 167,312 · A06 72,570)", added:"2026-12-07" },
  { date:"2026-11-07", from:"2026-11-01", to:"2026-11-07", c:"US", kind:"광고비", krw:2328722, group:"main", pf:"meta", src:"meta-w1", memo:"META 쇼피파이 11월 1주차 AI 소재 광고비 (12/7 광고관리자)", added:"2026-12-07" },
  { date:"2026-11-14", from:"2026-11-08", to:"2026-11-14", c:"US", kind:"매출",   krw:2730008, group:"main", pf:"meta", src:"meta-shopify", memo:"META_ALL_A01(쇼피파이) BF 70% 배너 · 11/8~14 · 구매 24건 · ROAS 242%", added:"2026-11-23" },
  { date:"2026-11-14", from:"2026-11-08", to:"2026-11-14", c:"US", kind:"광고비", krw:1125815, group:"main", pf:"meta", src:"meta-shopify", memo:"META 쇼피파이 11월 2주차 광고비 (보고서 값)", added:"2026-11-27" },
  { date:"2026-11-14", from:"2026-11-08", to:"2026-11-14", c:"US", kind:"매출",   krw:183679,  group:"main", pf:"meta", src:"meta-amazon",  memo:"META_ALL_A01(아마존 계정) · 메타 집계 구매 3건 · 트래픽 목표라 광고비 미반영", added:"2026-11-27" },
  /* 11/23 주간 보고: META 11월 3주차 (11/16~22, 사용자 기준 기간). 쇼피파이만 매출 · 아마존 0 (트래픽 목표, Pre BF 종료) */
  { date:"2026-11-22", from:"2026-11-15", to:"2026-11-22", c:"US", kind:"매출",   krw:3803252, group:"main", pf:"meta", src:"meta-w3", memo:"META 쇼피파이 11월 3주차 (12/7 광고관리자 재조회) · AI 소재 구매 25건 · ROAS 367% (ALL_A01 14건 2,158,671 · BEC_A16 7건 1,120,667 · A17 320,227 · A01 102,588 · A04 101,099) · 아마존 매출 0", added:"2026-12-07" },
  { date:"2026-11-22", from:"2026-11-15", to:"2026-11-22", c:"US", kind:"광고비", krw:1037509, group:"main", pf:"meta", src:"meta-w3", memo:"META 쇼피파이 11월 3주차 AI 소재 광고비 (12/7 광고관리자)", added:"2026-12-07" },
  /* 11/30 주간 보고(11월 마감): META 11월 4주차 (11/23~29) */
  { date:"2026-11-29", from:"2026-11-23", to:"2026-11-29", c:"US", kind:"매출",   krw:6700427, group:"main", pf:"meta", src:"meta-w4", memo:"META 쇼피파이 11월 4주차 (12/7 광고관리자 재조회 · 늦게 잡힌 전환 포함) · AI 소재 구매 49건 · ROAS 400% (BEC_A16 17건 2,547,139 · ALL_A01 18건 2,109,922 · A01 646,042 · A18 385,007 · A17 307,481 · A02 225,628 · A05 145,894 · A15 112,788 · A03 107,593 · A14 90,095 · A04 22,838)", added:"2026-12-07" },
  { date:"2026-11-29", from:"2026-11-23", to:"2026-11-29", c:"US", kind:"광고비", krw:1676352, group:"main", pf:"meta", src:"meta-w4", memo:"META 쇼피파이 11월 4주차 AI 소재 광고비 (12/7 광고관리자)", added:"2026-12-07" },
  /* 12/7 주간 보고: 12월 1주차 (11/30~12/6). 총매출 1,503,921 = META 1,455,690 + TTS 48,231(시트에 이미 있음: 12/3 mae US) */
  { date:"2026-12-06", from:"2026-11-30", to:"2026-12-06", c:"US", kind:"매출",   krw:1455690, group:"main", pf:"meta", src:"meta-d1", memo:"META 12월 1주차 (11/30~12/6) · 쇼피파이 AI 소재 1,455,690 (11/30 하루 1,275,242 포함 · 12/7 광고관리자 확인) + 아마존 0 · ROAS 279%", added:"2026-12-07" },
  { date:"2026-12-06", from:"2026-11-30", to:"2026-12-06", c:"US", kind:"광고비", krw:521443,  group:"main", pf:"meta", src:"meta-d1", memo:"META 12월 1주차 광고비 (보고서 값)", added:"2026-12-07" },
  /* 12/14 주간 보고: 12월 2주차 (12/7~12/13). 총매출 789,823 = META 693,367 + TTS 96,456(시트에 이미 있음: 12/10 mae US). 광고비 = 구매 난 광고만 (12/11~ 기준) */
  { date:"2026-12-13", from:"2026-12-07", to:"2026-12-13", c:"US", kind:"매출",   krw:693367, group:"main", pf:"meta", src:"meta-d2", memo:"META 12월 2주차 (12/7~12/13) · 쇼피파이 AI 소재 구매 7건 · ROAS 590% (BCP_A06 5건 622,814 · BCP_A07 2건 70,553 · 12/14 광고관리자 확인) + 아마존 0", added:"2026-12-14" },
  { date:"2026-12-13", from:"2026-12-07", to:"2026-12-13", c:"US", kind:"광고비", krw:117553, group:"main", pf:"meta", src:"meta-d2", memo:"META 12월 2주차 광고비 (구매 난 광고 기준 · BCP_A06 93,523 + BCP_A07 24,030)", added:"2026-12-14" },
];
/* 수동 반영 매출 중 같은 src의 광고비가 있는 것만 ROAS에 넣어요 (기획 계정처럼 광고비 없는 매출은 빼요) */
const adjRoasRev = (L) => { const sp = new Set(L.filter(a=>a.kind==="광고비" && a.src).map(a=>a.src)); return L.filter(a=>a.kind==="매출" && a.src && sp.has(a.src)).reduce((n,a)=>n+a.krw,0); };
/* ---------- data ---------- */
const table = values => { const [h,...rest]=values||[]; if(!h) return []; return rest.filter(r=>r.some(c=>String(c).trim())).map(r=>Object.fromEntries(h.map((k,i)=>[String(k).trim(), clean(r[i])]))); };
const accounts = table(D.pub_acc).filter(a=>a["계정"]);
const accCountry = Object.fromEntries(accounts.map(a=>[a["계정"], a["국가"]||"기타"]));
const countries = [...new Set(accounts.map(a=>a["국가"]).filter(Boolean))].sort((a,b)=>["US","MX","DE"].indexOf(a)-["US","MX","DE"].indexOf(b));
const agg = D.agg || {}, rows = D.rows || [], specs = D.specs || {};
const sales = (() => {
  const [h, ...rest] = D.sales || []; const col = n => (h||[]).findIndex(c=>String(c).trim()===n);
  const ci = {d:col("매출_발생일"), a:col("계정명"), p:col("플랫폼"), us:col("일자별_매출_US"), mx:col("일자별_매출_MX"), u:col("콘텐츠_url")};
  return rest.map(r=>{
    const date = isoDate(r[ci.d]); if(!date) return null;
    const us = num(r[ci.us]), mx = num(r[ci.mx]); if(!us && !mx) return null;
    const url = clean(r[ci.u]), t = /\/video\/(\d+)/.exec(url), ig = /instagram\.com\/(?:reel|p)\/([^/?#]+)/.exec(url);
    const acc = clean(r[ci.a]);
    return { date, acc, platform: clean(r[ci.p]).toLowerCase(), us, mx, krw: us + mx*fxOn(date), url, vid: t ? t[1] : "",
      key: t ? "tt:"+t[1] : ig ? "ig:"+ig[1] : url.split("?")[0], country: mx && !us ? "MX" : us && !mx ? (accCountry[acc]==="DE" ? "DE" : "US") : (accCountry[acc] || "US") };
  }).filter(Boolean);
})();
const MOFAX = new Set(["ethan.skinstop","ask.mateo","yoona.and.you","sunkissed_maria"]);
const inG = acc => MOFAX.has(acc) === (S.group === "mofax");
const countriesG = () => countries.filter(c=>accounts.some(a=>a["국가"]===c && inG(a["계정"])));
const ads = (D.ads || []).map(r=>{ const [d, c, acc, url, cost, rev, clicks, imps] = r; const t = /\/video\/(\d+)/.exec(url||""), ig = /instagram\.com\/(?:reel|p)\/([^/?#]+)/.exec(url||"");
  return { date: d, acc: acc || "기타", url: url || "", key: t ? "tt:"+t[1] : ig ? "ig:"+ig[1] : (url||"").split("?")[0], krw: (+cost||0) * (c==="MX" ? fxOn(d) : 1),
    cost: +cost||0, cc: c==="MX" ? "MX" : "US", clicks: +clicks||0, imps: +imps||0, country: c==="MX" ? "MX" : (accCountry[acc]==="DE" ? "DE" : "US") }; }).filter(a=>a.date && (a.krw || a.clicks || a.imps));
const handleOf = u => { const m = /tiktok\.com\/@([^/?#]+)/.exec(u||""); return m ? m[1] : ""; };
const mof = (D.mofax || []).flatMap(t=>{ const H = t.head || [], ix = n => H.findIndex(h=>String(h).trim().replace(/\s+/g," ").toLowerCase()===n.toLowerCase());
  const I = {ch:ix("채널 명"), title:ix("영상 제목"), post:ix("Post ID"), date:ix("영상 업로드 일"), url:ix("영상 링크"), prod:ix("노출 제품 명"), st:ix("광고 집행 상태"), pid:ix("Product ID"),
    cost:ix("Cost(지출)"), ord:ix("Sku orders(주문 수)"), rev:ix("Gross revenue(매출)"), views:ix("조회수"), likes:ix("좋아요")};
  const g = (r,k) => I[k] >= 0 ? clean(r[I[k]]) : "";
  return (t.rows||[]).map(r=>{ const url = g(r,"url"), date = isoDate(g(r,"date")), acc = handleOf(url) || g(r,"ch");
    return { c: t.c, ch: g(r,"ch"), title: g(r,"title").replace(/\.(mp4|mov)$/i,""), postId: g(r,"post"), date, url, acc, product: g(r,"prod"), status: g(r,"st"),
      cost: num(g(r,"cost")), orders: num(g(r,"ord")), rev: num(g(r,"rev")), views: num(g(r,"views")), likes: num(g(r,"likes")) }; }).filter(m=>m.date || m.url); });
const isMof = () => S.group === "mofax";
const byPost = new Map(rows.filter(r=>r.postId).map(r=>[String(r.postId), r]));
const prodOf = r => { const sp = specs[`${r.date}|${r.acc}|${r.n}`]; return (sp && sp.product) || r.product || (r.pid ? "PID "+r.pid : ""); };

const S = { country:"", gran:"week", group:"main", from:"", to:"", logC:"", sel:"", acc:"" };
const firstDate = () => (isMof() ? mof : sales).reduce((m,s)=>s.date && s.date<m ? s.date : m, todayKST());
const rng = () => [S.from || firstDate(), S.to || todayKST()];
/* 11/12 v5 선택 연동: S.sel(막대에서 고른 주/월 시작일) · S.acc(고른 계정). 매출 차트 자체는 FULL로 전체 기간을 그려요 */
let FULL = false;
const bucketEnd = b => S.gran === "month" ? addDays(addMonth(b), -1) : addDays(b, 6);
const frng = () => { const [f,e] = rng(); if(!S.sel) return [f,e]; const be = bucketEnd(S.sel); return [S.sel > f ? S.sel : f, be < e ? be : e]; };
const curR = () => FULL ? rng() : frng();
const inR = d => { const [f,e] = curR(); return !!d && d >= f && d <= e; };
const inA = acc => !S.acc || acc === S.acc;
const spanDays = (f,e) => Math.round((new Date(e)-new Date(f))/864e5) + 1;
const rangeLabel = () => { const [f,e] = curR(); return `${md(f)}~${md(e)} (${spanDays(f,e)}일)`; };
const inC = c => !S.country || c === S.country;
const monthStart = s => s.slice(0,8) + "01";
const addMonth = s => { const y = +s.slice(0,4), m = +s.slice(5,7); return m === 12 ? `${y+1}-01-01` : `${y}-${String(m+1).padStart(2,"0")}-01`; };
const bucketOf = d => S.gran === "month" ? monthStart(d) : weekStart(d);
function bucketsIn(F, E){ const out = []; let b = bucketOf(F); while(b <= E){ out.push(b); b = S.gran === "month" ? addMonth(b) : addDays(b,7); } return out; }
const bLabel = d => { if(S.gran === "month") return `${+d.slice(5,7)}월`; const w = wkInfo(d); return `${w.M}월 ${w.n}주`; };
const bTitle = d => { if(S.gran === "month") return `${d.slice(0,4)}년 ${+d.slice(5,7)}월`; const w = wkInfo(d); return `${w.M}월 ${w.n}주차 (${w.r})`; };
const granName = () => S.gran === "month" ? "월별" : "주별";
const mofIn = () => mof.filter(m=>inC(m.c) && inR(m.date) && inA(m.acc));
const mofInAll = () => mof.filter(m=>inC(m.c) && inR(m.date));
/* from~to 가 있는 항목은 그 기간 하루하루로 똑같이 나눠요 (원 단위, 남는 원은 마지막 날) */
const spreadAdj = a => { if(!a.from || !a.to) return [a]; const ds=[]; for(let d=a.from; d<=a.to; d=addDays(d,1)) ds.push(d); const n=ds.length, per=Math.floor(a.krw/n);
  return ds.map((d,i)=>Object.assign({}, a, {date:d, krw: i===n-1 ? a.krw-per*(n-1) : per})); };
const adjG = () => S.acc ? [] : ADJ.filter(a=>(a.group||"main")===S.group && inC(a.c)).flatMap(spreadAdj);
const adjIn = kind => adjG().filter(a=>a.kind===kind && inR(a.date));
const wkInfo = ws => { const th = addDays(ws,3), we = addDays(ws,6), M = +th.slice(5,7), n = Math.ceil(+th.slice(8,10)/7);
  return { M, n, r: ws.slice(0,7)===we.slice(0,7) ? `${+ws.slice(8,10)}~${+we.slice(8,10)}일` : `${md(ws)}~${md(we)}` }; };

/* ---------- tooltip ---------- */
function tipHTML(title, items){ return `<div class="t">${esc(title)}</div>` + items.map(([c,l,v])=>`<div class="r"><span><i style="background:${c}"></i>${esc(l)}</span><b>${esc(v)}</b></div>`).join(""); }
function placeTip(tip, box, x, y){
  tip.style.display = "block"; const w = tip.offsetWidth, h = tip.offsetHeight, W = box.clientWidth;
  tip.style.left = Math.max(0, Math.min(W - w, x + 14 > W - w ? x - w - 14 : x + 14)) + "px"; tip.style.top = Math.max(0, y - h - 8) + "px";
}
const niceMax = v => { if(v<=0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v/p; return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p; };

/* ---------- sales chart + 선택 연동 (11/12 v5) ---------- */
const wideMQ = matchMedia("(min-width:1280px)");
const sumK = (a, k="krw") => a.reduce((n,x)=>n+(+x[k]||0),0);
const pct = (v,t) => t > 0 ? Math.round(100*v/t) : 0;
const prevBucket = b => S.gran === "month" ? monthStart(addDays(b,-1)) : addDays(b,-7);
const PLAT = {tiktok:["TikTok","var(--tt)"], instagram:["Instagram","var(--ig)"], meta:["Meta 광고","#8b5cf6"], adj:["수동 반영","var(--faint)"]};
const platOf = p => PLAT[p] ? p : (p==="instagram" ? "instagram" : "tiktok");
function salesSeries(){
  FULL = true;
  try{
    const list = (isMof() ? mofIn().map(m=>({date:m.date, country:m.c, krw:m.rev})) : sales.filter(s=>inC(s.country) && inG(s.acc) && inA(s.acc) && inR(s.date))).concat(adjIn("매출").map(a=>({date:a.date, country: a.pf==="meta" ? "Meta" : a.c, krw:a.krw})));
    const SS = isMof() ? null : soldSet(...rng());
    const adl = (isMof() ? mofIn().filter(m=>m.rev>0).map(m=>({date:m.date, krw:m.cost})) : ads.filter(a=>inC(a.country) && inG(a.acc) && inA(a.acc) && inR(a.date) && SS.has(a.key))).concat(adjIn("광고비").map(a=>({date:a.date, krw:a.krw})));
    const base = isMof() ? ["US","MX","DE"].filter(c=>mof.some(m=>m.c===c)) : countriesG();
    const series = (S.country ? [S.country] : base).filter(c=>c!=="DE" || list.some(s=>s.country==="DE")).concat(list.some(s=>s.country==="Meta") ? ["Meta"] : []);
    const [F, E] = rng(), buckets = bucketsIn(F, E);
    const idx = d => buckets.indexOf(bucketOf(d));
    const data = series.map(c=>({c, v: buckets.map(()=>0)}));
    list.forEach(s=>{ const i = idx(s.date), k = series.indexOf(s.country); if(i>=0 && k>=0) data[k].v[i] += s.krw; });
    const adv = buckets.map(()=>0); adl.forEach(a=>{ const i = idx(a.date); if(i>=0) adv[i] += a.krw; });
    const AJ = adjIn("매출").concat(adjIn("광고비")), sp = new Set(AJ.filter(a=>a.kind==="광고비" && a.src).map(a=>a.src));
    const adjv = buckets.map(()=>0); adjIn("매출").forEach(a=>{ if(a.src && sp.has(a.src)) return; const i = idx(a.date); if(i>=0) adjv[i] += a.krw; });
    return { buckets, data, adv, adjv };
  } finally { FULL = false; }
}
/* 주어진 날짜 구간의 매출·광고비 묶음 (국가·묶음·계정 필터 적용) */
function pool(f, e){
  const ok = d => !!d && d >= f && d <= e, aj = adjG().filter(a=>ok(a.date));
  const ajS = aj.filter(a=>a.kind==="매출").map(a=>({country: a.pf==="meta" ? "Meta" : a.c, acc: a.pf==="meta" ? "Meta 광고" : "수동 반영", platform: a.pf==="meta" ? "meta" : "adj", krw:a.krw, key:"adj"+(a.from ? a.from+a.to : a.date)+a.memo})), ajR = adjRoasRev(aj);
  const ajC = sumK(aj.filter(a=>a.kind==="광고비"));
  if(isMof()){
    const L = mof.filter(m=>inC(m.c) && inA(m.acc) && ok(m.date)), hit = L.filter(m=>m.rev>0);
    const items = hit.map(m=>({country:m.c, acc:m.acc, platform:"tiktok", krw:m.rev, key:m.url||m.postId||m.title})).concat(ajS);
    const rev = sumK(items), rC = sumK(hit,"cost") + ajC, rR = rev - sumK(ajS) + ajR;
    return { items, rev, cost: rC, adN: hit.filter(m=>m.cost>0).length, roas: rC > 0 ? Math.round(100*rR/rC) : null, orders: sumK(L,"orders"), vids: L.length };
  }
  const items = sales.filter(s=>inC(s.country) && inG(s.acc) && inA(s.acc) && ok(s.date)).map(s=>({country:s.country, acc:s.acc, platform:platOf(s.platform), krw:s.krw, key:s.key})).concat(ajS);
  const SS = soldSet(f, e), A = ads.filter(a=>inC(a.country) && inG(a.acc) && inA(a.acc) && ok(a.date) && SS.has(a.key));
  const rev = sumK(items), cost = sumK(A) + ajC, rR = rev - sumK(ajS) + ajR;   // 광고비 없는 수동 반영 매출은 ROAS에서 빼요
  return { items, rev, cost, adN: new Set(A.map(a=>a.key)).size, roas: cost > 0 ? Math.round(100*rR/cost) : null };
}
/* 매출 난 소재: 그 구간에 매출이 잡힌 콘텐츠 키 */
const soldSet = (f, e) => new Set(sales.filter(s=>inC(s.country) && inG(s.acc) && inA(s.acc) && s.date >= f && s.date <= e).map(s=>s.key));
const groupBy = (items, key) => { const m = {}; items.forEach(x=>{ const k = key(x); const o = m[k] = m[k] || {k, krw:0, keys:new Set()}; o.krw += x.krw; o.keys.add(x.key); }); return Object.values(m).sort((a,b)=>b.krw-a.krw); };
const cmpHTML = (cur, prev, label) => { if(!(prev > 0)) return `<span class="flat">${esc(label)} 비교 없음</span>`; const d = Math.round(100*(cur-prev)/prev);
  return `<span class="${d>=0?"up":"down"}">${d>=0?"▲":"▼"} ${Math.abs(d).toLocaleString()}%</span> <span class="flat">${esc(label)} 대비</span>`; };
/* 비교 구간: 고른 주/월이면 바로 앞 주/월, 아니면 바로 앞 같은 길이 */
/* 진행 중인 주/월은 지난 주/월의 같은 날 수까지만 비교 */
function prevOf(b){ const p = prevBucket(b), t = todayKST(), unit = S.gran==="month" ? "지난달" : "지난주";
  if(bucketEnd(b) <= t) return { r:[p, bucketEnd(p)], label: unit };
  const n = spanDays(b, t), pe = addDays(p, n-1); return { r:[p, pe < bucketEnd(p) ? pe : bucketEnd(p)], label: `${unit} 같은 ${n}일` }; }
function prevRange(){
  if(S.sel) return prevOf(S.sel);
  const [f,e] = rng(), n = spanDays(f,e), pf = addDays(f,-n);
  return { r:[pf, addDays(f,-1)], label: `직전 ${n}일`, none: addDays(f,-1) < firstDate() };
}
let CH = { buckets:[], hover:-1 };
function renderSales(){
  const box = $("#salesChart"), {buckets, data, adv, adjv} = salesSeries(), hasAd = adv.some(v=>v>0);
  CH.buckets = buckets; CH.hover = -1;
  const [F, E] = frng(), P = pool(F, E), pr = prevRange(), PP = pr.none ? null : pool(...pr.r);
  const byC = data.map(s=>({c:s.c, v:sumK(P.items.filter(x=>x.country===s.c))}));
  const [f0, e0] = frng(), when = `${S.sel ? bTitle(S.sel).replace(/\s*\(.*\)/,"") + " · " : ""}${md(f0)}~${md(e0)} · ${spanDays(f0,e0)}일${S.country ? " · "+esc(S.country) : ""}${S.acc ? " · @"+esc(S.acc) : ""}`;
  const cmp = (cur, prev) => PP && prev > 0 ? cmpHTML(cur, prev, pr.label) : "";
  const kt = (cls, label, value, foot) => `<div class="kt ${cls}"><div class="kh"><span class="kl">${label}</span>${cls==="k-rev" ? `<span class="kw">${when}</span>` : ""}</div><div class="kv">${value}</div><div class="kf">${foot}</div></div>`;
  const wait = `<span class="kwait">대기 중</span>`;
  $("#heads").innerHTML = [
    kt("k-rev", "매출", `${man(P.rev)}<small>만원</small>`,
       `${cmp(P.rev, PP && PP.rev)}${byC.length>1 ? `<span class="ksplit">${byC.map(c=>`<span><i style="background:${colorOf(c.c)}"></i>${esc(c.c)} <b>${man(c.v)}</b>만</span>`).join("")}</span>` : ""}`),
    kt("k-ad", "매출 난 소재 광고비", P.cost > 0 ? `${man(P.cost)}<small>만원</small>` : wait,
       P.cost > 0 ? `<span class="neu">${cmp(P.cost, PP && PP.cost)}</span><span class="kn">소재 ${P.adN}개${isMof() ? " · 모팩 Cost" : ""}</span>` : `<span class="kn">광고 데이터 들어오면 표시</span>`),
    kt("k-roas", "ROAS", P.roas != null ? `${P.roas.toLocaleString()}<small>%</small>` : wait,
       P.roas != null ? `${cmp(P.roas, PP && PP.roas)}<span class="kn">매출 ÷ 매출 난 소재 광고비</span>` : `<span class="kn">매출 ÷ 매출 난 소재 광고비</span>`),
  ].join("");
  $("#salesSub").textContent = `막대를 누르면 그 ${S.gran==="month"?"달":"주"}만 볼 수 있어요 · ${isMof() ? "모팩 시트 기준 (업로드한 주·월)" : "MX는 원화 환산"}`;
  $("#salesLegend").innerHTML = data.map(s=>`<span><i class="sq" style="background:${colorOf(s.c)}"></i>${esc(s.c)}</span>`).join("") + (hasAd ? `<span><i class="sq" style="background:repeating-linear-gradient(45deg,var(--ink-bar) 0 2px,var(--grid) 2px 4px)"></i>광고비</span>` : "");
  const n = buckets.length, tot = buckets.map((_,i)=>data.reduce((a,s)=>a+s.v[i],0)), si = S.sel ? buckets.indexOf(S.sel) : -1;
  { const rt = $("#heads .k-rev"); if(rt && n > 1){ const sw0 = 300, sh0 = 110, mx0 = Math.max(1, ...tot), px = i => 8 + (sw0-16)*i/(n-1), py = v => sh0 - 10 - (sh0-24)*v/mx0;
      const P0 = tot.map((v,i)=>[px(i), py(v)]); let d = `M${P0[0][0]},${P0[0][1]}`;
      for(let i=0;i<P0.length-1;i++){ const p0 = P0[Math.max(0,i-1)], p1 = P0[i], p2 = P0[i+1], p3 = P0[Math.min(P0.length-1,i+2)];
        d += ` C${p1[0]+(p2[0]-p0[0])/6},${p1[1]+(p2[1]-p0[1])/6} ${p2[0]-(p3[0]-p1[0])/6},${p2[1]-(p3[1]-p1[1])/6} ${p2[0]},${p2[1]}`; }
      const k = si >= 0 ? si : n-1;
      rt.insertAdjacentHTML("beforeend", `<svg class="kspark" viewBox="0 0 ${sw0} ${sh0}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="kgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path class="ar" d="${d} L${P0[n-1][0]},${sh0} L${P0[0][0]},${sh0} Z"/><path class="ln" d="${d}" vector-effect="non-scaling-stroke"/></svg>`);
      const dot = document.createElement("i"); dot.className = "kdot"; dot.style.left = `calc(56% + ${(P0[k][0]/sw0*44).toFixed(2)}%)`; dot.style.top = `calc(42% + ${(P0[k][1]/sh0*58).toFixed(2)}%)`; rt.append(dot); } }
  const W = Math.max(280, box.clientWidth), H = W < 520 ? 200 : wideMQ.matches ? Math.round(Math.min(300, Math.max(250, W*.26))) : Math.round(Math.min(280, Math.max(230, W*.28))), L = 44, R = 12, T = 22, B = 26, iw = W-L-R, ih = H-T-B;
  const max = niceMax(Math.max(1, ...tot, ...adv));
  const sw = iw / Math.max(1,n), y = v => T + ih - ih*v/max, cx = i => L + sw*(i+.5);
  const bw = Math.max(4, Math.min(hasAd ? 48 : 64, sw * (hasAd ? .5 : .62))), aw = hasAd ? Math.max(3, bw*.45) : 0, gap = hasAd ? 2 : 0;
  const bx = i => cx(i) - (bw + gap + aw)/2;
  const ticks = [0, .25, .5, .75, 1].map(f=>f*max);
  const step = Math.max(1, Math.ceil(n / (W<520 ? 4 : 12))), showLab = i => sw >= 34 || i === n-1 || i === si || tot[i] === Math.max(...tot);
  const topPath = (x0, y0, w, h, r) => { r = Math.min(r, w/2, h); return `M${x0},${y0+h}V${y0+r}Q${x0},${y0} ${x0+r},${y0}H${x0+w-r}Q${x0+w},${y0} ${x0+w},${y0+r}V${y0+h}Z`; };
  let svg = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${granName()} 매출 막대 그래프 · 막대를 눌러 구간 선택"><defs><pattern id="hatchAd" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--grid)"/><rect width="2.4" height="6" fill="var(--ink-bar)"/></pattern></defs>`;
  if(si >= 0) svg += `<rect x="${L+sw*si+2}" y="${T-14}" width="${sw-4}" height="${ih+14}" rx="12" fill="var(--acc-soft)"/>`;
  svg += `<g class="axis">${ticks.map(v=>`<line class="gridline" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${man(v)}</text>`).join("")}`;
  svg += buckets.map((d,i)=> (i===si || ((n-1-i)%step===0 && (si < 0 || Math.abs(i-si)*sw >= 70))) ? `<text x="${cx(i)}" y="${H-6}" text-anchor="middle"${i===si?' class="on"':""}>${bLabel(d)}</text>` : "").join("") + `</g>`;
  svg += `<rect id="xh" x="0" y="${T-14}" width="${sw}" height="${ih+14}" rx="12" fill="var(--grid)" opacity=".8" visibility="hidden"/>`;
  buckets.forEach((d,i)=>{
    let acc = 0; const segs = data.filter(s=>s.v[i] > 0), dim = si >= 0 && i !== si ? ' opacity=".32"' : "";
    svg += `<g${dim}>`;
    segs.forEach((s,k)=>{ const v = s.v[i], y1 = y(acc + v), y0 = y(acc), h = Math.max(1, y0 - y1 - (k ? 2 : 0)); acc += v;
      svg += k === segs.length-1 ? `<path d="${topPath(bx(i), y1, bw, h, Math.min(bw/2,14))}" fill="${colorOf(s.c)}"/>` : `<rect x="${bx(i)}" y="${y1}" width="${bw}" height="${h}" fill="${colorOf(s.c)}"/>`; });
    if(hasAd && adv[i] > 0){ const ya = y(adv[i]); svg += `<path d="${topPath(bx(i)+bw+gap, ya, aw, Math.max(1, y(0)-ya), aw/2)}" fill="url(#hatchAd)"/>`; }
    if(tot[i] > 0 && showLab(i)) svg += `<text x="${bx(i)+bw/2}" y="${y(tot[i])-6}" text-anchor="middle" class="barval">${man(tot[i])}</text>`;
    svg += `</g>`;
  });
  svg += `<rect x="${L}" y="${T-14}" width="${iw}" height="${ih+14}" fill="transparent" id="hit" style="cursor:pointer"/></svg><div class="tip"></div>`;
  box.innerHTML = svg; $("#dpanel").style.maxHeight = wideMQ.matches ? H + "px" : "";
  const tip = $(".tip", box), xh = $("#xh", box), hit = $("#hit", box);
  const at = ev => { const r = box.getBoundingClientRect(), mx = (ev.touches?ev.touches[0].clientX:ev.clientX) - r.left; return Math.max(0, Math.min(n-1, Math.floor((mx - L) / sw))); };
  const show = ev => { const i = at(ev);
    xh.setAttribute("x", L + sw*i); xh.setAttribute("visibility", i===si ? "hidden" : "visible");
    tip.innerHTML = tipHTML(bTitle(buckets[i]), data.map(s=>[colorOf(s.c), s.c, won(s.v[i])]).concat(data.length>1?[["transparent","매출 합계",won(tot[i])]]:[]).concat(hasAd?[["var(--ink-bar)","매출 난 소재 광고비",won(adv[i])]]:[]).concat(hasAd&&adv[i]?[["transparent","ROAS",Math.round(100*(tot[i]-adjv[i])/adv[i]).toLocaleString()+"%"]]:[]).concat([["transparent", i===si ? "눌러서 선택 해제" : "눌러서 이 구간 보기", ""]]));
    placeTip(tip, box, cx(i), y(Math.max(tot[i], adv[i]))); };
  const hide = () => { tip.style.display="none"; xh.setAttribute("visibility","hidden"); };
  hit.addEventListener("pointermove", show); hit.addEventListener("pointerleave", hide);
  hit.addEventListener("click", ev => { const i = at(ev); S.sel = buckets[i] === S.sel ? "" : buckets[i]; refresh(); });
  renderPanel(-1);
  $("#salesTable").innerHTML = `<table><thead><tr><th>${S.gran==="month"?"월":"주"}</th>${data.map(s=>`<th>${esc(s.c)}</th>`).join("")}<th>광고비</th></tr></thead><tbody>${buckets.map((d,i)=>`<tr${i===si?' class="on"':""}><td>${bTitle(d)}</td>${data.map(s=>`<td>${won(s.v[i])}</td>`).join("")}<td>${won(adv[i])}</td></tr>`).reverse().join("")}</tbody></table>`;
  // KPI strip (이번 주·지난 주·이번 달 고정 구간 · 계정 필터는 적용)
  const k0 = (l,v,s,cls="") => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  if(isMof()){
    const L = mofIn(), R = L.reduce((n,m)=>n+m.rev,0) + adjIn("매출").reduce((n,a)=>n+a.krw,0), C = L.reduce((n,m)=>n+m.cost,0) + adjIn("광고비").reduce((n,a)=>n+a.krw,0), O = L.reduce((n,m)=>n+m.orders,0), V = L.reduce((n,m)=>n+m.views,0), hitN = L.filter(m=>m.rev>0).length;
    $("#kpis").innerHTML = [
      k0("매출", `${man(R)}<small>만원</small>`, rangeLabel()), k0("광고비", `${man(C)}<small>만원</small>`, "Cost(지출)"),
      k0("ROAS (전체)", C ? `${Math.round(100*R/C).toLocaleString()}<small>%</small>` : "–", "매출 안 난 영상 광고비까지 포함"), k0("주문 수", O.toLocaleString(), "Sku orders"),
      k0("매출 난 영상", `${hitN}<small>/${L.length}</small>`, "기간 안에 업로드한 영상"), k0("조회수", V.toLocaleString(), D.mofaxErr ? "⚠ 모팩 시트를 못 읽음" : "모팩 시트 · 매일 오전 업데이트", D.mofaxErr ? "warn" : ""),
    ].join(""); return;
  }
  const t = todayKST(), ws = weekStart(t), lws = addDays(ws,-7), list = sales.filter(s=>inC(s.country) && inG(s.acc) && inA(s.acc)).concat(adjG().filter(a=>a.kind==="매출").map(a=>({date:a.date, krw:a.krw}))), sum = f => list.filter(f).reduce((n,s)=>n+s.krw,0);
  const adm = ads.filter(a=>inC(a.country) && inG(a.acc) && inA(a.acc) && a.date.slice(0,7)===t.slice(0,7)).reduce((n,a)=>n+a.krw,0) + adjG().filter(a=>a.kind==="광고비" && a.date.slice(0,7)===t.slice(0,7)).reduce((n,a)=>n+a.krw,0);
  const last = list.reduce((m,s)=>s.date>m?s.date:m,""), lag = last ? Math.round((new Date(t)-new Date(last))/864e5) : null;
  const linked = list.filter(s=>s.vid && byPost.has(s.vid)).reduce((n,s)=>n+s.krw,0);
  $("#kpis").innerHTML = [
    k0("이번 주", `${man(sum(s=>s.date>=ws&&s.date<=t))}<small>만원</small>`, `${md(ws)}~${md(t)}`),
    k0("지난 주", `${man(sum(s=>s.date>=lws&&s.date<ws))}<small>만원</small>`, `${md(lws)}~${md(addDays(ws,-1))}`),
    k0("이번 달", `${man(sum(s=>s.date.slice(0,7)===t.slice(0,7)))}<small>만원</small>`, `${+t.slice(5,7)}월`),
    k0("자동 발행 영상", `${man(linked)}<small>만원</small>`, "11/4 이후 자동 발행분"),
    k0("마지막 매출 입력", last ? md(last) : "–", lag==null ? "입력 없음" : lag<=1 ? "최신" : `⚠ ${lag}일째 입력 없음`, lag!=null&&lag>2 ? "warn" : ""),
  ].join("");
}
/* 오른쪽 상세 패널: 마우스를 올린 막대(미리보기) → 고른 막대(고정) → 기간 전체 순 */
function renderPanel(hi){
  const el = $("#dpanel"); if(!el) return;
  const [F, E] = rng(), b = hi >= 0 ? CH.buckets[hi] : S.sel;
  const f = b ? (b > F ? b : F) : F, e = b ? (bucketEnd(b) < E ? bucketEnd(b) : E) : E, P = pool(f, e);
  const pv = b ? prevOf(b) : null, prev = pv ? pool(...pv.r) : null;
  const mode = hi >= 0 && b !== S.sel ? "peek" : b ? "pin" : "all";
  const row = (dot, name, v, share, extra="") => `<div class="pr"><span class="pn">${dot ? `<i style="background:${dot}"></i>` : ""}${name}</span><b>${man(v)}<small>만원</small></b><span class="pp">${share}%</span>${extra}<span class="pb"><i style="width:${share}%;background:${dot||"var(--vio)"}"></i></span></div>`;
  const cs = groupBy(P.items, x=>x.country), ps = groupBy(P.items, x=>x.platform), as = groupBy(P.items.filter(x=>x.platform!=="adj" && x.platform!=="meta"), x=>x.acc);
  const title = b ? bTitle(b) : `기간 전체 · ${md(F)}~${md(E)}`;
  const tag = mode === "pin" ? `<button class="tag pin" data-clear="sel" title="선택 해제 (Esc)">고정됨 ×</button>` : "";
  let h = `<div class="ph"><div><div class="pt">${esc(title)}</div>${tag}</div></div>`;
  h += `<div class="ptot">${man(P.rev)}<small>만원</small></div><div class="pcmp">${b ? cmpHTML(P.rev, prev.rev, pv.label) : `${(isMof()?"매출 난 영상 ":"매출 낸 콘텐츠 ")}${new Set(P.items.filter(x=>x.platform!=="adj").map(x=>x.key)).size}개`}</div>`;
  if(!P.rev && !P.cost){ el.innerHTML = h + `<div class="pempty">이 구간엔 매출이 없어요</div>` + hint(mode); el.dataset.mode = mode; return; }
  h += `<div class="psec two"><div><div class="pl">매출 난 소재 광고비</div><b>${P.cost > 0 ? man(P.cost)+"<small>만원</small>" : `<span class="kwait">대기 중</span>`}</b></div><div><div class="pl">ROAS</div><b>${P.roas!=null ? P.roas.toLocaleString()+"<small>%</small>" : `<span class="kwait">대기 중</span>`}</b></div></div>`;
  if(cs.length > 1) h += `<div class="psec"><div class="pl">국가</div>${cs.map(c=>row(colorOf(c.k), esc(c.k), c.krw, pct(c.krw, P.rev))).join("")}</div>`;
  if(ps.length > 1) h += `<div class="psec"><div class="pl">플랫폼</div>${ps.map(p=>row(PLAT[p.k][1], PLAT[p.k][0], p.krw, pct(p.krw, P.rev))).join("")}</div>`;
  if(as.length) h += `<div class="psec"><div class="pl">계정 Top ${Math.min(3, as.length)} <span>눌러서 이 계정만</span></div>${as.slice(0,3).map((a,i)=>`<button class="pacc${S.acc===a.k?" on":""}" data-acc="${esc(a.k)}"><span class="rk">${i+1}</span><span class="an">${esc(a.k)}</span><b>${man(a.krw)}<small>만원</small></b></button>`).join("")}</div>`;
  el.innerHTML = h + hint(mode); el.dataset.mode = mode;
  function hint(m){ return m === "all" ? `<div class="phint">막대를 누르면 그 ${S.gran==="month"?"달":"주"} 기준으로 바뀌어요 · Esc 해제</div>` : ""; }
}

/* ---------- publishing by country ---------- */
function renderPub(){
  const t = todayKST(), ws = weekStart(t), accs = accounts.filter(a=>inG(a["계정"]) && inA(a["계정"]));
  const cs = (S.country ? [S.country] : countriesG()).filter(c=>accs.some(a=>a["국가"]===c));
  const box = $("#pubChart");
  if(!cs.length){ $("#countryCards").innerHTML = `<div class="empty">@${esc(S.acc)}은(는) 자동 업로드 시트에 없는 계정이라 발행 기록이 없어요.</div>`; $("#pubLegend").innerHTML = ""; box.innerHTML = ""; $("#pubH").textContent = ""; return; }
  const C = Object.fromEntries(cs.map(c=>[c,{total:0}]));
  accs.forEach(a=>{ const c = a["국가"]; if(!C[c]) return; const A = agg[a["계정"]] || {p:{}}; for(const d in A.p) C[c].total += A.p[d]; });
  $("#countryCards").innerHTML = cs.map(c=>`<div class="cc" style="--c:${colorOf(c)}"><div class="name">${esc(c)}${S.acc ? ` <small>@${esc(S.acc)}</small>` : ""}</div><div class="tot"><b>${C[c].total.toLocaleString()}</b><small>누적 발행</small></div></div>`).join("");
  const AUTO0 = S.gran==="week" ? "2026-11-02" : "2026-11-01", [PF0, PE] = rng(), PF = PF0 < AUTO0 ? AUTO0 : PF0, days = PE >= PF ? bucketsIn(PF, PE) : [];
  $("#pubH").textContent = `${granName()} 발행 · ${md(PF)}~${md(PE)}`;
  const v = cs.map(c=>days.map(b=>accs.filter(a=>a["국가"]===c).reduce((n,a)=>{ const P = (agg[a["계정"]]||{}).p||{}; let x = 0; for(const d in P) if(bucketOf(d)===b && d>=PF && d<=PE) x += P[d]; return n+x; },0)));
  $("#pubLegend").innerHTML = cs.map((c,k)=>`<span><i class="sq" style="background:${colorOf(c)}"></i>${esc(c)} <b>${v[k].reduce((a,b)=>a+b,0).toLocaleString()}</b></span>`).join("");
  const W = Math.max(280, box.clientWidth), H = W<520?170:210, L=36, R=8, T=18, B=24, iw=W-L-R, ih=H-T-B;
  const tots = days.map((_,i)=>v.reduce((n,s)=>n+s[i],0)), max = niceMax(Math.max(1, ...tots));
  const bw = Math.min(iw/Math.max(1,days.length), 150), x0 = L + (iw - bw*days.length)/2, w = Math.max(4, Math.min(56, bw*0.55)), si = days.indexOf(S.sel);
  const y = n => ih*n/max;
  let svg = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="선택 기간 국가별 발행 막대 그래프"><g class="axis">`;
  svg += [0,.5,1].map(f=>`<line class="gridline" x1="${L}" x2="${W-R}" y1="${T+ih-ih*f}" y2="${T+ih-ih*f}"/><text x="${L-6}" y="${T+ih-ih*f+4}" text-anchor="end">${Math.round(max*f)}</text>`).join("");
  const pstep = Math.max(1, Math.ceil(days.length/(W<520?5:12)));
  svg += days.map((d,i)=>(i===si || ((days.length-1-i)%pstep===0 && (si < 0 || Math.abs(i-si)*bw >= 70)))?`<text x="${x0+bw*i+bw/2}" y="${H-6}" text-anchor="middle"${i===si?' class="on"':""}>${bLabel(d)}</text>`:"").join("") + `</g>`;
  if(si >= 0) svg += `<rect x="${x0+bw*si+2}" y="${T-12}" width="${bw-4}" height="${ih+12}" rx="12" fill="var(--acc-soft)"/>`;
  days.forEach((d,i)=>{ let base = T+ih; const cx = x0+bw*i+(bw-w)/2, tot = tots[i], dim = si >= 0 && i !== si ? ' opacity=".32"' : "";
    svg += `<g${dim}>`;
    cs.forEach((c,k)=>{ const h = y(v[k][i]); if(h<=0) return; const top = k===cs.length-1 || !v.slice(k+1).some(s=>s[i]>0);
      const hh = Math.max(1, h - (top?0:2)), r = Math.min(6, w/2, hh);
      svg += top ? `<path d="M${cx},${base} v${-(hh-r)} q0,-${r} ${r},-${r} h${w-2*r} q${r},0 ${r},${r} v${hh-r} z" fill="${colorOf(c)}"/>` : `<rect x="${cx}" y="${base-hh}" width="${w}" height="${hh}" fill="${colorOf(c)}"/>`;
      base -= h; });
    if(tot && (bw >= 30 || d===bucketOf(t))) svg += `<text x="${cx+w/2}" y="${T+ih-y(tot)-5}" text-anchor="middle" class="barval">${tot}</text>`;
    svg += `</g><rect class="hit" data-i="${i}" x="${x0+bw*i}" y="${T}" width="${bw}" height="${ih}" fill="transparent"/>`; });
  svg += `</svg><div class="tip"></div>`;
  box.innerHTML = svg;
  const tip = $(".tip", box);
  box.querySelectorAll(".hit").forEach(h=>{ h.addEventListener("pointerenter",()=>{ const i=+h.dataset.i;
    tip.innerHTML = tipHTML(`${bTitle(days[i])}${days[i]===bucketOf(t)?" (지금)":""} 발행완료`, cs.map((c,k)=>[colorOf(c), c, v[k][i].toLocaleString()+"개"]));
    placeTip(tip, box, x0+bw*i+bw/2, T+ih-y(tots[i])); }); h.addEventListener("pointerleave",()=>tip.style.display="none"); });
}

/* ---------- rankings ---------- */
function bars(el, items, empty){
  if(!items.length){ el.innerHTML = `<div class="empty">${empty}</div>`; return; }
  const max = Math.max(...items.map(i=>i.value));
  el.innerHTML = items.map(i=>{ const ext = i.href ? `<a class="ext" href="${esc(i.href)}" target="_blank" rel="noopener" title="${i.pick ? "프로필 열기" : "게시물 열기"}">↗</a>` : "";
    const inner = `<div class="lab"><span class="n">${esc(i.label)}${i.sub?`<small>${esc(i.sub)}</small>`:""}${ext}</span><span class="v">${won(i.value)}</span></div><div class="track"><div class="bar" style="width:${(100*i.value/max).toFixed(1)}%;background:${i.color}"></div></div>`;
    if(i.pick){ const on = S.acc === i.pick; return `<div class="row pick${on?" on":""}${S.acc && !on?" dim":""}" role="button" tabindex="0" aria-pressed="${on}" data-acc="${esc(i.pick)}" title="${on ? "선택 해제" : "이 계정만 보기"}">${inner}</div>`; }
    return `<div class="row">${inner}</div>`; }).join("");
}
function embedOf(url){
  const u = String(url||""), t = /tiktok\.com\/.*\/video\/(\d+)/.exec(u), ig = /instagram\.com\/(?:p|reel|reels)\/([\w-]+)/.exec(u);
  if(t) return `https://www.tiktok.com/player/v1/${t[1]}?controls=1&progress_bar=1&play_button=1&volume_control=1&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0`;
  if(ig) return `https://www.instagram.com/p/${ig[1]}/embed/`;
  return "";
}
function top3(items, empty){
  const el = $("#top3");
  $("#topSub").textContent = `${rangeLabel()} 매출 순${S.acc ? " · @"+S.acc : ""}`;
  if(!items.length){ el.innerHTML = `<div class="empty">${empty}</div>`; return; }
  el.innerHTML = items.slice(0,3).map((it,i)=>{ const src = embedOf(it.url), ig = /instagram\.com/.test(it.url||"");
    return `<div class="vid"><div class="player${ig ? " ig" : ""}"><span class="rank">${i+1}위 · ${won(it.krw)}</span>${it.url ? `<a class="orig" href="${esc(it.url)}" target="_blank" rel="noopener" title="${esc(it.acc)} 원본 열기">↗</a>` : ""}<div class="under" aria-hidden="true"><b>${ig ? "Instagram" : "TikTok"}</b><span>오른쪽 위 ↗ 로 원본 보기</span></div>${src ? `<iframe data-url="${esc(it.url||"")}" src="${esc(src)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(it.acc)} 게시물 · ${won(it.krw)}"></iframe>` : `<a class="ph" href="${esc(it.url||"#")}" target="_blank" rel="noopener">게시물 열기 ↗</a>`}</div></div>`; }).join("");
  el.querySelectorAll("iframe").forEach(watchPlayer);
}
/* TikTok 플레이어가 오류(onPlayerError: 1001 영상 없음 · 2001 서버 오류 · 3001 재생 실패)를 보내면 원본 링크 카드로 바꿔요. 자동재생 막힘(3002)은 무시. */
addEventListener("message", e=>{ let h = ""; try{ h = new URL(e.origin).hostname; }catch(_){} if(!/tiktok\.com$/.test(h)) return; let d = e.data; try{ if(typeof d==="string") d = JSON.parse(d); }catch(_){ return; }
  if(!d || !d["x-tiktok-player"] || !/^onPlayerError$|^onError$/.test(d.type)) return; const v = d.value || {}; if(v.errorCode === 3002 || v.errorType === "AUTOPLAY_ERROR") return;
  const f = [...document.querySelectorAll("#top3 iframe")].find(x=>x.contentWindow===e.source); if(f) playerFail(f, v.errorCode); });
function watchPlayer(){}
function playerFail(f, code){ const box = f.parentNode; if(!box || !f.isConnected) return; const url = f.dataset.url, src = f.src; f.remove();
  const ph = document.createElement("div"); ph.className = "ph fail";
  ph.innerHTML = `<span>${code===1001 ? "틱톡에서 이 영상을 찾을 수 없어요" : "틱톡 플레이어 오류로 영상을 못 불러와요"}</span><a href="${esc(url)}" target="_blank" rel="noopener">틱톡에서 보기 ↗</a><button type="button">다시 시도</button>`;
  ph.querySelector("button").onclick = () => { const n = document.createElement("iframe"); n.dataset.url = url; n.src = src; n.title = "게시물"; n.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; n.allowFullscreen = true; ph.replaceWith(n); watchPlayer(n); };
  box.append(ph); }
function renderRanks(){
  const scope = rangeLabel();
  $("#accSub").textContent = `${scope} · 줄을 누르면 이 계정만 걸러 봐요`;
  if(isMof()){
    const ALL = mofInAll(), L = mofIn(), byA = {}, byP = {};
    ALL.forEach(m=>{ const a = byA[m.acc] = byA[m.acc] || {acc:m.acc, c:m.c, krw:0}; a.krw += m.rev; });
    L.forEach(m=>{ String(m.product||"제품명 없음").split(/,\s*/).slice(0,1).forEach(p=>{ const P = byP[p] = byP[p] || {p, krw:0, n:0}; P.krw += m.rev; if(m.rev) P.n++; }); });
    const T = sumK(L,"rev");
    top3(L.filter(m=>m.rev>0).sort((a,b)=>b.rev-a.rev).slice(0,3).map(m=>({ acc: m.acc, sub: `${m.product || m.title} · ${md(m.date)} 업로드`, krw:m.rev, color:colorOf(m.c), url:m.url,
      facts:[["기간 매출 비중", pct(m.rev,T)+"%", pct(m.rev,T)], ["주문", m.orders.toLocaleString()+"건"], ["ROAS", m.cost ? Math.round(100*m.rev/m.cost).toLocaleString()+"%" : "–"], ["조회수", m.views.toLocaleString()]] })), "이 범위에 업로드한 모팩 영상 중 매출 난 영상이 없어요.");
    bars($("#accBars"), Object.values(byA).filter(a=>a.krw>0).sort((a,b)=>b.krw-a.krw).map(a=>({label:a.acc, sub:a.c, value:a.krw, color:colorOf(a.c), pick:a.acc, href:`https://www.tiktok.com/@${a.acc}`})), "이 기간에는 매출이 없어요.");
    bars($("#prodBars"), Object.values(byP).filter(p=>p.krw>0).sort((a,b)=>b.krw-a.krw).map(p=>({label:p.p, sub:`매출 난 영상 ${p.n}개`, value:p.krw, color:"var(--ink-bar)"})), "이 범위에는 매출 난 제품이 없어요.");
    $("#prodSub").textContent = "모팩 시트의 '노출 제품 명' 기준 (여러 개면 첫 번째)";
  } else {
    $("#prodSub").textContent = "자동 발행 영상과 연결된 매출만";
    const all = sales.filter(s=>inC(s.country) && inG(s.acc) && inR(s.date)), list = all.filter(s=>inA(s.acc)), byC = {}, byA = {}, byP = {}, T = sumK(list);
    all.forEach(s=>{ const a = byA[s.acc] = byA[s.acc] || {acc:s.acc, c:s.country, krw:0, pf:s.platform}; a.krw += s.krw; });
    list.forEach(s=>{ const c = byC[s.key] = byC[s.key] || {s, krw:0, days:new Set(), last:""}; c.krw += s.krw; c.days.add(s.date); if(s.date > c.last) c.last = s.date; });
    const top = Object.values(byC).sort((a,b)=>b.krw-a.krw);
    top.forEach(c=>{ const r = c.s.vid && byPost.get(c.s.vid); if(!r) return; const p = prodOf(r); const P = byP[p] = byP[p] || {p, krw:0, n:0}; P.krw += c.krw; P.n++; c.r = r; c.p = p; });
    top3(top.slice(0,3).map(c=>({ acc: c.s.acc, sub: c.r ? `${c.p} · ${md(c.r.date)} 발행` : c.s.platform==="instagram" ? "인스타그램" : "자동 발행 전 영상", krw:c.krw, color:colorOf(c.s.country), url:c.s.url,
      facts:[["기간 매출 비중", pct(c.krw,T)+"%", pct(c.krw,T)], ["매출 난 날", c.days.size+"일"], ["마지막 매출", md(c.last)], ["플랫폼", c.s.platform==="instagram" ? "Instagram" : "TikTok"]] })), "이 범위에는 매출이 없어요.");
    bars($("#accBars"), Object.values(byA).sort((a,b)=>b.krw-a.krw).map(a=>({label:a.acc, sub:a.c, value:a.krw, color:colorOf(a.c), pick:a.acc, href: a.pf==="instagram" ? `https://www.instagram.com/${a.acc}/` : `https://www.tiktok.com/@${a.acc}`})), "이 범위에는 매출이 없어요.");
    bars($("#prodBars"), Object.values(byP).sort((a,b)=>b.krw-a.krw).map(p=>({label:p.p, sub:`영상 ${p.n}개`, value:p.krw, color:"var(--ink-bar)"})), "아직 자동 발행 영상(11/4~)의 매출이 없어요. 매출 시트에 틱톡 영상 주소가 들어오면 제품별로 묶여요.");
  }
  $("#rankGrid").classList.toggle("prod-empty", !!$("#prodBars .empty"));
}

/* ---------- controls ---------- */
function renderAdj(){
  const box = $("#adjList"); if(!box) return;
  const t = todayKST(), L = ADJ.slice().sort((a,b)=>(b.added||"").localeCompare(a.added||"") || b.date.localeCompare(a.date));
  const state = a => !a.est ? `<span class="ast ok">확정</span>` : !a.due ? `<span class="ast est">추정</span>`
    : a.due < t ? `<span class="ast late">추정 · 교체 예정 ${md(a.due)} 지남</span>` : a.due === t ? `<span class="ast due">추정 · 오늘 교체 예정</span>` : `<span class="ast est">추정 · ${md(a.due)} 교체 예정</span>`;
  const pending = L.filter(a=>a.est && a.due && a.due <= t).length;
  box.innerHTML = L.length ? `${pending ? `<div class="adjwarn">확정값으로 바꿀 항목 ${pending}개 · 값 주시면 Claude가 바꾸고 입력일을 갱신해요</div>` : ""}<ul class="adjl">${L.map(a=>`<li><div class="ad"><span>${a.from ? md(a.from)+"~"+md(a.to) : md(a.date)}</span><span>${esc(a.kind)}</span><span>${a.pf==="meta" ? "Meta 광고" : (a.group||"main")==="mofax"?"MOFAX":"자체 계정"}</span><span><i class="dot" style="background:${colorOf(a.pf==="meta" ? "Meta" : a.c)}"></i>${a.pf==="meta" ? "Meta" : esc(a.c)}</span></div><b>${won(a.krw)}</b><p>${esc(a.memo||"")}</p><div class="am"><span>입력 ${a.added ? md(a.added) : "–"}</span>${state(a)}</div></li>`).join("")}</ul>`
    : `<div class="empty">아직 없어요. 기획 계정 광고비처럼 시트에 없는 금액을 알려주시면 여기에 넣고 매출 추이·KPI·일자별 표 합계에 같이 반영해요.</div>`;
}
/* 선택 상태 표시: 기간 바 · 사이드바 · 카드 머리의 범위 알약 */
function renderChips(){
  const chips = [];
  if(S.sel) chips.push(`<button type="button" class="chip" data-clear="sel" title="선택 해제">${esc(bTitle(S.sel))}<i aria-hidden="true">×</i></button>`);
  if(S.acc) chips.push(`<button type="button" class="chip" data-clear="acc" title="계정 선택 해제">@${esc(S.acc)}<i aria-hidden="true">×</i></button>`);
  const html = chips.join("") + (chips.length > 1 ? `<button type="button" class="chip clr" data-clear="all">모두 해제</button>` : "");
  $("#chips").innerHTML = html; $("#chips").hidden = !chips.length; $("#rNote").hidden = !!chips.length;
  const [f,e] = rng(), fb = document.getElementById("fbox");
  if(fb) fb.innerHTML = `<div class="fl">보는 범위</div><div class="fr">${md(f)}~${md(e)} · ${granName()}${S.country ? " · "+esc(S.country) : ""}</div>` + (chips.length ? `<div class="fc">${html}</div>` : `<div class="fh">매출 막대나 계정을 누르면 모든 카드가 같이 걸러져요</div>`);
  const sc = [S.sel ? rangeLabel() : "", S.acc ? "@"+S.acc : ""].filter(Boolean).join(" · ");
  document.querySelectorAll(".scope").forEach(el=>{ el.hidden = !sc; el.textContent = sc; });
  const t = todayKST(), ms = monthStart(t), lm = monthStart(addDays(ms,-1)), q = {all:[firstDate(), t], "4w":[addDays(weekStart(t),-21), t], tm:[ms, t], lm:[lm, addDays(ms,-1)]};
  $("#rQuick").querySelectorAll("button").forEach(b=>{ const r = q[b.dataset.q]; b.setAttribute("aria-pressed", !!r && r[0]===f && r[1]===e); b._r = r; });
}
function renderAll(){ if(S.sel && !bucketsIn(...rng()).includes(S.sel)) S.sel = ""; renderSales(); renderPub(); renderRanks(); renderAdj(); renderChips(); }
function refresh(){ renderAll(); renderLog(); }
$("#country").innerHTML = [["","전체"], ...countries.map(c=>[c,c])].map(([v,l])=>`<button data-c="${v}" aria-pressed="${v===S.country}">${v?`<span class="dot" style="background:${colorOf(v)}"></span>`:""}${l}</button>`).join("");
$("#country").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; S.country = b.dataset.c; $("#country").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed", x===b)); renderAll(); });
function setRange(f, e){ if(f && e && f > e) [f, e] = [e, f]; S.from = f && f !== firstDate() ? f : ""; S.to = e || todayKST();
  $("#rFrom").value = S.from || firstDate(); $("#rTo").value = S.to; renderAll(); renderLog(); }
$("#rFrom").onchange = () => setRange($("#rFrom").value, $("#rTo").value);
$("#rTo").onchange = () => setRange($("#rFrom").value, $("#rTo").value);
const syncGran = () => $("#rGran").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.g===S.gran));
$("#rGran").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; S.gran = b.dataset.g; S.sel = ""; syncGran(); refresh(); });
S.to = todayKST(); $("#rFrom").value = firstDate(); $("#rTo").value = S.to; $("#rFrom").max = $("#rTo").max = todayKST(); syncGran();
/* ---------- 월별 결산 (주간 보고 확정치 · 수기 입력. 월 결산이 나오면 Claude가 한 달씩 추가) ---------- */
const MONTHS = [
  { m:"2026-11", label:"11월", range:"11/1~11/29", total:19714193, prev:3207316, pub:"2,421건", roas:"295%", cost:"13,964,548원", unit:"5,768원", page:"https://claude.ai/artifact/XzqoM4j89uxehPuXPvMmHX",
    split:[["META",18372529,"#8b5cf6","쇼피파이 18,188,850 · 아마존 계정 183,679 · 93% · 12/7 광고관리자 재조회"],["TTS",1277227,"var(--us)","US 749,500 · MX 527,727 (MXN 7,438 · 11/1 환율 70.95원) · 11/26~29 매출 0"],["모팩",64437,"var(--ink-bar)","1주차 45,436 · 2주차 19,001"]],
    kpi:[["총 발행량","2,421건","10월 1,015건의 2.4배"],["META AI ROAS","295%","1~4주차 · 광고비 6,168,398원"],["TTS","170%","10월 749,685원 대비"],["자동화 발행","2,456건","11/30 10시 기준 · 하루 평균 131건"],["제작 비용","13,964,548원","260,137.58크레딧 · $10,406 (1크레딧 $0.04 · $1 1,342원)"],["건당 비용","5,768원","제작 비용 ÷ 발행 2,421건"]],
    weeks:[["1주차 11/1~7",5326820],["2주차 11/8~14",3378158],["3주차 11/15~22",4200873],["4주차 11/23~29",6808342]],
    top:[["META_ALL_A01 BF 70% 배너","11,262,437원 · 97건"],["META_BEC_A16 콩 크림 광채 · 제형","3,667,806원 · 24건"],["META_BEC_A01 콩 크림 보습 튜토리얼","748,630원 · 4건"],["META_BEC_A17 콩 크림 광채 · 제형","627,708원 · 5건"],["META_BEC_A18 콩 크림 건조 BnA","385,007원 · 3건"]],
    notes:["매출은 META 할인율 단일 메시지 배너 + 콩 크림 '단지 노출 + 이유 한 줄 + 피부 결과' 포맷에서 발생 (전체의 93%)","TTS 매출의 78%는 10월 이전 업로드 영상 · 11월 신규는 시카 크림 2건 277,650원","자동화 콘셉트 ①~④ 650건 2주 매출 0 → 교체 · 콩 크림 포맷 · MX_bareskin 기존 영상 승격","META는 12/7 광고관리자 재조회 기준 · 1주차 ALL_A01 · A02(퍼포팀 BFCM 캠페인) 4,519,613원과 늦게 잡힌 전환 포함"] },
  { m:"2026-10", label:"10월", range:"10/1~10/31", total:3207316, prev:2703806, pub:"1,015건", prevNote:"9월 총매출 2,703,806원(틱톡 659,557 + 인스타 2,044,249)", page:"https://claude.ai/artifact/3kXR5woBT7DrQvaSWw8jsh", page2:["변수 실험 보드","https://claude.ai/artifact/4StvQmnD6toXFagcivAb88"],
    split:[["TTS",749685,"var(--us)","9월(5주) 659,557원 대비 114% · 주 평균 131,911 → 187,421원 (1.4배)"],["그 외",2457631,"var(--ink-bar)","META · 인스타 · 기획 계정 광고 등 (10월 결산 합계 − TTS)"]],
    kpi:[["총 작업량","1,015건","9월 256건의 4.0배 · KPI 300건의 3.4배"],["TTS 주 평균","1.4배","131,911 → 187,421원"],["변수 테스트","14개","1~4차 · 테스트 영상 481건"],["할인율 소구","1,094%","US_mae ROAS · CTR 8% · US 첫 매출"],["카피 변경","3회 연속","1·2·3차 매출 · 대표 영상 3주간 재매출"],["BnA 상세페이지","CVR 2.1배","3.6% → 7.6% · 일 주문 18 → 33건"]],
    weeks:[],
    tests:[["1차 10/5~9","섬네일 · 카피 변경","매출","3초 후킹 · 영상 길이 · AI+실제 이미지 → 매출 0"],["2차 10/12~16","카피 변경 (유지)","매출","B/A 누끼+사용법 · 애니메이션 · 인종 변경 → 매출 0"],["3차 10/19~23","카피 변경 · 할인율 소구(승격)","매출","USP 극대화 BnA · 연령대/체형 → 매출 0"],["4차 10/26~30","구전 · 루틴+CTA · 사용법 · 할인율","판정 11/2","4개 모두 조회 600회 이상 → 할인율 · 사용법 유지, 구전 단독 교체"]],
    top:[["META_A01 (5주차)","307,821원 · ROAS 189%"],["US_mae 할인율 소구 (3차)","284,053원 · ROAS 1,094%"],["MX_bareskin 카피 변경 대표 영상 (1차)","주문 6건 · MXN 3,209 (약 243,900원)"],["META_A04 (5주차)","195,668원 · ROAS 306%"],["MX_bareskin (5주차)","82,840원 · ROAS 434%"]],
    notes:["매출은 영상 형식(후킹 · 길이 · 애니메이션 · 누끼)이 아니라 메시지 변수(카피 변경 · 할인율 소구)에서 발생 · 형식 변수는 조회 최고 978회, 주문 0","같은 카피라도 레티듀 듀오 단독 영상은 주문 0 → 카피 × 제품 구성이 함께 작동","밴 원인은 한 계정 몰아올리기 → 인당 3개 계정 순환(1개 계정 3~5일 휴식)으로 회복, 운영 기준으로 적용","11월 방향 : 검증 소재 8 : 신규 2 제작 + BF 대응 + 물량 자동화"] },
];
/* 추이 표에만 나오는 달 (상세 결산 없음) */
const MONTHS_OLD = [ { m:"2026-09", label:"9월", range:"9/1~9/30", total:2703806, pub:"256건", split:[["TTS",659557,"var(--us)"],["인스타",2044249,"var(--ig)"]] },
  { m:"2026-12", label:"12월 진행 중", range:"11/30~12/13 · 2주차까지 (11/30 포함)", partial:true, total:2293744, roas:"336%", split:[["META",2149057,"#8b5cf6"],["TTS",144687,"var(--us)"]] } /* 12/14: 1주차 1,503,921 + 2주차 789,823 (META 1,455,690+693,367 · TTS 48,231+96,456) · ROAS = META 2,149,057 ÷ 광고비 638,996 */ ];
S.mon = MONTHS[0].m;
/* ---------- 월별 결산 페이지 (12/7: MOFAX처럼 위 버튼으로 따로 보는 페이지) ---------- */
function renderMonthTrend(){
  const box = $("#mTrend"); if(!box) return;
  const L = [...MONTHS, ...MONTHS_OLD].sort((a,b)=>a.m.localeCompare(b.m)), max = Math.max(1, ...L.map(o=>o.total));
  const names = []; L.forEach(o=>o.split.forEach(sp=>{ if(!names.includes(sp[0])) names.push(sp[0]); }));
  const order = ["META","TTS","모팩","인스타","그 외"]; names.sort((a,b)=>(order.indexOf(a)+99)%99-(order.indexOf(b)+99)%99);
  const cell = (o, f) => { const v = f(o); return `<td${o.m===S.mon?' class="on"':""}>${v==null||v===""?'<span class="na">–</span>':v}</td>`; };
  const row = (lab, f, cls) => `<tr${cls?` class="${cls}"`:""}><th>${lab}</th>${L.map(o=>cell(o,f)).join("")}</tr>`;
  const sv = (o, n) => { const x = o.split.find(sp=>sp[0]===n); return x ? won(x[1]) : null; };
  box.innerHTML = `<div class="mpt-scroll"><table class="mpt"><thead><tr><th></th>${L.map(o=>`<th${o.m===S.mon?' class="on"':""}>${MONTHS.some(x=>x.m===o.m) ? `<button type="button" data-m="${o.m}">${esc(o.label)}</button>` : esc(o.label)}<small>${esc(o.range)}</small></th>`).join("")}</tr></thead><tbody>
    ${row("총매출", o=>`<b class="big">${won(o.total)}</b><i class="tb"><i style="width:${(100*o.total/max).toFixed(1)}%"></i></i>`, "tot")}
    ${row("전월 대비", o=>{ if(o.partial) return '<span class="na">집계 중</span>'; const i = L.indexOf(o), p = o.prev || (i>0 ? L[i-1].total : 0); return p ? `<b class="up">${(o.total/p).toFixed(1)}배</b>` : null; })}
    ${names.map(n=>row(n, o=>sv(o,n))).join("")}
    ${row("발행량", o=>o.pub)}
    ${row("META AI ROAS", o=>o.roas)}
    ${row("제작 비용", o=>o.cost)}
    ${row("건당 비용", o=>o.unit)}
  </tbody></table></div>`;
}
/* ---------- 12/7 월별 결산 보고서 (아티팩트 11월 · 10월 결산을 같은 포맷으로 옮김) ---------- */
const RTT = (h, v) => `https://www.tiktok.com/@${h}/video/${v}`, RDRV = id => `https://drive.google.com/file/d/${id}/view`;
const RADS = "https://adsmanager.facebook.com/adsmanager/manage/ads?business_id=282196976467024&date=2026-11-01_2026-11-28&filter_set=SEARCH_BY_ADGROUP_NAME-STRING_SET%1ECONTAINS_ALL%1E[%22ALL_A01_%ED%95%A0%EC%9D%B8%22]&act=";
const RPT = {
 "2026-11": { tab:"AI 숏츠 · 2026년 11월 마감", h1:"11월, AI 소재가 인플루언서 소재를 넘었다 — 매출 1,971만 원, 10월의\u00a06.1배",
  lede:"같은 META 광고 계정에서 AI 소재 ROAS 393%, 인플루언서 소재 144% (2.7배 · 11/23~27). 인플루언서 섭외 없이 AI 소재만으로 META 매출 1,837만 원(전체의 93%)을 냄 → 인플루언서 소재를 AI로 대체할 수 있다는 걸 확인.",
  read:{lab:"11월 총매출 (11/1~29)", v:19714193, cmp:[["6.1배","10월 3,207,316원 대비"],["2,421건","총 발행량 (10월 1,015건의 2.4배)"],["2.7배","AI 소재 ROAS, 같은 계정 인플루언서 소재 대비 (393% vs 144%)"]]},
  strips:[["META",18372529,"ink","쇼피파이 18,188,850 · 아마존 계정 183,679 · 전체의 93%"],["TTS",1277227,"red","US 749,500 · MX 527,727 (MXN 7,438 · 11/1 환율 70.95원) · 10월 749,685원 대비 170% · 11/26~29 매출 0"],["모팩",64437,"ink","1주차 45,436 · 2주차 19,001"],["META 광고비",6168398,"mof","1~4주차 쇼피파이 AI 소재 · 매출 18,188,850원 · ROAS 295%"]],
  S:[
   {t:"vs", id:"vs", nav:"AI vs 인플루언서", h:"AI 소재 vs 인플루언서 소재 — 같은 광고 계정에서 ROAS 2.7배", p:"META 쇼피파이 광고 계정 · 같은 기간 · 광고비 대비 매출(ROAS). BF가 끝난 12월 1주차에도 AI 소재가 앞섬.",
    rows:[["11/23~27 · BF 기간",393,144,"2.7배"],["11/30~12/4 · BF 종료 후",198,121,"1.6배"]],
    side:"11월에 한 일",
    did:[["1,837만 원","META 광고 소재를 퍼포팀 성과 데이터로 기획 · 제작 → 11월 매출의 93%"],["2,421건","자동화로 발행 (10월 1,015건의 2.4배) · 건당 제작비 5,768원"],["$1,341","순디빌리지 자사몰 매출 (1,762,858.49원) · 25개국 이상 유입"],["25개","매출 낸 소재 · 콩 크림 '단지 노출 + 이유 한 줄 + 피부 결과' 포맷 발견 → 12월 자동화에 적용"]]},
   {t:"weeks", id:"weekly", nav:"주차별 매출", h:"주차별 매출 — 1주차부터 BF 배너 매출, BF 주말로 4주차 최고치", p:"META는 12/7 광고관리자 재조회 숫자(늦게 잡힌 전환 포함), TTS는 늦게 들어온 2·3주차분까지 넣은 마감 숫자.",
    keys:[["META","ink"],["TTS (US+MX)","red"],["모팩","mof"]],
    rows:[["1주차","11/1~7",[4955163,326221,45436],"BF 배너(ALL_A01) 퍼포팀 BFCM 캠페인 시작 · META ROAS 213%"],["2주차","11/8~14",[2913687,445470,19001],"BF 70% 배너 · META ROAS 242%"],["3주차","11/15~22",[3803252,397621,0],"콩 크림 소재 시작 · META ROAS 367%"],["4주차","11/23~29",[6700427,107915,0],"BF 주말 포함 · META ROAS 400%"]],
    note:"MX는 11/1 환율 1 MXN = 70.95원 · TTS는 TikTok 최종 raw 데이터 기준, 11/26~29 TTS 매출 0 (확인 완료) · 11/30은 12월 1주차로 집계 · META 아마존 계정은 트래픽 목표라 메타 집계 구매만 반영(2주차 183,679원)."},
   {t:"facts", id:"sundy", nav:"순디빌리지", h:"순디빌리지 — 자사몰 매출 $1,341 (1,762,858.49원) · 25개국 이상 유입", p:"AI팀 기획 · 제작 전담. 공식 브랜드 계정 콘텐츠 · KV · 웹사이트 · 'Light Up Your Country' 이벤트(11/23~27).",
    facts:[["$1,341 (1,762,858.49원)","순디빌리지에서 벌어들인 자사몰 매출 · 구매 15명 · 주문 16건",1],["2,339명","순디빌리지 총 접속자 (11/30 기준)"],["583개","트리 오너먼트"],["14.7%","블프 클릭률 (11/16~29)"]],
    list:[["이벤트","방문자 803명 · 오너먼트 136명 · 공유 52명 · 자사몰 구매 4명 $271"],["멕시코","오너먼트 참여 52% · 공유 29%로 방문자 100명 이상 국가 중 가장 높음 (주 유입 틱톡)"],["다음","12월 홀리데이 이벤트 12/1 기획 확정 → 12/7 오픈"]]},
   {t:"reel", id:"reel", nav:"매출 소재 영상", h:"매출 낸 소재 25개 — 영상 보기", p:"11월 매출이 잡힌 소재 전부, 매출순. 영상은 카드에서 바로 재생 (META는 드라이브 · 인스타 원본, TT는 틱톡).",
    extra:" + 모팩 계정 64,437원 = 11월 총매출 19,714,193원",
    cards:[
     ["meta","ALL_A01","META · 쇼피파이","BF 70% 할인 배너",11262437,"97건","4주 연속 매출. 주간 ROAS 188 → 242 → 522 → 468%. 1주차는 퍼포팀 BFCM 캠페인(ASC · 리타겟)에서 집행",RDRV("1yNw2MGj72orJLiNsBDKNbjKZEOwf_65B"),"keep"],
     ["meta","BEC_A16","META · 쇼피파이","콩 크림 광채 · 제형",3667806,"24건","2주 연속. ROAS 276 → 494%, 썸스톱율 18.6%, 장바구니 108",RDRV("1lBvLwzp0w8Q-wkXBBt5Pm6_NAcg4CV2f"),"keep"],
     ["meta","BEC_A01","META · 쇼피파이","콩 크림 보습 튜토리얼",748630,"4건","2주 연속. 첫 자막 'went viral' 사회적 증거 + Day 경과. 4주차 ROAS 478%",RDRV("1VMt0zOm7tVqaVbkAgJ7maFy8EGlZOR8Z"),"keep"],
     ["meta","BEC_A17","META · 쇼피파이","콩 크림 광채 · 제형",627708,"5건","ROAS 177 → 145%. CTR 1.75%지만 클릭 대비 구매 4.1%",RDRV("1GGFiIAybuZe1TAp9gp8Fte3D2UKSA3Yy")],
     ["meta","BEC_A18","META · 쇼피파이","콩 크림 건조 BnA",385007,"3건","4주차 · 지출 0 · 집행 종료 후 기여 전환(7일 클릭)",RDRV("1V72pHKSQ-DFO14Ana7_2I4TYoronqtTm")],
     ["tt","MX_mae","TikTok · MX","기존 영상 (10/23 업로드)",287277,"MXN 4,049","11/8 · 11/22 매출",RTT("mae__bennett","7699738670793837837")],
     ["meta","BEC_A02","META · 쇼피파이","콩 크림 광채 · 제형",225628,"2건","4주차 ROAS 158%",RDRV("1d49swRAK7nnj8XsK6t0yM14rc-Lv4Bil")],
     ["tt","US_mae","TikTok · US","기존 영상 (10/8 업로드)",218549,"","11/12 · 11/15 매출",RTT("mae__bennett","7694184817012886798")],
     ["tt","MX_bareskin","TikTok · MX","레티듀 듀오 + PDRN 콜라겐 크림 (10/7)",206110,"MXN 2,905","테스트 밖 기존 영상. 4주차 ROAS 2,076% → 리메이크 콘셉트로 승격",RTT("bareskin.stories","7693480845625101586"),"up"],
     ["meta","PTM_A04","META · 쇼피파이","커버 메인 + 할인 서브",195668,"1건","1주차 · 광고 세트 OFF 후 기여 전환","https://www.instagram.com/p/De_eXqdtGwN/"],
     ["meta","ALL_A01","META · 아마존 계정","할인 + 장바구니",183679,"3건","2주차 · 메타 집계 구매 (트래픽 목표 캠페인)",RDRV("116T4l3AfknsrSLkx292VYZn96mExCXcN")],
     ["meta","PTM_A02","META · 쇼피파이","묻어남",167312,"","1주차 · 광고 세트 OFF 후 기여 전환","https://www.instagram.com/reel/De0uJyWBdx9/"],
     ["tt","US_daisy","TikTok · US","시카 크림 계절감 + 구전 + 할인율 (11/3)",155106,"","11월 신규 변수 영상. 11/3~10 매출",RTT("imdaisy111","7703821905798647048"),"keep"],
     ["meta","BEC_A05","META · 쇼피파이","콩 크림 피부결 5일 사용",145894,"1건","4주차 · 지출 0 · 집행 종료 후 기여 전환",RDRV("12LqfLx5bbnkxm3Aap5jhca2g0RR1kSek")],
     ["tt","US_texturelab","TikTok · US","기존 영상 (10/26 업로드)",143676,"","11/8 · 11/22 매출",RTT("texturelab111","7700838504628112661")],
     ["meta","BEC_A04","META · 쇼피파이","콩 크림 보습 사용감",123937,"2건","ROAS 383 → 49%. 2주 모두 1건씩",RDRV("1GNuWw00U5fkwaNSitOKwdWqMbkZhlahO")],
     ["tt","US_daisy","TikTok · US","시카 크림 2번째 (11/3)",122544,"","11/3~11 매출 5회",RTT("imdaisy111","7703728401156295943"),"keep"],
     ["meta","BEC_A03","META · 쇼피파이","콩 크림 보습 사용감",107593,"1건","4주차 첫 구매 · ROAS 275%",RDRV("1Mj51MXrMJ2DbQhBHu2XlB0KDBtt6vvGl")],
     ["meta","BEC_A14","META · 쇼피파이","콩 크림 광채 · 제형",90095,"1건","4주차 첫 구매 · ROAS 471%",RDRV("18iCZhgBKCd6VZNCZXzdcrUHnVcDjDPkE")],
     ["meta","ALL_A02","META · 쇼피파이","BF 할인 배너 (리타겟)",255777,"3건","1주차 · 퍼포팀 리타겟 프로모션 캠페인 · ROAS 418%",RDRV("1Oslh2twFO_Ub-M6FlLt96ENpPIuEQPOO")],
     ["meta","BEC_A15","META · 쇼피파이","콩 크림 건조 + 할인",112788,"1건","4주차 · 늦게 잡힌 전환 · ROAS 206%",RDRV("1tZyQ-WXPGj7ecG3hjUfyD6X2mtCHqw6c")],
     ["meta","PTM_A06","META · 쇼피파이","광채",72570,"","1주차 · 광고 세트 OFF 후 기여 전환","https://www.instagram.com/p/De1CTGTNUVf/"],
     ["tt","US_mae","TikTok · US","기존 영상 (10/4 업로드)",62303,"","11/5 매출",RTT("mae__bennett","7692772456775404813")],
     ["tt","US_mae","TikTok · US","기존 영상 (9/28 업로드)",47322,"","11/2 매출",RTT("mae__bennett","7690460476009909518")],
     ["tt","MX_mae","TikTok · MX","4차 할인율 소재 (10/29)",34340,"MXN 484","11/4 매출",RTT("mae__bennett","7701600299504471309")]]},
   {t:"verdict", id:"tests", nav:"테스트 판정", h:"테스트 판정 — 메시지 소재만 매출, 자동화 콘셉트 4개는 교체", p:"판정 순서 매출 → 조회 → 공유. 매출 0은 정리, 테스트 밖에서 매출 난 소재는 다음 회차 콘셉트로 승격.",
    th:["회차 · 변수","결과","판정"],
    rows:[["4차 · 할인율 소구","MX_mae · US_daisy 매출","유지","keep"],["4차 · 사용법(루틴 내 사용 단계 + CTA)","매출 발생","유지","keep"],["4차 · 구전(사회적 증거) 단독","단독으로는 매출 없음","교체 → 계절감 · 공감 결합","swap"],["자동화 ① BF 할인 전면 소구","215건 · 2주 매출 0","중단","swap"],["자동화 ② 시카 크림 계절감","164건 · 2주 매출 0","교체","swap"],["자동화 ③ 매출 영상 리메이크","142건 · 2주 매출 0","교체 · MX_bareskin 추가","swap"],["자동화 ④ 대조군","129건 · 2주 매출 0","교체","swap"],["테스트 밖 · 콩 크림 '단지 노출 + 이유 한 줄 + 피부 결과'","10종 구매 · A16 · A01 2주 연속","자동화 콘셉트로 승격","up"],["테스트 밖 · MX_bareskin 기존 영상","206,110원 · ROAS 2,076%","자동화 콘셉트로 승격","up"]],
    side:"매출 소재 공통점",
    list:[["가격 혜택","BF 70% 배너 : 블랙 배경 + 네온 라임 '70%' 대형 숫자, 제품 바스켓 + 히어로 3종 카드. 4주 연속 매출(ROAS 188 → 242 → 522 → 468%), 11월 1,126만 원"],["콩 크림 포맷","0~1초 제품 단지 노출 + 첫 자막으로 구매 이유(고민 공감 · 사회적 증거 · 사용 챌린지) + 광채 · Day 경과 · Before/After로 피부 결과. 10종 구매"],["같은 콘셉트 차이","BEC_A17은 CTR 1.75%로 높지만 클릭 대비 구매 4.1%, BEC_A16은 12.7% → 클릭보다 구매 전환으로 판정"],["TTS","11월 TTS 매출의 78%(999,948원)가 10월 이전 업로드 영상. 11월 신규 중 매출은 시카 크림 2건(277,650원)"]]},
   {t:"facts", id:"ops", nav:"운영 · 자동화", h:"운영 · 자동화 — 하루 평균 131건, 11월 자동화 발행 2,456건", p:"물량은 자동화로, 판정은 매출로. 계정 정지 리스크 때문에 물량은 단계적으로 확대.",
    facts:[["2,421건","11월 총 발행량 (10월 1,015건의 2.4배)"],["2,456건","11월 자동화 발행 (11/30 10시 기준)"],["131건","하루 평균 발행 (전주 95건)"],["650건","자동화 콘셉트 테스트 영상 (①~④)"]],
    table:{th:["주차","발행량","구성 · 메모"], rows:[["1주차 11/1~7","587건","4차 변수 마무리 + 수동 업로드"],["2주차 11/8~14","474건","BF 배너 · 퍼포팀 소재 포함"],["3주차 11/15~22","446건","자동화 콘셉트 테스트 1주차 (평일분)"],["4주차 11/23~29","914건","발행 대기 271건 · 실패 · 보류 133건"]]}},
   {t:"cols", id:"etc", nav:"특이사항 · 프로젝트", cols:[
    {h:"특이사항", list:[["인력","4인 체제 운영(충원 중). 퇴사자 계정은 자동화 테스트용 전환"],["데이터","11/25 TTS 수집을 TikTok API 직접 적재로 변경. 11/12~22 매출 늦게 반영(444,758원). 11/26~29분 미적재 → 데이터팀 확인 요청"],["광고비","자동화 영상 광고비는 매출 난 날만 기록되는 구조 → 틱톡 광고관리자 지출 확인 필요"],["기획 계정","광고 협업 1건 $1,080, 12/1 입금 예정. 월 매출에는 미포함"],["장비","폰 33대 입고 : 자동화 광고 계정 30 · 아티스트 협업 2 · 기획 계정 1. API 30개 등록"]]},
    {h:"프로젝트 현황", st:"완료", list:[["B2C팀","멕시코 B2C 영상 제작"],["협업 계정","스파 브랜드 협업 계정 기획안 전달 · 운영 세팅"],["아티스트 협업","광고 계정 유심 문의"],["순디빌리지","12월 홀리데이 이벤트 기획 · 개발 (12/7 오픈)"],["순디빌리지","'Light Up Your Country' 이벤트 (11/23~27) · 공식 계정 릴스 3 · 이미지 1 · KV · 웹사이트 · 최종 도메인 전달 (11/11)"],["퍼포팀","쇼피파이 META 소재 12건 + 추가 2건 · 콩크림 아마존 소재 2건"],["일본팀","BF 광고 소재 21건"],["콘텐츠팀","BF 순디 4건"],["B2C팀","MX 순디 릴스 1건 · 콩 카퍼 펩타이드 UK · EU 론칭 인스타 스토리 이미지"],["아티스트 협업","광고 계정 생성 · 콘텐츠 기획"],["기획 계정","광고 콘텐츠 제작 · 추가 협업 논의"],["웹사이트","믹순 브랜드 사이트"]]}]},
   {t:"kpi", id:"dec", nav:"12월 KPI", h:"12월 KPI — 3개국 기반 구축, 발행 약 1.3만 건", p:"최종 목표 : 7개국 · 국가당 월 1만 건(TikTok 5천 + Instagram 5천). 2027년 2월부터 3개국 각 월 1만 건 체계로 확대 예정.",
    items:[["인프라","신규 기기 100대 12/15 세팅 완료(46 → 146대) · 기존 램프업 30계정 12/30 일 4건 · 신규 100대 1/19 풀가동"],["업로드","12월 약 1.3만 건 (US 5,200 · MX 4,600 · 3번째 국가 2,300 · 아티스트 협업 1,100)"],["소재","경쟁사 · 자사 고성과 기반 신규 후킹 · 매출 포맷 20개 이상, 베스트셀러 · 신제품 우선 배정"],["성과","GMV · CVR · ROAS 베이스라인 확보, 콘텐츠 1건당 제작 단가 산출, 콘텐츠 ID 100% 식별"],["확장 · 운영","3번째 국가 확정, Facebook · YouTube Shorts 제한 테스트, 업로드 성공률 95% · 계정 생존율 90%"]]}],
  foot:"기준 : 11/1~11/29 (4주차 11/23~29) · 11/30은 12월로 집계 · MX는 11/1 환율 1 MXN = 70.95원. 총매출 = META(쇼피파이 + 아마존 계정 메타 집계) + TTS(US + MX) + 모팩. META는 12/7 광고관리자 재조회(7일 클릭 · 1일 조회 기여, 늦게 잡힌 전환 포함) · AI 소재 = 광고 이름 A 번호 소재, 1주차 ALL_A01 · A02는 퍼포팀 BFCM 캠페인 집행분 포함. TTS 광고비는 매출 발생일만 기록돼 ROAS를 따로 적지 않음. 발행량은 기준 주에 발행된 콘텐츠 기준이며 매출 발생 시점과는 무관." },

 "2026-10": { tab:"AI 숏츠 · 2026년 10월 마감", h1:"10월 매출 321만 원 — 4주 테스트에서 매출이 나는 방향을 확인",
  lede:"10/5~10/30 4회차 · 테스트 영상 449개. 물량은 그대로 가져가면서 매주 변수를 바꿔 판정. 매출은 영상 형식보다 메시지(카피 · 할인율)에서 나왔고, 이 결과로 11월 블랙프라이데이 소재를 만듦.",
  read:{lab:"10월 총매출 (광고 수익 140만 원 포함)", v:3207316, cmp:[["약 60만 원↑","9월 약 260만 원 대비"],["1,015건","총 작업량 (9월 256건의 4.0배 · KPI 300건의 3.4배)"],["449개","테스트 영상 (1~4차 · 담당 4명)"]]},
  strips:[["기획 계정 광고",1400000,"ink","soya 계정 광고비 수령 · 광고 4건 작업 중"],["TTS",749685,"red","9월 5주 659,557원 대비 114% · 주 평균 131,911 → 187,421원 (1.4배)"],["그 외",1057631,"mof","META 광고 소재 · 인스타 등 (총매출 − TTS − 기획 계정 광고)"]],
  S:[
   {t:"vs", id:"m10-did", nav:"10월에 한 일", h:"10월에 한 일 — 물량 4배 + 매주 변수 테스트로 매출 나는 메시지를 찾음", p:"올리는 양은 유지하면서 매주 변수를 하나씩 바꾸고, 매출로 판정.",
    side:"10월에 한 일",
    did:[["1,015건","작업량 (9월 256건의 4.0배 · KPI 300건의 3.4배)"],["449개","주 단위 변수 테스트 4회 → 매출 나는 변수(카피 변경 · 할인율 소구) 찾음"],["1,094%","US 첫 매출 · 할인율 소구 ROAS"],["140만 원","기획 계정 광고 수익 · 계정을 광고 지면으로 판매"],["CVR 2배","BnA 상세페이지 개편 (3.6% → 7.6%)"]]},
   {t:"facts", id:"m10-wins", nav:"확인한 것", h:"확인한 것 — 4주 만에 나온 결과 4가지", p:"매출이 난 변수는 계속 가져가고, 매출이 없는 변수는 1회 만에 정리.",
    facts:[["1.4배","TTS 주 평균 · 10월 4주 만에 9월 5주 매출을 넘음 (114%, 659,557 → 749,685원)"],["카피 변경","1 · 2 · 3차 매 회차 매출 · 대표 영상 2개 주문 7건 약 285,300원, 3주 동안 계속 팔림"],["1,094%","US 첫 매출 · 3차 할인율 소구, US_mae 주문 3건 284,053원 · CTR 8%"],["140만 원","기획 계정(soya) 광고비 · 팔로워가 쌓인 계정이 광고 지면 역할을 한다는 것 확인"]],
    list:[["META 광고 소재","503,489원 · A01 307,821원 (ROAS 189%) · A04 195,668원 (ROAS 306%)"],["BnA 상세페이지","아마존 US 콩 카퍼 펩타이드 Meta 광고 CVR 3.6% → 7.6%, 일 주문 18건 → 33건 (10/22 개편)"],["사용법 메시지","4차 texturelab 첫 매출 16,639원 · ROAS 359%"]]},
   {t:"rounds", id:"m10-flow", nav:"주 단위 테스트", h:"주 단위 테스트 — 매주 결과를 보고 다음 변수를 정함", p:"형식 변수는 최고 978회까지 조회를 얻었지만 주문이 없었고, 매출은 모두 메시지 · 타깃 변수에서 나옴.",
    rounds:[
     ["1차 · 10월 2주차","영상 96개",[["세은","3초 후킹","조회 양호","mid"],["은진","영상 길이","미흡","bad"],["주아","섬네일/카피 변경","매출","ok"],["유리","AI 이미지 + 실제 이미지","중단","bad"]],""],
     ["2차 · 10월 3주차","영상 90개",[["세은","B/A 누끼 + 사용법","미흡","bad"],["은진","애니메이션","조회 양호","mid"],["주아","카피 변경 (유지)","매출","ok"],["유리","인종 변경","조회 양호","mid"]],""],
     ["3차 · 10월 4주차","영상 107개",[["세은","USP 극대화 BnA","미흡","bad"],["은진","할인율 소구 (승격)","매출 · Mae","ok"],["주아","카피 변경 (유지)","매출","ok"],["유리","연령대 / 체형","조회 양호","mid"]],"jumi · texturelab은 계정 제재로 조회가 낮게 나옴"],
     ["4차 · 10월 5주차","영상 156개",[["세은","루틴 + CTA","최고 920회","mid"],["은진","사용법","매출 · ROAS 359%","ok"],["주아","구전 마케팅","최고 603회","mid"],["유리","할인율 (확대)","최고 615회","mid"]],"전원 메시지 변수 · 조회 최고 루틴+CTA 920회"]],
    th:["판정","변수","이유"],
    rows:[["유지","카피 변경","1 · 2 · 3차 연속 매출 → 블랙프라이데이 기본 카피","keep"],["승격","할인율 소구","2차 기간 매출 → 3차 변수 → 3차 매출 3건","up"],["유지","사용법","4차 첫 매출 → 11월에도 이어서 테스트","keep"],["중단","AI + 실제 이미지","매출 없음 → 1회 만에 정리","swap"],["교체","형식 변수 (후킹 · 길이 · 애니메이션 · 누끼)","4차부터 전원 메시지 변수로 교체","swap"]],
    note:"3차 최고 조회수 : 카피 변경 668 · 연령대/체형 315 · 할인율 소구(texturelab) 202 · USP BnA 126. 4차는 사용법(texturelab)에서 첫 매출, 나머지 3개는 10월 마감 기준 주문 없음."},
   {t:"reel", id:"m10-reel", nav:"매출 소재", h:"매출 낸 소재 — 메시지 변수에서만 매출", p:"주간 보고 기준 매출순. 영상은 카드에서 바로 재생. US_mae는 영상 3개 매출 합산이라 그중 대표 할인율 영상을 넣음.",
    cards:[
     ["meta","PTM_A01","META · 5주차","커버 + 할인 (유리 · Valentina)",307821,"ROAS 189%","퍼포팀 10/31 인사이트에서 유일하게 유효한 소재 → 11월 BF 소재로 확장","https://www.instagram.com/reel/De0k15eMkBv/","keep"],
     ["tt","US_mae","TikTok · US","3차 할인율 소구 · 'UP TO 70% OFF' 대표 영상",284053,"주문 3건","US 첫 매출 · ROAS 1,094% · CTR 8%. 매출은 mae 영상 3개 합산, 카드 영상은 그중 매출 제일 큰 할인율 영상 (10/24 매출 128,246원)",RTT("mae__bennett","7689151469282446605"),"up"],
     ["tt","MX_bareskin","TikTok · MX","카피 변경 × 레티듀 듀오 + PDRN 콜라겐 크림 (10/7)",243900,"MXN 3,209","조회 8,925회 · 주문 6건. 10/10 첫 매출 → 10/26까지 3주 동안 재매출",RTT("bareskin.stories","7693480845625101586"),"keep"],
     ["meta","META_A04","META · 5주차","Adcode 커버 소재 (커버 메인 + 할인 서브)",195668,"ROAS 306%","담당자 보고 수치 (11/2 마감)","https://www.instagram.com/p/De_eXqdtGwN/"],
     ["tt","MX_bareskin","TikTok · MX","카피 변경 두 번째 영상",41400,"MXN 545","조회 6,020회 · 주문 1건 (10/10)",RTT("bareskin.stories","7693480218102615348")],
     ["tt","US_texturelab","TikTok · US","4차 사용법",16639,"ROAS 359%","사용법 메시지 첫 매출 (10/26)",RTT("texturelab111","7700848981324221717")]]},
   {t:"facts", id:"m10-hit", nav:"대표 소재", h:"대표 소재 — 카피 변경 × 레티듀 듀오, 올린 뒤 3주 동안 팔림", p:"팔린 영상 2개는 모두 레티듀 듀오에 PDRN 콜라겐 크림을 함께 보여준 구성. 같은 카피라도 듀오 단독 영상은 조회 1,000회를 넘겨도 주문 0.",
    facts:[["7건","주문 (영상 2개 합계)"],["₩285,300","누적 매출 (MXN 3,754)"],["8,925회","대표 영상 조회수"]],
    list:[["10/7","영상 업로드 (1차 · 섬네일/카피 변경 테스트)"],["10/10 · 11","첫 매출"],["10/14 · 15","업로드 1주 뒤 재매출 약 78,200원 (MXN 1,029)"],["~10/26","3주째 계속 매출 · 대표 영상 주문 6건"]]},
   {t:"cols", id:"m10-etc", nav:"배경", cols:[
    {h:"배경 — AI 콘텐츠에 불리한 시장", list:[["플랫폼","틱톡은 인스타그램보다 AI 콘텐츠에 대한 거부감이 큼"],["틱톡샵","같은 제품을 파는 인간 어필리에이트들과 노출 · 구매를 두고 경쟁"],["운영","올리는 양은 유지하되, 매주 변수를 바꾸고 매출로 판정"],["밴 회복","한 계정 몰아올리기 → 계정 순환(1개 계정 3~5일 휴식)으로 회복, 운영 기준으로 적용"]]},
    {h:"기획 계정 — 광고 지면으로", list:[["현황","광고비 140만 원 수령 · 광고 4건 작업 중"],["지향점","onchusday처럼 계정 콘텐츠 자체를 지면광고로 파는 계정"],["관리","판매용 계정과 분리해 팔로워 · 조회수 · 인터랙션 지표를 따로 관리"]]}]},
   {t:"kpi", id:"m10-plan", nav:"11월 계획", h:"11월 계획 — 10월에 찾은 매출 소재로 블랙프라이데이 운영", p:"목표 : 콘텐츠 400건 이상 · GMV 2,000만 원.",
    items:[["매출 소재 중심 8:2","10건 기준 카피 변경 4 · 할인율 소구 4 · 신규 2. 검증 소재는 할인율 · 기간 한정 CTA · BF 태그를 넣어 BF 소재로 전환, 신규는 사용법 유지 + 루틴 + CTA 테스트"],["블랙프라이데이 대응","MX는 부엔핀(11/13~17) · BFCM(11/26~30) 일정별, US는 BFCM 유효 소재와 영상이 부족한 SKU로 확대. 10/27~11/5 양산, 11/6부터 업로드 + BF 공식 태그"],["물량 자동화","영상 생성은 1만 건까지 가능한 구조로 구축 중. 틱톡 제재 리스크 때문에 업로드는 2,000건부터 단계적으로, 계정 순환. 인스타 업로드 자동화는 데이터팀 담당"],["기획 계정","광고 4건(140만 원) 진행하면서 콘텐츠 판매와 따로 목표 설정"]]}],
  foot:"출처 : 전략팀 제작 콘텐츠 매출 성과 추적 시트(10월 마감), 주간 성과 리포트(10/26 · 10/30 · 11/2), SNS_AI계정_운영관리_시트 요약 대시보드(4차 조회, 10/25~10/30), 노션 26.11 블랙프라이데이 준비. 10월 총매출(3,207,316원, 광고 수익 140만 원 포함) · TTS · 콘텐츠 건수 · META 소재 매출은 담당자 보고 수치(11/2 마감). '그 외'는 총매출에서 TTS와 기획 계정 광고를 뺀 값. MX 매출은 10월 환율 1 MXN = 76원." }
};
const RF = {};
function rptHTML(m){
 const R = RPT[m]; if(!R) return "";
 const n = v => Math.round(v).toLocaleString("ko-KR"), col = c => `var(--r-${c})`;
 const list = L => `<ul class="r-plain">${L.map(x=>`<li><b>${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join("")}</ul>`;
 const tbl = (th, rows, f) => `<table class="r-tbl"><thead><tr>${th.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(f).join("")}</tbody></table>`;
 const hd = s => s.h ? `<div class="r-hd"><div><h2>${esc(s.h)}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ""}</div>${s.t==="weeks" ? `<div class="r-legend">${s.keys.map(k=>`<span><i style="background:${col(k[1])}"></i>${esc(k[0])}</span>`).join("")}</div>` : ""}${s.t==="reel" ? `<div class="r-navbtn"><button type="button" data-rs="-1" aria-label="이전 소재">←</button><button type="button" data-rs="1" aria-label="다음 소재">→</button></div>` : ""}</div>` : "";
 const body = s => {
  if(s.t==="weeks"){ const mx = Math.max(...s.rows.map(r=>r[2].reduce((a,b)=>a+b,0)));
   return `<div class="r-weeks">${s.rows.map(r=>`<div class="r-wk"><div class="lab"><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div><div class="r-stack">${r[2].map((v,i)=>v ? `<i style="width:${(100*v/mx).toFixed(2)}%;background:${col(s.keys[i][1])}" title="${esc(s.keys[i][0])} ${n(v)}원"></i>` : "").join("")}</div><div class="tot">${n(r[2].reduce((a,b)=>a+b,0))}<small>${esc(r[3])}</small></div></div>`).join("")}</div>${s.note ? `<p class="r-note">${esc(s.note)}</p>` : ""}`; }
  if(s.t==="reel"){ const f = RF[m+s.id] || "all", L = s.cards.map((c,i)=>({c,i})).sort((a,b)=>b.c[4]-a.c[4]).map((o,k)=>({c:o.c,rank:k+1})).filter(o=>f==="all"||o.c[0]===f), sum = L.reduce((a,o)=>a+o.c[4],0);
   const emb = u => { let x;
     if((x = /tiktok\.com\/@[^/]+\/video\/(\d+)/.exec(u))) return ["tt", `https://www.tiktok.com/player/v1/${x[1]}?description=0&music_info=0&rel=0&native_context_menu=0&closed_caption=0`];
     if((x = /drive\.google\.com\/file\/d\/([^/]+)/.exec(u))) return ["drv", `https://drive.google.com/file/d/${x[1]}/preview`];
     if((x = /instagram\.com\/(p|reel)\/([^/?]+)/.exec(u))) return ["ig", `https://www.instagram.com/${x[1]}/${x[2]}/embed/`];
     return null; };
   const BD = {keep:'<span class="r-badge keep">유지</span>', up:'<span class="r-badge up">승격</span>'};
   return `<div class="r-filters" role="group" aria-label="플랫폼">${[["all","전체"],["meta","META"],["tt","TikTok"]].map(x=>`<button type="button" data-rf="${x[0]}" data-rk="${m+s.id}" aria-pressed="${f===x[0]}">${x[1]}</button>`).join("")}</div>
    <div class="r-reel" tabindex="0" aria-label="소재 카드, 좌우로 넘기기">${L.map(({c,rank})=>{ const e = c[7] && emb(c[7]);
     return `<article class="r-card"><div class="r-chead ${c[0]}"><span>${esc(c[2])}</span><b>#${rank}</b></div>${e ? `<div class="r-player ${e[0]}"><iframe src="${esc(e[1])}" loading="lazy" title="${esc(c[1])} ${esc(c[3])}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : `<div class="r-player none ${c[0]}"><span>원본 영상 없음</span></div>`}<div class="code">${esc(c[1])}<span>${esc(c[3])}</span></div><div class="m">${n(c[4])}원${c[5] ? `<small>${esc(c[5])}</small>` : ""}</div><div class="d">${c[8] ? BD[c[8]] : ""}${esc(c[6])}${c[7] ? ` · <a href="${esc(c[7])}" target="_blank" rel="noopener">원본 ↗</a>` : ""}</div></article>`; }).join("")}</div>
    <p class="r-note">${L.length}개 소재 합계 ${n(sum)}원${f==="all" && s.extra ? esc(s.extra) : ""}</p>`; }
  if(s.t==="verdict") return `<div class="r-cols"><div><h3>변수 판정</h3>${tbl(s.th, s.rows, r=>`<tr><td data-l="${esc(s.th[0])}">${esc(r[0])}</td><td data-l="${esc(s.th[1])}">${esc(r[1])}</td><td data-l="${esc(s.th[2])}" class="r-v ${r[3]}">${esc(r[2])}</td></tr>`)}</div><div><h3>${esc(s.side)}</h3>${list(s.list)}</div></div>`;
  if(s.t==="facts") return `<div class="r-facts">${s.facts.map(f=>`<div class="r-fact${f[2] ? " hl" : ""}"><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join("")}</div>${s.table ? `<div class="r-gap">${tbl(s.table.th, s.table.rows, r=>`<tr><td data-l="${esc(s.table.th[0])}">${esc(r[0])}</td><td data-l="${esc(s.table.th[1])}" class="r-n">${esc(r[1])}</td><td data-l="${esc(s.table.th[2])}">${esc(r[2])}</td></tr>`)}</div>` : ""}${s.list ? `<div class="r-gap">${list(s.list)}</div>` : ""}`;
  if(s.t==="cols") return `<div class="r-cols">${s.cols.map(c=>`<div><h2>${esc(c.h)}</h2>${c.st ? `<ul class="r-plain">${c.list.map(x=>`<li><b>${esc(x[0])}</b><span>${esc(x[1])}<span class="r-st">${esc(c.st)}</span></span></li>`).join("")}</ul>` : list(c.list)}</div>`).join("")}</div>`;
  if(s.t==="vs"){ const did = `<div class="r-did">${s.rows ? `<h3>${esc(s.side)}</h3>` : ""}${s.did.map((d,i)=>`<div><em>${i+1}</em><b>${esc(d[0])}</b><span>${esc(d[1])}</span></div>`).join("")}</div>`;
   if(!s.rows) return did;
   const mx = Math.max(...s.rows.map(r=>Math.max(r[1],r[2])));
   return `<div class="r-vs"><div class="r-vsbars">${s.rows.map(r=>`<div class="r-vsg"><div class="t"><b>${esc(r[0])}</b><em>AI ${esc(r[3])}</em></div><div class="r-vsr ai"><span>AI 소재</span><i><i style="width:${(100*r[1]/mx).toFixed(1)}%"></i></i><b>${r[1]}%</b></div><div class="r-vsr inf"><span>인플루언서</span><i><i style="width:${(100*r[2]/mx).toFixed(1)}%"></i></i><b>${r[2]}%</b></div></div>`).join("")}<p class="r-note">출처 : 11/27 AI 파트 META 성과 보고 · 12월 1주차 주간 리뷰 (META 쇼피파이 광고 계정)</p></div>${did}</div>`; }
  if(s.t==="kpi") return `<div class="r-kpi">${s.items.map(k=>`<div><h3>${esc(k[0])}</h3><p>${esc(k[1])}</p></div>`).join("")}</div>`;
  if(s.t==="rounds") return `<div class="r-rounds">${s.rounds.map(r=>`<div class="r-round"><h3>${esc(r[0])}<span>${esc(r[1])}</span></h3><ul>${r[2].map(x=>`<li><b>${esc(x[0])}</b><span>${esc(x[1])}</span><em class="r-chip ${x[3]}">${esc(x[2])}</em></li>`).join("")}</ul>${r[3] ? `<div class="due">${esc(r[3])}</div>` : ""}</div>`).join("")}</div>
   <div class="r-gap"><h3>판정</h3>${tbl(s.th, s.rows, r=>`<tr><td data-l="${esc(s.th[0])}" class="r-v ${r[3]}">${esc(r[0])}</td><td data-l="${esc(s.th[1])}">${esc(r[1])}</td><td data-l="${esc(s.th[2])}">${esc(r[2])}</td></tr>`)}</div>${s.note ? `<p class="r-note">${esc(s.note)}</p>` : ""}`;
  return "";
 };
 const T = R.read.v;
 return `<div class="rpt">
  <section class="r-band r-top"><span class="r-tab">${esc(R.tab)}</span><h1>${esc(R.h1)}</h1><p class="r-lede">${esc(R.lede)}</p>
   <div class="r-hero"><div class="r-read"><div><small>${esc(R.read.lab)}</small><div class="big">${n(T)}<span>원</span></div></div><div class="cmp">${R.read.cmp.map(c=>`<div><b>${esc(c[0])}</b>${esc(c[1])}</div>`).join("")}</div></div>
    <div class="r-strips">${R.strips.map(s=>`<div class="r-strip"><span class="l">${esc(s[0])}</span><span class="bar"><i style="width:${Math.max(.6,Math.min(100,100*s[1]/T)).toFixed(1)}%;background:${col(s[2])}"></i></span><span class="v">${n(s[1])}원</span><span class="x">${esc(s[3])}</span></div>`).join("")}</div></div></section>
  <nav class="r-nav" aria-label="섹션">${R.S.map(s=>`<button type="button" data-rj="r-${s.id}">${esc(s.nav)}</button>`).join("")}</nav>
  ${R.S.map(s=>`<section class="r-band r-sec" id="r-${s.id}">${hd(s)}${body(s)}</section>`).join("")}
  <footer class="r-band r-sec r-foot">${esc(R.foot)}</footer></div>`;
}
function renderMonth(){
  const box = $("#mBody"); if(!box) return;
  $("#mTabs").innerHTML = MONTHS.map(o=>`<button data-m="${o.m}" aria-pressed="${o.m===S.mon}">${o.label}</button>`).join("");
  const o = MONTHS.find(x=>x.m===S.mon) || MONTHS[0];
  const end = o.m === todayKST().slice(0,7) ? todayKST() : addDays(addMonth(o.m+"-01"), -1);
  $("#h-month").textContent = `${o.label} 결산`;
  $("#mSub").innerHTML = `${esc(o.range)} · 결산 보고서와 같은 내용 · <button type="button" class="mgo" data-f="${o.m}-01" data-e="${end}">이 달 데이터로 자체 계정 보기</button>${o.page ? ` · <a href="${o.page}" target="_blank" rel="noopener">결산 보고서 원본 ↗</a>` : ""}${o.page2 ? ` · <a href="${o.page2[1]}" target="_blank" rel="noopener">${esc(o.page2[0])} ↗</a>` : ""}`;
  box.innerHTML = rptHTML(o.m);
  renderMonthTrend();
}
const goMonth = m => { S.mon = m; renderMonth(); };
$("#mTabs").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; goMonth(b.dataset.m); });
$("#mTrend").addEventListener("click", e=>{ const b = e.target.closest("button[data-m]"); if(!b) return; goMonth(b.dataset.m); $("#h-month").closest("section").scrollIntoView({behavior:"smooth", block:"start"}); });
$("#h-month").closest("section").addEventListener("click", e=>{
  const g = e.target.closest(".mgo"); if(g){ showPage("main"); S.gran = "week"; syncGran(); S.sel = ""; setRange(g.dataset.f, g.dataset.e); $("#h-sales").closest("section").scrollIntoView({behavior:"smooth", block:"start"}); return; }
  const f = e.target.closest("[data-rf]"); if(f){ RF[f.dataset.rk] = f.dataset.rf; const y = scrollY; renderMonth(); scrollTo({top:y}); return; }
  const j = e.target.closest("[data-rj]"); if(j){ const el = document.getElementById(j.dataset.rj); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); return; }
  const st = e.target.closest("[data-rs]"); if(st){ const r = st.closest("section").querySelector(".r-reel"), c = r && r.querySelector(".r-card"); if(c) r.scrollBy({left:+st.dataset.rs*(c.offsetWidth+14)*2, behavior:"smooth"}); }
});
/* 페이지 전환: 자체 계정 · MOFAX = 기존 화면, 월별 결산 = 따로 */
function showPage(pg){
  window.__boardPage = pg; const isM = pg === "month";
  $("#mainPage").hidden = isM; $("#monthPage").hidden = !isM; $("#country").hidden = isM; document.body.classList.toggle("pg-month", isM);
  $("#grp").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed", isM ? x.dataset.g==="month" : x.dataset.g===S.group));
  if(!isM && S.group !== "main" && S.group !== "mofax") S.group = "main";
  scrollTo({top:0});
}
renderMonth();
$("#asof").textContent = new Date(D.at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) + " 기준";
/* ---------- 목차 (옆 여백 · 좁은 화면은 오른쪽 아래 '목차' 버튼) ---------- */
function buildToc(items){
  let nav = document.querySelector(".toc"); if(nav) nav.remove(); let btn = document.querySelector(".tocbtn"); if(btn) btn.remove();
  nav = document.createElement("nav"); nav.className = "toc"; nav.setAttribute("aria-label","목차");
  const IC = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  nav.innerHTML = `<div class="tt">목차</div>` + items.map((it,i)=>`<a data-i="${i}" aria-label="${it.label}">${IC(it.ic||"")}<span>${it.label}</span></a>`).join("") + `<div class="fbox" id="fbox"></div>`;
  nav.addEventListener("click", e=>{ const c = e.target.closest("[data-clear]"); if(c) clearSel(c.dataset.clear); });
  btn = document.createElement("button"); btn.className = "tocbtn"; btn.type = "button"; btn.textContent = "목차";
  btn.onclick = () => nav.classList.toggle("open");
  document.body.append(nav, btn);
  const links = [...nav.querySelectorAll("a")];
  links.forEach(a=>a.onclick = () => { const it = items[+a.dataset.i]; if(it.go) it.go(); const el = it.el && it.el(); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); nav.classList.remove("open"); });
  const sync = () => {
    items.forEach((it,i)=>{ const el = it.el && it.el(); links[i].hidden = !it.always && !!it.el && (!el || el.hidden || (el.offsetParent === null && !it.go)); });
    let cur = -1; items.forEach((it,i)=>{ const el = it.el && it.el(); if(el && el.offsetParent !== null && el.getBoundingClientRect().top < 140) cur = i; });
    if(cur < 0) cur = items.findIndex((it,i)=>!links[i].hidden);
    links.forEach((a,i)=>a.setAttribute("aria-current", i===cur));
  };
  { const sy = document.querySelector(".top .sync"), home = sy && sy.parentNode, ref = sy && sy.nextSibling, mq = matchMedia("(min-width:1100px)");
    if(sy){ const place = () => { if(mq.matches) nav.append(sy); else if(sy.parentNode !== home) home.insertBefore(sy, ref); }; mq.addEventListener("change", place); place(); } }
  addEventListener("scroll", sync, {passive:true}); addEventListener("resize", sync); setInterval(sync, 1500); sync();
}
buildToc([
  {label:"요약", el:()=>$(".bento"), ic:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'},
  {label:"월별 추이", el:()=>$("#h-mtrend").closest("section"), ic:'<path d="M4 19h16M6 15l4-4 3 3 5-6"/>'},
  {label:"월별 결산", el:()=>$("#h-month").closest("section"), ic:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 14h2M13 14h2M9 17h2"/>'},
  {label:"매출 · ROAS", el:()=>$("#h-sales").closest("section"), ic:'<path d="M5 19V11M10 19V6M15 19v-9M20 19V4"/>'},
  {label:"콘텐츠 Top 3", el:()=>$("#h-top").closest("section"), ic:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8"/>'},
  {label:"일자별 매출·광고비", el:()=>$("#h-log").closest("section"), ic:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>'},
  {label:"계정 · 제품별 매출", el:()=>$("#h-acc").closest("section"), ic:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><path d="M16 4a3 3 0 0 1 0 6M21 20c0-2-1-4-3-4.5"/>'},
  {label:"자동화 발행 현황", el:()=>$("#h-pub").closest("section"), ic:'<path d="M5 12l5-8 2 6h6l-8 10 2-8H5z"/>'},
  {label:"수동 반영", el:()=>$("#h-adj").closest("section"), ic:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'},
]);
function clearSel(k){ if(k==="sel"||k==="all") S.sel = ""; if(k==="acc"||k==="all") S.acc = ""; refresh(); }
function pickAcc(a){ S.acc = S.acc === a ? "" : a; refresh(); }
const goTo = k => { const el = (k==="log" ? $("#h-log") : $("#h-sales")).closest("section"); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); };
$("main").addEventListener("click", e=>{
  if(e.target.closest("a.ext")) return;
  const c = e.target.closest("[data-clear]"); if(c){ clearSel(c.dataset.clear); return; }
  const a = e.target.closest("[data-acc]"); if(a){ pickAcc(a.dataset.acc); return; }
  const g = e.target.closest("[data-go]"); if(g){ goTo(g.dataset.go); return; }
  const q = e.target.closest("#rQuick button"); if(q && q._r) setRange(q._r[0], q._r[1]);
});
$("main").addEventListener("keydown", e=>{ if(e.key!=="Enter" && e.key!==" ") return; const t = e.target;
  if(t.matches && t.matches(".row.pick[data-acc]")){ e.preventDefault(); pickAcc(t.dataset.acc); }
  else if(t.matches && t.matches(".head[data-go]")){ e.preventDefault(); goTo(t.dataset.go); } });
$("#salesChart").tabIndex = 0;
$("#salesChart").addEventListener("keydown", e=>{ const B = CH.buckets; if(!B.length) return;
  if(e.key==="ArrowLeft" || e.key==="ArrowRight"){ e.preventDefault(); const i = B.indexOf(S.sel), n = i < 0 ? (e.key==="ArrowLeft" ? B.length-1 : 0) : Math.max(0, Math.min(B.length-1, i + (e.key==="ArrowLeft" ? -1 : 1))); S.sel = B[n]; refresh(); } });
if(window.__escH) removeEventListener("keydown", window.__escH);
window.__escH = e => { if(e.key!=="Escape") return; if(S.sel) clearSel("sel"); else if(S.acc) clearSel("acc"); };
addEventListener("keydown", window.__escH);
wideMQ.addEventListener("change", ()=>renderSales());
renderAll();
let rt; new ResizeObserver(()=>{ clearTimeout(rt); rt = setTimeout(()=>{ renderSales(); renderPub(); }, 120); }).observe($("main"));

/* ---------- 일자별 매출 · 광고비: 국가별로 나눠서 (US=원, MX=페소) · 콘텐츠마다 한 줄 + 게시물 링크 ---------- */
function logCountries(){
  if(S.country) return [S.country];
  if(isMof()) return ["US","MX","DE"].filter(c=>mof.some(m=>m.c===c));
  const cs = countriesG(); return cs.filter(c=>c!=="DE" || sales.some(s=>s.country==="DE" && inG(s.acc)) || ads.some(a=>a.country==="DE" && inG(a.acc)));
}
function renderLog(){
  const cs = logCountries(); if(!cs.includes(S.logC)) S.logC = cs[0] || "US";
  const tabs = $("#logC");
  tabs.innerHTML = cs.map(c=>`<button data-c="${c}" aria-pressed="${c===S.logC}"><span class="dot" style="background:${colorOf(c)}"></span>${c}</button>`).join("");
  tabs.hidden = cs.length < 2;
  const C = S.logC, z = `<span class="z">–</span>`;
  const cnt = v => v ? Math.round(v).toLocaleString("ko-KR") : z;
  const roas = (s,a) => a ? (100*s/a).toFixed(0)+"%" : z;
  const link = (u, text) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener" title="게시물 열기"><span class="go">↗</span>${esc(text)}</a>` : `<span class="sub">${esc(text)}</span>`;
  const dot = c => `<span class="dot" style="background:${colorOf(c)}"></span>`;
  const wrap = $("#logTable").parentElement; $("#logTable").classList.toggle("wide", isMof()); if(isMof()) $("#logTable").classList.remove("noads");
  if(isMof()){
    const won0 = v => v ? won(v) : z;
    const L = mofIn().filter(m=>m.c===C).concat(adjG().filter(a=>a.c===C && inR(a.date)).map(a=>({date:a.date, acc:"수동 반영", title:a.memo||a.kind, url:"", product:"", status:a.kind, cost:a.kind==="광고비"?a.krw:0, rev:a.kind==="매출"?a.krw:0, orders:0, views:0, likes:0, c:C}))).sort((a,b)=>a.date.localeCompare(b.date) || b.rev-a.rev);
    const T = {cost:0, rev:0, orders:0, views:0, likes:0}; let lastMonth = "";
    const body = L.map(m=>{ for(const k in T) T[k] += m[k]; const mon = +m.date.slice(5,7)+"월", g = mon!==lastMonth ? mon : ""; lastMonth = mon;
      return `<tr${m.rev>0?' class="hit"':""}><td>${g}</td><td>${md(m.date)}</td><td>${dot(m.c)}${esc(m.acc)}</td><td class="t">${link(m.url, m.title || "게시물")}</td><td class="t">${esc(m.product||"")}</td><td class="t">${esc(m.status||"")}</td><td>${won0(m.cost)}</td><td>${cnt(m.orders)}</td><td>${won0(m.rev)}</td><td>${roas(m.rev,m.cost)}</td><td>${cnt(m.views)}</td><td>${cnt(m.likes)}</td></tr>`; }).join("");
    const head = `<thead><tr><th>월</th><th>업로드일</th><th>계정</th><th class="t">영상</th><th class="t">노출 제품</th><th class="t">광고 상태</th><th>광고비</th><th>주문</th><th>매출</th><th>ROAS</th><th>조회수</th><th>좋아요</th></tr></thead>`;
    const foot = L.length ? `<tr class="day"><td>합계</td><td colspan="5">${rangeLabel()} · 영상 ${L.length}개 (매출 난 영상 ${L.filter(m=>m.rev>0).length}개)</td><td>${won0(T.cost)}</td><td>${cnt(T.orders)}</td><td>${won0(T.rev)}</td><td>${roas(T.rev,T.cost)}</td><td>${cnt(T.views)}</td><td>${cnt(T.likes)}</td></tr>` : "";
    $("#logTable").innerHTML = head + `<tbody>${body || `<tr><td colspan="12" class="empty">이 기간에 업로드한 ${C} 모팩 영상이 없어요.</td></tr>`}${foot}</tbody>`;
    $("#h-log").textContent = "모팩 영상별 성과";
    $("#logSub").textContent = (D.mofaxErr ? "⚠ 모팩 시트를 읽지 못했어요 (" + D.mofaxErr + ") · " : "") + `모팩 시트 ${C} 탭 그대로 · 영상마다 지금까지 쌓인 값 · 광고비·매출은 시트에 적힌 원화 · 매출 난 영상은 굵게 · 영상 이름을 누르면 틱톡 게시물이 열려요`;
    fitLog(); return;
  }
  const mxc = C === "MX", money = v => !v ? z : mxc ? "$"+v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}) : "₩"+Math.round(v).toLocaleString("ko-KR");
  const M = new Map();
  const row = (date, acc, key, url, platform) => { const k = `${date}|${acc}|${key}`; let o = M.get(k);
    if(!o){ o = {date, acc, url, platform, s:0, a:0, c:0, i:0}; M.set(k, o); } if(!o.url && url) o.url = url; return o; };
  sales.filter(s=>s.country===C && inG(s.acc) && inA(s.acc) && inR(s.date)).forEach(s=>{ row(s.date, s.acc, s.key, s.url, s.platform || "tiktok").s += mxc ? s.mx : s.us; });
  ads.filter(a=>a.country===C && inG(a.acc) && inA(a.acc) && inR(a.date)).forEach(a=>{ const o = row(a.date, a.acc, a.key, a.url, "tiktok"); o.a += a.cost; o.c += a.clicks; o.i += a.imps; });
  const ajL = adjG().filter(a=>a.c===C && inR(a.date)), ajSp = new Set(ajL.filter(a=>a.kind==="광고비" && a.src).map(a=>a.src)); let ajNoAd = 0;
  ajL.forEach((a,i)=>{ const o = row(a.date, a.pf==="meta" ? "Meta 광고" : "수동 반영", "adj"+i+a.memo, "", "adj"); o.memo = a.memo || a.kind; const v = mxc ? a.krw/fx() : a.krw; if(a.kind==="매출"){ o.s += v; if(!(a.src && ajSp.has(a.src))) ajNoAd += v; } else o.a += v; });
  const list = [...M.values()].sort((x,y)=>x.date.localeCompare(y.date) || y.s-x.s || y.a-x.a);
  const T = {s:0,a:0,c:0,i:0}; let lastMonth = "";
  const name = o => { if(o.platform==="adj") return o.memo; const r = o.url && byPost.get((/\/video\/(\d+)/.exec(o.url)||[])[1]); return r ? prodOf(r) || "틱톡 게시물" : o.platform==="instagram" ? "인스타그램 게시물" : o.url ? "틱톡 게시물" : "주소 없음"; };
  const noAd = !list.some(o=>o.a || o.c || o.i); $("#logTable").classList.toggle("noads", noAd);
  const adC = (o,T) => noAd ? "" : `<td>${money(o.a)}</td><td>${o.s ? roas(o.s,o.a) : z}</td><td>${cnt(o.c)}</td><td>${cnt(o.i)}</td>`;
  const body = list.map(o=>{ for(const k in T) T[k] += o[k]; const mon = +o.date.slice(5,7)+"월", g = mon!==lastMonth ? mon : ""; lastMonth = mon;
    return `<tr${o.s>0?' class="hit"':""}><td>${g}</td><td>${md(o.date)}</td><td>${o.platform==="adj" ? "" : `<button type="button" class="accbtn" data-acc="${esc(o.acc)}" title="이 계정만 보기">`}${dot(C)}${esc(o.acc)}${o.platform==="adj" ? "" : "</button>"}</td><td class="t">${link(o.url, name(o))}</td><td>${money(o.s)}</td>${adC(o)}</tr>`; }).join("");
  const head = `<thead><tr><th>월</th><th>날짜</th><th>계정</th><th class="t">콘텐츠</th><th>매출</th>${noAd ? "" : "<th>광고비</th><th>ROAS</th><th>클릭</th><th>노출</th>"}</tr></thead>`;
  const foot = list.length ? `<tr class="day"><td>합계</td><td colspan="3">${rangeLabel()} · ${list.length}줄</td><td>${money(T.s)}</td>${noAd ? "" : `<td>${money(T.a)}</td><td>${roas(T.s - ajNoAd,T.a)}</td><td>${cnt(T.c)}</td><td>${cnt(T.i)}</td>`}</tr>` : "";
  $("#logTable").innerHTML = head + `<tbody>${body || `<tr><td colspan="${noAd?5:9}" class="empty">이 범위에는 ${C} 매출·광고비가 없어요.</td></tr>`}${foot}</tbody>`;
  $("#h-log").textContent = `일자별 매출 · 광고비 · ${C}`;
  $("#logSub").textContent = (D.adsErr ? "⚠ 아직 광고 데이터가 없어 매출만 보여요 · " : D.adsSrc==="final" ? "매출 시트 '최종본_raw_데이터' 기준 (광고비 = 매출 난 날) · 합계 ROAS는 광고비 없는 수동 반영 매출 제외 · " : "") + `${C === "MX" ? "MX는 페소($)" : C === "US" ? "US는 원(₩)" : C} · ${D.adsSrc==="final" ? "" : `매출은 '매출 RAW 데이터', 광고비·클릭·노출은 ${D.adsSrc==="sales" ? "같은 '매출 RAW 데이터' 탭 (매출 난 날만)" : D.adsSrc==="sheet" ? "매출 시트 '광고_일자별_콘텐츠' 탭" : "틱톡 광고 데이터"} · `}콘텐츠마다 한 줄 · 매출 난 줄은 굵게 · 콘텐츠를 누르면 게시물이 열려요 · 맨 아래가 최신`;
  fitLog();
}
/* 처음엔 최신 5줄 + 합계만 보이게, '전체 보기'로 펼침 */
function fitLog(){
  const t = $("#logTable"), wrap = t.parentElement, btn = $("#logMore");
  const rows = [...t.querySelectorAll("tbody tr")], foot = rows.length && rows[rows.length-1].classList.contains("day") ? rows.pop() : null;
  const K = wideMQ.matches ? 8 : 5, many = rows.length > K; btn.hidden = !many; btn.textContent = S.logOpen ? "접기" : `전체 보기 (${rows.length}줄)`;
  if(many && !S.logOpen){ const h = (t.tHead ? t.tHead.offsetHeight : 0) + rows.slice(-K).reduce((n,r)=>n+r.offsetHeight,0) + (foot ? foot.offsetHeight : 0) + 2; wrap.style.maxHeight = h + "px"; }
  else wrap.style.maxHeight = "";
  wrap.scrollTop = wrap.scrollHeight;
}
$("#logMore").addEventListener("click", ()=>{ S.logOpen = !S.logOpen; fitLog(); });
$("#logC").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; S.logC = b.dataset.c; renderLog(); });
function applyGroup(){
  const note = $("#groupNote");
  if(S.group === "mofax"){ note.hidden = false; note.textContent = "MOFAX(외부 업체) 계정만 보여요: ethan.skinstop · ask.mateo · yoona.and.you · sunkissed_maria (매출에는 모팩 시트에 있는 준우 채널도 포함). 매출·광고비는 모팩 시트(MFX_ MIXSOON_delivery_list)에서, 발행 현황은 발행 시트에서 읽어요. 자체 계정 숫자에는 들어가지 않아요."; }
  else { note.hidden = true; }
  if(!S.from) $("#rFrom").value = firstDate();
  renderAll(); renderLog();
}
$("#grp").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return;
  if(b.dataset.g === "month"){ showPage("month"); return; }
  const was = window.__boardPage === "month"; S.group = b.dataset.g; S.acc = ""; showPage("main"); if(!was || true) applyGroup(); });
if(window.__boardPage === "month") showPage("month");
$("#country").addEventListener("click", ()=>setTimeout(renderLog, 0));
renderLog();
}
/* 빠른 로딩: 저장해 둔 데이터를 먼저 보여주고, 뒤에서 시트를 새로 읽어 바꿔 끼워요 */
const BASE = document.body.innerHTML;
let touched = false, fresh = null;
["pointerdown","keydown","wheel","touchstart"].forEach(ev=>addEventListener(ev, ()=>{ touched = true; }, {passive:true, capture:true}));
const call = fn => new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(no)[fn]());
function swap(t){ document.querySelectorAll("nav.toc,.tocbtn").forEach(n=>n.remove()); document.body.innerHTML = BASE; touched = false; start(JSON.parse(t)); }
function offerFresh(t){ fresh = t; const a = document.getElementById("asof"); if(!a) return;
  a.innerHTML = a.textContent + ' · <button id="useFresh" style="font:inherit;font-size:12px;border:0;border-radius:999px;padding:3px 10px;background:#2a78d6;color:#fff;cursor:pointer">최신 데이터 반영</button>';
  document.getElementById("useFresh").onclick = () => swap(fresh); }
(async ()=>{
  let cached = "";
  try { cached = await call("getBoardFast"); } catch(e) {}
  let shown = false;
  if(cached){ try { start(JSON.parse(cached)); shown = true; } catch(e) {} }
  if(shown){ const at = JSON.parse(cached).at, age = Date.now() - new Date(at).getTime();
    const a = document.getElementById("asof"); if(a) a.textContent += " · 새로 읽는 중…";
    if(age < 60e3){ if(a) a.textContent = a.textContent.replace(" · 새로 읽는 중…",""); return; } }
  try { const t = await call("getBoard"); JSON.parse(t);
    if(!shown) start(JSON.parse(t)); else if(!touched) swap(t); else { const a = document.getElementById("asof"); if(a) a.textContent = a.textContent.replace(" · 새로 읽는 중…",""); offerFresh(t); }
  } catch(e){ if(!shown) fail(e); else { const a = document.getElementById("asof"); if(a) a.textContent = a.textContent.replace(" · 새로 읽는 중…"," · 새로 읽기 실패"); } }
})();
function fail(e){ document.getElementById("asof").textContent = "불러오기 실패"; const m=document.querySelector("main"); const d=document.createElement("div"); d.className="loaderr"; d.textContent="시트를 읽지 못했어요. 잠시 뒤 새로고침해 주세요. ("+(e&&e.message||e)+")"; m.prepend(d); }
