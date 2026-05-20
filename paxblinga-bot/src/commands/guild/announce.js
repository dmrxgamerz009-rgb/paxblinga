// src/commands/guild/announce.js
// Guild announcements and Message of the Day management

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Guild announcements and MOTD')

    // ── post ──────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('post')
      .setDescription('Post an announcement to the announcement channel (Officers+)')
      .addStringOption(o => o.setName('title').setDescription('Announcement title').setRequired(true))
      .addStringOption(o => o.setName('content').setDescription('Full announcement text').setRequired(true))
      .addBooleanOption(o => o.setName('ping').setDescription('Ping @everyone? (default: false)').setRequired(false))
      .addBooleanOption(o => o.setName('pin').setDescription('Pin this announcement? (default: false)').setRequired(false)))

    // ── list ──────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('list')
      .setDescription('List recent guild announcements')
      .addIntegerOption(o => o.setName('count').setDescription('How many to show (max 10, default 5)').setMinValue(1).setMaxValue(10).setRequired(false)))

    // ── view ──────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('view')
      .setDescription('Read a specific announcement')
      .addStringOption(o => o.setName('id').setDescription('Announcement ID').setRequired(true)))

    // ── delete ────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('delete')
      .setDescription('Delete an announcement (Officers+)')
      .addStringOption(o => o.setName('id').setDescription('Announcement ID').setRequired(true)))

    // ── motd set ──────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('setmotd')
      .setDescription('Set the guild Message of the Day (Officers+)')
      .addStringOption(o => o.setName('message').setDescription('New MOTD text').setRequired(true)))

    // ── motd get ──────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('motd')
      .setDescription('View the current guild MOTD'))

    // ── set channels ──────────────────────────────────────────
    .addSubcommand(s => s
      .setName('setchannel')
      .setDescription('Set the announcement channel (Admin)')
      .addChannelOption(o => o.setName('channel').setDescription('Channel to post announcements in').setRequired(true))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── POST ───────────────────────────────────────────────────
    if (sub === 'post') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;

      const title   = interaction.options.getString('title');
      const content = interaction.options.getString('content');
      const ping    = interaction.options.getBoolean('ping')    ?? false;
      const pin     = interaction.options.getBoolean('pin')     ?? false;
      const id      = db.uid();

      const embed = new EmbedBuilder()
        .setColor(0xE8A020)
        .setTitle(`📣 ${title}`)
        .setDescription(content)
        .setAuthor({ name: `Pax Blinga Announcement  •  by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
        .addFields({ name: '🆔 Announcement ID', value: `\`${id}\``, inline: true })
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      const annChId = data.settings.announcementChannel;
      if (!annChId) {
        return interaction.reply({
          embeds: [embeds.error('No Channel Set', 'No announcement channel set. Use `/announce setchannel` first.')],
          ephemeral: true,
        });
      }

      const annCh = interaction.guild.channels.cache.get(annChId);
      if (!annCh) {
        return interaction.reply({ embeds: [embeds.error('Channel Not Found', 'The announcement channel no longer exists.')], ephemeral: true });
      }

      const msg = await annCh.send({ content: ping ? '@everyone' : null, embeds: [embed] });
      if (pin) await msg.pin().catch(() => {});

      // Persist
      db.update(interaction.guild.id, d => {
        d.announcements.push({ id, title, content, authorId: interaction.user.id, timestamp: new Date().toISOString(), pinned: pin });
      });

      return interaction.reply({ embeds: [embeds.success('Announcement Posted', `**${title}** posted in ${annCh}. ID: \`${id}\``)] });
    }

    // ── LIST ───────────────────────────────────────────────────
    if (sub === 'list') {
      const count = interaction.options.getInteger('count') ?? 5;
      const items = [...data.announcements].reverse().slice(0, count);

      if (!items.length) {
        return interaction.reply({ embeds: [embeds.info('No Announcements', 'No announcements have been posted yet.')] });
      }

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle('📣 Pax Blinga — Recent Announcements')
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      for (const a of items) {
        embed.addFields({
          name: `${a.pinned ? '📌 ' : ''}${a.title}  [\`${a.id}\`]`,
          value: `${a.content.slice(0, 100)}${a.content.length > 100 ? '…' : ''}\n<t:${Math.floor(new Date(a.timestamp) / 1000)}:R> by <@${a.authorId}>`,
          inline: false,
        });
      }

      return interaction.reply({ embeds: [embed] });
    }

    // ── VIEW ───────────────────────────────────────────────────
    if (sub === 'view') {
      const id = interaction.options.getString('id').toUpperCase();
      const a  = data.announcements.find(x => x.id === id);
      if (!a) return interaction.reply({ embeds: [embeds.error('Not Found', `No announcement with ID \`${id}\`.`)], ephemeral: true });

      const embed = new EmbedBuilder()
        .setColor(0xE8A020)
        .setTitle(`${a.pinned ? '📌 ' : '📣 '}${a.title}`)
        .setDescription(a.content)
        .addFields(
          { name: '🆔 ID',      value: `\`${a.id}\``,                                       inline: true },
          { name: '✍ Author',  value: `<@${a.authorId}>`,                                    inline: true },
          { name: '📅 Posted', value: `<t:${Math.floor(new Date(a.timestamp) / 1000)}:F>`,  inline: true },
        )
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── DELETE ─────────────────────────────────────────────────
    if (sub === 'delete') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const id = interaction.options.getString('id').toUpperCase();
      const a  = data.announcements.find(x => x.id === id);
      if (!a) return interaction.reply({ embeds: [embeds.error('Not Found', `No announcement with ID \`${id}\`.`)], ephemeral: true });
      db.update(interaction.guild.id, d => { d.announcements = d.announcements.filter(x => x.id !== id); });
      return interaction.reply({ embeds: [embeds.success('Deleted', `Announcement **${a.title}** (\`${id}\`) deleted.`)] });
    }

    // ── SET MOTD ───────────────────────────────────────────────
    if (sub === 'setmotd') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const message = interaction.options.getString('message');
      db.update(interaction.guild.id, d => { d.settings.motd = message; });

      const genChId = data.settings.generalChannel;
      if (genChId) {
        const ch = interaction.guild.channels.cache.get(genChId);
        if (ch) await ch.send({ embeds: [embeds.guild('📌 Message of the Day', message)] }).catch(() => {});
      }

      return interaction.reply({ embeds: [embeds.success('MOTD Updated', `New MOTD set:\n\n> ${message}`)] });
    }

    // ── VIEW MOTD ──────────────────────────────────────────────
    if (sub === 'motd') {
      const motd = data.settings.motd || 'No MOTD set yet. Officers can set one with `/announce setmotd`.';
      return interaction.reply({ embeds: [embeds.guild('📌 Message of the Day', motd)] });
    }

    // ── SET CHANNEL ────────────────────────────────────────────
    if (sub === 'setchannel') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;
      const ch = interaction.options.getChannel('channel');
      db.update(interaction.guild.id, d => { d.settings.announcementChannel = ch.id; });
      return interaction.reply({ embeds: [embeds.success('Channel Set', `Announcements will be posted in ${ch}.`)] });
    }
  },
};
