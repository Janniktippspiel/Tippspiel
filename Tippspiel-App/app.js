const SUPABASE_URL = "https://vwclbbratwmfaftvdeud.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y2xiYnJhdHdtZmFmdHZkZXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODc0ODUsImV4cCI6MjA5MjM2MzQ4NX0.pLTEZYw1iPkYy2Uyg3oMLkHeshkxd_1X-bytVkX_A-c";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    storageKey: "arena-master-auth",
    detectSessionInUrl: true,
    autoRefreshToken: true,
  },
});

async function checkUserSession() {
  const {
    data: { session },
  } = await db.auth.getSession();
  const user = session?.user;
  const path = location.pathname;
  const isLoginPage = path === "/" || path.includes("index.html");

  if (!user) {
    if (!isLoginPage) location.href = "index.html";
    return;
  }

  if (isLoginPage) {
    user.email === "admin@tippspiel.de"
      ? (location.href = "admin.html")
      : (location.href = "dashboard.html");
  }

  const display = document.getElementById("username-display");
  if (display) display.innerText = user.email.split("@")[0];
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const u = document.getElementById("username").value;
    const p = document.getElementById("password").value;

    const { data, error } = await db.auth.signInWithPassword({
      email: `${u}@tippspiel.de`,
      password: p,
    });

    if (error) {
      alert("Login fehlgeschlagen: " + error.message);
    } else {
      location.href =
        data.user.email === "admin@tippspiel.de"
          ? "admin.html"
          : "dashboard.html";
    }
  });
}

async function loadGames(sport = "fussball") {
  const container = document.getElementById("games-container");
  if (!container) return;

  const { data, error } = await db
    .from("games")
    .select("*")
    .eq("sport", sport)
    .order("kick_off", { ascending: true });

  if (error) {
    container.innerHTML = `<p class="text-red-500 text-xs italic">Fehler beim Laden.</p>`;
  } else if (data && data.length > 0) {
    container.innerHTML = data
      .map(
        (game) => `
            <div class="bg-slate-900/50 p-4 rounded-2xl border border-slate-700 mb-3 transition-all hover:border-blue-500/50">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-[10px] text-slate-500 bg-slate-800 px-2 py-1 rounded-full uppercase tracking-wider font-bold">Live</span>
                    <span class="text-[10px] text-slate-400">${new Date(game.kick_off).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} Uhr</span>
                </div>
                
                <div class="grid grid-cols-3 items-center gap-2">
                    <div class="text-center font-bold text-sm">${game.team_home}</div>
                    
                    <div class="flex items-center justify-center gap-1">
                        <input type="number" id="tipp-home-${game.id}" min="0" placeholder="0" class="w-10 h-10 bg-slate-800 border border-slate-600 rounded-lg text-center font-bold text-white outline-none focus:border-blue-500">
                        <span class="text-slate-600">:</span>
                        <input type="number" id="tipp-away-${game.id}" min="0" placeholder="0" class="w-10 h-10 bg-slate-800 border border-slate-600 rounded-lg text-center font-bold text-white outline-none focus:border-blue-500">
                    </div>
                    
                    <div class="text-center font-bold text-sm">${game.team_away}</div>
                </div>

                <button onclick="saveTipp(${game.id}, '${sport}')" class="w-full mt-4 bg-slate-700 hover:bg-blue-600 text-white text-xs font-bold py-2 rounded-xl transition-all active:scale-95">
                    Tipp abgeben
                </button>
            </div>
        `,
      )
      .join("");
  } else {
    container.innerHTML = `<p class="text-slate-500 text-center py-4 text-sm italic">Keine Spiele für ${sport} gefunden.</p>`;
  }
}

async function loadLeaderboard(sport = "fussball") {
  const container = document.getElementById("leaderboard-container");
  if (!container) return;

  const { data, error } = await db
    .from("leaderboard")
    .select("username, points")
    .eq("sport", sport)
    .order("points", { ascending: false });

  if (error) {
    container.innerHTML = `<p class="text-red-500 text-xs">Punkte konnten nicht geladen werden.</p>`;
  } else {
    container.innerHTML = data
      .map(
        (user, index) => `
            <div class="flex justify-between items-center p-3 bg-slate-900/30 rounded-xl border border-slate-700/50 mb-2 text-sm">
                <div class="flex items-center gap-3">
                    <span class="text-xs text-slate-500">#${index + 1}</span>
                    <span class="${index < 3 ? "text-emerald-400 font-bold" : "text-slate-200"}">${user.username}</span>
                </div>
                <span class="font-bold text-blue-400">${user.points} Pkt</span>
            </div>
        `,
      )
      .join("");
  }
}

async function sendChatMessage() {
  const input = document.getElementById("chatInput");
  const msg = input.value.trim();
  if (!msg) return;

  const {
    data: { session },
  } = await db.auth.getSession();
  await db.from("messages").insert([
    {
      content: msg,
      user_id: session.user.id,
      username: session.user.email.split("@")[0],
    },
  ]);

  input.value = "";
  loadChat();
}

async function loadChat() {
  const chatBox = document.getElementById("chat-box");
  if (!chatBox) return;

  const { data } = await db
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(50);
  if (data) {
    chatBox.innerHTML = data
      .map(
        (m) => `
            <div class="text-xs mb-1">
                <span class="text-blue-400 font-bold">${m.username}:</span> 
                <span class="text-slate-300">${m.content}</span>
            </div>
        `,
      )
      .join("");
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

async function saveTipp(gameId, sport) {
  const homeTipp = document.getElementById(`tipp-home-${gameId}`).value;
  const awayTipp = document.getElementById(`tipp-away-${gameId}`).value;

  if (homeTipp === "" || awayTipp === "") {
    alert("Bitte beide Felder ausfüllen!");
    return;
  }

  const {
    data: { session },
  } = await db.auth.getSession();

  const { error } = await db.from("user_tips").upsert({
    user_id: session.user.id,
    game_id: gameId,
    tipp_home: parseInt(homeTipp),
    tipp_away: parseInt(awayTipp),
    sport: sport,
  });

  if (error) {
    alert("Fehler beim Tippen: " + error.message);
  } else {
    alert("Tipp erfolgreich gespeichert!");
  }
}

function logout() {
  db.auth.signOut();
  location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", () => {
  checkUserSession();
  if (location.pathname.includes("dashboard.html")) {
    loadGames("fussball");
    loadLeaderboard("fussball");
    loadChat();
  }
});
