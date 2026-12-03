// Valores de exemplo usados só na pré-visualização.
export const SAMPLE = {
  user_name: "ana", user_tag: "ana", user_id: "123456789012345678", user_mention: "<@123456789012345678>",
  user_avatar: "https://cdn.discordapp.com/embed/avatars/1.png", guild_name: "Comunidade Bigode", guild_id: "987654321098765432",
  guild_icon: "https://cdn.discordapp.com/embed/avatars/0.png", member_count: "1520", channel_id: "111111111111111111", channel_mention: "<#111111111111111111>",
  date: "27/11/2026", time: "19:25", date_time: "27/11/2026 19:25", ticket_id: "a1b2c3", ticket_type: "dúvida", emoji: "🤔",
  prize: "Nitro Classic", description: "Participe e boa sorte!", end_time: "30/11/2026 20:00", count: "12", winners: "<@123456789012345678>",
  level: "5", xp: "1234", professional_role: "<@&123456789012345678>", ticket_url: "https://discord.com/channels/1/2", required_role: "VIP",
};
export function sampleVars(reg, def) {
  const v = { ...SAMPLE };
  for (const g of reg?.globalVars ?? []) v[g.name] = g.example ?? v[g.name];
  return v;
}
