// src/commands/moderation/ban.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .addUserOption(o => o.setName('target').setDescription('Member to ban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .addIntegerOption(o => o.setName('delete_days').setDescription('Days of messages to delete (0-7)').setMinValue(0).setMaxValue(7).setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['BanMembers'])) return;
    if (!perms.botHasPermissions(interaction, ['BanMembers'])) return;
    const target     = interaction.options.getMember('target');
    const targetUser = interaction.options.getUser('target');
    const reason     = interaction.options.getString('reason') ?? 'No reason provided';
    const delDays    = interaction.options.getInteger('delete_days') ?? 0;
    if (target && !perms.canModerate(interaction, target)) return;
    try {
      await interaction.guild.bans.create(targetUser.id, { reason, deleteMessageDays: delDays });
    } catch {
      return interaction.reply({ embeds: [embeds.error('Ban Failed', 'Could not ban that user.')], ephemeral: true });
    }
    db.update(interaction.guild.id, d => {
      d.bans[targetUser.id] = { reason, moderatorId: interaction.user.id, timestamp: new Date().toISOString() };
    });
    const n = await modlog.postModLog(interaction.guild, { action: 'Ban', emoji: '🔨', target: targetUser, moderator: interaction.user, reason });
    return interaction.reply({ embeds: [embeds.success('Member Banned', `**${targetUser.tag}** was banned. Case \`#${n}\`\n**Reason:** ${reason}`)] });
  },
};
