// Kiểm tra cấu trúc dự án. Chạy ở thư mục gốc: node scripts/check-structure.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();

const dirs = `
src/routes src/middleware src/engine src/providers src/voice src/rag src/business
src/database/repositories src/core src/schemas public/css public/js/voice/stt
public/js/voice/tts data/documents data/vector_store data/database logs scripts
tests/unit tests/api tests/voice docs/sample-data .github/workflows
`.trim().split(/\s+/);

// "thư mục:tên1,tên2" + đuôi chung
const group = (dir, names, ext = '.js') => names.split(',').map((n) => `${dir}/${n}${ext}`);

const files = [
  ...group('src', 'server,app'),
  ...group('src/routes', 'auth,chat,conversations,voice,rag,business,users,system'),
  ...group('src/middleware', 'auth,role,rateLimit,validate,error'),
  ...group('src/engine', 'chatbotEngine,prompts'),
  ...group('src/providers', 'geminiProvider'),
  ...group('src/voice', 'sttService,ttsService,textForSpeech'),
  ...group('src/rag', 'loader,chunker,indexer,retriever'),
  ...group('src/business', 'service,tools'),
  ...group('src/database', 'db,seed'),
  'src/database/schema.sql',
  ...group('src/core', 'config,security,logger'),
  ...group('public', 'index,login,admin', '.html'),
  ...group('public/js', 'api,chat,admin'),
  ...group('public/js/voice', 'voiceController'),
  ...group('public/js/voice/stt', 'browserStt,serverStt'),
  ...group('public/js/voice/tts', 'browserTts,serverTts'),
  ...group('scripts', 'start,stop,backup', '.ps1'),
  '.github/workflows/ci.yml', '.github/pull_request_template.md',
  '.env.example', '.gitignore', 'package.json', 'package-lock.json', 'README.md',
];

const envKeys = `GEMINI_API_KEY GEMINI_CHAT_MODEL GEMINI_EMBEDDING_MODEL
EMBEDDING_DIMENSIONS GEMINI_STT_MODEL GEMINI_TTS_MODEL STT_PROVIDER TTS_PROVIDER
MAX_AUDIO_SECONDS MAX_AUDIO_MB APP_SECRET_KEY DATABASE_PATH CHROMA_URL HOST PORT
MAX_UPLOAD_MB`.split(/\s+/);

const errors = [];
const isDir = (p) => existsSync(join(root, p)) && statSync(join(root, p)).isDirectory();
const isFile = (p) => existsSync(join(root, p)) && statSync(join(root, p)).isFile();
const read = (p) => readFileSync(join(root, p), 'utf8');

// data/ và logs/ không lên Git nên không bắt buộc khi chạy trên CI
const localOnly = (d) => d === 'logs' || d.startsWith('data/');
for (const d of dirs) {
  if (process.env.CI && localOnly(d)) continue;
  if (!isDir(d)) errors.push(`Thiếu thư mục: ${d}`);
}
for (const f of files) if (!isFile(f)) errors.push(`Thiếu file: ${f}`);

if (isFile('.gitignore')) {
  const lines = read('.gitignore').split(/\r?\n/).map((l) => l.trim());
  for (const e of ['.env', 'node_modules/', 'data/', 'logs/']) {
    if (!lines.includes(e)) errors.push(`.gitignore thiếu dòng: ${e}`);
  }
}

if (isFile('.env.example')) {
  const text = read('.env.example');
  for (const k of envKeys) {
    if (!new RegExp(`^${k}=`, 'm').test(text)) errors.push(`.env.example thiếu biến: ${k}`);
  }
  for (const k of ['GEMINI_API_KEY', 'APP_SECRET_KEY']) {
    if (new RegExp(`^${k}=[ \\t]*[^ \\t\\r\\n#]`, 'm').test(text)) {
      errors.push(`.env.example phải để trống ${k}`);
    }
  }
}

if (isFile('package.json')) {
  try {
    const pkg = JSON.parse(read('package.json'));
    if (pkg.type !== 'module') errors.push('package.json cần "type": "module"');
    for (const s of ['start', 'test', 'check']) {
      if (!pkg.scripts?.[s]) errors.push(`package.json thiếu script: ${s}`);
    }
  } catch {
    errors.push('package.json không phải JSON hợp lệ');
  }
}

const walk = (dir) => (isDir(dir)
  ? readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
  : []);

for (const f of [...walk('src'), ...walk('public'), ...walk('tests')]) {
  if (f.endsWith('.js')) {
    const r = spawnSync(process.execPath, ['--check', join(root, f)], { encoding: 'utf8' });
    if (r.status !== 0) errors.push(`Lỗi cú pháp: ${f}`);
  }
}

// Frontend không được chứa API key hay gọi thẳng Gemini
for (const f of walk('public')) {
  if (/AIza[0-9A-Za-z_-]{20,}|GEMINI_API_KEY|generativelanguage\.googleapis/.test(read(f))) {
    errors.push(`Frontend chứa key hoặc gọi thẳng Gemini: ${f}`);
  }
}

if (errors.length) {
  console.error(errors.map((e) => `✘ ${e}`).join('\n'));
  console.error(`\nKHÔNG ĐẠT: ${errors.length} lỗi`);
  process.exit(1);
}
console.log('✔ ĐẠT: cấu trúc dự án đúng');
