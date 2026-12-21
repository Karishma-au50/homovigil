import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AppMenu } from './app.menu';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterModule, AppMenu],
    template: `
    <aside
        class="hv-sb relative overflow-hidden h-full fixed lg:static inset-y-0 left-0 z-50 flex flex-col shrink-0 transition-[width,transform] duration-200 ease-out"
        [ngClass]="[
            collapsed ? 'lg:w-[76px]' : 'lg:w-[240px]',
            mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'
        ]"
    >
        <!-- Brand Header -->
        <div class="relative z-10 px-4 pt-4 pb-3 shrink-0">
            <a
                routerLink="/home"
                class="block bg-white rounded-xl shadow-sm select-none no-underline"
                [ngClass]="collapsed ? 'lg:w-11 lg:h-11 lg:mx-auto lg:flex lg:items-center lg:justify-center lg:p-0 px-2.5 py-2' : 'px-2.5 py-2'"
            >
                <img
                    src="assets/logo.png"
                    alt="Haemovigil"
                    class="h-16 w-full mx-auto object-contain"
                    [class.lg:hidden]="collapsed"
                />
                <!-- Blood drop icon when collapsed -->
                <svg *ngIf="collapsed" class="hidden lg:block w-6 h-6 text-[#991B1B]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2.25c-.4 0-.77.19-1 .51C9.1 5.45 5.25 10.62 5.25 14.5a6.75 6.75 0 1 0 13.5 0c0-3.88-3.85-9.05-5.75-11.74a1.22 1.22 0 0 0-1-.51Zm0 15.25a1 1 0 0 1-1-1v-1.25H9.75a1 1 0 1 1 0-2H11V12a1 1 0 1 1 2 0v1.25h1.25a1 1 0 1 1 0 2H13v1.25a1 1 0 0 1-1 1Z"/>
                </svg>
            </a>
        </div>

        <!-- Scrollable Menu -->
        <nav class="relative z-10 flex-1 overflow-y-auto px-3 pb-4 hv-sb-scroll">
            <app-menu [collapsed]="collapsed" (itemSelected)="itemSelected.emit()"></app-menu>
        </nav>

        <!-- Decorative Bottom Sidebar Asset -->
        <img
            src="assets/sidebar-asset.png"
            alt=""
            aria-hidden="true"
            class="pointer-events-none select-none absolute bottom-0 left-0 w-full max-h-48 object-contain object-bottom opacity-40 z-0"
            [class.lg:hidden]="collapsed"
        />
    </aside>
    `,
    styles: [`
        :host {
            display: flex;
            height: 100%;
            flex-shrink: 0;
        }
        .hv-sb {
            background: linear-gradient(180deg, #A33333 0%, #8A2424 55%, #5C1515 100%);
        }
        @media (min-width: 1024px) {
            .hv-sb {
                background: transparent;
            }
        }
        .hv-sb-scroll::-webkit-scrollbar { width: 5px; }
        .hv-sb-scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 6px; }
    `]
})
export class AppSidebar {
    @Input() collapsed = false;
    @Input() mobileOpen = false;
    @Output() itemSelected = new EventEmitter<void>();
}
