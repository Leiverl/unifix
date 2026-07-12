# Flujo De Pruebas Por Rol

Guia de validacion completa para probar UniFix TI de punta a punta antes de la presentacion del concurso.

## URLs

- Web: `http://localhost:3001/login`
- Backend: `http://localhost:3002/api`
- Swagger: `http://localhost:3002/api/docs`

## Credenciales Demo

- `admin@unifix.com` / `123456`
- `tec1@unifix.com` / `123456`
- `tec2@unifix.com` / `123456`
- `est1@unifix.com` / `123456`
- `est2@unifix.com` / `123456`

## Orden Recomendado De Prueba

1. Entrar como estudiante y crear una incidencia.
2. Entrar como tecnico y tomar/resolver la incidencia.
3. Entrar como admin y revisar/cerrar la incidencia.

## Flujo Completo: Estudiante

### 1. Login

1. Ir a `/login`.
2. Iniciar sesion con `est1@unifix.com`.

Resultado esperado:

- Se carga el dashboard del estudiante.
- La navegacion es limitada.
- No aparecen `Radar`, `Equipo` ni `QR`.

### 2. Dashboard

1. Revisar metricas personales.
2. Confirmar que la vista habla de reportes propios.

Resultado esperado:

- Ve sus tickets.
- Ve sus puntos, nivel o ranking.
- No ve metricas operativas globales.

### 3. Rutas Restringidas

1. Abrir manualmente `/analytics`.
2. Abrir manualmente `/users`.
3. Abrir manualmente `/qrcodes`.

Resultado esperado:

- Debe ser redirigido.
- No debe poder entrar a esas paginas.

### 4. Espacios

1. Entrar a `Espacios`.
2. Seleccionar varias aulas.
3. Revisar el mapa y los activos.

Resultado esperado:

- El mapa carga correctamente.
- Los activos son seleccionables.
- No aparecen acciones administrativas.

### 5. Crear Incidencia

1. Ir al flujo de reporte.
2. Seleccionar aula.
3. Seleccionar activo.
4. Ingresar titulo y descripcion.
5. Enviar el ticket.

Resultado esperado:

- El ticket se crea sin error.
- El ticket aparece en `Incidentes`.

### 6. Mis Incidentes

1. Entrar a `Incidentes`.
2. Buscar el ticket creado.
3. Abrir el detalle.

Resultado esperado:

- Solo ve sus propios tickets.
- Ve estado, prioridad, aula, activo y fecha.
- No aparecen botones de gestion como `Tomar incidencia`, `Marcar como resuelto` o `Cerrar incidente`.

### 7. Gamificacion

1. Entrar a `Impulso`.
2. Revisar ranking y posicion.

Resultado esperado:

- La pagina carga.
- No hay errores de permisos.

## Flujo Completo: Tecnico

### 1. Login

1. Cerrar sesion.
2. Iniciar sesion con `tec1@unifix.com`.

Resultado esperado:

- Aparecen `Centro`, `Espacios`, `Incidentes`, `Radar`, `Impulso` y `QR`.
- No aparece `Equipo`.

### 2. Dashboard

1. Revisar KPIs.
2. Confirmar que ve datos operativos.

Resultado esperado:

- Ve metricas globales.
- Ve tendencias y actividad operativa.

### 3. Incidentes

1. Entrar a `Incidentes`.
2. Buscar el ticket creado por el estudiante.
3. Abrirlo.

Resultado esperado:

- Ve el detalle del incidente.
- Si esta en `OPEN`, aparece `Tomar incidencia`.

### 4. Tomar Incidencia

1. Presionar `Tomar incidencia`.

Resultado esperado:

- El estado cambia a `IN_PROGRESS`.
- El ticket queda asignado al tecnico actual.

### 5. Resolver Incidencia

1. Presionar `Marcar como resuelto`.

Resultado esperado:

- El estado cambia a `RESOLVED`.

### 6. Radar Analitico

1. Entrar a `Radar`.

Resultado esperado:

- Carga sin redireccion.
- Muestra KPIs, tendencias, top de activos y predicciones.

### 7. QR

1. Entrar a `QR`.
2. Esperar a que carguen los QR.
3. Probar `Descargar`.
4. Probar `Imprimir`.

Resultado esperado:

- Los QR se visualizan.
- La descarga funciona.
- No hay `401` en backend por carga de QR.

### 8. Espacios

1. Entrar a `Espacios`.
2. Descargar un QR desde esta vista.

Resultado esperado:

- La descarga funciona sin error.
- El mapa y los activos siguen operativos.

### 9. Ruta Restringida

1. Intentar abrir `/users`.

Resultado esperado:

- Debe redirigir.
- No debe permitir acceso.

## Flujo Completo: Admin

### 1. Login

1. Cerrar sesion.
2. Iniciar sesion con `admin@unifix.com`.

Resultado esperado:

- Ve todas las secciones: `Centro`, `Espacios`, `Incidentes`, `Radar`, `Equipo`, `Impulso` y `QR`.

### 2. Dashboard

1. Revisar metricas globales.
2. Revisar la distribucion del layout.

Resultado esperado:

- Todo carga correctamente.
- No hay bloques vacios ni cortes raros.

### 3. Incidentes

1. Entrar a `Incidentes`.
2. Buscar el ticket dejado en `RESOLVED` por el tecnico.
3. Abrirlo.

Resultado esperado:

- Ve el detalle completo.
- Aparece `Cerrar incidente` si esta en `RESOLVED`.

### 4. Cerrar Incidencia

1. Presionar `Cerrar incidente`.

Resultado esperado:

- El estado cambia a `CLOSED`.

### 5. Equipo

1. Entrar a `Equipo`.

Resultado esperado:

- Carga la vista de usuarios.
- Se muestran admins, tecnicos y estudiantes.
- Los roles y estados son correctos.

### 6. Radar

1. Entrar a `Radar`.

Resultado esperado:

- Carga completa sin restricciones.
- Los datos son consistentes con los tickets del sistema.

### 7. QR

1. Entrar a `QR`.
2. Descargar varios codigos.

Resultado esperado:

- Los QR cargan correctamente.
- No hay errores de autenticacion.

### 8. Espacios

1. Entrar a `Espacios`.
2. Recorrer aulas.
3. Descargar QR.

Resultado esperado:

- El mapa funciona.
- Los activos se pueden seleccionar.
- La descarga de QR responde correctamente.

### 9. Gamificacion

1. Entrar a `Impulso`.

Resultado esperado:

- Cargan ranking estudiantil y tecnicos destacados.

## Checklist De Permisos

### Estudiante

Puede:

- iniciar sesion
- ver dashboard personal
- ver espacios
- crear tickets
- ver sus tickets
- ver gamificacion

No puede:

- ver analytics
- ver users
- ver qrcodes
- cambiar estados de tickets

### Tecnico

Puede:

- ver dashboard operativo
- ver tickets operativos
- tomar tickets
- resolver tickets
- ver analytics
- ver qrcodes
- ver espacios
- ver gamificacion

No puede:

- ver users

### Admin

Puede:

- ver todas las secciones
- cerrar tickets
- ver usuarios
- ver analytics
- ver qrcodes

## Prueba End-To-End Ideal

1. `est1@unifix.com` crea un ticket nuevo.
2. `tec1@unifix.com` toma el ticket y lo resuelve.
3. `admin@unifix.com` lo cierra y valida el sistema.

## Verificaciones Visuales

- No debe haber scroll horizontal extraño.
- Las tablas deben ser usables en movil y desktop.
- Los QR deben cargar y descargarse.
- El mapa de aulas no debe romper el layout.
- Los botones de gestion deben cambiar segun rol y estado.

## Criterio De Aprobacion

La prueba se considera completa si:

1. El estudiante puede crear y seguir una incidencia.
2. El tecnico puede tomarla y resolverla.
3. El admin puede revisarla y cerrarla.
4. Las rutas restringidas bloquean correctamente segun rol.
5. QR, analytics, gamificacion y espacios funcionan sin errores.
