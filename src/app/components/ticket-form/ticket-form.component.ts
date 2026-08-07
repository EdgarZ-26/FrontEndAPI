import {ChangeDetectorRef,Component,OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import {
  Ticket,
  TicketService
} from '../../services/ticket.service';

@Component({
  selector: 'app-ticket-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './ticket-form.component.html',
  styleUrls: ['./ticket-form.component.css']
})
export class TicketFormComponent implements OnInit {

  listaTickets: Ticket[] = [];

  ticket: Ticket = this.crearTicketVacio();

  mensajeExito = '';
  mensajeError = '';

  isLoading = false;
  cargandoLista = false;
  eliminandoId: number | null = null;

  constructor(
  private ticketService: TicketService,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit(): void {
    this.cargarTickets();
  }

  /**
   * Indica si se está creando o editando.
   */
  get modoEdicion(): boolean {
    return (
      this.ticket.id !== undefined &&
      this.ticket.id !== null
    );
  }

  get totalTickets(): number {
    return this.listaTickets.length;
  }

  get ticketsPendientes(): number {
    return this.listaTickets.filter(
      ticket => ticket.estado === 'PENDIENTE'
    ).length;
  }

  get ticketsEnProceso(): number {
    return this.listaTickets.filter(
      ticket => ticket.estado === 'EN_PROCESO'
    ).length;
  }

  get ticketsResueltos(): number {
    return this.listaTickets.filter(
      ticket =>
        ticket.estado === 'RESUELTO' ||
        ticket.estado === 'CERRADO'
    ).length;
  }

  /**
   * Lista los tickets almacenados en la base de datos.
   */
  cargarTickets(): void {
  this.cargandoLista = true;

  this.ticketService.obtenerTickets().subscribe({
    next: (datos: Ticket[]) => {
      /*
       * Se crea un nuevo arreglo para que Angular
       * detecte claramente el cambio.
       */
      this.listaTickets = [...datos];

      this.cargandoLista = false;

      /*
       * Fuerza la actualización inmediata de la vista.
       */
      this.cdr.detectChanges();

      console.log(
        'Lista actualizada:',
        this.listaTickets
      );
    },
    error: error => {
      console.error(
        'Error al cargar tickets:',
        error
      );

      this.mensajeError =
        this.obtenerMensajeError(
          error,
          'No fue posible cargar los tickets.'
        );

      this.cargandoLista = false;
      this.cdr.detectChanges();
      this.ocultarMensajeError();
    }
  });
}

  /**
   * Determina si se crea o se actualiza el ticket.
   */
  guardarTicket(formulario: NgForm): void {
    this.mensajeError = '';
    this.mensajeExito = '';

    if (formulario.invalid) {
      formulario.form.markAllAsTouched();

      this.mensajeError =
        'Complete todos los campos obligatorios.';

      this.ocultarMensajeError();
      return;
    }

    if (
      !this.ticket.titulo.trim() ||
      !this.ticket.descripcion.trim()
    ) {
      this.mensajeError =
        'El título y la descripción no pueden estar vacíos.';

      this.ocultarMensajeError();
      return;
    }

    this.isLoading = true;

    const datosTicket: Ticket = {
      ...this.ticket,
      titulo: this.ticket.titulo.trim(),
      descripcion: this.ticket.descripcion.trim()
    };

    if (this.modoEdicion) {
      this.actualizarTicket(
        datosTicket,
        formulario
      );
    } else {
      this.crearTicket(
        datosTicket,
        formulario
      );
    }
  }

  /**
   * Crea un nuevo ticket.
   */
  private crearTicket(
  datosTicket: Ticket,
  formulario: NgForm
): void {
  const nuevoTicket: Ticket = {
    titulo: datosTicket.titulo,
    descripcion: datosTicket.descripcion,
    categoria: datosTicket.categoria,
    prioridad: datosTicket.prioridad,
    estado: 'PENDIENTE'
  };

  this.ticketService
    .crearTicket(nuevoTicket)
    .subscribe({
      next: (ticketsActualizados: Ticket[]) => {
        /*
         * Actualiza la tabla directamente.
         */
        this.listaTickets = [
          ...ticketsActualizados
        ];

        this.mensajeExito =
          'Ticket creado correctamente.';

        this.isLoading = false;

        this.resetearFormulario(formulario);

        /*
         * Actualización inmediata del HTML.
         */
        this.cdr.detectChanges();

        this.ocultarMensajeExito();
      },
      error: error => {
        console.error(
          'Error al crear ticket:',
          error
        );

        this.mensajeError =
          this.obtenerMensajeError(
            error,
            'No fue posible crear el ticket.'
          );

        this.isLoading = false;
        this.cdr.detectChanges();
        this.ocultarMensajeError();
      }
    });
}

  /**
   * Actualiza los datos y el estado de un ticket.
   */
  private actualizarTicket(
  datosTicket: Ticket,
  formulario: NgForm
): void {
  if (
    datosTicket.id === undefined ||
    datosTicket.id === null
  ) {
    this.mensajeError =
      'No se puede actualizar porque el ticket no tiene ID.';

    this.isLoading = false;
    this.cdr.detectChanges();
    this.ocultarMensajeError();
    return;
  }

  const idActual = datosTicket.id;

  /*
   * Primero actualiza la tabla localmente.
   * Así el cambio se ve incluso antes de recibir
   * nuevamente la lista del backend.
   */
  this.listaTickets = this.listaTickets.map(
    ticketActual => {
      if (ticketActual.id === idActual) {
        return {
          ...datosTicket
        };
      }

      return ticketActual;
    }
  );

  this.cdr.detectChanges();

  this.ticketService
    .actualizarTicket(datosTicket)
    .subscribe({
      next: (ticketsActualizados: Ticket[]) => {
        /*
         * Reemplaza la lista local con la información
         * real guardada en la base de datos.
         */
        this.listaTickets = [
          ...ticketsActualizados
        ];

        this.mensajeExito =
          `Ticket #${idActual} actualizado correctamente.`;

        this.isLoading = false;

        this.resetearFormulario(formulario);

        this.cdr.detectChanges();
        this.ocultarMensajeExito();
      },
      error: error => {
        console.error(
          'Error al actualizar ticket:',
          error
        );

        this.mensajeError =
          this.obtenerMensajeError(
            error,
            'No fue posible actualizar el ticket.'
          );

        this.isLoading = false;

        /*
         * Recupera nuevamente la lista original
         * si ocurre un error.
         */
        this.cargarTickets();

        this.cdr.detectChanges();
        this.ocultarMensajeError();
      }
    });
}

  /**
   * Coloca el ticket seleccionado en el formulario.
   * [(ngModel)] muestra automáticamente los datos.
   */
  editarTicket(ticketSeleccionado: Ticket): void {
    this.mensajeError = '';
    this.mensajeExito = '';

    if (
      ticketSeleccionado.id === undefined ||
      ticketSeleccionado.id === null
    ) {
      this.mensajeError =
        'El ticket seleccionado no contiene un ID válido.';

      this.ocultarMensajeError();
      return;
    }

    this.ticket = {
      id: ticketSeleccionado.id,
      titulo: ticketSeleccionado.titulo,
      descripcion: ticketSeleccionado.descripcion,
      categoria: ticketSeleccionado.categoria,
      prioridad: ticketSeleccionado.prioridad,
      estado: ticketSeleccionado.estado
    };

    document
      .getElementById('ticket-formulario')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
  }

  /**
   * Elimina un ticket de la base de datos.
   */
  eliminarTicket(
  id: number | undefined
): void {
  this.mensajeError = '';
  this.mensajeExito = '';

  if (id === undefined || id === null) {
    this.mensajeError =
      'No se puede eliminar porque el ticket no tiene ID.';

    this.cdr.detectChanges();
    this.ocultarMensajeError();
    return;
  }

  const confirmar = window.confirm(
    `¿Está seguro de eliminar el ticket #${id}?`
  );

  if (!confirmar) {
    return;
  }

  this.eliminandoId = id;

  /*
   * Se elimina inmediatamente de la tabla.
   */
  const listaAnterior = [...this.listaTickets];

  this.listaTickets = this.listaTickets.filter(
    ticket => ticket.id !== id
  );

  this.cdr.detectChanges();

  this.ticketService
    .eliminarTicket(id)
    .subscribe({
      next: (ticketsActualizados: Ticket[]) => {
        /*
         * Se sincroniza con los registros reales
         * que permanecen en la base de datos.
         */
        this.listaTickets = [
          ...ticketsActualizados
        ];

        if (this.ticket.id === id) {
          this.ticket = this.crearTicketVacio();
        }

        this.mensajeExito =
          `Ticket #${id} eliminado correctamente.`;

        this.eliminandoId = null;

        this.cdr.detectChanges();
        this.ocultarMensajeExito();
      },
      error: error => {
        console.error(
          'Error al eliminar ticket:',
          error
        );

        /*
         * Si el backend falla, se restaura
         * inmediatamente la lista anterior.
         */
        this.listaTickets = listaAnterior;

        this.mensajeError =
          this.obtenerMensajeError(
            error,
            'No fue posible eliminar el ticket.'
          );

        this.eliminandoId = null;

        this.cdr.detectChanges();
        this.ocultarMensajeError();
      }
    });
}

  /**
   * Limpia el formulario y sale del modo edición.
   */
  resetearFormulario(
    formulario?: NgForm
  ): void {
    const ticketVacio =
      this.crearTicketVacio();

    this.ticket = ticketVacio;

    if (formulario) {
      formulario.resetForm(ticketVacio);
    }
  }

  getPrioridadClass(
    prioridad: string
  ): string {
    const clases: Record<string, string> = {
      ALTA: 'prioridad-alta',
      MEDIA: 'prioridad-media',
      BAJA: 'prioridad-baja'
    };

    return clases[prioridad] || '';
  }

  getEstadoClass(
    estado: string
  ): string {
    const clases: Record<string, string> = {
      PENDIENTE: 'estado-pendiente',
      EN_PROCESO: 'estado-proceso',
      RESUELTO: 'estado-resuelto',
      CERRADO: 'estado-cerrado'
    };

    return clases[estado] || '';
  }

  formatearEstado(
    estado: string
  ): string {
    if (estado === 'EN_PROCESO') {
      return 'En proceso';
    }

    return this.formatearTexto(estado);
  }

  formatearCategoria(
    categoria: string
  ): string {
    return this.formatearTexto(categoria);
  }

  private crearTicketVacio(): Ticket {
    return {
      titulo: '',
      descripcion: '',
      categoria: '',
      prioridad: '',
      estado: 'PENDIENTE'
    };
  }

  private formatearTexto(
    valor: string
  ): string {
    if (!valor) {
      return '';
    }

    return (
      valor.charAt(0).toUpperCase() +
      valor.slice(1).toLowerCase()
    );
  }

  private obtenerMensajeError(
    error: any,
    mensajePredeterminado: string
  ): string {
    const mensajeBackend =
      error?.error?.mensaje ??
      error?.error?.message ??
      error?.error ??
      error?.message;

    if (
      typeof mensajeBackend === 'string' &&
      mensajeBackend.trim()
    ) {
      return (
        `${mensajePredeterminado} ` +
        mensajeBackend
      );
    }

    return mensajePredeterminado;
  }

  private ocultarMensajeExito(): void {
    setTimeout(() => {
      this.mensajeExito = '';
    }, 4000);
  }

  private ocultarMensajeError(): void {
    setTimeout(() => {
      this.mensajeError = '';
    }, 5000);
  }
}