export enum Role {
  STUDENT = 'STUDENT',
  TECHNICIAN = 'TECHNICIAN',
  ADMIN = 'ADMIN',
}

export enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AssetType {
  COMPUTER = 'COMPUTER',
  DESK = 'DESK',
  CHAIR = 'CHAIR',
  PROJECTOR = 'PROJECTOR',
  BOARD = 'BOARD',
  TABLE = 'TABLE',
  EQUIPMENT = 'EQUIPMENT',
  OTHER = 'OTHER',
}

export enum AssetStatus {
  OK = 'OK',
  DAMAGED = 'DAMAGED',
  MAINTENANCE = 'MAINTENANCE',
}

export enum RoomType {
  CLASSROOM = 'CLASSROOM',
  LABORATORY = 'LABORATORY',
  WORKSHOP = 'WORKSHOP',
  OFFICE = 'OFFICE',
}
