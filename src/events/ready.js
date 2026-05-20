// src/events/ready.js
const { Events, ActivityType } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,

  execute(client) {
    logger.info(`✅ Logged in as ${client.user.tag}`);
    logger.info(`   Serving ${client.guilds.cache.size} guild(s)`);

    client.user.setPresence({
      activities: [{
        name: 'Pax Blinga | ChillSMP ⚔',
        type: ActivityType.Custom,
      }],
      status: 'online',
    });
  },
};
