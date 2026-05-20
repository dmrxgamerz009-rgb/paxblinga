// src/commands/moderation/kick.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server')
    .addUserOption(o => o.setName('target').setDescription('Member to kick').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['KickMembers'])) return;
    if (!perms.botHasPermissions(interaction, ['KickMembers'])) return;
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    if (!target) return interaction.reply({ embeds: [embeds.error('Not Found', 'Member not in server.')], ephemeral: true });
    if (!perms.canModerate(interaction, target)) return;
    try { await target.kick(reason); }
    catch { return interaction.reply({ embeds: [embeds.error('Kick Failed', 'Could not kick that member.')], ephemeral: true }); }
    const n = await modlog.postModLog(interaction.guild, { action: 'Kick', emoji: '👢', target: target.user, moderator: interaction.user, reason });
    return interaction.reply({ embeds: [embeds.success('Member Kicked', `**${target.user.tag}** was kicked. Case \`#${n}\`\n**Reason:** ${reason}`)] });
  },
};
