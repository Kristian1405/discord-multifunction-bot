const dns = require('dns');
const fs = require('fs');
const path = require('path');

dns.setDefaultResultOrder('ipv4first');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config/config');
const logger = require('./utils/logger');

if (!config.discord.token) {
  console.error('DISCORD_TOKEN belum diisi. Salin .env.example ke .env dan isi token.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

client.commands = new Collection();

function loadCommands() {
  const commandsDir = path.join(__dirname, 'commands');
  const folders = fs.readdirSync(commandsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const folder of folders) {
    const folderPath = path.join(commandsDir, folder.name);
    const files = fs.readdirSync(folderPath).filter((f) => f.endsWith('.js'));
    for (const file of files) {
      const command = require(path.join(folderPath, file));
      if (command?.data?.name && typeof command.execute === 'function') {
        client.commands.set(command.data.name, command);
      } else {
        logger.warn(`Command dilewati (format tidak valid): ${folder.name}/${file}`);
      }
    }
  }
  logger.info(`Loaded ${client.commands.size} commands.`);
}

function loadEvents() {
  const eventsDir = path.join(__dirname, 'events');
  const files = fs.readdirSync(eventsDir).filter((f) => f.endsWith('.js'));
  for (const file of files) {
    const event = require(path.join(eventsDir, file));
    if (!event?.name || typeof event.execute !== 'function') continue;
    if (event.once) client.once(event.name, (...args) => event.execute(...args, client));
    else client.on(event.name, (...args) => event.execute(...args, client));
  }
}

loadCommands();
loadEvents();

process.on('unhandledRejection', (err) => logger.error('Unhandled rejection', { message: err?.message }));
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { message: err?.message, stack: err?.stack });
});

client.login(config.discord.token);
