document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (typeof db !== "undefined") {
      console.log("🤖 Tipp-Bot ist aktiv und wachsam...");

      db.channel("public:user_tips_bot")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "user_tips",
          },
          async (payload) => {
            const newTip = payload.new;
            await announceTip(newTip);
          },
        )
        .subscribe();
    }
  }, 2000);
});

async function announceTip(tip) {
  try {
    const { data: game, error: gameError } = await db
      .from("games")
      .select("team_home, team_away")
      .eq("id", tip.game_id)
      .single();

    const { data: profiles, error: profileError } = await db
      .from("profiles")
      .select("username")
      .eq("id", tip.user_id)
      .single();

    if (gameError || !game) return;
    if (profileError || !profiles) return;

    const botMessage = `🔥 Neuer Tipp: ${profiles.username} tippt ${game.team_home} ${tip.tipp_home}:${tip.tipp_away} ${game.team_away} (Sportart: ${tip.sport})`;

    const { error: msgError } = await db.from("messages").insert([
      {
        content: botMessage,
        user_id: tip.user_id,
        username: "Tipp-Bot 🤖",
      },
    ]);

    if (msgError) console.error("Bot-Fehler beim Senden:", msgError);
  } catch (err) {
    console.error("Bot-Fehler:", err);
  }
}
