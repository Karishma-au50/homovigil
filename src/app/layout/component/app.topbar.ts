import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { ButtonModule } from 'primeng/button';
import { LayoutService } from '../service/layout.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [RouterModule, CommonModule, OverlayPanelModule, ButtonModule],
    templateUrl: './app.topbar.html',
})
export class AppTopbar {
    authService = inject(AuthService);
    router = inject(Router);
    layoutService = inject(LayoutService);

    toggleDarkMode(event?: MouseEvent): void {
        this.layoutService.setThemeTransitionOrigin(event);
        this.layoutService.layoutConfig.update((state) => ({ ...state, darkTheme: !state.darkTheme }));
    }

    get userInitials(): string {
        const name = (this.authService.currentUser?.name || 'U').trim();
        const parts = name.split(/\s+/);
        return parts.length >= 2
            ? (parts[0][0] + parts[1][0]).toUpperCase()
            : name.slice(0, 2).toUpperCase();
    }

    get userAvatar(): string {
        const user = this.authService.currentUser;
        if (user?.avatar) return user.avatar;
        return user?.gender === 'female' ? 'assets/avatars/f1.png' : 'assets/avatars/m1.png';
    }

    get displayRole(): string {
        const role = this.authService.currentUser?.role;
        if (!role) return 'User';
        return role.toLowerCase() === 'sales' ? 'Ward' : role;
    }

    logout(): void {
        localStorage.removeItem('slcAuthToken');
        this.authService.signOut().subscribe(() => {
            this.router.navigate(['/login']);
        });
    }
}
