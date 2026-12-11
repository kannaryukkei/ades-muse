/**
 * compile.mjs — Visual Contract v2.7 -> scaffold HTML.
 *
 * Design decisions (see docs/compiler.md):
 * - The CONTRACT is the source of truth for design and gates: palette, type,
 *   hero, section shells + kickers/subs, imagery, motion, signal budget.
 * - COPY that the contract does not specify (H2 headlines, service descriptions,
 *   step bodies, timetable rows, FAQ answers, footer columns) comes from an
 *   optional CONTENT PACK (content.json, produced by `ades brief` from the
 *   brief). The compiler NEVER invents copy: a missing copy slot renders as a
 *   visible TODO placeholder and is listed in the build report.
 * - The output is a SCAFFOLD STARTER, not a finished site: it is structurally
 *   complete and gate-shaped, but it has not passed a stranger test and its
 *   rendered QA still has to run (qa-site / qa-commercial).
 * - Node stdlib only, zero dependencies.
 *
 * Usage: compileContract(contract, content = {}, options = {})
 *   -> { html, report: { warnings, placeholders, revealUsed, revealDeclared,
 *        signalEmitted, signalMax, wordCounts, sections, resourcesUsed,
 *        resourcesDeclared } }
 * Fase 6A: options.resourcesDir points at data/resources/. Declared
 * resources are resolved against the registry and rendered as a plain-text
 * "Dibangun Dengan" credit in the footer (no hyperlinks — credits are not
 * loaded dependencies, and a link would trip the repo validator's
 * external-URL gate). A resource that is missing from the registry or whose
 * status is not "verified" is NEVER credited: a visible TODO is emitted
 * instead, and the structural validator fails the contract outright.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { escapeAttr, escapeHtml, sectionId, wordCount } from './util.mjs';

const TODO = (label) => `<p class="todo">TODO: ${escapeHtml(label)} — isi dari brief, jangan dikarang.</p>`;

/** Map a hex colour to its palette token name (case-insensitive), or null. */
function tokenNameFor(contract, hex) {
  const t = (contract.palette?.tokens ?? []).find(
    (x) => String(x.hex).toUpperCase() === String(hex ?? '').toUpperCase(),
  );
  return t ? t.name : null;
}

function tokenVar(contract, hex) {
  const name = tokenNameFor(contract, hex);
  return name ? `var(--${name})` : String(hex ?? '');
}

/** "1280x853 landscape, ..." -> { width: 1280, height: 853 }; fallback 1280x853. */
function cropDims(imageryItem) {
  const m = /(\d+)x(\d+)/.exec(String(imageryItem?.crop ?? ''));
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 1280, height: 853 };
}

// ---------------------------------------------------------------- CSS ---

function cssFor(contract) {
  const tokens = contract.palette?.tokens ?? [];
  const vars = tokens.map((t) => `  --${t.name}:${t.hex};`).join('\n');
  const type = contract.type ?? {};
  const scale = type.scale ?? {};
  const gutter = contract.spacing?.minSideGutterPx ?? 20;
  const labelLs = type.label?.letterSpacingEm ?? 0.12;
  const labelLsCss = labelLs < 1 ? String(labelLs).replace(/^0/, '') : String(labelLs);
  const selective = contract.motion?.mode === 'selective';
  const families = (type.families ?? ['system-ui']).join(', ');
  const fontStack = families === 'system-ui'
    ? 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'
    : families;
  const h1Size = typeof scale.h1 === 'string' ? scale.h1 : 'clamp(40px, 7vw, 84px)';
  const h2Size = typeof scale.h2 === 'string' ? scale.h2 : 'clamp(28px, 4vw, 40px)';
  const basePx = scale.basePx ?? 17;
  const displayWeight = type.displayWeight ?? 900;

  return `:root{
${vars}
}
*{box-sizing:border-box}
html{scroll-behavior:${selective ? 'smooth' : 'auto'}}
body{margin:0;font-family:${fontStack};background:var(--paper);color:var(--ink);font-size:${basePx}px;line-height:1.55}
h1,h2,h3{line-height:1.08;margin:0}
p{margin:0}
a{color:inherit}
img{display:block;max-width:100%;height:auto}
.wrap{max-width:1120px;margin:0 auto;padding:0 ${gutter}px}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px;box-shadow:0 0 0 5px var(--paper)}
.todo{border:2px dashed var(--steel);border-radius:4px;padding:12px 16px;color:var(--steel);font-size:14px;margin:12px 0}

/* demo strip + header */
.strip{background:var(--paper);color:var(--ink);font-weight:800;font-size:13px;letter-spacing:${labelLsCss}em;text-transform:uppercase;text-align:center;padding:8px 12px}
header.site{background:var(--ink);color:var(--paper);position:sticky;top:0;z-index:20}
header.site .wrap{display:flex;align-items:center;gap:20px;min-height:56px}
.brand{font-weight:900;font-size:20px;letter-spacing:${labelLsCss}em;text-decoration:none;text-transform:uppercase;display:inline-flex;align-items:center;min-height:44px}
.brand b{color:var(--paper)}
nav.main{margin-left:auto;display:flex;gap:4px}
nav.main a{color:var(--paper);text-decoration:none;font-size:15px;font-weight:600;padding:12px 10px;min-height:44px;display:inline-flex;align-items:center}
nav.main a:hover{color:var(--paper);text-decoration:underline}
header.site .cta{flex-shrink:0}
/* In-page button (ink pill, NOT signal orange — the signal budget is spent
   on the six structural placements, so section CTAs use ink). Shared by the
   price-board and hours buttons. This rule MUST precede .cta: the hero CTA
   carries both classes ("cta btn", for the v2.3 button kind), and .cta's
   orange background must win over .btn's ink one. */
.btn{display:inline-flex;align-items:center;min-height:48px;background:var(--ink);color:var(--paper);font-weight:900;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:999px;text-decoration:none;white-space:nowrap}
.btn:hover{transform:translateY(-2px)}
.cta{display:inline-flex;align-items:center;min-height:48px;background:var(--orange);color:var(--ink);font-weight:900;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:999px;text-decoration:none;white-space:nowrap;${selective ? 'transition:transform .25s ease,box-shadow .25s ease' : ''}}
.cta:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(30,42,46,.25)}
.ghost{display:inline-flex;align-items:center;min-height:48px;border:2px solid var(--paper);color:var(--paper);font-weight:800;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 20px;border-radius:999px;text-decoration:none;white-space:nowrap}
.ghost:hover{border-color:var(--paper);color:var(--paper);background:rgba(247,243,236,.12)}

/* hero — full-bleed photo field with overlapping ink panel */
.hero{position:relative;background:var(--ink);color:var(--paper);overflow:hidden}
.hero-photo{position:absolute;top:0;right:0;bottom:0;width:42%;margin:0;overflow:hidden}
.hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center 30%}
.hero-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--ink) 0%,rgba(30,42,46,.55) 22%,rgba(30,42,46,0) 55%)}
.hero-photo figcaption{position:absolute;right:12px;bottom:12px;z-index:2;background:var(--ink);color:var(--paper);font-size:12px;font-weight:700;letter-spacing:.02em;padding:6px 10px;border-radius:999px;max-width:calc(100% - 24px);text-align:right}
.hero .wrap{position:relative;z-index:2;padding-top:40px;padding-bottom:48px}
.kicker{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--paper)}
.hero h1{font-size:${h1Size};font-weight:${displayWeight};text-transform:uppercase;letter-spacing:-.02em;line-height:1.05;margin:12px 0 0;max-width:16ch}
.hero h1 .line{display:block}
.hero h1 .hl{color:${tokenVar(contract, contract.hero?.actionColor)}}
.hero h1 .lead{color:${tokenVar(contract, contract.hero?.highlightColor)}}
.hero h1 br{display:none}
.hero-time{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px;margin-top:12px}
.hero-time .big{font-size:clamp(24px,4.5vw,30px);font-weight:700;letter-spacing:-.02em;color:var(--paper);line-height:.9}
.hero-time .unit{font-size:clamp(18px,2.6vw,26px);font-weight:900;text-transform:uppercase;letter-spacing:${labelLsCss}em;color:var(--paper)}
.hero-sub{max-width:56ch;color:var(--paper);font-size:17px;margin-top:12px}
.hero-facts{margin-top:16px;display:flex;flex-wrap:wrap;gap:10px 28px;color:var(--paper);font-size:15px;align-items:center}
.hero-facts b{color:var(--paper)}
.status{display:inline-flex;align-items:center;min-height:32px;background:var(--orange);color:var(--ink);font-weight:800;font-size:13px;text-transform:uppercase;letter-spacing:${labelLsCss}em;padding:6px 12px;border-radius:999px}
.hero-cta{margin-top:20px;display:flex;flex-wrap:wrap;gap:14px;align-items:center}

/* sections */
section{padding:72px 0}
.section-head{margin-bottom:36px;max-width:60ch}
.section-head.center{margin-left:auto;margin-right:auto;text-align:center}
.section-head h2{font-size:${h2Size};font-weight:${displayWeight};text-transform:uppercase;letter-spacing:-.01em}
.section-head p{margin-top:10px;color:var(--steel)}
.on-dark .section-head p{color:var(--paper)}
.kicker-dark{color:var(--ink)}

/* services — price board */
.services{background:var(--paper)}
.svc-group{padding-top:8px}
/* Ink rule between the service groups (a real <hr>, not a border: the
   v2.3 component-kind count reads elements, and the rule is the section's
   divider component). The first rule sits directly under the section head. */
.services hr.divider{border:0;border-top:3px solid var(--ink);margin:36px 0 0;height:0}
.services hr.divider:first-of-type{margin-top:0}
.services .btn{margin-top:36px}
.svc-group h3{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--steel);margin:0 0 4px}
.svc{display:flex;align-items:baseline;gap:16px;padding:18px 0;border-bottom:2px solid var(--ink);${selective ? 'transition:transform .3s ease' : ''}}
.svc:hover{transform:translateX(4px)}
.svc-name{font-weight:800;font-size:19px}
.svc-desc{color:var(--steel);font-size:15px;margin-top:2px}
.svc-price{margin-left:auto;font-size:clamp(24px,3.4vw,34px);font-weight:900;white-space:nowrap}
.svc-note{font-size:13px;color:var(--steel);margin-top:4px}
.svc-note b{color:var(--ink)}

/* steps — photo-led */
.steps{background:var(--ink);color:var(--paper)}
.steps-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:48px;align-items:stretch}
.steps-photo{margin:0;border-radius:4px;overflow:hidden}
.steps-photo img{width:100%;height:100%;object-fit:cover;min-height:320px}
.steps-photo figcaption{background:var(--slate);color:var(--paper);font-size:13px;padding:10px 14px}
.step{padding:22px 0;border-bottom:2px solid var(--slate)}
.step:first-child{padding-top:0}
.step-num{font-size:clamp(34px,4vw,48px);font-weight:900;color:var(--paper);line-height:1}
.step h3{font-size:20px;font-weight:800;margin:8px 0 4px;text-transform:none}
.step p{color:var(--paper);font-size:16px;max-width:52ch}
.steps-rule{height:4px;background:var(--paper);border:0;margin:0}

/* inside the workshop */
.workshop{background:var(--paper)}
.figures{display:grid;grid-template-columns:1.2fr 1fr;gap:24px}
.figures figure{margin:0}
.figures img{width:100%;height:280px;object-fit:cover;border-radius:4px;${selective ? 'transition:transform .5s ease' : ''}}
.figures figure:hover img{transform:scale(1.02)}
.hero-photo img{will-change:transform}
@media (prefers-reduced-motion: reduce){.svc,.cta,.figures img{transition:none}}
.figures figcaption{font-size:13px;color:var(--steel);padding:10px 2px 0}

/* faq — native <details> accordion, no JS (v2.7 proof.faqMin) */
.faq{margin-top:40px;border-top:2px solid var(--ink);padding-top:24px}
.faq h3{font-size:20px;font-weight:800;margin:0 0 4px}
.faq .lede{color:var(--steel);font-size:15px;margin-bottom:8px}
.faq details{border-bottom:2px solid var(--ink);padding:14px 0}
.faq summary{font-weight:800;font-size:17px;cursor:pointer;min-height:44px;display:flex;align-items:center}
.faq details p{color:var(--steel);font-size:15px;margin-top:8px;max-width:62ch}

/* hours */
.hours{background:var(--slate);color:var(--paper);padding:56px 0}
.hours-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:48px}
.timetable{width:100%}
.timetable .row{display:flex;align-items:baseline;gap:16px;padding:16px 0;border-bottom:2px solid rgba(247,243,236,.25)}
.timetable .day{font-weight:800;text-transform:uppercase;letter-spacing:${labelLsCss}em}
.timetable .time{margin-left:auto;font-size:clamp(20px,3vw,28px);font-weight:900;font-variant-numeric:tabular-nums}
.timetable .closed .day{color:var(--orange)}
.timetable .closed .time{color:var(--paper);text-decoration:line-through}
.address{font-size:18px}
.address .big{font-size:clamp(24px,3.4vw,34px);font-weight:900;line-height:1.2;margin:8px 0 12px}
/* Hairline paper rule closing the dark hours band (same 2px / 25% paper
   weight as the timetable row separators). */
.hours hr.divider{border:0;border-top:2px solid rgba(247,243,236,.25);margin:36px 0 0;height:0}
.hours .btn{margin-top:24px}

/* form */
.order{background:var(--paper)}
.order-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:48px;align-items:start}
.rules{font-size:16px}
.rules li{margin-bottom:10px}
.rules ul{margin:0;padding-left:20px}
.mini-hours{margin-top:24px;border-top:2px solid var(--ink);padding-top:16px;font-size:15px}
.mini-hours .row{display:flex;justify-content:space-between;padding:6px 0}
.mini-hours .closed{color:var(--ink);font-weight:800}
form.booking{background:var(--white);border:2px solid var(--ink);border-radius:4px;padding:28px}
.field{margin-bottom:20px}
.field label{display:block;font-weight:800;font-size:15px;margin-bottom:6px}
.field select,.field input{width:100%;min-height:48px;font:inherit;padding:10px 12px;border:2px solid var(--ink);border-radius:4px;background:var(--white);color:var(--ink)}
.field .hint{font-size:13px;color:var(--steel);margin-top:4px}
.price-live{display:flex;align-items:baseline;justify-content:space-between;border-top:2px solid var(--ink);padding-top:16px;margin-bottom:20px}
.price-live .label{font-weight:800;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em}
.price-live .value{font-size:clamp(26px,3.6vw,36px);font-weight:900}
button.submit{width:100%;min-height:52px;background:var(--orange);color:var(--ink);border:0;border-radius:999px;font:inherit;font-weight:900;text-transform:uppercase;font-size:15px;letter-spacing:${labelLsCss}em;cursor:pointer}
.error-panel,.confirm-panel{border:2px solid var(--ink);border-radius:4px;padding:18px 20px;margin-bottom:20px}
.error-panel{background:#FDECE4}
.error-panel h3,.confirm-panel h3{font-size:17px;margin-bottom:8px}
.error-panel ul{margin:0;padding-left:20px}
.confirm-panel{background:#EAF3E8}
.confirm-panel p{margin-bottom:6px}
.demo-note{font-size:13px;color:var(--steel);margin-top:14px}

/* footer */
footer{background:var(--ink);color:var(--paper);padding:56px 0 32px}
footer .cols{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:32px}
footer h3{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--paper);margin-bottom:12px}
footer p,footer li{font-size:15px;color:var(--paper)}
footer ul{list-style:none;margin:0;padding:0}
footer li{margin-bottom:6px}
footer .credits{margin-top:40px;padding-top:20px;border-top:1px solid var(--slate);font-size:13px;color:var(--paper)}
footer .credits a{color:var(--paper);text-decoration:underline}
footer .credits .built-with{margin-top:12px}

/* responsive */
@media (max-width:860px){
  nav.main{display:none}
  .steps-grid,.hours-grid,.order-grid,.figures{grid-template-columns:1fr}
  .figures img{height:220px}
}
@media (max-width:640px){
  header.site .wrap{gap:12px}
  header.site .cta{padding:12px 14px;font-size:13px}
  .brand{font-size:18px}
  section{padding:56px 0}
  .hero-photo{position:relative;width:100%;height:18vh}
  .hero-photo::after{background:linear-gradient(180deg,rgba(30,42,46,0) 60%,var(--ink) 100%)}
  .hero .wrap{padding-top:20px;padding-bottom:20px}
  .hero h1{margin-top:8px}
  .hero-time{margin-top:8px}
  .hero-sub{margin-top:6px}
  .hero-facts{margin-top:8px;font-size:14px;gap:8px 16px}
  .hero-cta{margin-top:16px;gap:10px}
  .hero-cta .cta{padding:8px 18px}
  .strip{padding:4px 16px;font-size:12px}
  .hero h1{font-size:clamp(34px,9vw,52px)}
  footer .cols{grid-template-columns:1fr}
  form.booking{padding:20px}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
}`;
}

// ------------------------------------------------------------------ JS ---

/** Booking + open/closed pill script, parameterised by the content pack. */
function bookingScript(content, contract) {
  const hours = content.hours ?? {};
  const closedDayIndex = Number.isInteger(hours.closedDayIndex) ? hours.closedDayIndex : 0;
  const timezone = content.timezone ?? 'Asia/Jakarta';
  const address = content.business?.address ?? '';
  const closedDayName = (hours.rows ?? []).find((r) => r.closed)?.day ?? 'Minggu';
  const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][closedDayIndex] ?? 'Sun';
  // closedDayIndex -1 (Arunika, Pilot 1): no closed day at all — the pill
  // must never claim a closure. openHour 0 with closeHour >= 24 is a
  // 24-hour service. (Pilot 1 compiler fix, 2026-12-11.)
  const neverClosed = closedDayIndex === -1;
  const alwaysOpen = neverClosed && (hours.openHour ?? 8) === 0 && (hours.closeHour ?? 17) >= 24;
  const closedCheck = neverClosed ? 'false' : closedDayIndex === 0 ? 'n.day === "Sun"' : `n.day === "${weekdayShort}"`;
  return `<script>
(function(){
  "use strict";
  var fmtIDR = new Intl.NumberFormat("id-ID");
  function rp(n){ return "Rp" + fmtIDR.format(n); }
  function fmtDate(d){
    return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  }
  // ---- open/closed pill (${timezone}) ----
  var pill = document.getElementById("statusPill");
  function nowLocal(){
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: ${JSON.stringify(timezone)}, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var o = {};
    parts.forEach(function(p){ o[p.type] = p.value; });
    return { day: o.weekday, hour: parseInt(o.hour, 10) };
  }
  function setPill(){
    if (!pill) return;
    var n = nowLocal();
    var text;
    if (${alwaysOpen}) text = "Buka sekarang — 24 jam";
    else if (${closedCheck}) text = "Tutup hari ini — buka Senin 08.00";
    else if (n.hour < ${hours.openHour ?? 8}) text = "Buka ${String(hours.openHour ?? 8).padStart(2, '0')}.00 hari ini";
    else if (n.hour < ${hours.closeHour ?? 17}) text = "Buka sekarang — tutup ${hours.closeHour ?? 17}.00";
    else if (n.day === "Sat" && ${closedDayIndex} !== -1) text = "Tutup — buka Senin 08.00";
    else if (${closedDayIndex} === -1) text = "Tutup — buka besok ${String(hours.openHour ?? 8).padStart(2, '0')}.00";
    else text = "Tutup — buka besok 08.00";
    pill.textContent = text;
  }
  setPill();

  // ---- live price ----
  var layanan = document.getElementById("layananSelect");
  var hargaLive = document.getElementById("hargaLive");
  function updatePrice(){
    if (!layanan || !hargaLive) return;
    var opt = layanan.options[layanan.selectedIndex];
    var price = opt ? parseInt(opt.getAttribute("data-price") || "0", 10) : 0;
    hargaLive.textContent = rp(price);
  }
  if (layanan) { layanan.addEventListener("change", updatePrice); updatePrice(); }

  // ---- booking ----
  var form = document.getElementById("bookingForm");
  if (!form) return;
  var nama = document.getElementById("nama");
  var tanggal = document.getElementById("tanggal");
  var errorPanel = document.getElementById("errorPanel");
  var errorList = document.getElementById("errorList");
  var confirmPanel = document.getElementById("konfirmasi");
  var confirmText = document.getElementById("confirmText");

  function nextWorkingDay(from){
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === ${closedDayIndex});
    return d;
  }
  function showErrors(msgs){
    errorList.innerHTML = "";
    msgs.forEach(function(m){
      var li = document.createElement("li");
      li.textContent = m;
      errorList.appendChild(li);
    });
    confirmPanel.hidden = true;
    errorPanel.hidden = false;
    errorPanel.focus();
  }
  form.addEventListener("submit", function(ev){
    ev.preventDefault();
    var msgs = [];
    var opt = layanan.options[layanan.selectedIndex];
    var service = opt ? opt.value : "";
    var price = opt ? parseInt(opt.getAttribute("data-price") || "0", 10) : 0;
    if (!service) msgs.push("Layanan belum dipilih.");
    if (!nama.value.trim()) msgs.push("Nama pemesan belum diisi.");
    var dateVal = tanggal.value;
    var dateObj = null;
    if (!dateVal) {
      msgs.push("Tanggal drop-off belum dipilih.");
    } else {
      dateObj = new Date(dateVal + "T12:00:00");
      if (isNaN(dateObj.getTime())) {
        msgs.push("Tanggal drop-off tidak valid.");
      } else if (dateObj.getDay() === ${closedDayIndex}) {
        msgs.push("Kami tutup hari ${escapeHtml(closedDayName)} — pilih hari lain.");
      }
    }
    if (msgs.length) { showErrors(msgs); return; }
    var today = new Date();
    var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    var jakartaHour = nowLocal().hour;
    var note;
    if (dateVal === todayStr) {
      note = jakartaHour < 10
        ? "Dikerjakan hari ini."
        : "Dikerjakan " + fmtDate(nextWorkingDay(today)) + " (hari kerja berikutnya).";
    } else {
      note = "Dikerjakan pada tanggal tersebut.";
    }
    confirmText.textContent = service + " — " + rp(price) + ", " + fmtDate(dateObj) + ". " + note + " Drop-off di ${escapeHtml(address)}. Bayar di toko setelah selesai.";
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
  });
})();
</script>`;
}

/** GSAP motion layer, parameterised by motion.* (only when library is gsap). */
function motionScript(contract) {
  const m = contract.motion ?? {};
  if (m.library !== 'gsap') return '';
  const loadInMs = m.heroLoadInMs ?? 900;
  const parallaxPct = m.parallaxPct ?? 0;
  const oversizePct = m.parallaxOversizePct ?? 0;
  const duration = 0.55;
  const stagger = Math.max(0.02, ((loadInMs / 1000 - duration) / 5));
  const files = (m.files ?? []).map((f) => `  <script src="${escapeAttr(f)}"><\/script>`).join('\n');
  const parallaxBlock = parallaxPct > 0 ? `
  /* Hero photo: pre-scaled so the scroll parallax never exposes an edge.
     No settle zoom (Fase 4A): the photo's rendered box is measured against
     the v2.4 photo-dominance cap (< 0.5 of the hero), so the scale stays at
     the oversize value — a settle from oversize+7% pushed the rendered
     photo to 0.74 of the hero at 48% width despite the 48% figure. */
  gsap.set('.hero-photo img', { scale: ${(1 + oversizePct / 100).toFixed(2)} });
  /* Parallax is centred (-${parallaxPct / 2}% to +${parallaxPct / 2}%): the oversize leaves margin on
     each side, so neither extreme exposes the figure's edge. */
  gsap.fromTo('.hero-photo img', { yPercent: ${-parallaxPct / 2} }, { yPercent: ${parallaxPct / 2}, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });` : '';
  return `${files}
<script>
/* Motion layer (GSAP + ScrollTrigger, local files — zero external requests).
   Guards, in order: (1) prefers-reduced-motion → no motion at all, content stays as
   authored; (2) GSAP failed to load → no motion, content stays visible. Nothing is
   ever hidden in CSS — reveals only hide via JS, so no-JS means fully visible. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Hero load-in: text staggers up, photo settles from a slight zoom. */
  gsap.from('.hero .kicker, .hero h1, .hero-time, .hero-sub, .hero-facts, .hero-cta',
    { y: 18, opacity: 0, duration: ${duration}, stagger: ${stagger.toFixed(2)}, ease: 'power3.out', clearProps: 'all' });
${parallaxBlock}

  /* Scroll reveals: one per section element, once, then the inline styles are cleared
     so the final state is exactly the authored CSS. */
  gsap.utils.toArray('.reveal').forEach(function (el) {
    gsap.from(el, { y: 24, opacity: 0, duration: 0.6, ease: 'power2.out', clearProps: 'all',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
})();
</script>`;
}

// ------------------------------------------------------- section builders ---

function sectionHead(ctx, section, { center = false, skipSub = false } = {}) {
  const { contract, content } = ctx;
  const h2 = content.headlines?.[section.name];
  if (!h2) ctx.placeholders.push(`H2 headline for section "${section.name}" (not specified by contract v2.7)`);
  const dark = ctx.onDark ? '' : ' kicker-dark';
  const parts = [
    `      <div class="section-head${center ? ' center' : ''}${ctx.rv()}">`,
    `        <p class="kicker${dark}">${escapeHtml(section.kicker)}</p>`,
    `        <h2 id="${sectionId(section.name)}-title">${h2 ? escapeHtml(h2) : 'TODO: headline'}</h2>`,
  ];
  if (!skipSub) parts.push(`        <p>${escapeHtml(section.sub)}</p>`);
  parts.push('      </div>');
  return parts.join('\n');
}

function renderHero(ctx) {
  const { contract, content } = ctx;
  const hero = contract.hero ?? {};
  const sections = contract.sections ?? [];
  const heroSection = sections.find((s) => s.layoutPattern === 'hero') ?? sections[0] ?? {};
  const lines = hero.h1Lines ?? [];
  const hl = hero.highlightedLine ?? 0;
  const h1Html = lines.map((line, i) => {
    const cls = i === hl ? 'line lead' : 'line hl';
    return `<span class="${cls}">${escapeHtml(line)}</span>`;
  }).join('<br>\n        ');
  const photo = (contract.imagery ?? []).find((im) => im.role === 'hero') ?? {};
  const alt = content.heroAlt ?? hero.photo?.evidence ?? '';
  const caption = content.heroPhotoCaption ?? 'Foto ilustrasi berlisensi.';
  const [big, ...unitParts] = String(hero.liveStatus ?? '').split(/\s+/);
  const unit = unitParts.join(' ');
  const facts = Array.isArray(content.heroFacts) && content.heroFacts.length > 0
    ? content.heroFacts
    : String(hero.evidence ?? '').split('·').map((s) => s.trim()).filter(Boolean);
  const factsHtml = facts.map((f) => `<span>${f}</span>`).join('');
  const statusInitial = content.statusPillInitial ?? 'Memeriksa jam buka…';
  const sub = content.heroSub ?? heroSection.sub ?? '';
  const scrub = (contract.motion?.patterns ?? []).some((p) => /scrub/.test(p.pattern ?? '')) ? ' data-scrub' : '';
  return `  <!-- HERO: full-bleed photo field, ink panel overlapping the photo edge -->
  <section class="hero" aria-labelledby="hero-title">
    <figure class="hero-photo">
      <img src="${escapeAttr(hero.visualAssetPath ?? photo.localFile ?? '')}" alt="${escapeAttr(alt)}" width="${cropDims(photo).width}" height="${cropDims(photo).height}" fetchpriority="high"${scrub}>
      <figcaption>${escapeHtml(caption)}</figcaption>
    </figure>
    <div class="wrap">
      <p class="kicker">${escapeHtml(heroSection.kicker ?? '')}</p>
      <h1 id="hero-title">
        ${h1Html}
      </h1>
      <div class="hero-time" aria-label="${escapeAttr(hero.liveStatus ?? '')}">
        <span class="big">${escapeHtml(big)}</span><span class="unit">${escapeHtml(unit)}</span>
      </div>
      <p class="hero-sub">${escapeHtml(sub)}</p>
      <p class="hero-facts">${factsHtml}<span class="status" id="statusPill" role="status">${escapeHtml(statusInitial)}</span></p>
      <div class="hero-cta">
        <a class="cta btn" href="${escapeAttr(hero.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(hero.primaryCTA?.label ?? 'Booking')}</a>
        ${hero.secondaryCTA ? `<a class="ghost" href="${escapeAttr(hero.secondaryCTA.destination)}">${escapeHtml(hero.secondaryCTA.label)}</a>` : ''}
      </div>
    </div>
  </section>`;
}

function renderPriceBoard(ctx, section) {
  const { content, contract } = ctx;
  const groups = content.services?.groups ?? [];
  if (groups.length === 0) ctx.placeholders.push(`price-board rows for "${section.name}" (services are in the brief/content pack, not in contract v2.7)`);
  const groupsHtml = groups.map((g) => {
    const items = (g.items ?? []).map((it) => `        <div class="svc${ctx.rv()}">
          <div><div class="svc-name">${escapeHtml(it.name)}</div>${it.desc ? `<div class="svc-desc">${escapeHtml(it.desc)}</div>` : ''}${it.note ? `<p class="svc-note">${it.note}</p>` : ''}</div>
          <div class="svc-price">${escapeHtml(it.price)}</div>
        </div>`).join('\n');
    return `      <hr class="divider" aria-hidden="true">
      <div class="svc-group">
        <h3>${escapeHtml(g.title)}</h3>
${items}
      </div>`;
  }).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: price board -->
  <section class="services" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
${groupsHtml || `      ${TODO(`service rows for "${section.name}"`)}`}
      <a class="btn" href="${escapeAttr(contract.hero?.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking servis')}</a>
    </div>
  </section>`;
}

function renderSteps(ctx, section) {
  const { contract, content } = ctx;
  const steps = content.steps ?? {};
  const photo = (contract.imagery ?? []).find((im) => im.role === 'offer') ?? {};
  const items = steps.items ?? [];
  if (items.length === 0) ctx.placeholders.push(`step titles/bodies for "${section.name}" (not specified by contract v2.7)`);
  const stepsHtml = items.map((st, i) => `          <div class="step${ctx.rv()}">
            <div class="step-num">${String(i + 1).padStart(2, '0')}</div>
            <h3>${escapeHtml(st.title)}</h3>
            <p>${escapeHtml(st.body)}</p>
          </div>`).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: photo-led steps -->
  <section class="steps on-dark" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="steps-grid">
        <figure class="steps-photo">
          <img src="${escapeAttr(photo.localFile ?? '')}" alt="${escapeAttr(steps.photoAlt ?? photo.subject ?? '')}" width="${cropDims(photo).width}" height="${cropDims(photo).height}">
          <figcaption>${escapeHtml(steps.photoCaption ?? 'Foto ilustrasi berlisensi.')}</figcaption>
        </figure>
        <div>
          <hr class="steps-rule" aria-hidden="true">
${stepsHtml || `          ${TODO(`steps for "${section.name}"`)}`}
        </div>
      </div>
    </div>
  </section>`;
}

function renderGallery(ctx, section) {
  const { contract, content } = ctx;
  const proof = contract.proof ?? {};
  const gallery = content.gallery ?? {};
  const figureOrder = Array.isArray(gallery.figures) ? gallery.figures : null;
  let figures = (contract.imagery ?? []).filter((im) => im.role === 'proof' || im.role === 'supporting');
  if (figureOrder) {
    figures = [...figures].sort((a, b) => {
      const ia = figureOrder.indexOf(a.localFile);
      const ib = figureOrder.indexOf(b.localFile);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  const captions = gallery.captions ?? {};
  const figuresHtml = figures.map((im) => `        <figure${ctx.rvAttr()}>
          <img src="${escapeAttr(im.localFile)}" alt="${escapeAttr(captions[im.localFile]?.alt ?? im.subject ?? '')}" width="${cropDims(im).width}" height="${cropDims(im).height}">
          <figcaption>${escapeHtml(captions[im.localFile]?.caption ?? `Foto: ${im.subject ?? ''}`)}</figcaption>
        </figure>`).join('\n');
  const faq = content.faq ?? [];
  const faqMin = proof.faqMin ?? 4;
  if (faq.length < faqMin) {
    ctx.placeholders.push(`FAQ: content pack has ${faq.length} entries, proof.faqMin is ${faqMin} — ${faqMin - faq.length} TODO entries added`);
  }
  const faqItems = faq.slice(0, Math.max(faq.length, faqMin)).map((f, i) => {
    if (i < faq.length) {
      return `        <details>
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`;
    }
    return `        <details>
          <summary>TODO: pertanyaan ${i + 1}</summary>
          <p>TODO: jawaban dari brief.</p>
        </details>`;
  }).join('\n');
  const intro = gallery.intro ?? section.sub;
  return `  <!-- ${section.name.toUpperCase()}: two captioned figures + FAQ -->
  <section class="workshop" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <p>${escapeHtml(intro)}</p>
      <div class="figures">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>
      <div class="faq" id="faq">
        <h3>${escapeHtml(gallery.title ?? 'Yang perlu kamu tahu.')}</h3>
        <p class="lede">${escapeHtml(gallery.lede ?? 'Jawaban singkat tentang layanan, harga, dan aturan booking.')}</p>
${faqItems}
      </div>
    </div>
  </section>`;
}

function renderTimetable(ctx, section) {
  const { content, contract } = ctx;
  const hours = content.hours ?? {};
  const rows = hours.rows ?? [];
  if (rows.length === 0) ctx.placeholders.push(`timetable rows for "${section.name}" (hours are in the brief/content pack, not in contract v2.7)`);
  const rowsHtml = rows.map((r) => `          <div class="row${r.closed ? ' closed' : ''}" role="row"><span class="day" role="cell">${escapeHtml(r.day)}</span><span class="time${ctx.rv()}" role="cell">${escapeHtml(r.time)}</span></div>`).join('\n');
  const address = hours.address ?? {};
  return `  <!-- ${section.name.toUpperCase()} -->
  <section class="hours on-dark" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { center: true })}
      <div class="hours-grid">
        <div class="timetable" role="table" aria-label="Jam buka ${escapeAttr(content.business?.name ?? '')}">
${rowsHtml || `          ${TODO(`timetable rows for "${section.name}"`)}`}
        </div>
        <div class="address${ctx.rv()}">
          <p>${escapeHtml(address.label ?? 'Alamat')}</p>
          <p class="big">${escapeHtml(address.big ?? content.business?.address ?? '')}</p>
          <p>${escapeHtml(address.note ?? '')}</p>
        </div>
      </div>
      <hr class="divider" aria-hidden="true">
      <a class="btn" href="${escapeAttr(contract.hero?.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking servis')}</a>
    </div>
  </section>`;
}

function renderForm(ctx, section) {
  const { content, contract } = ctx;
  const form = content.form ?? {};
  const services = content.services?.groups ?? [];
  const flat = content.services?.flat ?? services.flatMap((g) => g.items ?? []);
  const options = flat.map((it) => {
    const priceNum = Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0;
    return `              <option value="${escapeAttr(it.name)}" data-price="${priceNum}">${escapeHtml(it.name)} — ${escapeHtml(it.price)}${it.priceSuffix ? ` (${escapeHtml(it.priceSuffix)})` : ''}</option>`;
  }).join('\n');
  const rules = (form.rules ?? []).map((r) => `            <li>${r}</li>`).join('\n');
  const miniHours = (form.miniHours ?? []).map((r) => r.closed
    ? `            <div class="row"><span>${escapeHtml(r.label)}</span><span class="closed">${escapeHtml(r.value)}</span></div>`
    : `            <div class="row"><span>${escapeHtml(r.label)}</span><span><b>${escapeHtml(r.value)}</b></span></div>`).join('\n');
  const submitLabel = contract.hero?.primaryCTA?.label ?? 'Booking servis';
  return `  <!-- BOOKING -->
  <section class="order" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="order-grid">
        <div class="rules">
          <ul>
${rules || `            <li>${TODO('booking rules')}</li>`}
          </ul>
          <div class="mini-hours" aria-label="Jam buka singkat">
${miniHours || `            <div class="row"><span>TODO: jam buka singkat</span></div>`}
          </div>
        </div>
        <form class="booking${ctx.rv()}" id="bookingForm" novalidate>
          <div class="error-panel" id="errorPanel" tabindex="-1" hidden>
            <h3>Belum lengkap</h3>
            <ul id="errorList"></ul>
          </div>
          <div class="confirm-panel" id="konfirmasi" tabindex="-1" hidden>
            <h3>Booking tercatat (demo)</h3>
            <p id="confirmText"></p>
            <p class="demo-note">Ini demo — tidak ada data yang dikirim atau disimpan di mana pun.</p>
          </div>
          <div class="field">
            <label for="layananSelect">Layanan</label>
            <select id="layananSelect" name="layanan">
              <option value="" data-price="0">— Pilih layanan —</option>
${options}
            </select>
          </div>
          <div class="price-live" aria-live="polite">
            <span class="label">Harga jasa</span>
            <span class="value" id="hargaLive">Rp0</span>
          </div>
          <div class="field">
            <label for="nama">Nama pemesan</label>
            <input id="nama" name="nama" type="text" autocomplete="name" placeholder="Nama Anda">
          </div>
          <div class="field">
            <label for="tanggal">Tanggal drop-off</label>
            <input id="tanggal" name="tanggal" type="date">
            <p class="hint">${escapeHtml(form.dateHint ?? 'Pilih hari buka. Pesan sebelum 10.00 untuk hari yang sama.')}</p>
          </div>
          <button class="submit" type="submit">${escapeHtml(submitLabel)}</button>
          <p class="demo-note">Form demo — tidak ada data yang dikirim atau disimpan.</p>
        </form>
      </div>
    </div>
  </section>`;
}

/** Fase 6A: resolve contract.resources against the registry.
 * Returns { html (footer credit block, '' when nothing creditable),
 * warnings, placeholders, used: [slugs credited] }. Unverified or unknown
 * resources are never credited — they become warnings + TODOs. */
function resolveResources(contract, resourcesDir) {
  const declared = Array.isArray(contract.resources) ? contract.resources : [];
  if (declared.length === 0) return { html: '', warnings: [], placeholders: [], used: [] };
  const registry = new Map();
  if (resourcesDir && existsSync(resourcesDir)) {
    for (const f of readdirSync(resourcesDir)) {
      if (!f.endsWith('.json')) continue;
      try { registry.set(f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(resourcesDir, f), 'utf8'))); } catch { /* unreadable record -> unresolved below */ }
    }
  }
  const warnings = [];
  const placeholders = [];
  const items = [];
  const used = [];
  for (const r of declared) {
    const rec = registry.get(r?.resource);
    if (!rec) {
      warnings.push(`resources: "${r?.resource}" not found in data/resources/ — no credit emitted`);
      placeholders.push(`resource "${r?.resource}" is not in the registry (declare it in data/resources/ first, or drop it from the contract)`);
      continue;
    }
    if (rec.status !== 'verified') {
      warnings.push(`resources: "${r?.resource}" has status "${rec.status}" (license not verified) — no credit emitted`);
      placeholders.push(`resource "${r?.resource}" is not license-verified (status ${rec.status}) — verify its license before declaring it`);
      continue;
    }
    used.push(r.resource);
    items.push(`${escapeHtml(rec.displayName ?? r.resource)} (${escapeHtml(rec.license ?? 'license unknown')}) — ${escapeHtml(r?.use ?? '')}`);
  }
  if (items.length === 0) return { html: '', warnings, placeholders, used };
  return {
    html: `        <p class="built-with">Dibangun dengan: ${items.join('; ')}.</p>`,
    warnings,
    placeholders,
    used,
  };
}

function renderFooter(ctx, section) {
  const { contract, content } = ctx;
  const footer = content.footer ?? {};
  const cols = (footer.cols ?? []).map((col) => `      <div>
        <h3>${escapeHtml(col.title)}</h3>
        ${col.html ?? `<ul>
${(col.items ?? []).map((i) => `          <li>${escapeHtml(i)}</li>`).join('\n')}
        </ul>`}
      </div>`).join('\n');
  const credits = footer.credits ?? (() => {
    const lines = (contract.imagery ?? []).map((im) => `${escapeHtml(im.source)} — ${escapeHtml(im.rights)}`).join('<br>');
    return `<p>Foto di situs ini adalah foto berlisensi yang dipakai sebagai ilustrasi — <b>bukan foto ${escapeHtml(content.business?.name ?? '')}</b>. ${lines}</p>
      <p>ADES v${contract.schemaVersion} — Demo, bukan situs nyata. Tidak ada data yang dikirim atau disimpan.</p>`;
  })();
  return `  <footer>
    <div class="wrap">
      <div class="cols">
${cols || `      <div><h3>${escapeHtml(content.business?.name ?? '')}</h3>${TODO('footer columns')}</div>`}
      </div>
      <div class="credits">
        ${credits}
${ctx.builtWith ?? ''}
      </div>
    </div>
  </footer>`;
}

function renderGeneric(ctx, section) {
  ctx.placeholders.push(`section "${section.name}" uses layoutPattern "${section.layoutPattern}" — no dedicated renderer yet, generic shell emitted`);
  return `  <section class="${sectionId(section.name)}" id="${sectionId(section.name)}" aria-labelledby="${sectionId(section.name)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <p>${escapeHtml(section.visualIdea ?? '')}</p>
      ${TODO(`content for "${section.name}"`)}
    </div>
  </section>`;
}

// ------------------------------------------------------------- main entry ---

export function compileContract(contract, content = {}, options = {}) {
  const warnings = [];
  const placeholders = [];
  const motion = contract.motion ?? {};
  const revealBudget = { remaining: motion.revealCount ?? 0, used: 0 };
  const ctx = {
    contract,
    content,
    placeholders,
    onDark: false,
    rv() {
      if (revealBudget.remaining > 0) { revealBudget.remaining -= 1; revealBudget.used += 1; return ' reveal'; }
      return '';
    },
    rvAttr() {
      if (revealBudget.remaining > 0) { revealBudget.remaining -= 1; revealBudget.used += 1; return ' class="reveal"'; }
      return '';
    },
  };

  // Fase 6A: declared resources -> footer "Dibangun Dengan" credit.
  const resourceResult = resolveResources(contract, options.resourcesDir);
  ctx.builtWith = resourceResult.html;
  for (const w of resourceResult.warnings) warnings.push(w);
  for (const p of resourceResult.placeholders) placeholders.push(p);

  const sections = contract.sections ?? [];
  const business = content.business ?? {};
  const title = content.title ?? `${business.name ?? 'ADES'} — ${business.kind ?? ''}, ${business.city ?? ''}`.replace(/,\s*$/, '');
  const metaDescription = content.metaDescription ?? String(contract.brief ?? '').slice(0, 160);
  const strip = content.strip ?? `ADES v${contract.schemaVersion} — Demo, bukan situs nyata`;
  const brandWords = (business.shortName ?? business.name ?? 'ADES').split(/\s+/);
  const brandHtml = brandWords.length > 1
    ? `${escapeHtml(brandWords.slice(0, -1).join(' '))} <b>${escapeHtml(brandWords[brandWords.length - 1])}</b>`
    : escapeHtml(brandWords[0]);
  const nav = (content.nav ?? []).map((n) => `      <a href="${escapeAttr(n.href)}">${escapeHtml(n.label)}</a>`).join('\n');

  const bodySections = [];
  const wordCounts = {};
  let footerHtml = '';
  for (const section of sections) {
    ctx.onDark = ['steps', 'timetable'].includes(section.layoutPattern);
    let html = '';
    if (section.layoutPattern === 'hero') html = renderHero(ctx);
    else if (section.layoutPattern === 'price-board') html = renderPriceBoard(ctx, section);
    else if (section.layoutPattern === 'steps') html = renderSteps(ctx, section);
    else if (section.layoutPattern === 'gallery') html = renderGallery(ctx, section);
    else if (section.layoutPattern === 'timetable') html = renderTimetable(ctx, section);
    else if (section.layoutPattern === 'form') html = renderForm(ctx, section);
    else if (section.layoutPattern === 'single-column' && /footer/i.test(section.name)) footerHtml = renderFooter(ctx, section);
    else html = renderGeneric(ctx, section);
    if (html) {
      bodySections.push(html);
      // Word count counts VISIBLE text only: hidden error/confirm panels are
      // excluded, matching qa-commercial check 3 (visible words per section).
      const visible = html
        .replace(/<div class="(?:error|confirm)-panel"[^>]*hidden[^>]*>[\s\S]*?<\/div>/g, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      wordCounts[section.name] = wordCount(visible);
      const max = contract.text?.maxWordsPerSection;
      if (typeof max === 'number' && wordCounts[section.name] > max) {
        warnings.push(`section "${section.name}" has ${wordCounts[section.name]} visible words, over text.maxWordsPerSection=${max}`);
      }
    }
  }
  if (revealBudget.remaining > 0) {
    warnings.push(`reveal budget not used up: motion.revealCount=${motion.revealCount}, emitted ${revealBudget.used} .reveal elements — qa-commercial check 6 requires an exact match`);
  }
  if (revealBudget.used !== (motion.revealCount ?? 0)) {
    warnings.push(`.reveal count mismatch: declared ${motion.revealCount}, emitted ${revealBudget.used}`);
  }

  // Signal budget: the 6 structural placements the renderer emits.
  const signalEmitted = [
    'header a.cta',
    'hero a.cta',
    'button.submit',
    'span.status',
    '.timetable .closed .day',
    'h1 .line.hl',
  ];
  const signalMax = contract.colorRoles?.signalMaxElements ?? 6;
  if (signalEmitted.length > signalMax) {
    warnings.push(`signal elements emitted (${signalEmitted.length}) exceed colorRoles.signalMaxElements=${signalMax}`);
  }

  const html = `<!DOCTYPE html>
<html lang="${escapeAttr(content.lang ?? 'id')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(metaDescription)}">
<style>
${cssFor(contract)}
</style>
</head>
<body>
<a href="#utama" style="position:absolute;left:-9999px;top:0;background:var(--ink);color:var(--paper);font-weight:800;padding:12px 16px;z-index:100" onfocus="this.style.left='8px'" onblur="this.style.left='-9999px'">Lewati ke konten utama</a>
<header class="site">
  <div class="strip">${escapeHtml(strip)}</div>
  <div class="wrap">
    <a class="brand" href="#utama">${brandHtml}</a>
    <nav class="main" aria-label="Navigasi utama">
${nav}
    </nav>
    <a class="cta" href="${escapeAttr(contract.hero?.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>
  </div>
</header>
<main id="utama" tabindex="-1">
${bodySections.join('\n\n')}
</main>
${footerHtml}
${bookingScript(content, contract)}
${motionScript(contract)}
</body>
</html>
`;

  return {
    html,
    report: {
      warnings,
      placeholders,
      revealUsed: revealBudget.used,
      revealDeclared: motion.revealCount ?? 0,
      signalEmitted,
      signalMax,
      wordCounts,
      sections: sections.map((s) => s.name),
      resourcesUsed: resourceResult.used,
      resourcesDeclared: Array.isArray(contract.resources) ? contract.resources.length : 0,
    },
  };
}
