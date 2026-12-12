// Semestre · avisos al celular. Lo corre GitHub Actions cada 5 minutos (y cron-job.org si lo configuras).
//
// 1. Baja tus datos cifrados de semestre-datos y los descifra con la contraseña (secreto SEMESTRE_CLAVE).
// 2. Manda por ntfy los recordatorios de las tareas que ya tocan, igual que la app: a la hora de la tarea
//    menos el aviso que elegiste (si la tarea no tiene hora, se cuenta desde las 8 a. m.).
//    Por privacidad, el aviso lleva SOLO el título de la tarea y cuándo es (nada de descripción ni materia).
// 3. Guarda cuáles ya mandó (cifrado, en semestre-datos) para no repetirlos.
//
// Este repositorio es público: cualquiera puede ver el registro de cada ejecución, así que aquí
// nunca se imprime nada de tus tareas; solo cuántos avisos se mandaron.
import { createGithub } from "../js/comun/github.js";
import { runSync, CAP_GZ } from "../js/comun/sync.js";
import { pathToFileURL } from "node:url";

export const VERSION = "0.3.0";
const H = 3600 * 1000;
const VENTANA_MS = 12 * H; // un recordatorio que se pasó por más de esto ya no se manda
const PRIMERA_VEZ_MS = 30 * 60 * 1000; // la primera vez solo los de la última media hora (no inundar el celular)
const OLVIDAR_MS = 40 * 864e5; // los avisos enviados se recuerdan 40 días

export function memoria() {
  const registros = new Map();
  const meta = new Map();
  return {
    async getAllRecords() { return [...registros.values()].map((r) => ({ ...r })); },
    async putRecords(lista) { for (const r of lista) registros.set(`${r.col}/${r.id}`, { ...r }); },
    async getMeta(k) { return meta.get(k); },
    async setMeta(k, v) { meta.set(k, v); },
    async delMeta(k) { meta.delete(k); },
  };
}

// Hora local → instante. Colombia: UTC−5 todo el año.
export const instante = (fecha, hora, zona = "-05:00") => Date.parse(`${fecha}T${hora || "00:00"}:00${zona}`);
export const horaBonita = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
};
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const isoLocal = (ms, zona = "-05:00") => {
  const signo = zona[0] === "-" ? -1 : 1;
  const [hh, mm] = zona.slice(1).split(":").map(Number);
  return new Date(ms + signo * (hh * 60 + mm) * 60000).toISOString().slice(0, 10);
};
export function diaRelativo(fecha, ahora, zona) {
  const hoy = isoLocal(ahora, zona);
  const n = Math.round((Date.parse(fecha) - Date.parse(hoy)) / 864e5);
  if (n === 0) return "Hoy";
  if (n === -1) return "Ayer";
  if (n === 1) return "Mañana";
  const [, m, d] = fecha.split("-").map(Number);
  return `${d} ${MESES[m - 1]}`;
}

// Los avisos pendientes de la tarea: [{ id, en, titulo, mensaje, prioridad }]
// La clave es la misma que usa la app ("id@instante"): si cambias la fecha, la hora o el aviso, vuelve a avisar.
export function avisosDe(t, ahora, zona) {
  if (t.hecha || !t.fecha || t.recordatorio === null || t.recordatorio === undefined) return [];
  const minutos = Number(t.recordatorio) || 0;
  const en = instante(t.fecha, t.hora || "08:00", zona) - minutos * 60000;
  const cuando = `${diaRelativo(t.fecha, ahora, zona)}${t.hora ? `, ${horaBonita(t.hora)}` : ""}`;
  const titulo = String(t.titulo || "").trim().slice(0, 120) || "Tarea sin título";
  return [{ id: `${t.id}@${new Date(en).toISOString()}`, en, titulo, mensaje: `Semestre · ${cuando}`, prioridad: t.prioridad === 1 ? 4 : 3 }];
}

export async function mandar(ajustes, aviso, { fetchFn = fetch } = {}) {
  const servidor = (ajustes.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "");
  const cuerpo = { topic: ajustes.ntfyTema.trim(), title: aviso.titulo, message: aviso.mensaje, priority: aviso.prioridad || 3, tags: aviso.etiquetas || ["date"] };
  if (aviso.click) cuerpo.click = aviso.click;
  const headers = { "Content-Type": "application/json" };
  if (ajustes.ntfyToken) headers.Authorization = `Bearer ${ajustes.ntfyToken}`;
  try {
    const r = await fetchFn(servidor + "/", { method: "POST", headers, body: JSON.stringify(cuerpo) });
    return r.ok;
  } catch {
    return false;
  }
}

// Mira qué toca y lo manda. Devuelve los registros a guardar: el del revisor (con los avisos enviados).
// El estado va en "dispositivos/revisor": la app no lo toca al guardar, así que nunca se pierde.
export async function revisar({ store, ahora = () => Date.now(), fetchFn = fetch, urlApp = "", temaRespaldo = "", log = () => {} }) {
  const vivos = (await store.getAllRecords()).filter((r) => !r.deleted);
  const guardados = vivos.find((r) => r.col === "ajustes" && r.id === "general") || {};
  const ajustes = { ...guardados };
  if (!ajustes.ntfyTema && temaRespaldo) ajustes.ntfyTema = temaRespaldo;
  const yo = vivos.find((r) => r.col === "dispositivos" && r.id === "revisor");
  const n = ahora();
  const primeraVez = !yo || !yo.enviados;
  const enviados = { ...(yo?.enviados || {}) };
  let mandados = 0;
  let fallidos = 0;
  if (ajustes.ntfyTema && ajustes.avisosCelular !== false) {
    const zona = ajustes.zona || "-05:00";
    const ventana = primeraVez ? PRIMERA_VEZ_MS : VENTANA_MS;
    for (const tarea of vivos.filter((r) => r.col === "tareas")) {
      for (const a of avisosDe(tarea, n, zona)) {
        if (enviados[a.id] || n < a.en) continue;
        if (n > a.en + ventana) {
          // La primera vez, lo que ya pasó cuenta como avisado (si no, saldría todo en la siguiente revisión).
          if (primeraVez && n - a.en < VENTANA_MS) enviados[a.id] = n;
          continue;
        }
        const click = urlApp ? `${urlApp}#tareas` : "";
        if (await mandar(ajustes, { ...a, click }, { fetchFn })) {
          mandados++;
          enviados[a.id] = n;
        } else fallidos++;
      }
    }
  }
  let cambio = mandados > 0 || primeraVez;
  for (const [k, t] of Object.entries(enviados)) if (n - t > OLVIDAR_MS) { delete enviados[k]; cambio = true; }
  if (!yo || yo.version !== VERSION || n - (yo.seenAt || 0) > 7 * 864e5) cambio = true;
  const cambios = cambio
    ? [{ col: "dispositivos", id: "revisor", caps: [CAP_GZ], version: VERSION, name: "GitHub Actions (avisos)", seenAt: n, enviados, deleted: false, updatedAt: n, dev: "revisor" }]
    : [];
  log(`Avisos mandados: ${mandados}${fallidos ? ` · fallaron: ${fallidos}` : ""}`);
  return { cambios, mandados, fallidos };
}

export async function ejecutar({ gh, clave, log = () => {}, ...opciones }) {
  if (!(await gh.get())) {
    log("Todavía no hay datos: abre Semestre y conéctala con GitHub.");
    return { cambios: [], mandados: 0, fallidos: 0 };
  }
  const store = memoria();
  const getPassphrase = async () => clave;
  await runSync({ store, gh, getPassphrase });
  const res = await revisar({ store, log, ...opciones });
  if (res.cambios.length) {
    await store.putRecords(res.cambios);
    await runSync({ store, gh, getPassphrase });
  }
  return res;
}

export async function principal(env = process.env) {
  const token = env.SEMESTRE_TOKEN;
  const clave = env.SEMESTRE_CLAVE;
  if (!token || !clave) {
    console.log("::notice::Falta configurar los secretos SEMESTRE_TOKEN y SEMESTRE_CLAVE (ver README). No se revisó nada.");
    return 0;
  }
  const [owner, repo] = (env.SEMESTRE_DATOS || "").split("/");
  const gh = createGithub({ owner, repo: repo || "semestre-datos", branch: "main", path: "datos.enc.json", token, fetchFn: fetch });
  const urlApp = owner ? `https://${owner.toLowerCase()}.github.io/semestre-app/` : "";
  const res = await ejecutar({ gh, clave, urlApp, temaRespaldo: env.NTFY_TEMA || "", log: (m) => console.log(m) });
  if (res.fallidos) console.log("::warning::ntfy no aceptó algunos avisos; se reintentan en la próxima revisión.");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().then(
    (c) => process.exit(c),
    (e) => {
      const pistas = {
        WRONG_KEY: "La contraseña (SEMESTRE_CLAVE) no abre los datos.",
        BAD_TOKEN: "El token (SEMESTRE_TOKEN) no es válido o venció.",
        REPO_NOT_FOUND: "No encuentro semestre-datos con ese token.",
      };
      console.log(`::error::${pistas[e.code] || `Falló la revisión (${e.code || "error"}).`}`);
      process.exit(1);
    }
  );
}
