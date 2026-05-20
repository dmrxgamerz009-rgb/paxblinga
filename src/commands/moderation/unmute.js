// src/commands/moderation/unmute.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('unmute').setDescription('Remove a timeout from a member')
    .addUserOption(o => o.setName('target').setDescription('Member to unmute').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    if (!target) return interaction.reply({ embeds: [embeds.error('Not Found', 'Member not in server.')], ephemeral: true });
    if (!target.isCommunicationDisabled()) return interaction.reply({ embeds: [embeds.warn('Not Muted', 'That member is not timed out.')], ephemeral: true });
    try { await target.timeout(null, reason); } catch { return interaction.reply({ embeds: [embeds.error('Unmute Failed', 'Could not remove timeout.')], ephemeral: true }); }
    db.update(interaction.guild.id, d => { delete d.mutes[target.id]; });
    const n = await modlog.postModLog(interaction.guild, { action: 'Unmute', emoji: '🔊', target: target.user, moderator: interaction.user, reason });
    return interaction.reply({ embeds: [embeds.success('Member Unmuted', `**${target.user.tag}** was unmuted. Case \`#${n}\``)] });
  },
};
