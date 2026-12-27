const { Events } = require('discord.js');

// Reserved for future message-based features. Kept minimal to match architecture.
module.exports = {
  name: Events.MessageCreate,
  async execute() {
    // no-op
  },
};
