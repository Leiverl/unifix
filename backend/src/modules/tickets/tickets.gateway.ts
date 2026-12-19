import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  },
})
export class TicketsGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('joinRoom')
  handleJoinRoom(client: any, room: string) {
    client.join(room);
  }

  emitTicketCreated(ticket: any) {
    this.server?.emit('ticket.created', ticket);
  }

  emitTicketUpdated(ticket: any) {
    this.server?.emit('ticket.updated', ticket);
  }

  emitTicketResolved(ticket: any) {
    this.server?.emit('ticket.resolved', ticket);
  }
}
