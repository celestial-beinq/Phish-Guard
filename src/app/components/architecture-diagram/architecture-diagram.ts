import { Component, input } from '@angular/core';

/** The three tiers (Angular app, Flask API, NumPy training) and what passes between them. */
@Component({
  selector: 'app-architecture-diagram',
  standalone: true,
  templateUrl: './architecture-diagram.html',
  styleUrl: './architecture-diagram.css',
})
export class ArchitectureDiagramComponent {
  readonly threshold = input.required<number>();
}
