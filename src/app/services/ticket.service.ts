import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  map,
  Observable,
  switchMap,
  throwError
} from 'rxjs';

export interface Ticket {
  id?: number;
  titulo: string;
  descripcion: string;
  categoria: string;
  prioridad: string;
  estado: string;
}

@Injectable({
  providedIn: 'root'
})
export class TicketService {

  private readonly apiUrl =
    'https://actividades-dsi.onrender.com/api/tickets';

  constructor(private http: HttpClient) {}

  /**
   * Obtiene todos los tickets registrados.
   */
  obtenerTickets(): Observable<Ticket[]> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(respuesta => {
        const registros = this.extraerLista(respuesta);

        return registros.map(registro =>
          this.normalizarTicket(registro)
        );
      })
    );
  }

  /**
   * Obtiene un ticket por su ID.
   */
  obtenerTicketPorId(id: number): Observable<Ticket> {
    return this.http
      .get<any>(`${this.apiUrl}/${id}`)
      .pipe(
        map(respuesta => {
          const registro =
            respuesta?.data ??
            respuesta?.ticket ??
            respuesta;

          return this.normalizarTicket(registro);
        })
      );
  }

  /**
   * Crea el ticket y luego devuelve la lista actualizada.
   */
  crearTicket(ticket: Ticket): Observable<Ticket[]> {
    const nuevoTicket = {
      titulo: ticket.titulo,
      descripcion: ticket.descripcion,
      categoria: ticket.categoria,
      prioridad: ticket.prioridad,
      estado: 'PENDIENTE'
    };

    return this.http.post(
      this.apiUrl,
      nuevoTicket,
      {
        responseType: 'text'
      }
    ).pipe(
      switchMap(() => this.obtenerTickets())
    );
  }

  /**
   * Actualiza el ticket y luego devuelve la lista actualizada.
   */
  actualizarTicket(ticket: Ticket): Observable<Ticket[]> {
    if (
      ticket.id === undefined ||
      ticket.id === null
    ) {
      return throwError(
        () => new Error(
          'No se puede actualizar un ticket sin ID.'
        )
      );
    }

    const ticketActualizado = {
      titulo: ticket.titulo,
      descripcion: ticket.descripcion,
      categoria: ticket.categoria,
      prioridad: ticket.prioridad,
      estado: ticket.estado
    };

    return this.http.put(
      `${this.apiUrl}/${ticket.id}`,
      ticketActualizado,
      {
        responseType: 'text'
      }
    ).pipe(
      switchMap(() => this.obtenerTickets())
    );
  }

  /**
   * Elimina el ticket y luego devuelve la lista actualizada.
   */
  eliminarTicket(id: number): Observable<Ticket[]> {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      {
        responseType: 'text'
      }
    ).pipe(
      switchMap(() => this.obtenerTickets())
    );
  }

  private extraerLista(respuesta: any): any[] {
    if (Array.isArray(respuesta)) {
      return respuesta;
    }

    if (Array.isArray(respuesta?.content)) {
      return respuesta.content;
    }

    if (Array.isArray(respuesta?.data)) {
      return respuesta.data;
    }

    if (Array.isArray(respuesta?.tickets)) {
      return respuesta.tickets;
    }

    return [];
  }

  private normalizarTicket(registro: any): Ticket {
    return {
      id: this.obtenerId(registro),
      titulo: registro?.titulo ?? '',
      descripcion: registro?.descripcion ?? '',
      categoria: registro?.categoria ?? '',
      prioridad: registro?.prioridad ?? '',
      estado: registro?.estado ?? 'PENDIENTE'
    };
  }

  private obtenerId(registro: any): number | undefined {
    const valorId =
      registro?.id ??
      registro?.idTicket ??
      registro?.ticketId ??
      registro?.id_ticket ??
      registro?.codigoTicket ??
      registro?.codigo;

    if (
      valorId === undefined ||
      valorId === null ||
      valorId === ''
    ) {
      return undefined;
    }

    const idNumerico = Number(valorId);

    return Number.isNaN(idNumerico)
      ? undefined
      : idNumerico;
  }
}