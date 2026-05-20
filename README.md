# ⚔ Pax Blinga Bot — ChillSMP

A fully modular Discord bot built for the **Pax Blinga** guild on **ChillSMP**.  
Gold & black theme throughout. JSON storage, no database required.

---

## 📁 Project Structure

```
paxblinga-bot/
├── src/
│   ├── index.js                        ← Entry point
│   ├── deploy-commands.js              ← Slash command registration
│   │
│   ├── commands/
│   │   ├── moderation/
│   │   │   ├── ban.js                  /ban
│   │   │   ├── unban.js                /unban
│   │   │   ├── kick.js                 /kick
│   │   │   ├── mute.js                 /mute  (Discord Timeout API)
│   │   │   ├── unmute.js               /unmute
│   │   │   ├── warn.js                 /warn
│   │   │   ├── warnings.js             /warnings
│   │   │   ├── clearwarns.js           /clearwarns
│   │   │   ├── purge.js                /purge
│   │   │   ├── slowmode.js             /slowmode
│   │   │   ├── lock.js                 /lock
│   │   │   ├── unlock.js               /unlock
│   │   │   ├── setmodlog.js            /setmodlog
│   │   │   ├── userinfo.js             /userinfo
│   │   │   └── cases.js                /cases
│   │   │
│   │   └── guild/
│   │       ├── guildinfo.js            /guild info | setup | config
│   │       ├── member.js               /member add|remove|promote|demote|setign|note|profile
│   │       ├── roster.js               /roster
│   │       ├── event.js                /event create|list|view|join|leave|update|delete
│   │       └── announce.js             /announce post|list|view|delete|setmotd|motd|setchannel
│   │
│   ├── events/
│   │   ├── ready.js
│   │   ├── interactionCreate.js
│   │   └── guildMemberAdd.js           ← Auto-welcome + MOTD on join
│   │
│   └── utils/
│       ├── database.js                 ← JSON persistence per guild
│       ├── logger.js                   ← Console + file logging
│       ├── embeds.js                   ← Gold & black branded embeds
│       ├── permissions.js              ← Discord + guild rank checks
│       └── modlog.js                   ← Mod-log channel poster
│
├── data/                               ← Auto-created, one .json per guild
├── logs/                               ← Auto-created, bot.log
├── .env.example
├── .gitignore
└── package.json
```

---

## ⚙️ Setup (Step by Step)

### 1. Prerequisites
- **Node.js** ≥ 18.0.0  →  https://nodejs.org
- A Discord application from  https://discord.com/developers/applications

### 2. Install
```bash
cd paxblinga-bot
npm install
```

### 3. Configure
```bash
cp .env.example .env
```
Open `.env` and fill in:

| Variable               | Required | Description                                  |
|------------------------|----------|----------------------------------------------|
| `BOT_TOKEN`            | ✅        | Your bot token from the Developer Portal     |
| `CLIENT_ID`            | ✅        | Application / Client ID                      |
| `GUILD_ID`             | 🔶 Dev   | Your Discord server ID (instant cmd deploy)  |
| `LOG_LEVEL`            | ❌        | `error` / `warn` / `info` / `debug`          |

### 4. Enable Privileged Gateway Intents
In the Developer Portal → Your App → **Bot** tab, enable:
- ✅ **Server Members Intent**
- ✅ **Message Content Intent**

### 5. Invite the bot
Replace `CLIENT_ID` in this URL and open it in your browser:
```
https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=1099780128854&scope=bot%20applications.commands
```

### 6. Register slash commands
```bash
npm run deploy
```

### 7. Start the bot
```bash
npm start          # production
npm run dev        # development (auto-restarts on file changes)
```

### 8. First-time server setup
Run this one command in your Discord server (Admin only):
```
/guild setup announcements:#announcements general:#general modlog:#mod-log
```

---

## 🛡️ Moderation Commands

| Command        | Permission       | Description                                     |
|----------------|------------------|-------------------------------------------------|
| `/ban`         | Ban Members      | Ban a member, optionally delete their messages  |
| `/unban`       | Ban Members      | Unban by user ID                                |
| `/kick`        | Kick Members     | Kick a member                                   |
| `/mute`        | Moderate Members | Timeout a member — e.g. `10m`, `2h`, `7d`      |
| `/unmute`      | Moderate Members | Remove a timeout                                |
| `/warn`        | Moderate Members | Warn + auto-DM the member                       |
| `/warnings`    | Moderate Members | List all warnings for a member                  |
| `/clearwarns`  | Administrator    | Clear all warnings for a member                 |
| `/cases`       | Moderate Members | Full mod case history for a user (paginated)    |
| `/purge`       | Manage Messages  | Bulk-delete 1–100 messages                      |
| `/slowmode`    | Manage Channels  | Set or disable channel slowmode                 |
| `/lock`        | Manage Channels  | Lock a channel (block @everyone)                |
| `/unlock`      | Manage Channels  | Unlock a channel                                |
| `/userinfo`    | Moderate Members | Member info card with guild profile + mod data  |
| `/setmodlog`   | Administrator    | Set the mod-log channel                         |

---

## 🏰 Guild Commands

### `/guild`
| Subcommand | Who       | Description                                |
|------------|-----------|--------------------------------------------|
| `info`     | Everyone  | Guild overview: roster counts, events, etc |
| `setup`    | Admin     | Set announcement / general / mod-log channels |
| `config`   | Admin     | View current channel configuration         |

### `/roster`
View the full Pax Blinga member list grouped by rank.  
Optional filter: `Owner`, `Officer`, `Member`, `Recruit`.

### `/member`
| Subcommand | Who         | Description                              |
|------------|-------------|------------------------------------------|
| `add`      | Officer+    | Add a member (Discord user + MC username) |
| `remove`   | Officer+    | Remove a member from the roster          |
| `promote`  | Officer+    | Move a member up one rank                |
| `demote`   | Officer+    | Move a member down one rank              |
| `setign`   | Self/Officer| Update a member's Minecraft username     |
| `note`     | Officer+    | Add a note to a member's profile         |
| `profile`  | Everyone    | View a member's full guild profile       |

**Ranks:** `Recruit` → `Member` → `Officer` → `Owner`

### `/event`
| Subcommand | Who      | Description                              |
|------------|----------|------------------------------------------|
| `create`   | Officer+ | Schedule a Raid, War, Meeting, etc.      |
| `list`     | Everyone | See upcoming & ongoing events            |
| `view`     | Everyone | Full details + attendee list for an event|
| `join`     | Everyone | RSVP to an event                         |
| `leave`    | Everyone | Remove your RSVP                         |
| `update`   | Officer+ | Change event status                      |
| `delete`   | Officer+ | Delete an event                          |

Event types: `Raid` ⚔️ · `War` 🏹 · `Meeting` 📋 · `Training` 🛡️ · `Tournament` 🏆 · `Other` 📌

### `/announce`
| Subcommand   | Who      | Description                                    |
|--------------|----------|------------------------------------------------|
| `post`       | Officer+ | Post announcement to the announcement channel  |
| `list`       | Everyone | List recent announcements                      |
| `view`       | Everyone | Read a specific announcement by ID             |
| `delete`     | Officer+ | Delete an announcement                         |
| `setmotd`    | Officer+ | Set the Message of the Day (posts to general)  |
| `motd`       | Everyone | View the current MOTD                          |
| `setchannel` | Admin    | Set the announcement channel                   |

---

## 🗄️ Data Storage

Each Discord server gets its own file: `data/<guildId>.json`

```jsonc
{
  "settings": { "modLogChannel": "...", "announcementChannel": "...", "motd": "..." },
  "members":  { "userId": { "ign": "Steve", "rank": "Member", "joinedAt": "..." } },
  "warnings": { "userId": [{ "reason": "...", "moderatorId": "...", "timestamp": "..." }] },
  "cases":    [{ "case": 1, "action": "Warn", "targetId": "...", ... }],
  "guildEvents": [{ "id": "A1B2C3", "title": "...", "type": "Raid", "attendees": [] }],
  "announcements": [{ "id": "X9Y8Z7", "title": "...", "content": "...", "pinned": false }]
}
```

---

## ➕ Adding More Modules Later

1. Create a new folder under `src/commands/` (e.g. `src/commands/economy/`)
2. Add command files with `data` (SlashCommandBuilder) + `execute` exports
3. Re-run `npm run deploy` to register the new slash commands
4. Bot auto-loads all commands and events on next start — no other changes needed
