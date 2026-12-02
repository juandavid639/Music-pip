# Mis ajustes del ecualizador (la tanda AS)

La mejora 4 de la lista. **La decisión que lo hace pequeño**: un ajuste
propio no es un formato nuevo de ecualizador, es **un nombre y cinco
números**. «Usar» uno escribe esos números en la clave de siempre (como «A mi
gusto»), así que el grafo de audio, la memoria por canción y el interruptor
no cambian ni una línea. El nombre solo sirve para nombrar lo que suena.
`Ecualizador.propioDe` busca si los números que suenan coinciden con uno
guardado, y el botón del ecualizador de la ventana dice su nombre. Si se
mueve un deslizador, deja de coincidir y vuelve a decir «ajuste propio», que
es lo honesto.

- Clave nueva `equalizerCustom`: lista de `{ nombre, valor }`, de serie
  vacía. Se clasifica como preferencia «que se aplica» en el censo, porque
  cambia lo que dice la ventana. Viaja sola en el archivo de exportar (tanda
  AJ) y entra saneada al importar.
- `normalizarPropios` es pura y está en `shared/ecualizador.js` con el resto
  de lo que define un ecualizador válido. Tira lo que no sea un nombre con
  texto y cinco números, **acota** lo que se pase de rango (la misma regla
  que el ecualizador de siempre; mi primera prueba esperaba que se tirara, y
  la equivocada era la prueba), recorta el nombre a 24 letras, hace que el
  último con el mismo nombre sobrescriba y deja como mucho 8.
- Preferencias tiene un bloque **Mis ajustes** al pie de la tarjeta del
  ecualizador, fuera de las bandas a propósito: esas se esconden con el
  ecualizador apagado, y la lista tiene que servir para encenderlo. Para
  guardar hace falta algo encendido y un nombre; con 8 guardados solo se
  puede sobrescribir uno. Usar pasa por `clavesEcualizador`, la misma regla
  que `save()`. Borrar no pide confirmación (se deshace volviendo a guardar).
- La prueba de reglas CSS huérfanas pone la página en el estado «con un
  ajuste guardado y en uso», como ya hacía con los `<details>`, en vez de
  perdonar `.ytmpip-borrar`. La prueba de «valores válidos» de
  `settings.test.js` incluye la lista. Una mutación vieja de mandos se
  reapuntó, porque la línea que vigilaba se partió en dos.

Visto en el panel con una página de usar y tirar (borrada después).
`tests/unit/ecualizador-propios.test.js`: 14 pruebas. Mutación
(`tools/mutar/mutar-tanda-as.js`): 9 de 9, exactas.
