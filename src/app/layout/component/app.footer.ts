import { Component } from '@angular/core';

@Component({
    standalone: true,
    selector: 'app-footer',
    template: `
    <footer class="shrink-0 border-t border-slate-200 dark:border-slate-700 py-3 text-center text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-[#14171F]">
        Product of <span class="font-semibold text-[#991B1B] dark:text-rose-300">Alliance Transfusion</span>
    </footer>
    `
})
export class AppFooter {}
