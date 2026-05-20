// src/commands/guild/member.js
// Manage guild members: add, remove, promote, demote, set-ign, note

const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const RANKS      = ['Recruit', 'Member', 'Officer', 'Owner'];
const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('member')
    .setDescription('Manage Pax Blinga guild members')

    .addSubcommand(s => s.setName('add').setDescription('Add a member to the guild roster')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('ign').setDescription('Minecraft username').setRequired(true))
      .addStringOption(o => o.setName('rank').setDescription('Starting rank').setRequired(false)
        .addChoices({ name:'Recruit', value:'Recruit' }, { name:'Member', value:'Member' }, { name:'Officer', value:'Officer' })))

    .addSubcommand(s => s.setName('remove').setDescription('Remove a member from the roster')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason for removal').setRequired(false)))

    .addSubcommand(s => s.setName('promote').setDescription('Promote a member one rank up')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true)))

    .addSubcommand(s => s.setName('demote').setDescription('Demote a member one rank down')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true)))

    .addSubcommand(s => s.setName('setign').setDescription('Update a member\'s Minecraft username')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('ign').setDescription('New IGN').setRequired(true)))

    .addSubcommand(s => s.setName('note').setDescription('Add a note to a member\'s profile')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('text').setDescription('Note text').setRequired(true)))

    .addSubcommand(s => s.setName('profile').setDescription('View a guild member\'s profile')
      .addUserOption(o => o.setName('user').setDescription('Discord user (defaults to you)').setRequired(false)))

    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const sub    = interaction.options.getSubcommand();
    const data   = db.load(interaction.guild.id);

    // ── ADD ────────────────────────────────────────────────────────
    if (sub === 'add') {
      if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
      const user = interaction.options.getUser('user');
      const ign  = interaction.options.getString('ign');
      const rank = interaction.options.getString('rank') ?? 'Recruit';

      if (data.members[user.id]) {
        return interaction.reply({ embeds: [embeds.warn('Already a Member', `**${user.tag}** is already on the roster.`)], ephemeral: true });
      }

      db.update(interaction.guild.id, d => {
        d.members[user.id] = {
          ign, rank, joinedAt: new Date().toISOString(),
          notes: [], kills: 0, deaths: 0, points: 0,
          addedBy: interaction.user.id,
        };
      });

      try { await user.send({ embeds: [embeds.guild('Welcome to Pax Blinga! 🏰', `You have been added to the guild roster as **${rank}**.\n\n*See you on ChillSMP!*`)] }); } catch {}

      return interaction.reply({
        embeds: [embeds.success('Member Added', `${RANK_EMOJI[rank]} **${user.tag}** (\`${ign}\`) added as **${rank}**.`)],
      });
    }

    // ── REMOVE ─────────────────────────────────────────────────────
    if (sub === 'remove') {
      if (!perms.requirePermissions(interaction, ['ModerateMembers'])) return;
      const user   = interaction.options.getUser('user');
      const reason = interaction.options.getString('reason') ?? 'No reason provided';

      if (!data.members[user.id]) {
        return interaction.reply({ embeds: [embeds.error('Not Found', `**${user.tag}** is not on the roster.`)], ephemeral: true });
      }

      const ign = data.members[user.id].ign;
      db.update(interaction.guild.id, d => { delete d.members[user.id]; });

      return interaction.reply({
        embeds: [embeds.success('Member Removed', `**${user.tag}** (\`${ign}\`) has been removed from the roster.\n**Reason:** ${reason}`)],
      });
    }

    // ── PROMOTE ────────────────────────────────────────────────────
    if (sub === 'promote') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      if (!data.members[user.id]) return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });

      const current = data.members[user.id].rank;
      const idx     = RANKS.indexOf(current);
      if (idx >= RANKS.length - 1) return interaction.reply({ embeds: [embeds.warn('Max Rank', 'That member is already at the highest rank.')], ephemeral: true });

      const newRank = RANKS[idx + 1];
      db.update(interaction.guild.id, d => { d.members[user.id].rank = newRank; });

      return interaction.reply({
        embeds: [embeds.success('Member Promoted', `${RANK_EMOJI[newRank]} **${user.tag}** promoted: **${current}** → **${newRank}**`)],
      });
    }

    // ── DEMOTE ─────────────────────────────────────────────────────
    if (sub === 'demote') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      if (!data.members[user.id]) return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });

      const current = data.members[user.id].rank;
      const idx     = RANKS.indexOf(current);
      if (idx <= 0) return interaction.reply({ embeds: [embeds.warn('Min Rank', 'That member is already at the lowest rank (Recruit).')], ephemeral: true });

      const newRank = RANKS[idx - 1];
      db.update(interaction.guild.id, d => { d.members[user.id].rank = newRank; });

      return interaction.reply({
        embeds: [embeds.success('Member Demoted', `${RANK_EMOJI[newRank]} **${user.tag}** demoted: **${current}** → **${newRank}**`)],
      });
    }

    // ── SET IGN ────────────────────────────────────────────────────
    if (sub === 'setign') {
      const user = interaction.options.getUser('user');
      const ign  = interaction.options.getString('ign');
      // Members can update their own IGN; Officers+ can update anyone
      const isSelf = user.id === interaction.user.id;
      if (!isSelf && !perms.requireGuildRank(interaction, 'Officer')) return;
      if (!data.members[user.id]) return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });

      const old = data.members[user.id].ign;
      db.update(interaction.guild.id, d => { d.members[user.id].ign = ign; });
      return interaction.reply({ embeds: [embeds.success('IGN Updated', `**${user.tag}**: \`${old}\` → \`${ign}\``)] });
    }

    // ── NOTE ───────────────────────────────────────────────────────
    if (sub === 'note') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      const text = interaction.options.getString('text');
      if (!data.members[user.id]) return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });

      db.update(interaction.guild.id, d => {
        d.members[user.id].notes.push({ text, by: interaction.user.id, at: new Date().toISOString() });
      });
      return interaction.reply({ embeds: [embeds.success('Note Added', `Note added to **${user.tag}**'s profile.`)], ephemeral: true });
    }

    // ── PROFILE ────────────────────────────────────────────────────
    if (sub === 'profile') {
      const user  = interaction.options.getUser('user') ?? interaction.user;
      const m     = data.members[user.id];
      if (!m) return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the guild roster.')], ephemeral: true });

      const kd = m.deaths > 0 ? (m.kills / m.deaths).toFixed(2) : m.kills.toFixed(2);
      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle(`${RANK_EMOJI[m.rank]} ${user.tag}`)
        .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
        .setDescription(`**IGN:** \`${m.ign}\` | **Rank:** ${m.rank}`)
        .addFields(
          { name: '🗓 Joined Guild', value: `<t:${Math.floor(new Date(m.joinedAt)/1000)}:D>`, inline: true },
          { name: '⭐ Points',       value: `${m.points ?? 0}`,                                inline: true },
          { name: '⚔ Kills',         value: `${m.kills ?? 0}`,                                 inline: true },
          { name: '💀 Deaths',       value: `${m.deaths ?? 0}`,                                 inline: true },
          { name: '📊 K/D Ratio',    value: kd,                                                  inline: true },
          { name: '📝 Notes',        value: m.notes.length ? m.notes.map(n=>`• ${n.text}`).join('\n').slice(0,512) : 'None', inline: false },
        )
        .setFooter({ text: '⚔ Pax Blinga • ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  },
};
