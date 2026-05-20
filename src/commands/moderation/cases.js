// src/commands/moderation/cases.js
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database'); const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
const EMOJIS = { Ban:'🔨', Unban:'🔓', Kick:'👢', Mute:'🔇', Unmute:'🔊', Warn:'⚠️' };
module.exports = {
  data: new SlashCommandBuilder().setName('cases').setDescription('Moderation case history for a user')
    .addUserOption(o => o.setName('target').setDescription('User to look up').setRequired(true))
    .addIntegerOption(o => o.setName('page').setDescription('Page').setMinValue(1).setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
    const target = interaction.options.getUser('target');
    const page   = (interaction.options.getInteger('page') ?? 1) - 1;
    const cases  = db.load(interaction.guild.id).cases.filter(c => c.targetId === target.id);
    if (!cases.length) return interaction.reply({ embeds: [embeds.info('No Cases', `No cases for **${target.tag}**.`)] });
    const PAGE = 10, total = Math.ceil(cases.length/PAGE);
    const slice = cases.slice(page*PAGE, (page+1)*PAGE);
    const embed = new EmbedBuilder().setColor(0x9b59b6).setTitle(`📋 Cases for ${target.tag}`)
      .setThumbnail(target.displayAvatarURL({ dynamic: true })).setDescription(`Total: **${cases.length}** case(s)`)
      .addFields(slice.map(c => ({ name: `${EMOJIS[c.action]??'📋'} Case #${c.case} — ${c.action}`, value: `**Reason:** ${c.reason}\n**By:** <@${c.modId}> | <t:${Math.floor(new Date(c.timestamp)/1000)}:R>`, inline: false })))
      .setFooter({ text: `Page ${page+1}/${total} • ⚔ Pax Blinga` }).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};
