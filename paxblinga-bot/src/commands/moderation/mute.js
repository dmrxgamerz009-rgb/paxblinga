// src/commands/moderation/mute.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const ms     = require('ms');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const modlog = require('../../utils/modlog');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Timeout (mute) a member')
    .addUserOption(o => o.setName('target').setDescription('Member to mute').setRequired(true))
    .addStringOption(o => o.setName('duration').setDescription('Duration e.g. 10m, 1h, 7d').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
    if (!perms.botHasPermissions(interaction, ['ModerateMembers'])) return;
    const target  = interaction.options.getMember('target');
    const durStr  = interaction.options.getString('duration');
    const reason  = interaction.options.getString('reason') ?? 'No reason provided';
    if (!target) return interaction.reply({ embeds: [embeds.error('Not Found', 'Member not in server.')], ephemeral: true });
    if (!perms.canModerate(interaction, target)) return;
    const durMs = ms(durStr);
    if (!durMs || durMs <= 0 || durMs > 28 * 24 * 60 * 60 * 1000)
      return interaction.reply({ embeds: [embeds.error('Invalid Duration', 'Use a valid duration like `10m`, `2h`, `7d`. Max 28d.')], ephemeral: true });
    const until = new Date(Date.now() + durMs);
    try { await target.timeout(durMs, reason); }
    catch { return interaction.reply({ embeds: [embeds.error('Mute Failed', 'Could not timeout that member.')], ephemeral: true }); }
    db.update(interaction.guild.id, d => {
      d.mutes[target.id] = { reason, moderatorId: interaction.user.id, until: until.toISOString(), timestamp: new Date().toISOString() };
    });
    const n = await modlog.postModLog(interaction.guild, {
      action: 'Mute', emoji: '🔇', target: target.user, moderator: interaction.user, reason,
      extra: `<t:${Math.floor(until / 1000)}:R>`, extraLabel: 'Expires',
    });
    return interaction.reply({ embeds: [embeds.success('Member Muted', `**${target.user.tag}** muted for **${durStr}**. Case \`#${n}\``)] });
  },
};
