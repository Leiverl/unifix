import pg from 'pg';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const { Pool } = pg;

async function main() {
  const DATABASE_URL = process.env.DATABASE_URL;
  const hasPgEnv = process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE;
  if (!DATABASE_URL && !hasPgEnv) {
    console.error('DATABASE_URL or PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE required');
    process.exit(1);
  }

  const pool = new Pool({
    ...(DATABASE_URL ? { connectionString: DATABASE_URL } : {}),
    max: 1,
    connectionTimeoutMillis: 15000,
    ssl: { rejectUnauthorized: false },
  });
  const client = await pool.connect();
  console.log('Connected. Seeding FIC UTMACH data...\n');

  const password = await bcrypt.hash('123456', 10);

  // ============ USERS ============
  console.log('--- USERS ---');
  const users = [
    { email: 'admin@unifix.com', name: 'Ing. Admin FIC', role: 'ADMIN' },
    { email: 'tec1@unifix.com', name: 'Elvis Sánchez Rogel', role: 'TECHNICIAN' },
    { email: 'tec2@unifix.com', name: 'Ronald Elizalde', role: 'TECHNICIAN' },
    { email: 'est1@unifix.com', name: 'Juan Estudiante', role: 'STUDENT' },
    { email: 'est2@unifix.com', name: 'María Estudiante', role: 'STUDENT' },
  ];
  const userIds = {};
  for (const u of users) {
    const r = await client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, $4::"Role") ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`, [u.email, password, u.name, u.role]);
    userIds[u.email] = r.rows[0].id;
    console.log(`  ${u.email} (${u.role}) -> ${r.rows[0].id.substring(0, 8)}...`);
  }

  // ============ BUILDINGS ============
  console.log('\n--- BUILDINGS (Edificios FIC UTMACH) ---');
  const buildingsData = [
    { name: 'Edificio Principal FIC', code: 'FIC-PRIN', floors: 4 },
    { name: 'Bloque de Aulas FIC', code: 'FIC-AULAS', floors: 3 },
    { name: 'Pabellón de Laboratorios', code: 'FIC-LAB', floors: 2 },
    { name: 'Nave Industrial - Laboratorios Pesados', code: 'FIC-NAVE', floors: 1 },
    { name: 'Edificio de Cubículos Docentes', code: 'FIC-CUB', floors: 3 },
    { name: 'Bloque 3 - Edificio Inteligente', code: 'BLOQ3', floors: 4 },
  ];
  const buildingIds = {};
  for (const b of buildingsData) {
    const r = await client.query(`INSERT INTO "Building" (name, code, floors) VALUES ($1, $2, $3) ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name RETURNING id`, [b.name, b.code, b.floors]);
    buildingIds[b.code] = r.rows[0].id;
    console.log(`  ${b.name} (${b.code})`);
  }

  // ============ CLASSROOMS ============
  console.log('\n--- CLASSROOMS (Aulas y Laboratorios FIC) ---');
  const classroomsData = [
    // Edificio Principal FIC - Planta Baja
    { name: 'Aula 101 - Ingeniería Civil', building: 'FIC-PRIN', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 102 - Ingeniería Civil', building: 'FIC-PRIN', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 103 - Ingeniería Civil', building: 'FIC-PRIN', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Auditorio Principal FIC', building: 'FIC-PRIN', floor: 0, type: 'CLASSROOM', gridW: 10, gridH: 8 },

    // Edificio Principal FIC - Primer Piso
    { name: 'Aula 201 - Ingeniería Ambiental', building: 'FIC-PRIN', floor: 1, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 202 - Ingeniería Ambiental', building: 'FIC-PRIN', floor: 1, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Sala de Cómputo IC-1', building: 'FIC-PRIN', floor: 1, type: 'LABORATORY', gridW: 8, gridH: 6 },
    { name: 'Sala de Cómputo IC-2', building: 'FIC-PRIN', floor: 1, type: 'LABORATORY', gridW: 8, gridH: 6 },

    // Edificio Principal FIC - Segundo Piso
    { name: 'Aula 301 - Tecnologías de la Información', building: 'FIC-PRIN', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 302 - Tecnologías de la Información', building: 'FIC-PRIN', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 303 - Ciencia de Datos', building: 'FIC-PRIN', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Laboratorio de Redes y Hardware', building: 'FIC-PRIN', floor: 2, type: 'LABORATORY', gridW: 8, gridH: 6 },

    // Bloque de Aulas FIC
    { name: 'Aula 401 - Inteligencia Artificial', building: 'FIC-AULAS', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 402 - Ingeniería Civil', building: 'FIC-AULAS', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 403 - Ingeniería Civil', building: 'FIC-AULAS', floor: 1, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 404 - Ingeniería Civil', building: 'FIC-AULAS', floor: 1, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 501 - Ingeniería Ambiental', building: 'FIC-AULAS', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula 502 - Ingeniería Ambiental', building: 'FIC-AULAS', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },

    // Pabellón de Laboratorios
    { name: 'Lab. Comportamiento de Materiales', building: 'FIC-LAB', floor: 0, type: 'LABORATORY', gridW: 10, gridH: 8 },
    { name: 'Lab. Mecánica de Suelos', building: 'FIC-LAB', floor: 0, type: 'LABORATORY', gridW: 10, gridH: 8 },
    { name: 'Lab. Hidráulica y Sanitaria', building: 'FIC-LAB', floor: 1, type: 'LABORATORY', gridW: 10, gridH: 8 },
    { name: 'Lab. Topografía y Geodesia', building: 'FIC-LAB', floor: 1, type: 'LABORATORY', gridW: 8, gridH: 6 },
    { name: 'Lab. de Cómputo Avanzado', building: 'FIC-LAB', floor: 1, type: 'LABORATORY', gridW: 8, gridH: 6 },

    // Nave Industrial
    { name: 'Lab. de Pavimentos y Hormigones', building: 'FIC-NAVE', floor: 0, type: 'LABORATORY', gridW: 12, gridH: 10 },
    { name: 'Taller de Estructuras', building: 'FIC-NAVE', floor: 0, type: 'WORKSHOP', gridW: 10, gridH: 8 },

    // Edificio de Cubículos Docentes
    { name: 'Sala de Docentes - Ing. Civil', building: 'FIC-CUB', floor: 0, type: 'OFFICE', gridW: 6, gridH: 4 },
    { name: 'Sala de Docentes - Ing. Ambiental', building: 'FIC-CUB', floor: 1, type: 'OFFICE', gridW: 6, gridH: 4 },
    { name: 'Sala de Docentes - TIC', building: 'FIC-CUB', floor: 2, type: 'OFFICE', gridW: 6, gridH: 4 },

    // Bloque 3 - Edificio Inteligente (Nivelación)
    { name: 'Aula NVA-01 - Nivelación', building: 'BLOQ3', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula NVA-02 - Nivelación', building: 'BLOQ3', floor: 0, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula NVA-03 - Nivelación', building: 'BLOQ3', floor: 1, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula MAE-01 - Maestrías', building: 'BLOQ3', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Aula MAE-02 - Maestrías', building: 'BLOQ3', floor: 2, type: 'CLASSROOM', gridW: 8, gridH: 6 },
    { name: 'Lab. de Cómputo - Nivelación', building: 'BLOQ3', floor: 1, type: 'LABORATORY', gridW: 8, gridH: 6 },
  ];
  const classroomIds = {};
  for (const c of classroomsData) {
    const r = await client.query(
      `INSERT INTO "Classroom" (name, "buildingId", floor, type, "gridWidth", "gridHeight") VALUES ($1, $2, $3, $4::"RoomType", $5, $6) ON CONFLICT DO NOTHING RETURNING id`,
      [c.name, buildingIds[c.building], c.floor, c.type, c.gridW, c.gridH]
    );
    if (r.rows[0]) {
      classroomIds[c.name] = r.rows[0].id;
      console.log(`  ${c.name} (${c.type})`);
    } else {
      const existing = await client.query(`SELECT id FROM "Classroom" WHERE name = $1`, [c.name]);
      if (existing.rows[0]) {
        classroomIds[c.name] = existing.rows[0].id;
        console.log(`  ${c.name} (already exists)`);
      }
    }
  }

  // ============ ASSETS ============
  console.log('\n--- ASSETS (Activos por aula) ---');
  let assetCount = 0;
  const statuses = ['OK', 'DAMAGED', 'MAINTENANCE'];
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  const classNames = Object.keys(classroomIds);

  for (const name of classNames) {
    const cId = classroomIds[name];
    const isLab = name.includes('Lab') || name.includes('Cómputo');
    const isNave = name.includes('Pavimentos') || name.includes('Estructuras') || name.includes('Taller');
    const isOffice = name.includes('Docentes');
    const isAuditorio = name.includes('Auditorio');

    const assets = [];
    let idx = 1;

    let nComputers = 1, nDesks = 12, nChairs = 15, nTables = 1, nEquip = 2, hasProjector = true, hasBoard = true;

    if (isLab) { nComputers = 12; nDesks = 12; nChairs = 15; nTables = 2; nEquip = 4; }
    else if (isNave) { nComputers = 2; nDesks = 3; nChairs = 6; nTables = 3; nEquip = 6; hasProjector = false; }
    else if (isOffice) { nComputers = 5; nDesks = 6; nChairs = 8; nTables = 1; nEquip = 2; hasProjector = false; hasBoard = false; }
    else if (isAuditorio) { nComputers = 1; nDesks = 0; nChairs = 30; nTables = 0; nEquip = 3; hasProjector = true; hasBoard = true; }

    for (let i = 0; i < nComputers; i++) {
      const st = pick(statuses);
      assets.push({ type: 'COMPUTER', label: st === 'OK' ? `PC-${String(i + 1).padStart(2, '0')}` : `PC-${String(i + 1).padStart(2, '0')} (${st === 'DAMAGED' ? 'Dañado' : 'Mantenimiento'})`, x: (idx % 8) + 1, y: Math.floor(idx / 8), status: st }); idx++;
    }
    if (hasProjector) { assets.push({ type: 'PROJECTOR', label: 'Proyector', x: 4, y: 0, status: pick(statuses) }); }
    if (hasBoard) { assets.push({ type: 'BOARD', label: 'Pizarra', x: 5, y: 0, status: pick(statuses) }); }
    for (let i = 0; i < nDesks; i++) {
      assets.push({ type: 'DESK', label: `Escritorio-${String(i + 1).padStart(2, '0')}`, x: (idx % 8) + 1, y: Math.floor(idx / 8), status: pick(statuses) }); idx++;
    }
    for (let i = 0; i < nChairs; i++) {
      assets.push({ type: 'CHAIR', label: `Silla-${String(i + 1).padStart(2, '0')}`, x: (idx % 8) + 1, y: Math.floor(idx / 8), status: pick(statuses) }); idx++;
    }
    for (let i = 0; i < nTables; i++) {
      assets.push({ type: 'TABLE', label: `Mesa-${String(i + 1).padStart(2, '0')}`, x: (idx % 8) + 1, y: Math.floor(idx / 8), status: pick(statuses) }); idx++;
    }
    const equipTypes = isLab ? ['Impresora 3D', 'Multímetro', 'Osciloscopio', 'Balanza'] :
                       isNave ? ['Prensa', 'Compactador', 'Tamizador', 'Horno'] :
                       isAuditorio ? ['Consola Audio', 'Micrófono', 'Amplificador', 'Pantalla'] :
                       ['Impresora', 'Router WiFi', 'UPS', 'Scanner'];
    for (let i = 0; i < nEquip; i++) {
      assets.push({ type: 'EQUIPMENT', label: `${equipTypes[i % equipTypes.length]}-${i + 1}`, x: (idx % 8) + 1, y: Math.floor(idx / 8), status: pick(statuses) }); idx++;
    }

    // Batch insert
    const values = assets.map((a, i) => {
      const j = i * 6;
      return `($${j + 1}, $${j + 2}::"AssetType", $${j + 3}, $${j + 4}, $${j + 5}, $${j + 6}::"AssetStatus")`;
    }).join(', ');
    const params = assets.flatMap(a => [cId, a.type, a.label, a.x, a.y, a.status]);

    if (assets.length > 0) {
      const r = await client.query(
        `INSERT INTO "Asset" ("classroomId", type, label, "posX", "posY", status) VALUES ${values} ON CONFLICT ("classroomId", "posX", "posY") DO NOTHING`,
        params
      );
      assetCount += r.rowCount || 0;
    }
  }
  console.log(`  ${assetCount} assets created across ${classNames.length} classrooms`);

  // ============ TICKETS ============
  console.log('\n--- TICKETS (Incidentes históricos) ---');
  const allAssets = await client.query(`SELECT id, label, "classroomId" FROM "Asset" ORDER BY random()`);
  const assetRows = allAssets.rows;
  const adminId = userIds['admin@unifix.com'];
  const tec1Id = userIds['tec1@unifix.com'];
  const tec2Id = userIds['tec2@unifix.com'];
  const est1Id = userIds['est1@unifix.com'];
  const est2Id = userIds['est2@unifix.com'];

  const tickets = [
    // --- Ingeniería Civil ---
    { title: 'PC del Aula 101 no enciende', desc: 'La computadora de la estación 1 no responde al botón de encendido. Se revisó el cable de alimentación y sigue sin funcionar.', priority: 'HIGH', status: 'RESOLVED', userId: est1Id, assetId: assetRows[0]?.id, classroomId: assetRows[0]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'Silla rota en Aula 102', desc: 'Una silla de la fila 3 tiene una pata quebrada, riesgo de accidente para los estudiantes.', priority: 'LOW', status: 'RESOLVED', userId: est2Id, assetId: assetRows[1]?.id, classroomId: assetRows[1]?.classroomId, assignedToId: tec2Id, resolved: true },
    { title: 'Proyector del Aula 103 con imagen borrosa', desc: 'El proyector muestra la imagen muy borrosa y con tonos verdes. No se pueden ver las diapositivas.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est1Id, assetId: assetRows[2]?.id, classroomId: assetRows[2]?.classroomId, assignedToId: tec1Id },
    { title: 'Filtración de agua en Aula 104', desc: 'Cuando llueve, entra agua por el techo cerca de la pizarra. Ya se dañó parte del cielo raso.', priority: 'CRITICAL', status: 'OPEN', userId: est2Id, assetId: assetRows[3]?.id, classroomId: assetRows[3]?.classroomId },
    { title: 'Pizarra en mal estado Aula 201', desc: 'La pizarra acrílica tiene rayones profundos que impiden escribir correctamente.', priority: 'MEDIUM', status: 'OPEN', userId: est1Id, assetId: assetRows[4]?.id, classroomId: assetRows[4]?.classroomId },
    { title: 'Aire acondicionado dañado Sala Cómputo IC-1', desc: 'El aire acondicionado no enfría. La temperatura en el laboratorio supera los 30°C.', priority: 'HIGH', status: 'RESOLVED', userId: est2Id, assetId: assetRows[5]?.id, classroomId: assetRows[5]?.classroomId, assignedToId: tec2Id, resolved: true },
    { title: 'Teclado con teclas atascadas Lab IC-2', desc: 'Varios teclados tienen teclas que no responden o están atascadas.', priority: 'MEDIUM', status: 'OPEN', userId: est1Id, assetId: assetRows[6]?.id, classroomId: assetRows[6]?.classroomId },

    // --- Ingeniería Ambiental ---
    { title: 'Equipo de laboratorio descalibrado', desc: 'El espectrofotómetro del laboratorio ambiental está dando lecturas inconsistentes.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est2Id, assetId: assetRows[7]?.id, classroomId: assetRows[7]?.classroomId, assignedToId: tec1Id },
    { title: 'Ventana rota en Aula 202', desc: 'El vidrio de una ventana está roto, lo que afecta la climatización del aula.', priority: 'MEDIUM', status: 'RESOLVED', userId: est1Id, assetId: assetRows[8]?.id, classroomId: assetRows[8]?.classroomId, assignedToId: tec2Id, resolved: true },
    { title: 'Fuga de agua en lavabo laboratorio', desc: 'El lavabo del laboratorio ambiental tiene una fuga constante de agua.', priority: 'HIGH', status: 'OPEN', userId: est2Id, assetId: assetRows[9]?.id, classroomId: assetRows[9]?.classroomId },

    // --- Tecnologías de la Información ---
    { title: 'Servidor de prácticas caído', desc: 'El servidor del laboratorio de redes no responde. Los estudiantes no pueden hacer las prácticas.', priority: 'CRITICAL', status: 'RESOLVED', userId: est1Id, assetId: assetRows[10]?.id, classroomId: assetRows[10]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'Router WiFi sin señal Aula 301', desc: 'El router del aula no emite señal WiFi. Los estudiantes no pueden acceder a la plataforma.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est2Id, assetId: assetRows[11]?.id, classroomId: assetRows[11]?.classroomId, assignedToId: tec2Id },
    { title: 'Monitor con pantalla rayada Aula 302', desc: 'Un monitor tiene la pantalla rayada, dificulta la lectura del código.', priority: 'LOW', status: 'OPEN', userId: est1Id, assetId: assetRows[12]?.id, classroomId: assetRows[12]?.classroomId },

    // --- Laboratorios especializados ---
    { title: 'Prensa hidráulica sin mantenimiento', desc: 'La prensa del laboratorio de pavimentos no ha recibido mantenimiento en 6 meses. Hace ruidos extraños.', priority: 'HIGH', status: 'OPEN', userId: est2Id, assetId: assetRows[13]?.id, classroomId: assetRows[13]?.classroomId },
    { title: 'Falla en tamizador de suelos', desc: 'El tamizador eléctrico del laboratorio de suelos no funciona correctamente.', priority: 'MEDIUM', status: 'RESOLVED', userId: est1Id, assetId: assetRows[14]?.id, classroomId: assetRows[14]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'Bomba hidráulica del canal experimental', desc: 'La bomba del canal hidráulico no ceba correctamente. Posible obstrucción en la tubería.', priority: 'HIGH', status: 'OPEN', userId: est2Id, assetId: assetRows[15]?.id, classroomId: assetRows[15]?.classroomId },
    { title: 'Estación total con batería dañada', desc: 'La batería de la estación total de topografía ya no retiene carga. Se necesita reemplazo urgente.', priority: 'MEDIUM', status: 'IN_PROGRESS', userId: est1Id, assetId: assetRows[16]?.id, classroomId: assetRows[16]?.classroomId, assignedToId: tec2Id },
    { title: 'Impresora 3D con extrusor atascado', desc: 'La impresora 3D del laboratorio avanzado tiene el extrusor obstruido con filamento.', priority: 'LOW', status: 'OPEN', userId: est2Id, assetId: assetRows[17]?.id, classroomId: assetRows[17]?.classroomId },

    // --- Nave Industrial / Talleres ---
    { title: 'Horno de curado con temperatura inestable', desc: 'El horno del laboratorio de pavimentos no mantiene la temperatura constante.', priority: 'HIGH', status: 'OPEN', userId: est1Id, assetId: assetRows[18]?.id, classroomId: assetRows[18]?.classroomId },
    { title: 'Falta de compactador en taller estructuras', desc: 'El compactador de probetas de concreto está fuera de servicio.', priority: 'MEDIUM', status: 'RESOLVED', userId: est2Id, assetId: assetRows[19]?.id, classroomId: assetRows[19]?.classroomId, assignedToId: tec1Id, resolved: true },

    // --- Inteligencia Artificial / Ciencia de Datos ---
    { title: 'GPU del servidor sobrecalentada', desc: 'La GPU utilizada para entrenamiento de modelos de IA alcanza temperaturas críticas.', priority: 'CRITICAL', status: 'OPEN', userId: est1Id, assetId: assetRows[20]?.id, classroomId: assetRows[20]?.classroomId },
    { title: 'Disco duro del servidor NAS lleno', desc: 'El almacenamiento compartido para datasets está al 95% de capacidad.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est2Id, assetId: assetRows[21]?.id, classroomId: assetRows[21]?.classroomId, assignedToId: tec1Id },

    // --- Infraestructura general ---
    { title: 'Ascensor del Bloque 3 detenido', desc: 'El ascensor del Edificio Inteligente está detenido en el segundo piso desde hace 2 días.', priority: 'CRITICAL', status: 'OPEN', userId: est1Id, assetId: assetRows[22]?.id, classroomId: assetRows[22]?.classroomId },
    { title: 'Cámara de vigilancia sin imagen', desc: 'La cámara del pasillo principal del Edificio FIC no transmite imagen.', priority: 'MEDIUM', status: 'OPEN', userId: adminId, assetId: assetRows[23]?.id, classroomId: assetRows[23]?.classroomId, assignedToId: tec2Id },

    // --- Más tickets variados ---
    { title: 'Cableado eléctrico expuesto en Aula 403', desc: 'Hay cables eléctricos sueltos cerca de la estación de trabajo 5. Peligro de electrocución.', priority: 'CRITICAL', status: 'RESOLVED', userId: est2Id, assetId: assetRows[24]?.id, classroomId: assetRows[24]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'UPS del laboratorio sonando alarma', desc: 'La UPS del laboratorio de cómputo emite un pitido constante. Batería posiblemente dañada.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est1Id, assetId: assetRows[25]?.id, classroomId: assetRows[25]?.classroomId, assignedToId: tec2Id },
    { title: 'Puerta del aula 501 no cierra', desc: 'La chapa de la puerta principal del Aula 501 está trabada, no se puede cerrar con llave.', priority: 'LOW', status: 'OPEN', userId: est2Id, assetId: assetRows[26]?.id, classroomId: assetRows[26]?.classroomId },
    { title: 'Mouse y teclado faltantes en Lab Redes', desc: 'Faltan 3 mouse y 2 teclados en las estaciones del laboratorio de redes.', priority: 'LOW', status: 'RESOLVED', userId: est1Id, assetId: assetRows[27]?.id, classroomId: assetRows[27]?.classroomId, assignedToId: tec2Id, resolved: true },

    // --- Reportes de estudiantes ---
    { title: 'Software AutoCAD no funciona', desc: 'AutoCAD 2024 no abre en las PC del laboratorio IC-1. Muestra error de licencia.', priority: 'HIGH', status: 'OPEN', userId: est1Id, assetId: assetRows[28]?.id, classroomId: assetRows[28]?.classroomId },
    { title: 'Cortinas de aula 101 rotas', desc: 'Las cortinas blackout están desprendidas del riel, entra mucha luz solar.', priority: 'LOW', status: 'RESOLVED', userId: est2Id, assetId: assetRows[29]?.id, classroomId: assetRows[29]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'Tomas de corriente sin energía Aula 302', desc: 'Las tomas de la pared norte no tienen corriente. Se revisó el breaker y está bien.', priority: 'HIGH', status: 'OPEN', userId: est1Id, assetId: assetRows[30]?.id, classroomId: assetRows[30]?.classroomId },
    { title: 'Proyector del Auditorio FIC sin color', desc: 'El proyector del auditorio solo muestra en escala de grises. Urgente para exposición de proyectos.', priority: 'CRITICAL', status: 'IN_PROGRESS', userId: adminId, assetId: assetRows[31]?.id, classroomId: assetRows[31]?.classroomId, assignedToId: tec1Id },

    // --- Incidentes de la carrera de IA ---
    { title: 'Cluster de cómputo sin acceso', desc: 'El clúster de GPU para entrenamiento de modelos deep learning no responde desde anoche.', priority: 'CRITICAL', status: 'OPEN', userId: est2Id, assetId: assetRows[32]?.id, classroomId: assetRows[32]?.classroomId },
    { title: 'Base de datos de prácticas caída', desc: 'La base de datos PostgreSQL del curso de Ciencia de Datos no acepta conexiones.', priority: 'HIGH', status: 'RESOLVED', userId: est1Id, assetId: assetRows[33]?.id, classroomId: assetRows[33]?.classroomId, assignedToId: tec2Id, resolved: true },

    // --- Problemas varios ---
    { title: 'Luminaria fundida pasillo segundo piso', desc: 'Tres tubos fluorescentes están fundidos en el pasillo del segundo piso del Edificio Principal.', priority: 'LOW', status: 'RESOLVED', userId: adminId, assetId: assetRows[34]?.id, classroomId: assetRows[34]?.classroomId, assignedToId: tec1Id, resolved: true },
    { title: 'Batería sanitaria niños sin agua', desc: 'El baño de hombres del primer piso del Edificio Principal no tiene agua desde ayer.', priority: 'MEDIUM', status: 'OPEN', userId: est1Id, assetId: assetRows[35]?.id, classroomId: assetRows[35]?.classroomId },
    { title: 'Internet intermitente en Aula 501', desc: 'La conexión WiFi en el Aula 501 se cae cada 10 minutos aproximadamente.', priority: 'HIGH', status: 'IN_PROGRESS', userId: est2Id, assetId: assetRows[36]?.id, classroomId: assetRows[36]?.classroomId, assignedToId: tec1Id },
    { title: 'Scanner de planos no enciende', desc: 'El scanner de planos del laboratorio de topografía no enciende. Se verificó el cable de poder.', priority: 'MEDIUM', status: 'OPEN', userId: est1Id, assetId: assetRows[37]?.id, classroomId: assetRows[37]?.classroomId },
  ];

  let ticketCount = 0;
  const now = Date.now();
  for (let i = 0; i < tickets.length; i++) {
    const t = tickets[i];
    if (!t.assetId) continue;
    const createdAt = new Date(now - (tickets.length - i) * 86400000 * 2); // 2 days apart
    const resolvedAt = t.resolved ? new Date(createdAt.getTime() + (1 + Math.floor(Math.random() * 72)) * 3600000) : null;
    await client.query(
      `INSERT INTO "Ticket" (title, description, priority, status, "userId", "assetId", "classroomId", "assignedToId", "createdAt", "resolvedAt") VALUES ($1, $2, $3::"Priority", $4::"TicketStatus", $5, $6, $7, $8, $9, $10)`,
      [t.title, t.desc, t.priority, t.status, t.userId, t.assetId, t.classroomId, t.assignedToId || null, createdAt, resolvedAt]
    );
    ticketCount++;
  }
  console.log(`  ${ticketCount} tickets created`);

  // ============ NOTIFICATIONS ============
  console.log('\n--- NOTIFICATIONS ---');
  for (const ticket of tickets.slice(0, 10)) {
    const createdAt = new Date(now - (tickets.length - tickets.indexOf(ticket)) * 86400000 * 2);
    await client.query(
      `INSERT INTO "Notification" ("userId", title, body, type, read, "createdAt") VALUES ($1, $2, $3, 'ticket', $4, $5)`,
      [ticket.userId, 'Ticket actualizado', `El ticket "${ticket.title}" ha sido ${ticket.status === 'RESOLVED' ? 'resuelto' : 'actualizado'}`, ticket.resolved || false, createdAt]
    );
    if (ticket.assignedToId) {
      await client.query(
        `INSERT INTO "Notification" ("userId", title, body, type, read, "createdAt") VALUES ($1, $2, $3, 'assignment', $4, $5)`,
        [ticket.assignedToId, 'Nuevo ticket asignado', `Se te ha asignado: "${ticket.title}"`, true, createdAt]
      );
    }
  }
  console.log('  Notifications created');

  client.release();
  await pool.end();
  console.log('\nSeed complete! FIC UTMACH data loaded successfully.');
  console.log(`  ${users.length} users`);
  console.log(`  ${buildingsData.length} buildings`);
  console.log(`  ${classNames.length} classrooms`);
  console.log(`  ${assetCount} assets`);
  console.log(`  ${ticketCount} tickets`);
}
main().catch(e => { console.error(e); process.exit(1); });
