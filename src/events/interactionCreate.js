// src/events/interactionCreate.js
const { Events } = require('discord.js');
const embeds = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.guild) {
      return interaction.reply({
        embeds: [embeds.error('Guild Only', 'Commands can only be used inside a server.')],
        ephemeral: true,
      });
    }

    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) {
      logger.warn(`Unknown command: /${interaction.commandName}`);
      return interaction.reply({
        embeds: [embeds.error('Unknown Command', `No command \`/${interaction.commandName}\` found.`)],
        ephemeral: true,
      });
    }

    try {
      logger.debug(`/${interaction.commandName} by ${interaction.user.tag} in ${interaction.guild.name}`);
      await command.execute(interaction);
    } catch (err) {
      logger.error(`Error in /${interaction.commandName}:`, err);
      const reply = {
        embeds: [embeds.error('Unexpected Error', 'Something went wrong. Please try again.')],
        ephemeral: true,
      };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
  },
};
