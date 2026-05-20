// src/commands/moderation/setmodlog.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database'); const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('setmodlog').setDescription('Set the mod-log channel')
    .addChannelOption(o => o.setName('channel').setDescription('Mod log channel').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['Administrator'])) return;
    const ch = interaction.options.getChannel('channel');
    db.update(interaction.guild.id, d => { d.settings.modLogChannel = ch.id; });
    return interaction.reply({ embeds: [embeds.success('Mod Log Set', `Mod logs → ${ch}`)] });
  },
};
