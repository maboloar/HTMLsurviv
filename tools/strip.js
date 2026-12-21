// 릴리스 용량 줄이기 (v7.0): 주석·들여쓰기·빈 줄·필요 없는 공백만 없앤다.
// - 토큰(문자열·템플릿·정규식·숫자)은 글자 하나 바꾸지 않는다.
// - 토큰 사이에 줄바꿈이 있었으면 줄바꿈 하나를 남긴다 → 자동 세미콜론(ASI) 의미가 그대로다.
// - 줄바꿈 없는 공백은, 한쪽이 기호이고 붙여도 새 토큰·주석이 생기지 않을 때만 없앤다.
// - 마지막에 토큰열을 다시 읽어 원본과 같은지 확인하고, 다르면 원본을 그대로 내보낸다.
// 사용: node tools/strip.js < in.js > out.js
const espree = require('espree');
const NL = new RegExp('[\\n\\r\\u2028\\u2029]');
const OPT = { ecmaVersion: 'latest', sourceType: 'script', range: true };
function glueOk(a, b) {
  if (a.type !== 'Punctuator' && b.type !== 'Punctuator') return false;   // 이름·키워드·숫자·문자열끼리는 띄움
  const x = a.value[a.value.length - 1], y = b.value[0];
  if ((x === '+' || x === '-') && y === x) return false;                    // a + +b, a - -b
  if (x === '/' && (y === '/' || y === '*')) return false;                  // 주석 시작
  if (x === '<' && (y === '!' || y === '/')) return false;                  // <!-- , </script
  if (x === '-' && y === '>') return false;                                 // -->
  if (a.type === 'Numeric' && y === '.') return false;                      // 1 .toFixed
  return true;
}
let src = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', d => { src += d; });
process.stdin.on('end', () => {
  const toks = espree.tokenize(src, OPT);
  const out = [];
  let prev = 0, last = null;
  for (const t of toks) {
    const gap = src.slice(prev, t.range[0]);
    if (gap) { if (NL.test(gap)) out.push('\n'); else if (!last || !glueOk(last, t)) out.push(' '); }
    out.push(src.slice(t.range[0], t.range[1]));
    prev = t.range[1]; last = t;
  }
  out.push('\n');
  const res = out.join('');
  // 검증: 토큰열과 줄바꿈 위치가 원본과 같아야 한다
  let ok = true;
  try {
    const t2 = espree.tokenize(res, OPT);
    if (t2.length !== toks.length) ok = false;
    for (let i = 0; ok && i < toks.length; i++) {
      if (t2[i].type !== toks[i].type || t2[i].value !== toks[i].value) ok = false;
      else if (i > 0 && NL.test(src.slice(toks[i - 1].range[1], toks[i].range[0])) !== NL.test(res.slice(t2[i - 1].range[1], t2[i].range[0]))) ok = false;
    }
  } catch (e) { ok = false; }
  if (!ok) { process.stderr.write('strip: 검증 실패 → 원본 사용\n'); process.stdout.write(src); return; }
  process.stdout.write(res);
});
