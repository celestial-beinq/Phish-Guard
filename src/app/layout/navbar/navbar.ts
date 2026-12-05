import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BackendStatusService } from '../../core/services/backend-status.service';
import { ScanHistoryService } from '../../core/services/scan-history.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class NavbarComponent implements OnInit {
  protected readonly backendStatus = inject(BackendStatusService);
  protected readonly scanHistory = inject(ScanHistoryService);

  ngOnInit(): void {
    this.backendStatus.refresh();
  }
}
