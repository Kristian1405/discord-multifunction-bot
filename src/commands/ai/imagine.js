const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('imagine')
    .setDescription('Generate gambar (butuh provider image yang dikonfigurasi)')
    .addStringOption((opt) => opt.setName('prompt').setDescription('Deskripsi gambar').setRequired(true)),
  async execute(interaction) {
    return interaction.reply({
      embeds: [embeds.warn('Imagine', 'Fitur image generation belum dikonfigurasi. Tambahkan provider image dan API key untuk mengaktifkan command ini.')],
      ephemeral: true,
    });
  },
};
