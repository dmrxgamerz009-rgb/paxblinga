// src/events/guildMemberAdd.js
// Greets new members and shows the MOTD in the general channel

const { Events, EmbedBuilder } = require('discord.js');
const db     = require('../utils/database');
const logger = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,
  once: false,

  async execute(member) {
    const data = db.load(member.guild.id);
    const chId = data.settings.generalChannel;
    if (!chId) return;

    const ch = member.guild.channels.cache.get(chId);
    if (!ch) return;

    const motd = data.settings.motd ?? 'Welcome to the server!';

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setTitle('⚔ Welcome to Pax Blinga!')
      .setDescription(`Hey ${member}! Welcome to the **Pax Blinga** Discord.\n\n📌 **MOTD:**\n${motd}`)
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setFooter({ text: '⚔ Pax Blinga  •  ChillSMP' })
      .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(e => logger.warn('Welcome msg failed:', e.message));
  },
};
