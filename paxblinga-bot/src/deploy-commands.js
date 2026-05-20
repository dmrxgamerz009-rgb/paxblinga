// src/deploy-commands.js
// Run once to register all slash commands with Discord:
//   node src/deploy-commands.js

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const path   = require('path');
const fs     = require('fs');
const logger = require('./utils/logger');

const commands = [];
const cmdRoot  = path.join(__dirname, 'commands');

for (const dir of fs.readdirSync(cmdRoot)) {
  const files = fs.readdirSync(path.join(cmdRoot, dir)).filter(f => f.endsWith('.js'));
  for (const file of files) {
    const cmd = require(path.join(cmdRoot, dir, file));
    if ('data' in cmd && 'execute' in cmd) {
      commands.push(cmd.data.toJSON());
      logger.info(`Queued: /${cmd.data.name}`);
    }
  }
}

const rest = new REST().setToken(process.env.BOT_TOKEN);

(async () => {
  try {
    logger.info(`Registering ${commands.length} command(s)…`);

    let data;
    if (process.env.GUILD_ID) {
      data = await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands },
      );
      logger.info(`✅ Registered ${data.length} guild command(s) — instant propagation`);
    } else {
      data = await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands },
      );
      logger.info(`✅ Registered ${data.length} global command(s) — ~1 hour to propagate`);
    }
  } catch (err) {
    logger.error('Registration failed:', err);
    process.exit(1);
  }
})();
