// Busca os VODs do canal na Twitch, filtra pelo título e atualiza data.json
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const LOGIN = "gordao74";
// Classifica pelo título (sem diferenciar maiúsculas):
//  - começa com [DEUSOLD]  -> deusold
//  - senão, contém "exordion" -> exordion
//  - senão, ignora o VOD
// (o DEUSOLD precisa ser checado primeiro, pois os títulos dele também têm "!exordion")
const servidor = (titulo) => {
  const t = titulo.trim().toLowerCase();
  if (t.startsWith("[deusold]")) return "deusold";
  if (t.includes("exordion")) return "exordion";
  return null;
};
const { TWITCH_CLIENT_ID: id, TWITCH_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) throw new Error("Defina TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET");

const tokenRes = await fetch("https://id.twitch.tv/oauth2/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "client_credentials" }),
});
if (!tokenRes.ok) throw new Error("Falha ao obter token: " + (await tokenRes.text()));
const { access_token } = await tokenRes.json();
const H = { "Client-Id": id, Authorization: "Bearer " + access_token };

const api = async (url) => {
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(url + " -> " + r.status + " " + (await r.text()));
  return r.json();
};

const user = (await api(`https://api.twitch.tv/helix/users?login=${LOGIN}`)).data[0];
if (!user) throw new Error("Canal não encontrado");

// "5h32m10s" -> segundos
const toSeconds = (d) => {
  const m = /(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/.exec(d) || [];
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
};
// data (YYYY-MM-DD) no horário de Brasília
const dia = (iso) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));

const novos = [];
let cursor = "";
do {
  const j = await api(
    `https://api.twitch.tv/helix/videos?user_id=${user.id}&type=archive&first=100` +
      (cursor ? `&after=${cursor}` : "")
  );
  for (const v of j.data) {
    const server = servidor(v.title);
    if (server)
      novos.push({ id: v.id, date: dia(v.created_at), seconds: toSeconds(v.duration), server, title: v.title });
  }
  cursor = j.pagination?.cursor || "";
} while (cursor);

// mantém o histórico de VODs que a Twitch já apagou
const antigo = existsSync("data.json") ? JSON.parse(readFileSync("data.json", "utf8")) : { vods: [] };
const mapa = new Map((antigo.vods || []).map((v) => [v.id, v]));
for (const v of novos) mapa.set(v.id, v);
const vods = [...mapa.values()].sort((a, b) => (a.date < b.date ? 1 : -1));

const saida = JSON.stringify({ updated: new Date().toISOString(), vods }, null, 1);
// só reescreve se algo mudou (ignora o campo "updated")
const strip = (t) => JSON.stringify(JSON.parse(t).vods);
if (!existsSync("data.json") || strip(readFileSync("data.json", "utf8")) !== JSON.stringify(vods)) {
  writeFileSync("data.json", saida);
  console.log(`data.json atualizado: ${vods.length} VODs`);
} else {
  console.log("Sem mudanças");
}
