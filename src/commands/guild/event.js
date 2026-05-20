// src/commands/guild/event.js
// Schedule, manage and RSVP to guild events (raids, wars, meetings, etc.)

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const EVENT_TYPES  = ['Raid', 'War', 'Meeting', 'Training', 'Tournament', 'Other'];
const STATUS_EMOJI = { upcoming: '🟡', ongoing: '🟢', completed: '✅', cancelled: '🔴' };
const TYPE_EMOJI   = { Raid: '⚔️', War: '🏹', Meeting: '📋', Training: '🛡️', Tournament: '🏆', Other: '📌' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('Manage Pax Blinga guild events')

    // ── create ─────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('create')
      .setDescription('Schedule a new guild event (Officers+)')
      .addStringOption(o => o.setName('title').setDescription('Event title').setRequired(true))
      .addStringOption(o => o.setName('type').setDescription('Event type').setRequired(true)
        .addChoices(...EVENT_TYPES.map(t => ({ name: t, value: t }))))
      .addStringOption(o => o.setName('date').setDescription('Date & time, e.g. "2025-08-15 20:00 UTC"').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('Details / instructions').setRequired(false)))

    // ── list ───────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('list')
      .setDescription('List upcoming and ongoing events')
      .addStringOption(o => o.setName('status').setDescription('Filter by status').setRequired(false)
        .addChoices(
          { name: 'Upcoming',  value: 'upcoming'  },
          { name: 'Ongoing',   value: 'ongoing'   },
          { name: 'Completed', value: 'completed' },
          { name: 'Cancelled', value: 'cancelled' },
        )))

    // ── view ───────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('view')
      .setDescription('View full details of an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID (from /event list)').setRequired(true)))

    // ── join / leave ────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('join')
      .setDescription('RSVP to an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))

    .addSubcommand(s => s
      .setName('leave')
      .setDescription('Remove your RSVP from an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))

    // ── update ─────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('update')
      .setDescription('Update event status (Officers+)')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true))
      .addStringOption(o => o.setName('status').setDescription('New status').setRequired(true)
        .addChoices(
          { name: 'Ongoing',   value: 'ongoing'   },
          { name: 'Completed', value: 'completed' },
          { name: 'Cancelled', value: 'cancelled' },
          { name: 'Upcoming',  value: 'upcoming'  },
        )))

    // ── delete ─────────────────────────────────────────────────
    .addSubcommand(s => s
      .setName('delete')
      .setDescription('Delete an event (Officers+)')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── CREATE ─────────────────────────────────────────────────
    if (sub === 'create') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;

      const title       = interaction.options.getString('title');
      const type        = interaction.options.getString('type');
      const dateStr     = interaction.options.getString('date');
      const description = interaction.options.getString('description') ?? 'No additional details.';

      // Parse date
      const dateObj = new Date(dateStr);
      if (isNaN(dateObj.getTime())) {
        return interaction.reply({
          embeds: [embeds.error('Invalid Date', 'Could not parse that date. Try: `2025-08-15 20:00 UTC`')],
          ephemeral: true,
        });
      }

      const id = db.uid();
      db.update(interaction.guild.id, d => {
        d.guildEvents.push({
          id, title, type, description,
          date:      dateObj.toISOString(),
          createdBy: interaction.user.id,
          attendees: [],
          status:    'upcoming',
        });
      });

      const embed = embeds.event(`${TYPE_EMOJI[type]} ${title}`, description)
        .addFields(
          { name: '📌 Type',       value: type,                                              inline: true },
          { name: '🆔 Event ID',   value: `\`${id}\``,                                       inline: true },
          { name: '📅 Date',       value: `<t:${Math.floor(dateObj / 1000)}:F> (<t:${Math.floor(dateObj / 1000)}:R>)`, inline: false },
          { name: '👥 Attendees',  value: '0 (use `/event join ' + id + '` to RSVP)',        inline: false },
        )
        .setAuthor({ name: `Created by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() });

      // Post to announcement channel if set
      const annCh = data.settings.announcementChannel
        ? interaction.guild.channels.cache.get(data.settings.announcementChannel)
        : null;
      if (annCh) await annCh.send({ content: '@everyone 📅 **New Guild Event!**', embeds: [embed] }).catch(() => {});

      return interaction.reply({ embeds: [embeds.success('Event Created', `**${title}** scheduled! ID: \`${id}\``)] });
    }

    // ── LIST ───────────────────────────────────────────────────
    if (sub === 'list') {
      const filter = interaction.options.getString('status');
      let events   = data.guildEvents;
      if (filter) events = events.filter(e => e.status === filter);
      else        events = events.filter(e => ['upcoming', 'ongoing'].includes(e.status));

      if (!events.length) {
        return interaction.reply({ embeds: [embeds.info('No Events', filter ? `No **${filter}** events found.` : 'No upcoming or ongoing events. Use `/event create` to schedule one.')] });
      }

      // Sort by date ascending
      events = [...events].sort((a, b) => new Date(a.date) - new Date(b.date));

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle('📅 Pax Blinga — Guild Events')
        .setDescription(filter ? `Showing: **${filter}**` : 'Showing upcoming & ongoing events')
        .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
        .setTimestamp();

      for (const ev of events.slice(0, 10)) {
        embed.addFields({
          name: `${STATUS_EMOJI[ev.status]} ${TYPE_EMOJI[ev.type] ?? '📌'} ${ev.title}  [\`${ev.id}\`]`,
          value: `📅 <t:${Math.floor(new Date(ev.date) / 1000)}:F>\n👥 ${ev.attendees.length} attending`,
          inline: false,
        });
      }

      return interaction.reply({ embeds: [embed] });
    }

    // ── VIEW ───────────────────────────────────────────────────
    if (sub === 'view') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });

      const attendeeList = ev.attendees.length
        ? ev.attendees.map(uid => `<@${uid}>`).join(', ')
        : 'No attendees yet';

      const embed = embeds.event(`${TYPE_EMOJI[ev.type] ?? '📌'} ${ev.title}`, ev.description)
        .addFields(
          { name: '📌 Type',      value: ev.type,                                                       inline: true },
          { name: '🆔 ID',        value: `\`${ev.id}\``,                                                inline: true },
          { name: '📊 Status',    value: `${STATUS_EMOJI[ev.status]} ${ev.status}`,                     inline: true },
          { name: '📅 Date',      value: `<t:${Math.floor(new Date(ev.date) / 1000)}:F> (<t:${Math.floor(new Date(ev.date) / 1000)}:R>)`, inline: false },
          { name: `👥 Attendees (${ev.attendees.length})`, value: attendeeList.length > 1024 ? attendeeList.slice(0, 1020) + '...' : attendeeList, inline: false },
        )
        .setAuthor({ name: `Created by`, iconURL: interaction.guild.members.cache.get(ev.createdBy)?.user.displayAvatarURL() ?? undefined });

      return interaction.reply({ embeds: [embed] });
    }

    // ── JOIN ───────────────────────────────────────────────────
    if (sub === 'join') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      if (ev.status === 'completed' || ev.status === 'cancelled') {
        return interaction.reply({ embeds: [embeds.warn('Event Closed', 'You cannot RSVP to a completed or cancelled event.')], ephemeral: true });
      }
      if (ev.attendees.includes(interaction.user.id)) {
        return interaction.reply({ embeds: [embeds.warn('Already RSVPed', `You are already attending **${ev.title}**.`)], ephemeral: true });
      }
      db.update(interaction.guild.id, d => {
        d.guildEvents.find(e => e.id === id).attendees.push(interaction.user.id);
      });
      return interaction.reply({
        embeds: [embeds.success('RSVP Confirmed', `You are now attending **${ev.title}**!\n📅 <t:${Math.floor(new Date(ev.date) / 1000)}:F>`)],
      });
    }

    // ── LEAVE ──────────────────────────────────────────────────
    if (sub === 'leave') {
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      if (!ev.attendees.includes(interaction.user.id)) {
        return interaction.reply({ embeds: [embeds.warn('Not RSVPed', `You are not attending **${ev.title}**.`)], ephemeral: true });
      }
      db.update(interaction.guild.id, d => {
        const e = d.guildEvents.find(e => e.id === id);
        e.attendees = e.attendees.filter(uid => uid !== interaction.user.id);
      });
      return interaction.reply({ embeds: [embeds.success('RSVP Removed', `You have left **${ev.title}**.`)] });
    }

    // ── UPDATE ─────────────────────────────────────────────────
    if (sub === 'update') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const id     = interaction.options.getString('id').toUpperCase();
      const status = interaction.options.getString('status');
      const ev     = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      db.update(interaction.guild.id, d => { d.guildEvents.find(e => e.id === id).status = status; });
      return interaction.reply({ embeds: [embeds.success('Event Updated', `**${ev.title}** is now **${status}**. ${STATUS_EMOJI[status]}`)] });
    }

    // ── DELETE ─────────────────────────────────────────────────
    if (sub === 'delete') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const id = interaction.options.getString('id').toUpperCase();
      const ev = data.guildEvents.find(e => e.id === id);
      if (!ev) return interaction.reply({ embeds: [embeds.error('Not Found', `No event with ID \`${id}\`.`)], ephemeral: true });
      db.update(interaction.guild.id, d => { d.guildEvents = d.guildEvents.filter(e => e.id !== id); });
      return interaction.reply({ embeds: [embeds.success('Event Deleted', `**${ev.title}** (\`${id}\`) has been deleted.`)] });
    }
  },
};
