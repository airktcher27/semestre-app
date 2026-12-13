# Semestre

App web para llevar las materias, las notas y el promedio del semestre (ponderado por créditos).
Funciona en el PC y en el celular, y se sincroniza cifrada con un repo privado de GitHub, igual que la app de finanzas.

**Versión 0.9.0 · tema Sobrio y movimiento**

**Novedades de la 0.9.0:**
- Nuevo estilo **Sobrio** (panel claro, barra de abajo oscura, tarjetas pastel), con su **tono** a elegir en Ajustes. La letra va dentro de la app, así que funciona sin internet.
- **Movimiento** en Ajustes: Completo, Suave (solo fundidos) o Apagado. Se comparte con tus otras apps de este equipo, igual que el estilo.
- Con Completo: las tarjetas entran escalonadas al abrir, las pestañas se deslizan, el check se dibuja y la tarea se va deslizando, las listas se reacomodan con suavidad, las cifras cuentan desde 0 y las barras de lo evaluado se llenan.
- Los títulos de cada día y de cada materia quedan fijos arriba mientras bajas, y aparece un botón para volver arriba.
- La base común está en el repo `diseno-apps`; los 5 estilos de antes siguen igual.

**Novedades de la 0.8.1:** al tocar un recordatorio se abre Semestre (antes podía enfocar otra de tus apps abierta en el navegador), y la copia sin internet ya no se dañaba si GitHub Pages respondía con un error.

**Novedades de la 0.8.0 · avisos al celular aunque la app esté cerrada**
- Un revisor en GitHub Actions manda los recordatorios de tus tareas a tu **ntfy**, con el mismo aviso que elegiste en cada una (a la hora, 15 min antes, 1 día antes…; sin hora, se cuenta desde las 8 a. m.).
- Por privacidad, el aviso lleva **solo el título** de la tarea y cuándo es (nada de descripción ni materia). Tocarlo abre Tareas. Las de prioridad 1 llegan con prioridad alta.
- Se configura en Ajustes → *Avisos al celular* y con dos secretos del repo (ver *Avisos al celular (una sola vez)* más abajo).

**Versión 0.6.0 · estilos y resumen de Tareas**

**Novedades de la 0.6.0 · estilos Gatitos y Tinta**
- Dos estilos nuevos en Ajustes → *Estilo*, cada uno con modo claro, oscuro y negro:
  - **Gatitos**: azul tinta, durazno y blanco, letras redondeadas (Fredoka y Nunito).
  - **Tinta**: blanco y negro, tarjetas blancas con contorno grueso y títulos en mayúsculas (Montserrat y Nunito).
- En los dos, la barra de arriba termina en **gotas de tinta** y un gato se asoma sobre la tarjeta principal; otro aparece al final de la página.
- Los gatos vienen de una colección de ilustraciones de uso libre (están en la carpeta de gatos, con su LEEME).
- Sereno, Daylight y Panel siguen igual.

- **Tres estilos** del sistema de diseño común de tus apps (Ajustes → Estilo): Sereno, Daylight y Panel, sincronizado entre dispositivos;
  el **modo** (automático, claro, oscuro o negro) sigue siendo de cada dispositivo. Reemplaza a las paletas.
- Arriba de **Tareas** (en *Todas*): la próxima entrega o parcial con la cuenta regresiva, y cuatro cifras: para hoy, atrasadas,
  próximos 7 días y PAPA (o promedio del semestre).

**Versión 0.4.2: las 3 fases completas**, con el módulo común de sincronización (el mismo de *Finanzas*, en `js/comun/`)
- **Historial y PAPA** (Notas → *Historial y PAPA*): PAPA, PA, créditos aprobados y cursados, promedio de cada periodo y gráfica de su evolución.
  Los semestres anteriores se agregan en bloque copiando las notas definitivas del SIA. Las materias repetidas se reconocen por su código.
- **Nota definitiva** de cada materia: se calcula sola cuando todos sus trabajos tienen nota, o la escribes tú (la del SIA manda).
  También hay materias *Aprobado/Reprobado* y canceladas.
- **Archivar** un semestre: pasa al historial y sigue siendo editable.
- **Tareas:** cosas por hacer agrupadas por día (Atrasadas, Hoy, Mañana…), con fecha escrita en palabras ("viernes 3pm", "15 dic"), prioridad 1–3, recordatorio y destino: Bandeja, tus listas propias o una materia.
- **Entregas y parciales:** una tarea de una materia se puede ligar a uno de sus trabajos. Cuando pones la nota en la tarea, aparece también en Notas.
- **Calendario:** vistas de mes, semana y día, con tareas y clases. Arrastra una tarea a otro día u otra hora; toca un hueco para crear una.
- **Horario:** clases semanales por materia (salón, tipo).
- **Recordatorios:** avisan con la app abierta o instalada y, con los **avisos al celular** activos, también por ntfy con la app cerrada. También puedes exportar un **.ics** al calendario del celular (Ajustes o Calendario).
- **Notas:** materias, trabajos con porcentaje, notas, créditos y promedio del semestre ponderado por créditos.
- Tema automático, claro, oscuro o negro (OLED), elegido en cada dispositivo, y 7 paletas.

**Actualizar desde la 0.1 o la 0.2:** reemplaza los archivos del repo `semestre-app` por los de esta carpeta (si subes por la web,
borra antes la carpeta `js/comun/` vieja). Al abrirla, tus datos y tu conexión con GitHub pasan solos al formato nuevo; si ya
habías sincronizado, el archivo de `semestre-datos` se reescribe una vez en el formato nuevo con tu misma contraseña.
Actualiza los dos dispositivos: una versión vieja ya no entiende el archivo nuevo.

## Avisos al celular (una sola vez)

1. **Secretos del revisor:** en `semestre-app` → *Settings → Secrets and variables → Actions* → *New repository secret*:
   - `SEMESTRE_TOKEN`: un token con **Contents: Read and write** sobre `semestre-datos` (sirve el mismo de la app).
   - `SEMESTRE_CLAVE`: tu contraseña de cifrado de Semestre.
2. **Tema:** en la app, Ajustes → *Avisos al celular*, escribe tu tema de ntfy (puede ser el mismo de Vigía; si ya lo pusiste en Notas, aparece un botón para usarlo) y toca **Enviar aviso de prueba**.
3. **Probar el revisor:** en `semestre-app` → *Actions* → *Avisos de Semestre* → *Run workflow*. Si todo está bien, el registro dice «Avisos mandados: 0» (o los que tocaban).
4. **Puntualidad (recomendado):** el horario de GitHub (cada 5 min) a veces se atrasa o se salta. Como en Vigía, crea en **cron-job.org** un trabajo cada 5 minutos que haga
   `POST https://api.github.com/repos/airktcher27/semestre-app/actions/workflows/avisar.yml/dispatches` con el cuerpo `{"ref":"main"}` y los encabezados
   `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`. El token necesita **Actions: Read and write** sobre `semestre-app`
   (puedes editar el token que ya usa cron-job.org para Vigía y añadirle `semestre-app`).

Cómo decide: cada recordatorio sale una sola vez, cuando llega su momento; si GitHub se atrasa, sale igual hasta 12 horas después. La primera vez que corre no manda los recordatorios viejos. Si cambias la fecha, la hora o el aviso de una tarea, vuelve a avisar en el nuevo momento; las tareas hechas no avisan. Lo que ya se mandó se guarda cifrado en `semestre-datos`. El repo es público, así que el registro de cada ejecución solo dice cuántos avisos salieron.

## Publicarla (una sola vez)

1. **Repo de la app (público):** crea en GitHub el repo `semestre-app` y sube todo el contenido de esta carpeta a la raíz.
2. **GitHub Pages:** en `semestre-app` → *Settings → Pages* → *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
   La app queda en `https://TU-USUARIO.github.io/semestre-app/`.
3. **Repo de datos (privado):** crea `semestre-datos` como **Private**. Márcalo para crear un README, así la rama `main` existe desde el principio.
4. **Token:** *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*
   - *Repository access:* **Only select repositories** → `semestre-datos`
   - *Permissions → Repository permissions → Contents:* **Read and write**
5. Abre la app → **Conectar** → tu usuario, `semestre-datos` y el token. Luego te pide crear una **contraseña de cifrado**.
   En el celular haces lo mismo y escribes **la misma contraseña**.

> La contraseña cifra los datos antes de subirlos. Si la pierdes, no hay forma de abrir lo que está en GitHub
> (lo que tengas en el dispositivo sigue ahí, y puedes descargar un respaldo .json desde Ajustes).
> En cada dispositivo queda guardada de forma protegida (no se puede leer), así que no se vuelve a pedir.

**Cómo se sincroniza:** cada tarea, materia, clase y lista es un registro aparte. Si cambias cosas distintas en el PC y en el
celular (aunque sea sin internet), se conservan las dos; si cambias la misma cosa, gana el cambio más reciente.
Cada sincronización queda como una versión en el repo de datos, y cada 30 días se limpia el historial viejo para que no crezca.

En el celular puedes instalarla como app desde el menú del navegador: *Agregar a la pantalla principal*.

## Cómo se calcula

- **Acumulada:** suma de (nota × porcentaje). Es lo que ya llevas asegurado sobre 5,0.
- **Sobre lo evaluado:** la acumulada dividida entre el porcentaje ya calificado. Muestra cómo te va en lo que te han calificado.
- **Promedio del semestre:** el "sobre lo evaluado" de cada materia, ponderado por sus créditos. Solo cuentan las materias que ya tienen alguna nota.
- **Colores:** verde si vas en la nota para aprobar o por encima (3,0 por defecto, se cambia en Ajustes), amarillo si estás hasta 0,3 por debajo y rojo si estás más abajo.

Las notas se escriben con coma o punto (`4,5` o `4.5`). Escribir `45` también se entiende como 4,5.

**PA y PAPA** siguen el Estatuto Estudiantil (Acuerdo 008 de 2008):
- Notas en décimas: las centésimas de 5 o más suben a la décima siguiente.
- **PA:** la última nota definitiva de cada asignatura, ponderada por créditos.
- **PAPA:** todas las notas definitivas (incluidas las de materias perdidas y repetidas), ponderadas por créditos.
- Las materias en curso, las *Aprobado/Reprobado* y las canceladas no entran en ninguno de los dos.

Para trámites, la cifra oficial es la del SIA.

## Estructura

```
index.html
css/estilos.css
js/app.js            ← arranque, pestañas, sincronización y ajustes
js/nucleo.js         ← estado y utilidades compartidas
js/vistas/           ← pestañas: tareas.js, calendario.js, notas.js, historial.js
js/componentes/      ← editor de tareas y menús flotantes
js/calculos.js       ← cálculos de notas (probados por separado)
js/fechas.js         ← fechas en español: "mañana", "viernes 3pm", "15 dic"… (probado)
js/ics.js            ← exportación a calendario (probado)
js/recordatorios.js  ← avisos
js/comun/            ← MÓDULO COMÚN (idéntico en Finanzas). Ver js/comun/LEEME.md
js/registros.js      ← cómo se parte Semestre en registros para sincronizar
js/legado.js         ← migración desde 0.1/0.2 (se puede quitar cuando todo esté en 0.3)
sw.js, manifest.webmanifest, img/   ← funcionamiento sin internet e instalación
```

### Usar el módulo común en otra app

Copia la carpeta `js/comun/` tal cual y sigue `comun/LEEME.md`.
