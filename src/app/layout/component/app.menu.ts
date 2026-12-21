import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { filter, Subscription } from 'rxjs';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, RouterModule],
    template: `
    <ul #menuList class="relative list-none m-0 p-0">
        <!-- Sliding active pill indicator -->
        <li
            *ngIf="pillVisible"
            aria-hidden="true"
            class="hv-pill pointer-events-none absolute top-0 left-0 right-0 rounded-[10px] bg-white dark:bg-[#1E2430] shadow-md z-0"
            [style.transform]="'translateY(' + pillTop + 'px)'"
            [style.height.px]="pillHeight"
        ></li>

        <ng-container *ngFor="let section of model">
            <li class="pt-4 pb-1.5 px-2 relative z-10" [class.lg:hidden]="collapsed">
                <span class="text-[11px] font-bold uppercase tracking-wider text-rose-100/70">
                    {{ section.label }}
                </span>
            </li>
            <li *ngIf="collapsed" class="hidden lg:block border-t border-white/15 my-2.5 mx-2 relative z-10"></li>

            <li *ngFor="let item of section.items" class="mb-1 relative z-10">
                <a
                    [routerLink]="item.routerLink"
                    routerLinkActive="hv-active"
                    (click)="itemSelected.emit()"
                    [title]="item.label"
                    class="flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-white/85 hover:bg-white/10 hover:text-white text-sm font-medium no-underline transition-colors duration-200"
                    [ngClass]="collapsed ? 'lg:justify-center lg:px-0' : ''"
                >
                    <i [class]="item.icon" class="text-base shrink-0"></i>
                    <span class="leading-snug truncate" [class.lg:hidden]="collapsed">{{ item.label }}</span>
                </a>
            </li>
        </ng-container>
    </ul>
    `,
    styles: [`
        .hv-pill {
            transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), height 200ms ease;
            will-change: transform;
        }
        a.hv-active {
            color: #991B1B !important;
            font-weight: 600;
        }
        a.hv-active:hover {
            background: transparent !important;
            color: #881337 !important;
        }
        :host-context(.app-dark) a.hv-active {
            color: #ffffff !important;
        }
        :host-context(.app-dark) a.hv-active:hover {
            color: #fecaca !important;
        }
        @media (prefers-reduced-motion: reduce) {
            .hv-pill {
                transition: none;
            }
        }
    `]
})
export class AppMenu implements OnInit, AfterViewInit, OnChanges, OnDestroy {
    @Input() collapsed = false;
    @Output() itemSelected = new EventEmitter<void>();
    @ViewChild('menuList') menuList?: ElementRef<HTMLUListElement>;

    private authService = inject(AuthService);
    private router = inject(Router);
    private userSub: Subscription | null = null;
    private navSub: Subscription | null = null;
    private resizeObserver: ResizeObserver | null = null;
    model: any[] = [];

    pillVisible = false;
    pillTop = 0;
    pillHeight = 40;

    ngOnInit() {
        this.userSub = this.authService.user$.subscribe(user => {
            const userRole = user?.role;

            const fullMenu = [
                {
                    label: 'Overview',
                    role: 'Admin',
                    items: [
                        { label: 'Dashboard', icon: 'pi pi-home', routerLink: ['/home'] },
                        { label: 'User Management', icon: 'pi pi-user-edit', routerLink: ['/users'] }
                    ]
                },
                {
                    label: 'Patient Management',
                    role: 'Admin',
                    items: [
                        { label: 'Patient List', icon: 'pi pi-users', routerLink: ['/allPatient'] }
                    ]
                },
                {
                    label: 'Bag Management',
                    role: 'Admin',
                    items: [
                        { label: 'Allocate Bag', icon: 'pi pi-plus-circle', routerLink: ['/allocateBag'] },
                        { label: 'Issue Bag', icon: 'pi pi-check-square', routerLink: ['/releaseBag'] },
                        { label: 'Blood Component Management', icon: 'pi pi-sitemap', routerLink: ['/allocationHistory'] },
                        { label: 'Transfusion Update', icon: 'pi pi-heart', routerLink: ['/transfusionUpdate'] }
                    ]
                },
                {
                    label: 'Sales Management',
                    role: 'ward',
                    items: [
                        { label: 'Sales', icon: 'pi pi-shopping-bag', routerLink: ['/sales'] }
                    ]
                },
                {
                    label: 'Sales Management',
                    role: 'sales',
                    items: [
                        { label: 'Sales', icon: 'pi pi-shopping-bag', routerLink: ['/sales'] }
                    ]
                },
                {
                    label: 'Blood Bank Management',
                    role: 'bloodbank',
                    items: [
                        { label: 'Blood Bank Stock', icon: 'pi pi-database', routerLink: ['/bloodbank'] }
                    ]
                }
            ];

            this.model = this.filterMenuByRole(fullMenu, userRole);
            this.schedulePillSync();
        });

        this.navSub = this.router.events
            .pipe(filter((e) => e instanceof NavigationEnd))
            .subscribe(() => this.schedulePillSync());
    }

    ngAfterViewInit(): void {
        this.schedulePillSync();
        const list = this.menuList?.nativeElement;
        if (list && typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(() => this.syncPillNow());
            this.resizeObserver.observe(list);
        }
    }

    ngOnChanges(): void {
        this.schedulePillSync();
        setTimeout(() => this.syncPillNow(), 220);
    }

    private syncPillNow(): void {
        const list = this.menuList?.nativeElement;
        if (!list) return;
        const active = list.querySelector('a.hv-active') as HTMLElement | null;
        if (active) {
            this.pillTop = active.getBoundingClientRect().top - list.getBoundingClientRect().top;
            this.pillHeight = active.offsetHeight;
            this.pillVisible = true;
        } else {
            this.pillVisible = false;
        }
    }

    private schedulePillSync(): void {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => this.syncPillNow());
        });
    }

    ngOnDestroy() {
        this.userSub?.unsubscribe();
        this.navSub?.unsubscribe();
        this.resizeObserver?.disconnect();
    }

    filterMenuByRole(menu: any[], role: string | undefined): any[] {
        const currentRole = role?.toLowerCase();
        const privilegedRoles = ['admin', 'user', 'ward'];

        return menu
            .filter(item => {
                const itemRole = item.role?.toLowerCase();

                if (item.label === 'User Management' && currentRole === 'user') {
                    return false;
                }
                if (itemRole === 'ward') {
                    return currentRole === 'ward';
                }
                if (itemRole === 'sales') {
                    return currentRole === 'sales';
                }
                if (currentRole && privilegedRoles.includes(currentRole)) {
                    return true;
                }
                return !itemRole || itemRole === currentRole;
            })
            .map(item => {
                const newItem = { ...item };
                if (newItem.items) {
                    newItem.items = this.filterMenuByRole(newItem.items, role);
                }
                return newItem;
            });
    }
}
