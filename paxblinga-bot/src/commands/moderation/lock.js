// src/commands/moderation/lock.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('lock').setDescription('Lock a channel')
    .addChannelOption(o => o.setName('channel').setDescription('Channel (defaults to current)').setRequired(false))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ManageChannels'])) return;
    const ch = interaction.options.getChannel('channel') ?? interaction.channel;
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    await ch.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }, { reason });
    return interaction.reply({ embeds: [embeds.warn('Channel Locked', `🔒 ${ch} is now locked.\n**Reason:** ${reason}`)] });
  },
};
