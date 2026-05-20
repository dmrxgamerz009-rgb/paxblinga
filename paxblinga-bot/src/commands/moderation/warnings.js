// src/commands/moderation/warnings.js
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database'); const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('warnings').setDescription('View warnings for a member')
    .addUserOption(o => o.setName('target').setDescription('Member to check').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
    const target = interaction.options.getUser('target');
    const warns  = (db.load(interaction.guild.id).warnings[target.id]) ?? [];
    if (!warns.length) return interaction.reply({ embeds: [embeds.info('No Warnings', `**${target.tag}** has no warnings.`)] });
    const embed = new EmbedBuilder().setColor(0xf39c12).setTitle(`⚠️ Warnings for ${target.tag}`)
      .setThumbnail(target.displayAvatarURL({ dynamic: true })).setDescription(`Total: **${warns.length}**`)
      .addFields(warns.slice(0,25).map((w,i) => ({ name: `#${i+1} — <t:${Math.floor(new Date(w.timestamp)/1000)}:d>`, value: `**Reason:** ${w.reason}\n**By:** <@${w.moderatorId}>`, inline: false })))
      .setFooter({ text: '⚔ Pax Blinga • ChillSMP' }).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};
