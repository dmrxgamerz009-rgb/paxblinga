// src/index.js
// ═══════════════════════════════════════════════════
//   Pax Blinga Bot  •  ChillSMP
//   Start:  npm start
//   Dev:    npm run dev
//   Deploy: npm run deploy
// ═══════════════════════════════════════════════════

require('dotenv').config();

const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const path   = require('path');
const fs     = require('fs');
const logger = require('./utils/logger');

// ── Validate env ─────────────────────────────────────────────
if (!process.env.BOT_TOKEN) { logger.error('BOT_TOKEN missing. Exiting.'); process.exit(1); }
if (!process.env.CLIENT_ID) { logger.error('CLIENT_ID missing. Exiting.'); process.exit(1); }

// ── Create client ─────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.GuildMember, Partials.User],
});

// ── Load commands ─────────────────────────────────────────────
client.commands = new Collection();
const cmdRoot   = path.join(__dirname, 'commands');

for (const dir of fs.readdirSync(cmdRoot)) {
  for (const file of fs.readdirSync(path.join(cmdRoot, dir)).filter(f => f.endsWith('.js'))) {
    const cmd = require(path.join(cmdRoot, dir, file));
    if ('data' in cmd && 'execute' in cmd) {
      client.commands.set(cmd.data.name, cmd);
      logger.debug(`Loaded command: /${cmd.data.name}`);
    }
  }
}
logger.info(`✔ ${client.commands.size} commands loaded`);

// ── Load events ───────────────────────────────────────────────
const evtRoot = path.join(__dirname, 'events');
for (const file of fs.readdirSync(evtRoot).filter(f => f.endsWith('.js'))) {
  const evt = require(path.join(evtRoot, file));
  evt.once
    ? client.once(evt.name, (...args) => evt.execute(...args))
    : client.on(evt.name, (...args) => evt.execute(...args));
  logger.debug(`Loaded event: ${evt.name}`);
}

// ── Global error safety ───────────────────────────────────────
process.on('unhandledRejection', err => logger.error('Unhandled rejection:', err));
process.on('uncaughtException',  err => logger.error('Uncaught exception:',  err));

// ── Login ─────────────────────────────────────────────────────
client.login(process.env.BOT_TOKEN).catch(err => {
  logger.error('Login failed:', err.message);
  process.exit(1);
});
