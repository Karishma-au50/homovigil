import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="rendered"
      class="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-y-auto bg-slate-900/50 backdrop-blur-[2px]"
      [ngClass]="closing ? 'hv-cd-backdrop-out' : 'hv-cd-backdrop'"
    >
      <div
        class="relative my-auto w-full max-w-md rounded-2xl bg-white dark:bg-[#232936] border border-slate-200 dark:border-slate-600/70 shadow-2xl p-4"
        [ngClass]="closing ? 'hv-cd-card-out' : 'hv-cd-card'"
        role="dialog"
        aria-modal="true"
      >
        <button
          type="button"
          (click)="onCancel()"
          aria-label="Close"
          class="absolute top-3.5 right-3.5 w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700/60 border-0 bg-transparent cursor-pointer transition-colors"
        >
          <i class="pi pi-times !text-xs"></i>
        </button>

        <div class="flex items-start gap-2.5 pr-7">
          <div
            class="w-11 h-11 rounded-full flex items-center justify-center shrink-0 border mt-0.5"
            [ngClass]="variant === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60 text-amber-600 dark:text-amber-400'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-[#B44343] dark:text-rose-400'"
          >
            <i [class]="icon + ' text-lg'"></i>
          </div>

          <div class="min-w-0 flex-1 pt-0.5">
            <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 m-0 leading-snug">{{ title }}</h3>
            <p class="text-[11px] text-slate-500 dark:text-slate-300 !m-0 leading-relaxed">
              {{ message }}
            </p>
            <div
              *ngIf="badgeText"
              class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/45 border border-rose-200/80 dark:border-rose-800/60 text-[11px] font-mono font-semibold text-[#991B1B] dark:text-rose-200"
            >
              <i class="pi pi-barcode text-[10px]"></i>
              <span>{{ badgeText }}</span>
            </div>
          </div>
        </div>

        <div class="mt-1 flex justify-end">
          <button
            type="button"
            (click)="confirm.emit()"
            [disabled]="loading"
            class="px-5 py-2 rounded-lg text-xs font-semibold border-0 text-white disabled:opacity-50 cursor-pointer transition inline-flex items-center gap-1.5 shadow-sm"
            [ngClass]="variant === 'warning' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#B44343] hover:bg-[#991B1B]'"
          >
            <i *ngIf="loading" class="pi pi-spin pi-spinner !text-xs"></i>
            <span>{{ confirmLabel }}</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes hvCdFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes hvCdFadeOut { from { opacity: 1; } to { opacity: 0; } }
    @keyframes hvCdPopIn {
      from { opacity: 0; transform: scale(0.95) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes hvCdPopOut {
      from { opacity: 1; transform: scale(1) translateY(0); }
      to { opacity: 0; transform: scale(0.95) translateY(8px); }
    }
    .hv-cd-backdrop { animation: hvCdFadeIn 170ms ease-out forwards; }
    .hv-cd-backdrop-out { animation: hvCdFadeOut 170ms ease-in forwards; }
    .hv-cd-card { animation: hvCdPopIn 190ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .hv-cd-card-out { animation: hvCdPopOut 160ms ease-in forwards; }
    @media (prefers-reduced-motion: reduce) {
      .hv-cd-backdrop, .hv-cd-backdrop-out, .hv-cd-card, .hv-cd-card-out { animation: none; }
    }
  `]
})
export class ConfirmDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() title = 'Confirm Action';
  @Input() subtitle = '';
  @Input() message = '';
  @Input() badgeText = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() icon = 'pi pi-exclamation-triangle';
  @Input() variant: 'danger' | 'primary' | 'warning' = 'primary';
  @Input() loading = false;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  rendered = false;
  closing = false;
  private closeTimer: any;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']) {
      if (this.visible) {
        clearTimeout(this.closeTimer);
        this.closing = false;
        this.rendered = true;
      } else if (this.rendered) {
        this.startClose();
      }
    }
  }

  onCancel(): void {
    if (this.loading) return;
    this.cancel.emit();
  }

  private startClose(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.rendered = false;
      this.closing = false;
      return;
    }
    this.closing = true;
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      this.rendered = false;
      this.closing = false;
    }, 170);
  }
}
