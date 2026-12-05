import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { ParsedUrlAnatomy } from '../../core/models/prediction.model';

@Component({
  selector: 'app-url-anatomy-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './url-anatomy-viewer.html',
  styleUrl: './url-anatomy-viewer.css',
})
export class UrlAnatomyViewerComponent {
  readonly anatomy = input.required<ParsedUrlAnatomy>();
}
