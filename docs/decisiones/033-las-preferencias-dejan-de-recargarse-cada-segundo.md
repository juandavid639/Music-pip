# Las preferencias dejan de recargarse cada segundo (la tanda S: primera tanda salida de una auditoría)

La auditoría del 2026-09-28 sobre la 1.0.1 encontró un fallo que llevaba
ahí desde que existe la ventana de respaldo, y que ninguna prueba podía ver
porque ninguna preguntaba por él. La lista de exclusiones de
`src/shared/settings.js` (`CLAVES_QUE_SE_APLICAN`) decidía qué cambios de
storage hacen que las preferencias se relean y se vuelvan a aplicar, y se
había razonado clave por clave… para las tres anotaciones que alguien
recordó. Se le escapaban las dos que escribe el service worker, y una de
ellas era la peor posible: `lastKnownState`.

**La cadena.** El content script manda el estado al service worker cada
vez que cambia su firma, y la firma lleva `Math.floor(currentTime)`: una
vez por segundo mientras suena música. El service worker lo guarda en
`lastKnownState`, eso dispara `storage.onChanged` en todas las pestañas
soportadas, y cada una hacía `load()` —leer TODAS las claves, las 200
canciones del ecualizador incluidas— y `notify()`, con lo que la ventana
volvía a aplicar tema, variables CSS y ecualizador. Para quedarse
exactamente igual, sesenta veces por minuto.

**El arreglo** es añadir las dos claves a la lista, que ahora es una
lista con nombre (`CLAVES_QUE_NO_SE_APLICAN`) en vez de un filtro de
`&&` encadenados. Se pensó en darle la vuelta y hacer una lista blanca, y
se descartó a sabiendas: olvidar una anotación cuesta recargas de más (lo
que pasó), olvidar una preferencia en una lista blanca costaría un ajuste
que deja de aplicarse en vivo sin que nadie lo note. El segundo olvido es
más silencioso que el primero.

**Lo que impide que vuelva a pasar** no es la línea arreglada sino el
censo de `tests/unit/settings-recargas.test.js`: una tabla que clasifica
TODAS las claves de `STORAGE_KEYS` como preferencia o como anotación, y
una prueba que cae si aparece una clave sin clasificar. Quien añada la
próxima tiene que decidir por escrito qué es. Otra prueba recorre la
tabla y comprueba que cada clave hace lo que dice su fila.

**La política de privacidad, de paso.** La misma auditoría vio que
`tienda/politica-de-privacidad.html` prometía dos cosas que no eran
ciertas: que los datos se podían borrar «restaurando los valores de
fábrica» en Preferencias (ese botón no existe) y que lo que se lee de la
página «no se registra» (se guardan en local `lastKnownState` —título,
artista, carátula, letra y cola— y la memoria del ecualizador por canción,
hasta 200 pares título/artista). Ahora enumera las tres cosas que se
guardan, en los dos idiomas, y dice cómo se borran de verdad: la
chincheta para cada canción y la desinstalación para todo. La
declaración de datos de la ficha (sección 6) sigue siendo «no se
recopila nada»: la Chrome Web Store llama recopilar a transmitir fuera
del equipo, y nada sale de él.

**Las pruebas**: 5 nuevas en `settings-recargas.test.js`, verdes. Por
decisión del autor se corrió solo ese archivo, no la suite entera (que
queda para antes de empaquetar la próxima versión): el recuento total
esperado es 896, pero NO SE HA CONTADO.

**La mutación** (`tools/mutar/mutar-recargas.js`): 4 mutantes, todos muertos,
**2/1/1/2 exactos** contra la predicción fijada por escrito en la cabecera
del script antes de correrlo. El primer mutante es, letra por letra, el
código de la 1.0.1: la prueba de regresión cae con él. Ningún mutante
tumba el censo, y es lo esperado: el censo no vigila esta lista sino
`STORAGE_KEYS`, y ninguna mutación de aquí añade una clave. NO MEDIDO en
vivo: cuánto se nota el ahorro en un navegador real; lo que se ha medido
es que las lecturas de storage por segundo de música pasan de una a cero.
