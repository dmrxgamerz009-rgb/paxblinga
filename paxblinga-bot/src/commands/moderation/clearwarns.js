// src/commands/moderation/clearwarns.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database'); const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('clearwarns').setDescription('Clear all warnings for a member')
    .addUserOption(o => o.setName('target').setDescription('Member').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['Administrator'])) return;
    const target = interaction.options.getUser('target');
    db.update(interaction.guild.id, d => { d.warnings[target.id] = []; });
    return interaction.reply({ embeds: [embeds.success('Warnings Cleared', `All warnings for **${target.tag}** removed.`)] });
  },
};
