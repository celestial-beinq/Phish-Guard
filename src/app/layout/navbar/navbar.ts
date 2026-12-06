import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { BackendStatusService } from '../../core/services/backend-status.service';
import { ScanHistoryService } from '../../core/services/scan-history.service';

export type IvoryMenuId = 'explore' | 'resources';

interface MegaMenuLinkItem {
  title: string;
  description: string;
  route: string;
  icon: string;
}

interface DropdownLinkItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class NavbarComponent implements OnInit {
  protected readonly backendStatus = inject(BackendStatusService);
  protected readonly scanHistory = inject(ScanHistoryService);
  private readonly router = inject(Router);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly activeMenu = signal<IvoryMenuId | null>(null);
  protected readonly mobileOpen = signal<boolean>(false);

  private hoverCloseTimeout: ReturnType<typeof setTimeout> | null = null;
  private openedByHoverAt = 0;
  private openedMenuByHover: IvoryMenuId | null = null;

  protected readonly exploreColumns: readonly (readonly MegaMenuLinkItem[])[] = [
    [
      {
        title: 'URL Scanner',
        description: 'Inspect any link in milliseconds',
        route: '/',
        icon: 'bi-search',
      },
      {
        title: 'Model & Evaluation',
        description: 'Metrics, confusion matrix & cost curve',
        route: '/analytics',
        icon: 'bi-graph-up-arrow',
      },
    ],
    [
      {
        title: 'Lexical Features',
        description: '9 URL properties from Table 2.1',
        route: '/how-it-works',
        icon: 'bi-code-square',
      },
      {
        title: 'Gradient Descent',
        description: 'Manual NumPy optimization (Alg. 3.4)',
        route: '/analytics',
        icon: 'bi-cpu',
      },
    ],
    [
      {
        title: 'Scan History',
        description: 'Review & re-scan recent URLs',
        route: '/history',
        icon: 'bi-clock-history',
      },
      {
        title: 'Scope & Limits',
        description: 'URL-only advisory assumptions',
        route: '/how-it-works',
        icon: 'bi-shield-check',
      },
    ],
  ];

  protected readonly resourcesItems: readonly DropdownLinkItem[] = [
    { label: 'Methodology', route: '/how-it-works', icon: 'bi-diagram-3' },
    { label: 'Evaluation Metrics', route: '/analytics', icon: 'bi-bar-chart' },
    { label: 'Scan History', route: '/history', icon: 'bi-clock-history' },
    { label: 'URL Anatomy Guide', route: '/how-it-works', icon: 'bi-layers' },
  ];

  ngOnInit(): void {
    this.backendStatus.refresh();

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.closeAll();
      });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.closeAll();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.closeAll();
    }
  }

  protected openMenu(menu: IvoryMenuId): void {
    this.clearHoverTimeout();
    if (this.activeMenu() !== menu) {
      this.openedByHoverAt = Date.now();
      this.openedMenuByHover = menu;
      this.activeMenu.set(menu);
    }
  }

  protected scheduleCloseMenu(): void {
    this.clearHoverTimeout();
    this.hoverCloseTimeout = setTimeout(() => {
      this.openedMenuByHover = null;
      this.activeMenu.set(null);
    }, 140);
  }

  protected cancelCloseMenu(): void {
    this.clearHoverTimeout();
  }

  protected toggleMenu(menu: IvoryMenuId): void {
    this.clearHoverTimeout();
    if (
      this.activeMenu() === menu &&
      this.openedMenuByHover === menu &&
      Date.now() - this.openedByHoverAt < 350
    ) {
      this.openedMenuByHover = null;
      return;
    }
    this.openedMenuByHover = null;
    this.activeMenu.set(this.activeMenu() === menu ? null : menu);
  }

  protected toggleMobile(): void {
    this.mobileOpen.update((open) => !open);
  }

  protected closeAll(): void {
    this.clearHoverTimeout();
    this.activeMenu.set(null);
    this.mobileOpen.set(false);
  }

  protected handlePrimaryCta(): void {
    this.closeAll();
    void this.router.navigate(['/']).then(() => {
      if (isPlatformBrowser(this.platformId)) {
        setTimeout(() => {
          const input = document.getElementById('urlInput') as HTMLInputElement | null;
          input?.focus();
        }, 40);
      }
    });
  }

  private clearHoverTimeout(): void {
    if (this.hoverCloseTimeout !== null) {
      clearTimeout(this.hoverCloseTimeout);
      this.hoverCloseTimeout = null;
    }
  }
}
