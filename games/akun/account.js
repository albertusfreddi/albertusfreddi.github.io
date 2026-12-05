const $ = selector => document.querySelector(selector);
const game = new URLSearchParams(location.search).get("next");
const GAME_ROUTES = {
  langit: "/games/langit/",
  shellriot: "/games/shellriot/",
  dive: "/games/dive/",
  ferry: "/games/ferry/",
  vote: "/games/vote/",
  hub: "/games/",
};
const destination = GAME_ROUTES[game] || "/games/langit/";
const form = $("#account");
const message = $("#message");
const logout = $("#logout");
$("#back").href = destination;

async function account(operation, body) {
  const response = await fetch(`/api/players/${operation}`, {
    method: body ? "POST" : "GET", cache: "no-store", credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Server akun tidak tersedia.");
  return data.player;
}

account("me").then(player => {
  form.hidden = !!player;
  logout.hidden = !player;
  message.textContent = player ? `Masuk sebagai ${player.name}.` : "";
}).catch(() => { form.hidden = false; message.textContent = "Server akun belum bisa dihubungi."; });

form.onsubmit = async event => {
  event.preventDefault();
  const data = new FormData(form);
  const buttons = [...form.querySelectorAll("button")];
  buttons.forEach(button => { button.disabled = true; });
  message.textContent = "Menghubungi server…";
  try {
    await account(event.submitter?.value === "register" ? "register" : "login", Object.fromEntries(data));
    location.assign(destination);
  } catch (error) { message.textContent = error.message; }
  finally { buttons.forEach(button => { button.disabled = false; }); }
};

logout.onclick = async () => {
  logout.disabled = true;
  try { await account("logout", {}); sessionStorage.removeItem("cba-langit-room-v1"); location.assign(destination); }
  catch (error) { message.textContent = error.message; logout.disabled = false; }
};
