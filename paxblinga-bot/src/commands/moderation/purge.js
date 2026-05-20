// src/commands/moderation/purge.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds'); const perms = require('../../utils/permissions');
module.exports = {
  data: new SlashCommandBuilder().setName('purge').setDescription('Bulk-delete messages (1–100)')
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption(o => o.setName('target').setDescription('Only from this user').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['ManageMessages'])) return;
    if (!perms.botHasPermissions(interaction, ['ManageMessages'])) return;
    const amount = interaction.options.getInteger('amount');
    const target = interaction.options.getUser('target');
    await interaction.deferReply({ ephemeral: true });
    const cutoff = Date.now() - 14*24*60*60*1000;
    let msgs = await interaction.channel.messages.fetch({ limit: 100 });
    if (target) msgs = msgs.filter(m => m.author.id === target.id);
    msgs = msgs.filter(m => m.createdTimestamp > cutoff).first(amount);
    if (!msgs.length) return interaction.editReply({ embeds: [embeds.warn('Nothing to Delete', 'No eligible messages found.')] });
    const deleted = await interaction.channel.bulkDelete(msgs, true);
    return interaction.editReply({ embeds: [embeds.success('Messages Purged', `Deleted **${deleted.size}** message(s)${target?` from **${target.tag}**`:''}.`)] });
  },
};
