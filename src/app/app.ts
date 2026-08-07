import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TicketFormComponent} from './components/ticket-form/ticket-form.component';


@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TicketFormComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('forntend_api');
}
