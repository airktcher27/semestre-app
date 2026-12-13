// Umbral desde las apps web (Inicio, Semestre, Notas): el mismo canal cifrado de ntfy que usan
// el celular y el PC. Este archivo va IDÉNTICO en las tres apps (js/umbral.js).
//
// - El código de enlace (umbral1|tema|clave) se pega una vez y queda en localStorage. Como todas las apps
//   viven en airktcher27.github.io, lo comparten: basta pegarlo en una.
// - Formato de los mensajes: JSON cifrado con AES-256-GCM; llave = PBKDF2-SHA256(clave, «umbral-sync-v1»,
//   100 000 vueltas); texto = base64(nonce de 12 bytes + cifrado + etiqueta). Igual que Sincro.kt y sincro.py.

const CLAVE = "umbral:codigo";
const SERVIDOR = "https://ntfy.sh";
const SAL = "umbral-sync-v1";
const enc = new TextEncoder();
const dec = new TextDecoder();

export const MODOS = [
  { id: "estudio", nombre: "Estudio" },
  { id: "concentracion", nombre: "Concentración" },
];
const DURACIONES = [["30 min", 30], ["1 h", 60], ["2 h", 120], ["Sin límite", 0]];

// ---------- código de enlace ----------
export function leerCodigo(texto) {
  const p = String(texto || "").trim().split("|");
  return p.length === 3 && p[0] === "umbral1" && p[1] && p[2] ? { tema: p[1], clave: p[2] } : null;
}
export function codigo() {
  try { return leerCodigo(localStorage.getItem(CLAVE)); } catch { return null; }
}
export function guardarCodigo(texto) {
  if (!leerCodigo(texto)) return false;
  localStorage.setItem(CLAVE, String(texto).trim());
  cache = null;
  return true;
}
export function olvidarCodigo() {
  localStorage.removeItem(CLAVE);
  cache = null;
}

// ---------- cifrado ----------
let cache = null;
async function llave(c) {
  if (cache && cache.clave === c.clave) return cache.key;
  const base = await crypto.subtle.importKey("raw", enc.encode(c.clave), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: enc.encode(SAL), iterations: 100000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
  cache = { clave: c.clave, key };
  return key;
}
const aB64 = (b) => { let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
const deB64 = (t) => Uint8Array.from(atob(t), (ch) => ch.charCodeAt(0));

export async function cifrar(obj, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(obj))));
  const todo = new Uint8Array(12 + ct.length);
  todo.set(iv); todo.set(ct, 12);
  return aB64(todo);
}
export async function descifrar(texto, key) {
  try {
    const b = deB64(String(texto).trim());
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12));
    return JSON.parse(dec.decode(pt));
  } catch { return null; }
}
export const llaveDe = (clave) => llave({ clave });

function dispositivo() {
  let d = localStorage.getItem("umbral:dispositivo");
  if (!d) { d = "web-" + Math.random().toString(16).slice(2, 10); localStorage.setItem("umbral:dispositivo", d); }
  return d;
}

// ---------- ntfy ----------
export async function publicar(msg) {
  const c = codigo();
  if (!c) throw Object.assign(new Error("Falta el código de Umbral."), { code: "SIN_CODIGO" });
  const cuerpo = await cifrar({ v: 1, de: dispositivo(), t: Date.now(), ...msg }, await llave(c));
  const r = await fetch(`${SERVIDOR}/${encodeURIComponent(c.tema)}`, { method: "POST", body: cuerpo });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
}

/** Mensajes descifrados de las últimas horas (ntfy los guarda ~12 h). null si no hay código. */
export async function mensajes(desde = "24h") {
  const c = codigo();
  if (!c) return null;
  const key = await llave(c);
  const r = await fetch(`${SERVIDOR}/${encodeURIComponent(c.tema)}/json?poll=1&since=${desde}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
  const out = [];
  for (const linea of (await r.text()).split("\n")) {
    if (!linea.trim()) continue;
    let ev;
    try { ev = JSON.parse(linea); } catch { continue; }
    if (ev.event !== "message") continue;
    const m = await descifrar(ev.message, key);
    if (m) out.push(m);
  }
  return out.sort((a, b) => (a.t || 0) - (b.t || 0));
}

/** Activa un modo en el celular y el PC (se aplica en segundos). */
export async function estudiar({ modo = "estudio", minutos = 60, tarea = "" } = {}) {
  const t = Date.now();
  await publicar({ tipo: "activar", modo, desde: t, hasta: minutos ? t + minutos * 60000 : null, tarea });
}

// ---------- resumen para Inicio ----------
const hoyLocal = (ms) => { const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

/**
 * Junta lo que publicaron el celular y el PC hoy.
 * Tiempo por modo: el mayor entre equipos (si estaban sincronizados, contaron lo mismo dos veces).
 * Bloqueos y pases: la suma de los dos.
 */
export function resumir(msgs, ahora = Date.now()) {
  const hoy = hoyLocal(ahora);
  const porEquipo = new Map();
  let ultimo = null;
  const nombres = Object.fromEntries(MODOS.map((m) => [m.id, m.nombre]));
  for (const m of msgs) {
    if (m.tipo === "resumen" && m.dia === hoy) porEquipo.set(m.de, m);
    if (m.tipo === "resumen") Object.assign(nombres, m.nombres || {});
    if (m.tipo === "activar" || m.tipo === "salir" || m.tipo === "resumen") ultimo = m;
  }
  const minutos = {};
  const bloqueos = {};
  let pases = 0, aTiempo = 0, tarde = 0;
  for (const r of porEquipo.values()) {
    const propios = { ...(r.minutos || {}) };
    if (r.sesion?.modo && r.sesion.desde) propios[r.sesion.modo] = (propios[r.sesion.modo] || 0) + Math.max(0, Math.floor((ahora - Math.max(r.sesion.desde, ahora - 864e5)) / 60000));
    for (const [id, min] of Object.entries(propios)) minutos[id] = Math.max(minutos[id] || 0, min);
    for (const [k, n] of Object.entries(r.bloqueos || {})) bloqueos[k] = (bloqueos[k] || 0) + n;
    pases += r.pases || 0; aTiempo += r.aTiempo || 0; tarde += r.tarde || 0;
  }
  let activo = null;
  if (ultimo?.tipo === "activar") activo = { modo: ultimo.modo, desde: ultimo.desde, hasta: ultimo.hasta ?? null, tarea: ultimo.tarea || "" };
  else if (ultimo?.tipo === "resumen" && ultimo.activo) activo = ultimo.activo;
  if (activo && activo.hasta && activo.hasta <= ahora) activo = null;
  if (activo) activo.nombre = nombres[activo.modo] || activo.modo;
  return {
    activo,
    minutos,
    nombres,
    bloqueos,
    pases, aTiempo, tarde,
    equipos: [...porEquipo.values()].map((r) => ({ equipo: r.equipo || r.de, t: r.t })),
    hay: porEquipo.size > 0 || !!ultimo,
  };
}

// ---------- ventana «Estudiar esto» ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Abre la ventana para empezar Estudio o Concentración en tus equipos. `toast(texto)` avisa el resultado. */
export function abrirEstudiar({ tarea = "", toast = (t) => alert(t) } = {}) {
  let dlg = document.getElementById("dialogo-umbral");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "dialogo-umbral";
    dlg.className = "mv-dialogo";
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }
  const pintar = () => {
    if (!codigo()) {
      dlg.innerHTML = `<form method="dialog"><div class="dialogo-cuerpo">
        <h2>Conectar con Umbral</h2>
        <p class="sutil">En el PC: Umbral → Ajustes → Celular → Copiar. Pega aquí el código (empieza con <code>umbral1|</code>). Se guarda en este dispositivo y lo usan Inicio, Semestre y Notas.</p>
        <label class="campo"><span>Código de enlace</span><input name="codigo" autocomplete="off" spellcheck="false" placeholder="umbral1|umbral-…|…"></label>
        <p class="error-form"></p></div>
        <div class="dialogo-pie"><button type="button" class="boton" data-u="cancelar">Cancelar</button>
        <button type="submit" class="boton primario">Guardar</button></div></form>`;
      dlg.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault();
        if (guardarCodigo(e.target.codigo.value)) pintar();
        else dlg.querySelector(".error-form").textContent = "Ese código no parece de Umbral.";
      });
    } else {
      dlg.innerHTML = `<form method="dialog"><div class="dialogo-cuerpo">
        <h2>Estudiar esto</h2>
        ${tarea ? `<p class="sutil">«${esc(tarea)}»</p>` : ""}
        <div class="campo"><span>Modo</span><div style="display:flex;gap:8px;flex-wrap:wrap">
          ${MODOS.map((m, i) => `<label style="display:flex;gap:6px;align-items:center"><input type="radio" name="modo" value="${m.id}" ${i === 0 ? "checked" : ""}> ${esc(m.nombre)}</label>`).join("")}
        </div></div>
        <label class="campo"><span>Duración</span><select name="minutos">${DURACIONES.map(([t, m]) => `<option value="${m}" ${m === 60 ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <p class="sutil">Se activa en el celular y en el PC en unos segundos. Salir antes tiene freno, como siempre.</p>
        <p class="error-form"></p></div>
        <div class="dialogo-pie"><button type="button" class="boton peligro izquierda" data-u="olvidar">Olvidar código</button>
        <button type="button" class="boton" data-u="cancelar">Cancelar</button>
        <button type="submit" class="boton primario">Empezar</button></div></form>`;
      dlg.querySelector("form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const boton = f.querySelector("[type=submit]");
        boton.disabled = true;
        boton.textContent = "Enviando…";
        try {
          const modo = f.modo.value;
          await estudiar({ modo, minutos: Number(f.minutos.value), tarea });
          dlg.close();
          toast(`${MODOS.find((m) => m.id === modo)?.nombre || "Modo"} activado en tus equipos`);
        } catch (err) {
          dlg.querySelector(".error-form").textContent = `No se pudo enviar: ${err.message || err}`;
          boton.disabled = false;
          boton.textContent = "Empezar";
        }
      });
    }
    dlg.querySelector("[data-u=cancelar]")?.addEventListener("click", () => dlg.close());
    dlg.querySelector("[data-u=olvidar]")?.addEventListener("click", () => {
      if (confirm("¿Olvidar el código de Umbral en este dispositivo?")) { olvidarCodigo(); pintar(); }
    });
  };
  pintar();
  if (!dlg.open) dlg.showModal();
}
