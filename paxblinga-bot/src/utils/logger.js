// src/utils/logger.js
const fs   = require('fs');
const path = require('path');

const LOG_DIR  = path.join(__dirname, '../../logs');
const LOG_FILE = path.join(LOG_DIR, 'bot.log');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const current = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

const C = { error:'\x1b[31m', warn:'\x1b[33m', info:'\x1b[36m', debug:'\x1b[90m', reset:'\x1b[0m' };

function log(level, ...args) {
  if (LEVELS[level] > current) return;
  const ts  = new Date().toISOString();
  const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
  const line = `[${ts}] [${level.toUpperCase()}] ${msg}`;
  console.log(`${C[level]}${line}${C.reset}`);
  fs.appendFileSync(LOG_FILE, line + '\n', 'utf8');
}

module.exports = {
  error: (...a) => log('error', ...a),
  warn:  (...a) => log('warn',  ...a),
  info:  (...a) => log('info',  ...a),
  debug: (...a) => log('debug', ...a),
};
