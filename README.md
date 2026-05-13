# Matriz de Riesgos SST - Metrologia

App HTML local para visualizar la hoja `Metrologia` del archivo `Matriz de Peligros y Evaluación de Riesgo para la SST 2.xlsx`.

## Publicacion en GitHub Pages

La app queda publicada desde la rama `main` con GitHub Actions.

URL esperada:

```text
https://m3tr0l0giadisal-bot.github.io/Matriz-ISO-45001---Riesgos-SST/
```

## Abrir

Abrir `index.html` en el navegador.

## Alcance

La app usa solo la hoja `Metrologia` y muestra:

- indicadores por nivel de riesgo;
- filtros por actividad, tipo de peligro, nivel y emergencia;
- ranking de riesgos con mayor valoracion;
- controles existentes por categoria A-G;
- tabla detallada de peligros, riesgos y acciones.

Los datos estructurados estan en `data/matriz-metrologia.js`.
