// src/commands/moderation/unban.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user by their ID')
    .addStringOption(o => o.setName('user_id').setDescription('User ID to unban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['BanMembers'])) return;
    const userId = interaction.options.getString('user_id');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    let bannedUser;
    try {
      const entry = await interaction.guild.bans.fetch(userId);
      bannedUser  = entry.user;
      await interaction.guild.bans.remove(userId, reason);
    } catch {
      return interaction.reply({ embeds: [embeds.error('Unban Failed', 'That user is not banned or the ID is invalid.')], ephemeral: true });
    }
    db.update(interaction.guild.id, d => { delete d.bans[userId]; });
    const n = await modlog.postModLog(interaction.guild, { action: 'Unban', emoji: '🔓', target: bannedUser, moderator: interaction.user, reason });
    return interaction.reply({ embeds: [embeds.success('User Unbanned', `**${bannedUser.tag}** was unbanned. Case \`#${n}\``)] });
  },
};
