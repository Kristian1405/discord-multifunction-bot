const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');
const config = require('../src/config/config');

async function main() {
  if (!config.discord.token || !config.discord.clientId) {
    console.error('DISCORD_TOKEN dan CLIENT_ID wajib diisi.');
    process.exit(1);
  }
  const commands = [];
  const base = path.join(__dirname, '..', 'src', 'commands');
  for (const folder of fs.readdirSync(base)) {
    const dir = path.join(base, folder);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
      const cmd = require(path.join(dir, file));
      if (cmd?.data) commands.push(cmd.data.toJSON());
    }
  }
  const rest = new REST({ version: '10' }).setToken(config.discord.token);
  if (config.discord.guildId) {
    await rest.put(Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId), { body: commands });
    console.log(`Registered ${commands.length} guild commands.`);
  } else {
    await rest.put(Routes.applicationCommands(config.discord.clientId), { body: commands });
    console.log(`Registered ${commands.length} global commands.`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
