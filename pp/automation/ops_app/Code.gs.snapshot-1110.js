/**
 * 믹순 숏폼 운영실 (Apps Script 웹앱)
 * - 발행 시트('tiktok 자동 업로드 발행일자 시트')의 '계정'·'영상' 탭을 읽어 현황과 영상 목록을 보여줘요.
 * - 피드백은 같은 시트의 '피드백' 탭에 한 줄씩 저장돼요 (영상 1개 = 1줄, 고쳐 쓰면 그 줄이 바뀌고 이전 내용은 '이전 기록'에 남아요).
 * - 배포: 실행 계정 = 나(zini@mixsoon.kr), 액세스 = mixsoon.kr 도메인의 모든 사용자.
 */
const PUB_ID = "1VeH9Hen9E4flb2s5RdB5JvaTaomF4Pq3DD9IUDeD1Xw";
const FB_TAB = "피드백";
const FB_HEAD = ["id", "발행일", "계정", "파일명", "번호", "상품ID", "판정", "이유", "코멘트", "작성자", "작성시각", "Claude 반영시각", "Claude 메모", "이전 기록"];
const RECENT_ROWS = 5000;

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("믹순 숏폼 운영실")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function me_() {
  try { return Session.getActiveUser().getEmail() || ""; } catch (e) { return ""; }
}

const clean_ = v => String(v == null ? "" : v).trim().replace(/^'/, "");
const isDone_ = s => s === "발행완료";
const isBad_ = (s, memo) => /실패|보류/.test(s || "") && !/사용자\s*지시/.test(memo || "");
const isWait_ = s => ["대기", "예약됨", "발행중"].indexOf(s) >= 0;
const isExcl_ = v => /^(true|y|✓|1)$/i.test(v || "");

/** 화면에 필요한 데이터 전체 (계정, 계정별 날짜 집계, 최근 영상 5,000개, 피드백). */
function getData() {
  const ss = SpreadsheetApp.openById(PUB_ID);
  const acc = ss.getSheetByName("계정").getDataRange().getDisplayValues();
  const sh = ss.getSheetByName("영상");
  const last = sh.getLastRow(), width = sh.getLastColumn();
  const H = sh.getRange(1, 1, 1, width).getDisplayValues()[0].map(x => String(x).trim());
  const col = n => H.indexOf(n);
  const agg = {}, bad = [];
  if (last >= 2) {
    const small = ["발행일", "계정", "제외", "예정시각_한국", "상태", "메모"].filter(k => col(k) >= 0);
    const cols = small.map(k => sh.getRange(2, col(k) + 1, last - 1, 1).getDisplayValues());
    for (let i = 0; i < last - 1; i++) {
      const o = {}; small.forEach((k, j) => o[k] = clean_(cols[j][i][0]));
      if (!o["계정"] || isExcl_(o["제외"])) continue;
      const a = agg[o["계정"]] = agg[o["계정"]] || { d: {}, p: {}, w: 0, b: 0 }, d = o["발행일"] || "";
      const c = a.d[d] = a.d[d] || [0, 0, 0]; c[0]++;
      if (isDone_(o["상태"])) { const pd = (o["예정시각_한국"] || "").slice(0, 10) || d; a.p[pd] = (a.p[pd] || 0) + 1; c[1]++; }
      if (isBad_(o["상태"], o["메모"])) { c[2]++; a.b++; bad.push({ sheetRow: i + 2, date: d, acc: o["계정"], status: o["상태"], memo: o["메모"] || "", file: "", id: "bad" + (i + 2) }); }
      if (isWait_(o["상태"])) a.w++;
    }
  }
  const start = Math.max(2, last - RECENT_ROWS + 1), capCol = col("캡션");
  const full = last >= 2 ? sh.getRange(start, 1, last - start + 1, width).getDisplayValues() : [];
  const rows = [], names = {};
  full.forEach((r, k) => {
    const o = {}; H.forEach((h, j) => { if (j !== capCol) o[h] = clean_(r[j]); });
    if (!o["계정"] || !o["파일명"]) return;
    const m = /^video_(\d+)_(\d+)/.exec(o["파일명"]) || [], kst = o["예정시각_한국"] || "";
    const cap = capCol >= 0 ? String(r[capCol] || "") : "";
    const pid = o["상품ID"] || m[2] || "";
    const pm = /mixsoon\s+([^\n—–🛒|$]+?)\s*(?:—|–|-\s|🛒|\||\$|\n|$)/i.exec(cap);
    if (pm && pid) names[pid] = pm[1].trim();
    rows.push({
      id: rowId_(o["계정"], o["파일명"]), sheetRow: start + k, date: o["발행일"] || "", acc: o["계정"], file: o["파일명"], n: +m[1] || 0, pid: pid,
      status: o["상태"] || "", excluded: isExcl_(o["제외"]), kst: kst, postId: o["게시물ID"] || "", memo: o["메모"] || "", driveId: o["드라이브ID"] || "",
      cap1: cap.split("\n")[0].slice(0, 140)
    });
  });
  bad.filter(b => b.sheetRow < start).forEach(b => rows.push(b));
  rows.forEach(r => { r.product = names[r.pid] || ""; });
  return JSON.stringify({ acc: acc, agg: agg, rows: rows, fb: readFb_(ss), me: me_(), at: new Date().toISOString() });
}

function rowId_(acc, file) { return (acc + "__" + file).replace(/[^A-Za-z0-9_\-.~:@+]/g, "_"); }

function fbSheet_(ss) {
  let sh = ss.getSheetByName(FB_TAB);
  if (!sh) {
    sh = ss.insertSheet(FB_TAB);
    sh.getRange(1, 1, 1, FB_HEAD.length).setValues([FB_HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:Z").setNumberFormat("@");
  }
  return sh;
}

function readFb_(ss) {
  const sh = fbSheet_(ss || SpreadsheetApp.openById(PUB_ID));
  const v = sh.getDataRange().getDisplayValues(), out = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; if (!r[0]) continue;
    out[r[0]] = { date: r[1], acc: r[2], file: r[3], n: +r[4] || 0, pid: r[5], ok: r[6], tag: r[7], comment: r[8], by: r[9], at: r[10], processedAt: r[11], note: r[12] };
  }
  return out;
}

/** 피드백만 다시 읽기 (화면이 20초마다 불러요). */
function getFeedback() {
  return JSON.stringify({ fb: readFb_(), at: new Date().toISOString() });
}

/**
 * 피드백 저장. base = 화면이 고쳐 쓰기를 시작할 때 본 작성시각 ("" = 새로 쓰기).
 * 그 사이 다른 사람이 저장했으면 저장하지 않고 {conflict:true, fb}를 돌려줘요.
 */
function saveFeedback(json) {
  const f = JSON.parse(json);
  if (!f.id || !f.ok) throw new Error("영상 또는 판정이 비어 있어요.");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(PUB_ID), sh = fbSheet_(ss);
    const v = sh.getDataRange().getDisplayValues();
    let rowNo = -1;
    for (let i = 1; i < v.length; i++) if (v[i][0] === f.id) { rowNo = i + 1; break; }
    const prev = rowNo > 0 ? v[rowNo - 1] : null;
    if ((prev ? prev[10] : "") !== (f.base || "")) {
      return JSON.stringify({ conflict: true, fb: readFb_(ss) });
    }
    let hist = [];
    if (prev) {
      try { hist = JSON.parse(prev[13] || "[]"); } catch (e) { hist = []; }
      hist.push({ ok: prev[6], tag: prev[7], comment: prev[8], by: prev[9], at: prev[10] });
      hist = hist.slice(-5);
    }
    const now = new Date().toISOString();
    const row = [f.id, f.date || "", f.acc || "", f.file || "", String(f.n || ""), f.pid || "", f.ok, f.tag || "", f.comment || "", me_() || "알 수 없음", now, "", "", hist.length ? JSON.stringify(hist) : ""];
    if (rowNo > 0) sh.getRange(rowNo, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    return JSON.stringify({ ok: true, fb: readFb_(ss) });
  } finally {
    lock.releaseLock();
  }
}
