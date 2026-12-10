import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SoundService } from './core/services/sound.service';
import { FooterComponent } from './layout/footer/footer';
import { NavbarComponent } from './layout/navbar/navbar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Created at start-up so the first click anywhere unlocks audio for later sounds.
  constructor() {
    inject(SoundService);
  }
}
