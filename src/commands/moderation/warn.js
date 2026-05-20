// src/commands/moderation/warn.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('warn').setDescription('Warn a member')
    .addUserOption(o => o.setName('target').setDescription('Member to warn').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason');
    if (!target) return interaction.reply({ embeds: [embeds.error('Not Found', 'Member not in server.')], ephemeral: true });
    if (target.user.bot) return interaction.reply({ embeds: [embeds.error('Invalid', 'Cannot warn a bot.')], ephemeral: true });
    if (!perms.canModerate(interaction, target)) return;
    let warnCount;
    db.update(interaction.guild.id, d => {
      if (!d.warnings[target.id]) d.warnings[target.id] = [];
      d.warnings[target.id].push({ reason, moderatorId: interaction.user.id, timestamp: new Date().toISOString() });
      warnCount = d.warnings[target.id].length;
    });
    try { await target.send({ embeds: [embeds.warn(`Warning in ${interaction.guild.name}`, `**Reason:** ${reason}\n**Total warnings:** ${warnCount}`)] }); } catch {}
    const n = await modlog.postModLog(interaction.guild, { action: 'Warn', emoji: '⚠️', target: target.user, moderator: interaction.user, reason, extra: `${warnCount}`, extraLabel: 'Total Warnings' });
    return interaction.reply({ embeds: [embeds.success('Member Warned', `**${target.user.tag}** warned. Case \`#${n}\` | Warnings: **${warnCount}**`)] });
  },
};
