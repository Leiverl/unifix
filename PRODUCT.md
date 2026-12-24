# UniFix TI — Producto

## Qué es

Plataforma de gestión de incidentes y activos de la **Facultad de Ingeniería Civil (FIC) — UTMACH**. Permite reportar fallas sobre activos concretos (computadoras, sillas, proyectores, pizarras, equipos), seguir su atención y analizar la operación del campus.

## Audiencia y roles

| Rol | Necesidad principal | Acceso |
|---|---|---|
| **Estudiante** | Reportar una incidencia en el activo exacto y seguir su estado | Inicio, Aulas, Incidentes, Logros |
| **Técnico** | Ver la cola completa, tomar/resolver/cerrar tickets y revisar analítica | + Analítica, Códigos QR |
| **Administrador** | Gestionar usuarios, asignar técnicos, administrar aulas/layout y ver analítica | Todo |

## Flujos clave

1. **Reportar incidencia:** elegir aula/laboratorio → seleccionar activo en el mapa → describir el problema (con síntomas rápidos y sugerencia de prioridad por IA) → abrir ticket.
2. **Atender incidentes:** tablero kanban por etapa (Abierto → En progreso → Resuelto → Cerrado), detalle con asignación técnica y acciones según estado.
3. **Espacios:** mapa visual de cada aula por filas/columnas con estado de cada activo; edición de layout (mover, redimensionar malla, autoordenar) para admin/técnico.
4. **Analítica:** KPIs, actividad de incidentes, activos con más tickets y predicción simple.
5. **Códigos QR:** descarga/impresión del QR por aula para abrir su mapa y reportar sin fricción.
6. **Logros y usuarios:** ranking por puntos/insignias y directorio de cuentas.

## Verdad técnica y restricciones

- Web Next.js 15 en export estático + API NestJS en `/api` (mismo origen) + PostgreSQL gestionado en **AWS Amplify Gen 3, plan Basic ($0/mes)**.
- **Sin WebSockets:** tickets y notificaciones se actualizan por polling (~20 s). No prometer tiempo real instantáneo.
- La gamificación **no otorga puntos automáticamente** hoy: el ranking ordena los puntos guardados en cada perfil. No prometer reglas de puntos inexistentes.
- Los datos son de demostración (seed: 5 usuarios, 6 edificios, 34 aulas, 1159 activos, 38 tickets); cuentas demo con contraseña `123456`.
- Idioma de la interfaz: español (Ecuador), con tildes correctas y sin anglicismos innecesarios.
- La web arranca con fondo blanco y permite cambiar a Niebla o Grafito; la preferencia vive en `localStorage` (`unifix-theme`).
