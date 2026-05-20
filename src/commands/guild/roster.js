// src/commands/guild/roster.js
// View the full Pax Blinga member roster

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');

const RANK_ORDER = ['Owner', 'Officer', 'Member', 'Recruit'];
const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roster')
    .setDescription('View the Pax Blinga guild roster')
    .addStringOption(o =>
      o.setName('rank').setDescription('Filter by rank').setRequired(false)
        .addChoices(
          { name: 'Owner',   value: 'Owner'   },
          { name: 'Officer', value: 'Officer' },
          { name: 'Member',  value: 'Member'  },
          { name: 'Recruit', value: 'Recruit' },
        )),

  async execute(interaction) {
    const data     = db.load(interaction.guild.id);
    const filter   = interaction.options.getString('rank');
    const members  = Object.entries(data.members);

    if (!members.length) {
      return interaction.reply({ embeds: [embeds.info('Empty Roster', 'No members have been added yet. Use `/member add` to add someone.')] });
    }

    // Group by rank
    const grouped = {};
    for (const rank of RANK_ORDER) grouped[rank] = [];
    for (const [userId, m] of members) {
      if (!grouped[m.rank]) grouped[m.rank] = [];
      grouped[m.rank].push({ userId, ...m });
    }

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setTitle('🏰 Pax Blinga — Guild Roster')
      .setDescription(`**ChillSMP** | Total members: **${members.length}**`)
      .setFooter({ text: '⚔ Pax Blinga • ChillSMP' })
      .setTimestamp();

    for (const rank of RANK_ORDER) {
      if (filter && filter !== rank) continue;
      const list = grouped[rank];
      if (!list.length) continue;
      embed.addFields({
        name: `${RANK_EMOJI[rank]} ${rank} (${list.length})`,
        value: list.map(m => `<@${m.userId}> — \`${m.ign}\` ✦ ${m.points ?? 0} pts`).join('\n'),
        inline: false,
      });
    }

    return interaction.reply({ embeds: [embed] });
  },
};
