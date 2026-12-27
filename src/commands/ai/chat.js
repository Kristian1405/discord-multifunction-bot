const { SlashCommandBuilder } = require('discord.js');
const { aiManager } = require('../../ai/AIManager');
const embeds = require('../../utils/embeds');

function chunk(text, size = 1900) {
  const out = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out.length ? out : ['(no response)'];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('chat')
    .setDescription('Ngobrol dengan AI (konteks tersimpan per user)')
    .addStringOption((opt) => opt.setName('message').setDescription('Pesan kamu').setRequired(true)),
  async execute(interaction) {
    const prompt = interaction.options.getString('message', true);
    await interaction.deferReply();
    try {
      const reply = await aiManager.ask({ guildId: interaction.guildId, userId: interaction.user.id, prompt });
      const parts = chunk(reply);
      await interaction.editReply({ content: parts[0] });
      for (let i = 1; i < parts.length; i++) {
        await interaction.followUp({ content: parts[i] });
      }
    } catch (err) {
      await interaction.editReply({ embeds: [embeds.error('AI Error', err.message || 'Gagal memproses permintaan AI.')] });
    }
  },
};
