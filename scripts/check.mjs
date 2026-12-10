#!/usr/bin/env node
// 오늘의 운세 메일 — 하루 파일 검사(일꾼이 커밋 전에 꼭 돌린다 · 사이트의 검사와 같은 규칙 · 사이트 = src/lib/unse-mail/text.ts)
//   쓰는 법: node scripts/check.mjs days/2026-12-11.json
//   통과 = 0 으로 끝남 · 하나라도 틀리면 까닭을 찍고 1 로 끝남(그때는 고쳐서 다시).
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const ANIMALS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
// 사이트와 같은 금지 글자(링크 · 주소 꼴 「낱말.낱말」 · 메일 주소 · 꺾쇠 · 전화번호 꼴 숫자) — 걸리면 사이트가 그 칸을 버린다
const FORBIDDEN_RE = /(https?:|www\.|@|[<>]|[a-z0-9-]+\s?\.\s?[a-z]{2,}|\.\s?한국|\d[\d\s.-]{6,}\d)/i;
// 사이트보다 조금 좁게(사이트 = 점수 30~100 · 일꾼 = 45~98 · 겁주는 낮은 점수 없음)
const SCORE_MIN = 45;
const SCORE_MAX = 98;
const LIMITS = { headline: [6, 60], overall: [10, 180], money: [10, 180], people: [10, 180] };
const FIELDS = ["score", "headline", "overall", "money", "people"];

const file = process.argv[2];
if (!file) {
  console.error("쓰는 법: node scripts/check.mjs days/YYYY-MM-DD.json");
  process.exit(1);
}
const problems = [];
let data;
try {
  data = JSON.parse(readFileSync(file, "utf8"));
} catch (e) {
  console.error(`읽기 실패: ${e.message}`);
  process.exit(1);
}
const wantDate = basename(file, ".json");
if (!/^\d{4}-\d{2}-\d{2}$/.test(wantDate)) problems.push(`파일 이름이 YYYY-MM-DD.json 이 아님: ${wantDate}`);
if (data.dateKey !== wantDate) problems.push(`dateKey(${data.dateKey}) ≠ 파일 이름(${wantDate})`);
const topKeys = Object.keys(data).sort().join(",");
if (topKeys !== "animals,dateKey,signs") problems.push(`맨 위 칸은 dateKey · animals · signs 셋만: ${topKeys}`);

const seen = new Map();
function checkGroup(name, keys) {
  const group = data[name];
  if (!group || typeof group !== "object") return problems.push(`${name} 없음`);
  const extra = Object.keys(group).filter((k) => !keys.includes(k));
  if (extra.length) problems.push(`${name} 에 모르는 칸: ${extra.join(", ")}`);
  for (const k of keys) {
    const e = group[k];
    const at = `${name}.${k}`;
    if (!e || typeof e !== "object") { problems.push(`${at} 없음`); continue; }
    const ek = Object.keys(e).sort().join(",");
    if (ek !== [...FIELDS].sort().join(",")) problems.push(`${at} 칸은 ${FIELDS.join(" · ")} 다섯만: ${ek}`);
    if (!Number.isInteger(e.score) || e.score < SCORE_MIN || e.score > SCORE_MAX) problems.push(`${at}.score 는 ${SCORE_MIN}~${SCORE_MAX} 정수: ${e.score}`);
    for (const [f, [min, max]] of Object.entries(LIMITS)) {
      const v = e[f];
      if (typeof v !== "string") { problems.push(`${at}.${f} 글자 아님`); continue; }
      const t = v.trim();
      if (t.length < min || t.length > max) problems.push(`${at}.${f} 길이 ${t.length}(${min}~${max})`);
      if (FORBIDDEN_RE.test(t)) problems.push(`${at}.${f} 링크 · 주소 · @ · 꺾쇠 금지`);
      if (/[\r\n\t]/.test(t)) problems.push(`${at}.${f} 줄바꿈 금지`);
      if (/\p{Extended_Pictographic}/u.test(t)) problems.push(`${at}.${f} 이모지 금지`);
      const prev = seen.get(t);
      if (prev && f !== "score") problems.push(`${at}.${f} 글이 ${prev} 와 똑같음(24칸 모두 다른 글)`);
      else seen.set(t, `${at}.${f}`);
    }
  }
}
checkGroup("animals", ANIMALS);
checkGroup("signs", SIGNS);

if (problems.length) {
  console.error(`검사 실패 ${problems.length}곳 — ${file}`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`검사 통과 — ${file} (띠 12 · 별자리 12)`);
