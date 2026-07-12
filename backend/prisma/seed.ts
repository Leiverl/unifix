import { PrismaClient, Role, TicketStatus, Priority, AssetType, AssetStatus, RoomType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('123456', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@unifix.com' },
    update: {},
    create: { email: 'admin@unifix.com', password: hash, name: 'Admin UniFix', role: Role.ADMIN, points: 5000, level: 10, badges: JSON.stringify(['5000', 'PIONERO']) },
  });
  const tec1 = await prisma.user.upsert({
    where: { email: 'tec1@unifix.com' },
    update: {},
    create: { email: 'tec1@unifix.com', password: hash, name: 'Carlos Técnico', role: Role.TECHNICIAN, points: 3200, level: 7, badges: JSON.stringify(['3000']) },
  });
  const tec2 = await prisma.user.upsert({
    where: { email: 'tec2@unifix.com' },
    update: {},
    create: { email: 'tec2@unifix.com', password: hash, name: 'María Técnico', role: Role.TECHNICIAN, points: 2800, level: 6, badges: JSON.stringify(['2000']) },
  });
  const est1 = await prisma.user.upsert({
    where: { email: 'est1@unifix.com' },
    update: {},
    create: { email: 'est1@unifix.com', password: hash, name: 'Juan Estudiante', role: Role.STUDENT, points: 450, level: 3, badges: '[]' },
  });
  const est2 = await prisma.user.upsert({
    where: { email: 'est2@unifix.com' },
    update: {},
    create: { email: 'est2@unifix.com', password: hash, name: 'Ana Estudiante', role: Role.STUDENT, points: 230, level: 2, badges: '[]' },
  });

  const building1 = await prisma.building.upsert({
    where: { code: 'EDIF-PRINC' },
    update: {},
    create: { name: 'Edificio Principal UAIC', code: 'EDIF-PRINC', floors: 5 },
  });
  const building2 = await prisma.building.upsert({
    where: { code: 'EDIF-ADMIN' },
    update: {},
    create: { name: 'Edificio Administrativo FIC', code: 'EDIF-ADMIN', floors: 2 },
  });
  const building3 = await prisma.building.upsert({
    where: { code: 'BLOQ-1B' },
    update: {},
    create: { name: 'Bloque 1-B', code: 'BLOQ-1B', floors: 5 },
  });

  const classA101 = await prisma.classroom.upsert({
    where: { qrCode: 'qr-a101' },
    update: {},
    create: { name: 'A101', buildingId: building1.id, floor: 1, type: RoomType.CLASSROOM, gridWidth: 8, gridHeight: 6, qrCode: 'qr-a101' },
  });
  const classA201 = await prisma.classroom.upsert({
    where: { qrCode: 'qr-a201' },
    update: {},
    create: { name: 'A201', buildingId: building1.id, floor: 2, type: RoomType.CLASSROOM, gridWidth: 8, gridHeight: 6, qrCode: 'qr-a201' },
  });
  const classA301 = await prisma.classroom.upsert({
    where: { qrCode: 'qr-a301' },
    update: {},
    create: { name: 'A301', buildingId: building1.id, floor: 3, type: RoomType.CLASSROOM, gridWidth: 8, gridHeight: 6, qrCode: 'qr-a301' },
  });
  const labTI1 = await prisma.classroom.upsert({
    where: { qrCode: 'qr-labti1' },
    update: {},
    create: { name: 'LAB-TI-1', buildingId: building1.id, floor: 4, type: RoomType.LABORATORY, gridWidth: 10, gridHeight: 8, qrCode: 'qr-labti1' },
  });
  const labTI2 = await prisma.classroom.upsert({
    where: { qrCode: 'qr-labti2' },
    update: {},
    create: { name: 'LAB-TI-2', buildingId: building1.id, floor: 4, type: RoomType.LABORATORY, gridWidth: 10, gridHeight: 8, qrCode: 'qr-labti2' },
  });
  const workshop = await prisma.classroom.upsert({
    where: { qrCode: 'qr-b1-502' },
    update: {},
    create: { name: 'B1-502 Taller Dibujo', buildingId: building3.id, floor: 5, type: RoomType.WORKSHOP, gridWidth: 12, gridHeight: 10, qrCode: 'qr-b1-502' },
  });

  const classrooms = [classA101, classA201, classA301, labTI1, labTI2, workshop];

  for (const cls of classrooms) {
    const isLab = cls.type === RoomType.LABORATORY;
    const isWorkshop = cls.type === RoomType.WORKSHOP;
    const cols = isWorkshop ? 12 : isLab ? 10 : 8;
    const rows = isWorkshop ? 10 : isLab ? 8 : 6;

    for (let r = 1; r <= rows - 2; r++) {
      for (let c = 1; c <= cols - 2; c++) {
        const label = `${cls.name}-${String.fromCharCode(64 + r)}${c}`;
        const type = isLab ? AssetType.COMPUTER : isWorkshop ? AssetType.TABLE : AssetType.DESK;
        await prisma.asset.upsert({
          where: { id: `asset-${cls.id}-${r}-${c}` },
          update: {},
          create: {
            id: `asset-${cls.id}-${r}-${c}`,
            classroomId: cls.id,
            type,
            label,
            posX: c,
            posY: r,
            status: AssetStatus.OK,
          },
        });
      }
    }

    if (isLab) {
      await prisma.asset.upsert({
        where: { id: `asset-${cls.id}-proyector` },
        update: {},
        create: { id: `asset-${cls.id}-proyector`, classroomId: cls.id, type: AssetType.PROJECTOR, label: `${cls.name} - Proyector`, posX: 4, posY: 0, status: AssetStatus.OK },
      });
    }
    if (isWorkshop) {
      await prisma.asset.upsert({
        where: { id: `asset-${cls.id}-pizarra` },
        update: {},
        create: { id: `asset-${cls.id}-pizarra`, classroomId: cls.id, type: AssetType.BOARD, label: `${cls.name} - Pizarrón`, posX: 4, posY: 0, status: AssetStatus.OK },
      });
    }
  }

  const allAssets = await prisma.asset.findMany();
  const allTechs = [tec1, tec2];

  const priorities: Priority[] = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.CRITICAL];
  const statuses: TicketStatus[] = [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, TicketStatus.CLOSED];

  for (let i = 1; i <= 50; i++) {
    const asset = allAssets[Math.floor(Math.random() * allAssets.length)] || allAssets[0];
    const user = [est1, est2][Math.floor(Math.random() * 2)];
    const tech = allTechs[Math.floor(Math.random() * 2)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const stat = statuses[Math.floor(Math.random() * statuses.length)];

    const classroom = await prisma.classroom.findUnique({ where: { id: asset.classroomId } });
    if (!classroom) continue;

    const titles = [
      'No enciende la computadora',
      'Silla rota',
      'Proyector no funciona',
      'Escritorio inestable',
      'Mouse no responde',
      'Teclado con teclas atascadas',
      'Monitor parpadea',
      'Cable de red dañado',
      'Silla sin respaldo',
      'Pantalla azul al iniciar',
      'Cortocircuito en tomacorriente',
      'Ventana del aula no cierra',
      'Aire acondicionado no enfría',
      'Pizarra rayada no se borra',
      'Puerta del gabinete atascada',
    ];
    const title = titles[Math.floor(Math.random() * titles.length)];

    const descriptions = [
      'El equipo no responde al botón de encendido desde esta mañana.',
      'La pata trasera está suelta y el asiento se inclina.',
      'Se ve borroso y a veces se apaga solo durante la clase.',
      'La superficie está desnivelada y los papeles se caen.',
      'El cursor se mueve erráticamente y a veces no responde.',
      'Las teclas E y R se quedan presionadas.',
      'La pantalla tiembla cada 5 minutos, molesta para leer.',
      'El conector RJ45 está roto y no hay conexión.',
      'La soldadura de la base cedió completamente.',
      'Aparece pantalla azul con error SYSTEM_SERVICE_EXCEPTION.',
      'Saltó el disyuntor al conectar el cargador.',
      'No cierra correctamente y entra polvo del exterior.',
      'El termostato marca 28°C pero el aula está a 34°C.',
      'El marcador no se borra ni con alcohol.',
      'La chapa del gabinete está trabada y no se puede abrir.',
    ];
    const description = descriptions[Math.floor(Math.random() * descriptions.length)];

    const resolvedAt = stat === TicketStatus.RESOLVED || stat === TicketStatus.CLOSED
      ? new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000))
      : null;

    const ticket = await prisma.ticket.upsert({
      where: { id: `ticket-${i}` },
      update: {},
      create: {
        id: `ticket-${i}`,
        title,
        description,
        priority,
        status: stat,
        userId: user.id,
        assetId: asset.id,
        classroomId: classroom.id,
        assignedToId: stat !== TicketStatus.OPEN ? tech.id : null,
        resolutionNote: resolvedAt ? 'Se reemplazó el componente dañado. El equipo funciona correctamente.' : null,
        resolvedAt,
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 90 * 24 * 60 * 60 * 1000)),
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Ticket creado',
        body: `Tu ticket "${ticket.title}" ha sido creado con prioridad ${ticket.priority}.`,
        type: 'ticket_created',
      },
    });

    if (stat !== TicketStatus.OPEN) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Ticket actualizado',
          body: `Tu ticket "${ticket.title}" ahora está en estado: ${ticket.status}.`,
          type: 'ticket_updated',
        },
      });
    }
  }

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
