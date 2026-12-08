/**
 * 新規サーベイ案件フォルダを生成する（GitHub Pages 構成）。
 *
 * 構成: <service>/<code>/<year>/{index.html, app.js, config.js}
 *   service = organization（組織最適化サーベイ） | individual（強み解放サーベイ）
 *   code    = 推測できない12文字の乱数（このツールが発行）
 *
 * このリポジトリは公開なので、フォルダ名・URL・config.js に社名や国名を入れない。
 * 社名と code の対応は、実行時に表示される1行を社内の対応表（リポジトリの外）に控える。
 *
 * 使い方（リポジトリ直下で実行）:
 *   node tools/new-engagement.js --service organization --company-name "PT ACME Indonesia"
 *
 * オプション:
 *   --year 2027        年度（省略時は今年）
 *   --code <既存code>  2年目以降。同じ code・同じ PROJECT_ID のまま年度フォルダだけ増やす
 *   --with-candidate   individual のみ。採用候補者モードのサブフォルダ candidate/ も生成する
 *                      （PROJECT_ID に _CAND を付け、記録先スプレッドシートを分ける）
 *
 * 生成後: git add -A && git commit -m "..." && git push  でGitHub Pagesに公開。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');               // リポジトリ直下
const TPL  = path.join(__dirname, 'templates');         // tools/templates/<service>

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const SERVICES = {
  organization: { kind: 'Organizational', slug: 'ORG' },   // 組織最適化サーベイ
  individual:   { kind: 'Individual',     slug: 'IND' },    // 強み解放サーベイ
};

const service     = (arg('service') || '').toLowerCase();
const year        = arg('year') || String(new Date().getFullYear());
const companyName = arg('company-name') || '';   // 画面表示用の控えにだけ使う。リポジトリには書かない

if (!SERVICES[service] || !companyName) {
  console.error('必須: --service organization|individual --company-name "社名"  [--year] [--code 既存code]');
  process.exit(1);
}

// code: 紛らわしい文字（0/o, 1/l/i）を除いた31種から12文字（約59ビット）。推測・総当たりできない長さ
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(require('crypto').randomBytes(12), b => ALPHABET[b % ALPHABET.length]).join('');
const code = (arg('code') || newCode()).toLowerCase();
if (!/^[a-z0-9]{8,20}$/.test(code)) { console.error('code は英小文字と数字 8〜20文字'); process.exit(1); }

const srcDir  = path.join(TPL, service);
const destDir = path.join(ROOT, service, code, year);
if (fs.existsSync(destDir)) { console.error('既に存在します: ' + path.relative(ROOT, destDir)); process.exit(1); }
fs.mkdirSync(destDir, { recursive: true });

// PROJECT_ID は「年度を含めない」。同じ案件の回答を年度をまたいで同じスプレッドシートに蓄積するため。
// 社名も含めない（config.js は公開される）。
const projectId = `${SERVICES[service].slug}_${code.toUpperCase()}`;
const KIND = SERVICES[service].kind;

// 共通エンジン（index.html / app.js）はテンプレからそのままコピー
fs.copyFileSync(path.join(srcDir, 'index.html'), path.join(destDir, 'index.html'));
fs.copyFileSync(path.join(srcDir, 'app.js'),     path.join(destDir, 'app.js'));

// config.js はテンプレを読み、PROJECT_ID / SURVEY_KIND / COMPANY を差し替え
// ※ 行頭アンカー(^\s*)付きで置換する（コメント内の同名文字列への誤マッチを防ぐ）
let cfg = fs.readFileSync(path.join(srcDir, 'config.js'), 'utf8');
cfg = cfg.replace(/^(\s*)PROJECT_ID:\s*"[^"]*"/m, `$1PROJECT_ID: "${projectId}"`);
if (/^\s*SURVEY_KIND:\s*"/m.test(cfg)) cfg = cfg.replace(/^(\s*)SURVEY_KIND:\s*"[^"]*"/m, `$1SURVEY_KIND: "${KIND}"`);
else cfg = cfg.replace(/^(\s*)(PROJECT_ID:\s*"[^"]*",)/m, `$1$2\n$1SURVEY_KIND: "${KIND}",`);
// COMPANY は空にする（公開される config.js に社名を書かない。会社名は回答者が画面で入力する）
cfg = cfg.replace(/^(\s*)COMPANY:\s*"[^"]*"/m, '$1COMPANY: ""');
fs.writeFileSync(path.join(destDir, 'config.js'), cfg);

// --with-candidate: 採用候補者モードのサブフォルダを生成（individual v2）
const withCandidate = process.argv.includes('--with-candidate');
if (withCandidate) {
  const candDir = path.join(destDir, 'candidate');
  fs.mkdirSync(candDir, { recursive: true });
  fs.copyFileSync(path.join(srcDir, 'index.html'), path.join(candDir, 'index.html'));
  fs.copyFileSync(path.join(srcDir, 'app.js'),     path.join(candDir, 'app.js'));
  let candCfg = fs.readFileSync(path.join(destDir, 'config.js'), 'utf8');
  candCfg = candCfg.replace(/^(\s*)PROJECT_ID:\s*"([^"]*)"/m, '$1PROJECT_ID: "$2_CAND"');
  if (/^\s*RESPONDENT_MODE:\s*"/m.test(candCfg)) candCfg = candCfg.replace(/^(\s*)RESPONDENT_MODE:\s*"[^"]*"/m, '$1RESPONDENT_MODE: "candidate"');
  else candCfg = candCfg.replace(/^(\s*)(SURVEY_KIND:\s*"[^"]*",)/m, '$1$2\n$1RESPONDENT_MODE: "candidate",');
  fs.writeFileSync(path.join(candDir, 'config.js'), candCfg);
  console.log('  候補者モード: ' + path.relative(ROOT, candDir).replace(/\\/g, '/') + '/（PROJECT_ID: ' + projectId + '_CAND）');
}

const url = `https://survey.ws-partners.com.sg/${service}/${code}/${year}/`;
console.log('✅ 生成しました');
console.log('  フォルダ   : ' + path.relative(ROOT, destDir).replace(/\\/g, '/') + '/');
console.log('  公開URL    : ' + url + (service === 'organization' ? '#k=<招待トークン>' : ''));
console.log('  PROJECT_ID : ' + projectId);
console.log('');
console.log('■ 次の1行を社内の対応表に控える（このリポジトリには書かない・コミットメッセージにも社名を書かない）');
console.log('  ' + [new Date().toISOString().slice(0, 10), companyName, service, code, year, projectId, url].join(' | '));
console.log('');
console.log('■ 受付側（GAS: WSP_Radar_Database）で行うこと');
console.log('  1. 記録先スプレッドシートを作り、1行目に見出しを入れる');
console.log('  2. PROJECTS に "' + projectId + '" を追加してデプロイ（既存デプロイの新バージョン）');
if (service === 'organization') console.log('  3. ISSUE_FOR を "' + projectId + '" にして issueToken を実行し、ログのトークンを URL の #k= に付けて案内する');
console.log('');
console.log('  → 公開     : git add -A && git commit -m "add ' + service + '/' + code + '/' + year + '" && git push');
