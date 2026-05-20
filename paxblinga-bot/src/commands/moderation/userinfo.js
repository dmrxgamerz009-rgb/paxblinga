// src/commands/moderation/userinfo.js
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database');
module.exports = {
  data: new SlashCommandBuilder().setName('userinfo').setDescription('Show info about a member')
    .addUserOption(o => o.setName('target').setDescription('Member (defaults to you)').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  async execute(interaction) {
    const target = interaction.options.getMember('target') ?? interaction.member;
    const user   = target.user;
    const data   = db.load(interaction.guild.id);
    const warns  = (data.warnings[user.id] ?? []).length;
    const gMember = data.members[user.id];
    const roles  = target.roles.cache.filter(r => r.id !== interaction.guild.id).sort((a,b) => b.position-a.position).map(r => r.toString()).join(', ') || 'None';
    const embed = new EmbedBuilder().setColor(0xF5C518)
      .setTitle(`👤 ${user.tag}`)
      .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: 'ID',             value: user.id,                                                          inline: true },
        { name: 'Account Created',value: `<t:${Math.floor(user.createdTimestamp/1000)}:R>`,               inline: true },
        { name: 'Joined Server',  value: `<t:${Math.floor(target.joinedTimestamp/1000)}:R>`,              inline: true },
        { name: 'Warnings',       value: `${warns}`,                                                       inline: true },
        { name: 'Muted',          value: target.isCommunicationDisabled() ? 'Yes' : 'No',                  inline: true },
        { name: 'Guild Rank',     value: gMember?.rank ?? 'Not a guild member',                            inline: true },
        { name: 'IGN',            value: gMember?.ign ?? 'Unknown',                                        inline: true },
        { name: 'Guild Points',   value: gMember ? `${gMember.points ?? 0}` : '—',                         inline: true },
        { name: `Roles (${target.roles.cache.size-1})`, value: roles.length > 1024 ? roles.slice(0,1020)+'...' : roles, inline: false },
      )
      .setFooter({ text: '⚔ Pax Blinga • ChillSMP' }).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};
