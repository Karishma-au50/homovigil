import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AppTopbar } from './app.topbar';
import { AppSidebar } from './app.sidebar';
import { LayoutService } from '../service/layout.service';
import { AppFooter } from './app.footer';

@Component({
    selector: 'app-layout',
    standalone: true,
    imports: [CommonModule, AppTopbar, AppSidebar, RouterModule, AppFooter],
    template: `
    <div class="hv-frame h-screen overflow-hidden flex">
        <!-- Mobile drawer backdrop -->
        <div
            *ngIf="layoutService.layoutState().staticMenuMobileActive"
            (click)="closeMobile()"
            class="fixed inset-0 bg-black/40 z-40 lg:hidden"
        ></div>

        <!-- Inset Sidebar -->
        <app-sidebar
            [collapsed]="!!layoutService.layoutState().staticMenuDesktopInactive"
            [mobileOpen]="!!layoutService.layoutState().staticMenuMobileActive"
            (itemSelected)="closeMobile()"
        ></app-sidebar>

        <!-- Right Column: slim top red bezel + floating workspace -->
        <div class="flex-1 min-w-0 flex flex-col">
            <div class="h-3 lg:h-[14px] shrink-0"></div>

            <main class="hv-workspace flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-[#1B212D] text-slate-900 dark:text-slate-100 lg:rounded-tl-2xl">
                <app-topbar></app-topbar>

                <div #scrollContainer class="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
                    <div #viewBox>
                        <router-outlet (activate)="onRouteActivate()"></router-outlet>
                    </div>
                </div>

                <app-footer></app-footer>
            </main>
        </div>
    </div>
    `,
    styles: [`
        .hv-frame {
            background: linear-gradient(180deg, #A33333 0%, #8A2424 55%, #5C1515 100%);
        }
        .hv-workspace {
            box-shadow: -6px 0 24px -12px rgba(60, 10, 10, 0.35), 0 -6px 18px -12px rgba(60, 10, 10, 0.3);
        }
    `]
})
export class AppLayout implements OnInit, OnDestroy {
    layoutService = inject(LayoutService);
    router = inject(Router);
    private navSub: Subscription | null = null;
    private activeAnim: Animation | null = null;

    @ViewChild('scrollContainer') scrollContainer?: ElementRef<HTMLDivElement>;
    @ViewChild('viewBox') viewBox?: ElementRef<HTMLDivElement>;

    ngOnInit(): void {
        this.navSub = this.router.events
            .pipe(filter((e) => e instanceof NavigationEnd))
            .subscribe(() => this.closeMobile());
    }

    onRouteActivate(): void {
        if (this.scrollContainer?.nativeElement) {
            this.scrollContainer.nativeElement.scrollTop = 0;
        }
        const el = this.viewBox?.nativeElement;
        if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        // Cancellable GPU-composited entrance (ui-ux-pro-max Page Transition)
        this.activeAnim?.cancel();
        this.activeAnim = el.animate(
            [
                { opacity: 0, transform: 'translateY(14px)' },
                { opacity: 1, transform: 'translateY(0px)' }
            ],
            {
                duration: 320,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'none'
            }
        );
    }

    closeMobile(): void {
        if (this.layoutService.layoutState().staticMenuMobileActive) {
            this.layoutService.layoutState.update((prev) => ({
                ...prev,
                staticMenuMobileActive: false,
                overlayMenuActive: false,
            }));
        }
    }

    ngOnDestroy(): void {
        this.navSub?.unsubscribe();
        this.activeAnim?.cancel();
    }
}
