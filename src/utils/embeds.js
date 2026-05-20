// src/utils/embeds.js
// ── Pax Blinga brand colours ──────────────────────────────────
//   Gold   #F5C518  — primary / guild
//   Amber  #E8A020  — accents
//   Black  #1A1A1A  — dark backgrounds (embed colour)
//   Green  #2ecc71  — success
//   Red    #e74c3c  — error
//   Orange #f39c12  — warn
//   Cyan   #3498db  — info
//   Purple #9b59b6  — moderation
// ─────────────────────────────────────────────────────────────

const { EmbedBuilder } = require('discord.js');

const COLORS = {
  guild:   0xF5C518,
  accent:  0xE8A020,
  success: 0x2ecc71,
  error:   0xe74c3c,
  warn:    0xf39c12,
  info:    0x3498db,
  mod:     0x9b59b6,
  event:   0xF5C518,
  announce:0xE8A020,
};

const FOOTER = { text: '⚔ Pax Blinga  •  ChillSMP' };

function base(color) {
  return new EmbedBuilder().setColor(color).setFooter(FOOTER).setTimestamp();
}

const guild    = (t, d) => base(COLORS.guild).setTitle(`🏰 ${t}`).setDescription(d);
const success  = (t, d) => base(COLORS.success).setTitle(`✅ ${t}`).setDescription(d);
const error    = (t, d) => base(COLORS.error).setTitle(`❌ ${t}`).setDescription(d);
const warn     = (t, d) => base(COLORS.warn).setTitle(`⚠️ ${t}`).setDescription(d);
const info     = (t, d) => base(COLORS.info).setTitle(`ℹ️ ${t}`).setDescription(d);
const announce = (t, d) => base(COLORS.announce).setTitle(`📣 ${t}`).setDescription(d);
const event    = (t, d) => base(COLORS.event).setTitle(`📅 ${t}`).setDescription(d);

function modLog({ action, emoji, target, moderator, reason, caseNumber, extra, extraLabel }) {
  const e = base(COLORS.mod)
    .setTitle(`${emoji} ${action}  |  Case #${caseNumber}`)
    .addFields(
      { name: 'Target',    value: `${target.tag} (${target.id})`,       inline: true },
      { name: 'Moderator', value: `${moderator.tag} (${moderator.id})`, inline: true },
      { name: 'Reason',    value: reason || 'No reason provided',        inline: false },
    )
    .setThumbnail(target.displayAvatarURL({ dynamic: true }));
  if (extra && extraLabel) e.addFields({ name: extraLabel, value: extra, inline: true });
  return e;
}

module.exports = { success, error, warn, info, guild, announce, event, modLog, COLORS, base };
