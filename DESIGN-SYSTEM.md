# Sistema de diseño

Antes de escribir estilos en una pantalla, busca aquí. Un estilo local solo se justifica para la disposición propia de esa pantalla.

## Dónde está cada cosa

| Archivo                      | Contenido                                                                   |
| ---------------------------- | --------------------------------------------------------------------------- |
| `src/styles/_tokens.scss`    | Colores (claro y oscuro), espaciado, tipografía, radios, alturas de control |
| `src/styles/_base.scss`      | Elementos base y foco visible                                               |
| `src/styles/_buttons.scss`   | Botones                                                                     |
| `src/styles/_forms.scss`     | Controles, formularios y filtros                                            |
| `src/styles/_tables.scss`    | Tablas                                                                      |
| `src/styles/_surfaces.scss`  | Tarjetas, KPI, listas de datos y diálogos                                   |
| `src/styles/_feedback.scss`  | Títulos, avisos y ayudas                                                    |
| `src/styles/_utilities.scss` | Utilidades (`.visually-hidden`)                                             |

Nunca escribas colores a mano: usa un token. Espaciado: `--space-1` a `--space-8`.

## Componentes (`src/app/shared`)

| Necesidad                                       | Usa                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| Título y acciones de página («Volver», «Nuevo») | `app-page-header`, acciones con `actions`                              |
| Tabla                                           | `app-data-table`                                                       |
| Paginación                                      | `app-pagination`                                                       |
| Campo de formulario con errores                 | `app-form-field`                                                       |
| Confirmación                                    | `app-confirm-dialog`                                                   |
| Indicador (KPI)                                 | `<div app-stat-card label="…" icon="…">` dentro de `<dl class="kpis">` |
| Estado                                          | `app-status-badge` (siempre con texto)                                 |
| Carga                                           | `app-skeleton`                                                         |
| Error del API                                   | `app-api-error-notice`                                                 |
| Exportar                                        | `app-export-button`                                                    |
| Icono                                           | `app-icon` (decorativo; el botón lleva `aria-label`)                   |

## Clases

| Clase                                                         | Uso                                       |
| ------------------------------------------------------------- | ----------------------------------------- |
| `.btn`                                                        | Acción principal; una por zona            |
| `.btn--secondary`                                             | El resto de las acciones                  |
| `.btn--danger`                                                | Acciones destructivas                     |
| `.btn--sm`                                                    | Compacto (dentro de tablas es automático) |
| `.form`, `.form--wide`, `.form__actions`                      | Formulario en columna y sus botones       |
| `.field`, `.field--narrow`                                    | Etiqueta sobre control                    |
| `.filters`, `.filters__field`, `.filters__check`              | Barra de filtros                          |
| `.card`, `.section-title`                                     | Superficie y su título                    |
| `.data-list`                                                  | Pares etiqueta y valor (`dl`)             |
| `.dialog`, `.dialog--lg`, `.dialog__form`, `.dialog__actions` | `<dialog>` nativo                         |

## Orden de las acciones

- Diálogos: alineadas a la derecha.
- Formularios de página: a la izquierda, la principal primero.

## Crear un componente nuevo

Solo cuando lo use una segunda pantalla. Va en `shared/ui`, consume tokens, expone `input()`/`output()` y trae su prueba.
