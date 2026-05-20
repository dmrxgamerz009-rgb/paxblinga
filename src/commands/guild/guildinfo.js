// src/commands/guild/guildinfo.js
// Guild overview, stats, and server configuration

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('guild')
    .setDescription('Pax Blinga guild information and setup')

    .addSubcommand(s => s
      .setName('info')
      .setDescription('View guild overview and stats'))

    .addSubcommand(s => s
      .setName('setup')
      .setDescription('Configure guild channels (Admin)')
      .addChannelOption(o => o.setName('announcements').setDescription('Announcements channel').setRequired(false))
      .addChannelOption(o => o.setName('general').setDescription('General / MOTD channel').setRequired(false))
      .addChannelOption(o => o.setName('modlog').setDescription('Mod-log channel').setRequired(false)))

    .addSubcommand(s => s
      .setName('config')
      .setDescription('View current bot configuration')),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── INFO ───────────────────────────────────────────────────
    if (sub === 'info') {
      const members   = Object.values(data.members);
      const byRank    = { Owner: 0, Officer: 0, Member: 0, Recruit: 0 };
      for (const m of members) byRank[m.rank] = (byRank[m.rank] ?? 0) + 1;

      const upcoming  = data.guildEvents.filter(e => e.status === 'upcoming').length;
      const ongoing   = data.guildEvents.filter(e => e.status === 'ongoing').length;
      const totalAnn  = data.announcements.length;

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle('🏰 Pax Blinga')
        .setDescription('*A proud guild on **ChillSMP***\n\n' + (data.settings.motd ?? ''))
        .setThumbnail(interaction.guild.iconURL({ dynamic: true }) ?? null)
        .addFields(
          {
            name: '👥 Roster',
            value: Object.entries(byRank)
              .filter(([, v]) => v > 0)
              .map(([rank, count]) => `${RANK_EMOJI[rank]} ${rank}: **${count}**`)
              .join('\n') || 'No members yet',
            inline: true,
          },
          {
            name: '📅 Events',
            value: [
              `🟡 Upcoming: **${upcoming}**`,
              `🟢 Ongoing: **${ongoing}**`,
            ].join('\n'),
            inline: true,
          },
          {
            name: '📣 Announcements',
            value: `Total posted: **${totalAnn}**`,
            inline: true,
          },
          {
            name: '🏆 Total Members',
            value: `**${members.length}** in the guild`,
            inline: true,
          },
          {
            name: '📋 Mod Cases',
            value: `**${data.cases.length}** recorded`,
            inline: true,
          },
        )
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── SETUP ──────────────────────────────────────────────────
    if (sub === 'setup') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;

      const announcements = interaction.options.getChannel('announcements');
      const general       = interaction.options.getChannel('general');
      const modlog        = interaction.options.getChannel('modlog');

      if (!announcements && !general && !modlog) {
        return interaction.reply({
          embeds: [embeds.warn('Nothing Changed', 'Provide at least one channel option to configure.')],
          ephemeral: true,
        });
      }

      db.update(interaction.guild.id, d => {
        if (announcements) d.settings.announcementChannel = announcements.id;
        if (general)       d.settings.generalChannel      = general.id;
        if (modlog)        d.settings.modLogChannel        = modlog.id;
      });

      const lines = [];
      if (announcements) lines.push(`📣 Announcements → ${announcements}`);
      if (general)       lines.push(`💬 General / MOTD → ${general}`);
      if (modlog)        lines.push(`🔨 Mod Log → ${modlog}`);

      return interaction.reply({ embeds: [embeds.success('Setup Complete', lines.join('\n'))] });
    }

    // ── CONFIG ─────────────────────────────────────────────────
    if (sub === 'config') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;

      const s   = data.settings;
      const fmt = (id) => id ? `<#${id}>` : '`not set`';

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle('⚙️ Pax Blinga Bot — Configuration')
        .addFields(
          { name: '📣 Announcement Channel', value: fmt(s.announcementChannel), inline: true },
          { name: '💬 General Channel',      value: fmt(s.generalChannel),      inline: true },
          { name: '🔨 Mod Log Channel',      value: fmt(s.modLogChannel),        inline: true },
          { name: '📌 MOTD',                 value: s.motd?.slice(0, 200) ?? 'Not set', inline: false },
        )
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
