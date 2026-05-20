// src/commands/moderation/slowmode.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('slowmode').setDescription('Set channel slowmode')
    .addIntegerOption(o => o.setName('seconds').setDescription('Seconds (0 = off, max 21600)').setMinValue(0).setMaxValue(21600).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ManageChannels'])) return;
    const s = interaction.options.getInteger('seconds');
    await interaction.channel.setRateLimitPerUser(s);
    return interaction.reply({ embeds: [embeds.success('Slowmode Updated', s === 0 ? 'Slowmode **disabled**.' : `Slowmode set to **${s}s**.`)] });
  },
};
