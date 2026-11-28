# TP 13 - Buscar y consultar reservas desde la web y la API

## 1. Origen

Segui con el TP 12 terminado y lo copie como `tp-13-salas-consultas-web-mongodb`, sin `.git`, `node_modules` ni mi `.env`. Cambie el nombre en `package.json` y `package-lock.json` y la base en `.env.example` (ahora `reservas_salas_u13`, coleccion `reservas`). Host, opciones y DNS siguen igual. El CRUD, los formularios, `GET /api/reservas` y `GET /api/reservas/:id` conservan sus contratos.

Lo nuevo: busqueda por parte del nombre del estudiante, filtro exacto por sala, orden y paginas, tanto desde la web (`GET /reservas`) como desde la API (`GET /api/reservas/consulta`). Las dos entradas usan la misma funcion de criterios y el mismo metodo del servicio.

## 2. Instalacion

Versiones: Node.js COMPLETAR (`node -v`), npm COMPLETAR (`npm -v`), Express 4, Mongoose 9, Atlas Free M0 (COMPLETAR: confirmar).

1. `npm ci`
2. `copy .env.example .env` (Windows) o `cp .env.example .env`
3. Poner mi URI de Atlas en `.env` con la base `reservas_salas_u13`. El `.env` no se entrega.
4. `npm run check`
5. `node --env-file=.env scripts/comprobar-conexion.js`
6. `node --env-file=.env src/index.js`

Variables de `.env.example`: `PORT`, `NODE_ENV` y `MONGODB_URI` (con marcadores, sin datos reales).

## 3. Criterios permitidos

| Criterio | Regla |
| --- | --- |
| `q` | Fragmento literal del nombre del estudiante; se recorta con trim; vacio = todos; maximo 60 caracteres; ignora mayusculas pero no tildes |
| `sala` | Igualdad exacta despues de trim; vacia = todas; maximo 80 caracteres |
| `orden` | `estudiante` (por defecto), `personas-asc` o `personas-desc`; desempate por `_id`; vacio es invalido |
| `pagina` | Entero de 1 a 1000 (por defecto 1) |
| `limite` | Entero de 1 a 20 (por defecto 2) |

Se rechazan (400) parametros repetidos, valores que no sean texto (por ejemplo `q[$ne]=x`), claves desconocidas (`select`, `$where`, etc.) y valores fuera de rango o no enteros.

## 4. Rutas y contratos

| Ruta | Respuesta |
| --- | --- |
| `GET /api/reservas/consulta` | 200 con `{ datos, pagina, limite, total, paginas }`; 400 JSON si hay un criterio invalido |
| `GET /reservas` | 200 con la pagina HTML (formulario de busqueda, fichas, Anterior/Siguiente); 400 con la pagina de error general si hay un criterio invalido |
| `GET /api/reservas` | Sin cambios (el de la unidad 10: sala, orden, pagina, limite) |
| `GET /api/reservas/:id` | Sin cambios |

- Una consulta sin coincidencias o una pagina valida fuera del resultado responde 200 (nunca 404).
- En `src/rutas/api-reservas.js` la ruta `/consulta` esta declarada **antes** de `/:id`, si no Express tomaria "consulta" como un ID.
- El paso 1 (solo busqueda, sin paginas) lo hice junto con el paso 2, asi que `/consulta` devuelve directamente el objeto final con `datos`, `pagina`, `limite`, `total` y `paginas`.

Como esta hecho:

- `src/servicios/criterios-reservas.js`: `leerCriterios(query)` valida todo y devuelve `{ q, sala, orden, pagina, limite }` (lanza `ErrorEntrada` si algo esta mal); `escaparTexto` escapa los signos especiales.
- `src/servicios/reservas.js`: `buscar(criterios)` arma el filtro, cuenta con `countDocuments(filtro)`, busca con el mismo filtro y encadena `select`, `sort`, `skip`, `limit` y `lean`. `consultar` (unidad 10) y las escrituras siguen ahi.
- `src/controladores/api-reservas.js`: `consultar` devuelve el objeto completo como JSON.
- `src/controladores/reservas.js`: `listarReservas` ahora usa `buscar`; entrega `datos` a las fichas y los metadatos a la vista, y arma los enlaces con `URLSearchParams`.
- `views/reservas/lista.ejs`: formulario GET (`q`, `sala`, `orden`, `limite`), boton Buscar, enlace Limpiar y la paginacion.
- `views/error.ejs`: agregue un enlace "Ir al listado".

En el formulario web no se envia `pagina`, asi que cada nueva busqueda vuelve a la pagina 1. Anterior y Siguiente conservan `q`, `sala`, `orden` y `limite`. Si el total es 0 muestra "No hay coincidencias" con un enlace para limpiar; si el total es mayor que 0 pero la pagina esta vacia, avisa que esta fuera de resultados y ofrece la primera pagina con los mismos criterios. Anterior y Siguiente solo aparecen cuando corresponde.

## 5. Busqueda vs. filtro

- **Filtro por sala**: igualdad exacta. `Sala Norte` solo trae reservas cuya sala es exactamente `Sala Norte`.
- **Busqueda por `q`**: coincide con un pedazo del nombre (por ejemplo `ana` trae Ana Alba y tambien Ana Diana) y no distingue mayusculas. No reemplaza al filtro: se pueden combinar.
- **Literal**: el texto de `q` se escapa en el servidor antes de usarlo en la expresion regular, asi que `+`, `[`, `.*`, `(` y similares son texto normal. `q=A+B` encuentra `Carla (A+B)`, y `q=[` o `q=.*` dan cero resultados sin error.
- El filtro lo construye el servidor con los criterios ya validados. `req.query` nunca se pasa directo a MongoDB, no se aceptan operadores de la URL y nada se filtra en el navegador.

## 6. Datos de practica

Si la base esta vacia, crear desde el formulario de alta (sin duplicar si ya existen):

| Estudiante | Email | Sala | Personas |
| --- | --- | --- | --- |
| maria jose | majo@gmail.com | Sala Norte | 2 |
| sofia contrera | sofia@yahoo.com | Sala Sur | 5 |
| valeria pachado | valeria@gmail.com | Sala Norte | 5 |
| abigail | abi@gmail.com | Sala Sur | 2 |
| milena | mile@gmail.com | Sala Sur | 2 |
| lucas | luquita@gmail.com | Sala Multimedia | 3 |

IDs: `6b0b05547d80aae6cd9e03bf` (maria jose), `6b0b058d7d80aae6cd9e03c0` (sofia contrera), `6b0b06917d80aae6cd9e03c1` (valeria pachado), `6b0b06f67d80aae6cd9e03c2` (abigail), `6b0b071c7d80aae6cd9e03c3` (milena), `6b0b073b7d80aae6cd9e03c4` (lucas). Si agrego un dato extra y cambia algun conteo lo anoto aca: sin datos extra permanentes (los conteos actuales dan 6 en total: 2 en Sala Norte, 3 en Sala Sur y 1 en Sala Multimedia).

## 7. Como repetir las pruebas

En `postman/` hay una coleccion opcional **TP 13 - Reservas** (sin credenciales) con `base_url` e `id`. Todas son GET, Body en none y los criterios van en Params (una fila por criterio; Postman codifica los valores).

Resultados esperados con los seis datos de arriba (la columna "observado" la completo cuando pruebo):

| Caso | Esperado | Observado |
| --- | --- | --- |
| Sin Params | 200, total 6, pagina 1, limite 2, paginas 3, dos fichas | COMPLETAR |
| `q=ana` | total 4 | COMPLETAR |
| `q=ana` + `sala=Sala Norte` | total 3 | COMPLETAR |
| ... + `orden=personas-asc`, pagina 1, limite 2 | personas 1 y 2 | COMPLETAR |
| ... pagina 2 | personas 3, mismo total | COMPLETAR |
| Misma consulta en web y API | mismas reservas (comparar IDs) | COMPLETAR |
| Pagina 2 en el navegador, cambiar busqueda y enviar | vuelve a pagina 1; Siguiente conserva criterios | COMPLETAR |
| Limpiar | sin criterios, limite 2 | COMPLETAR |
| `q=A+B` | una ficha (Carla) | COMPLETAR |
| `q=[` y `q=.*` | cero, sin errores | COMPLETAR |
| `q=ZZZsincoincidencias` | total 0, paginas 0, `datos` vacio; web con mensaje y criterios | COMPLETAR |
| `q=ana`, `Sala Norte`, pagina 3, limite 2 | `datos` vacio, total 3, paginas 2; web ofrece primera pagina | COMPLETAR |
| `pagina=0`, `pagina=1.5`, `limite=21`, orden inventado, dos `q`, campo desconocido | API 400 JSON; web 400 HTML; luego una entrada valida se recupera | COMPLETAR |
| `q` y `sala` vacios / `sala=Inexistente` / `orden` vacio | todas / 200 y total 0 / 400 | COMPLETAR |
| `GET /api/reservas` y `GET /api/reservas/:id` | siguen igual | COMPLETAR |
| Alta, edicion completa, cambio parcial y borrado sobre una reserva extra | funcionan; los seis datos siguen | COMPLETAR |
| Reinicio y repetir una consulta | mismo resultado | COMPLETAR |

Capturas o respuestas guardadas (misma consulta web y API, pagina siguiente con criterios, caso literal, sin coincidencias, fuera de rango, error, CRUD): COMPLETAR (nombres de archivo). `npm run check`: COMPLETAR.

## 8. Notas

- En mi servicio el archivo se llama `src/servicios/reservas.js` y las rutas de la API `src/rutas/api-reservas.js` (el enunciado usa `reservas-mongo.js` y `reservas-api.js`); el contenido es el que pide la consigna.
- En un error de criterios la web usa la pagina de error general con un mensaje seguro y enlace al listado, y no conserva el texto invalido en el formulario.
- No se agregaron autenticacion, entidades nuevas, indices, `fetch` en el frontend ni librerias.
- No hay secretos en el proyecto: `.env` y `node_modules` estan en `.gitignore`.
