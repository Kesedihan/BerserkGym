# Referencia de fuerza de BerserkGym

`openpowerlifting-strength-reference.json` contiene percentiles agregados a partir de la descarga `openipf-latest.zip` de OpenPowerlifting, actualizada el 21 de noviembre de 2026 (revisión `fb43e52f36b4c573c2073566728a3d80a967fe27`).

La tabla se generó con `backend/scripts/generate_openpowerlifting_reference.py`. Incluye resultados `SBD` (sentadilla, banca y peso muerto) en categoría `Raw`, con sexo M/F, edad y peso corporal conocidos, y los tres levantamientos exitosos. Agrupa por edad (18–39, 40–49, 50–59, 60–69 y 70+), intervalos de peso de 10 kg y ejercicio. Solo conserva cohortes con al menos 100 resultados; sus cortes son los percentiles 20, 50, 80 y 95.

Al entrenar, BerserkGym estima el 1RM con Epley para series de 1 a 10 repeticiones de los tres ejercicios patrón. La pantalla muestra ese resultado relativo al peso corporal y, cuando hay datos suficientes y el usuario configuró año de nacimiento y categoría de referencia, indica su tramo percentil frente a los resultados de competencia de la cohorte. Es una comparación orientativa: una serie de entrenamiento y un intento válido de competencia no son exactamente equivalentes.

La estatura no entra en este cálculo. El mapa de ocho grupos musculares conserva su progreso por volumen histórico y se identifica por separado; no representa una clasificación de fuerza máxima.

OpenPowerlifting declara sus datos de competencia en dominio público. Atribución recomendada:

> Datos de referencia: OpenPowerlifting, https://www.openpowerlifting.org. Descargas: https://openpowerlifting.gitlab.io/opl-csv/.

## Regenerar

Descarga `openipf-latest.zip` desde <https://openpowerlifting.gitlab.io/opl-csv/bulk-csv.html> y ejecuta:

```powershell
python backend\scripts\generate_openpowerlifting_reference.py "$env:TEMP\openipf-latest.zip" backend\src\main\resources\data\openpowerlifting-strength-reference.json
```

Revisa y actualiza la fecha y revisión indicadas arriba al regenerar la referencia.
