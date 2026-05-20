// src/utils/modlog.js
const db     = require('./database');
const embeds = require('./embeds');
const logger = require('./logger');

async function postModLog(guild, opts) {
  const data       = db.load(guild.id);
  const caseNumber = data.cases.length + 1;
  data.cases.push({
    case: caseNumber, action: opts.action,
    targetId: opts.target.id, modId: opts.moderator.id,
    reason: opts.reason || 'No reason provided',
    timestamp: new Date().toISOString(), extra: opts.extra ?? null,
  });
  db.save(guild.id, data);

  const channelId = data.settings.modLogChannel;
  if (channelId) {
    const ch = guild.channels.cache.get(channelId);
    if (ch) {
      try { await ch.send({ embeds: [embeds.modLog({ ...opts, caseNumber })] }); }
      catch (e) { logger.warn(`Mod log send failed: ${e.message}`); }
    }
  }
  return caseNumber;
}

module.exports = { postModLog };
