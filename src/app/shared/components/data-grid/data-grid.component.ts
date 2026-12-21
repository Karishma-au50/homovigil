import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { GridColumn, GridSortDirection, GridSortEvent } from './data-grid.types';

@Component({
  selector: 'app-data-grid',
  standalone: true,
  imports: [CommonModule, FormsModule, TooltipModule],
  providers: [DatePipe],
  templateUrl: './data-grid.component.html',
  styleUrl: './data-grid.component.scss',
})
export class DataGridComponent implements AfterViewInit, OnDestroy {
  @Input() columns: GridColumn[] = [];
  @Input() data: any[] = [];
  @Input() loading = false;
  @Input() loadingMore = false;
  @Input() hasMore = false;
  @Input() serverSide = false;
  @Input() searchable = true;
  @Input() searchPlaceholder = 'Search...';
  @Input() maxHeight = 'calc(100vh - 250px)';
  @Input() emptyMessage = 'No records found';
  @Input() totalCount?: number;
  @Input() clickableRows = false;

  @Output() searchChange = new EventEmitter<string>();
  @Output() sortChange = new EventEmitter<GridSortEvent>();
  @Output() loadMore = new EventEmitter<void>();
  @Output() rowClick = new EventEmitter<any>();

  @ViewChild('scrollContainer') scrollContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('scrollSentinel') scrollSentinel?: ElementRef<HTMLDivElement>;

  searchText = '';
  sortField: string | null = null;
  sortDirection: GridSortDirection = null;
  skeletonRows = [1, 2, 3, 4, 5, 6];

  private searchTimer: any = null;
  private observer: IntersectionObserver | null = null;

  constructor(private datePipe: DatePipe) {}

  ngAfterViewInit(): void {
    this.setupInfiniteObserver();
  }

  private setupInfiniteObserver(): void {
    const root = this.scrollContainer?.nativeElement;
    const sentinel = this.scrollSentinel?.nativeElement;
    if (!root || !sentinel || typeof IntersectionObserver === 'undefined') return;

    this.observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (hit && this.hasMore && !this.loading && !this.loadingMore) {
          this.loadMore.emit();
        }
      },
      { root, rootMargin: '120px' }
    );
    this.observer.observe(sentinel);
  }

  onSearchInput(value: string): void {
    this.searchText = value;
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.searchChange.emit(this.searchText.trim());
    }, 250);
  }

  clearSearch(): void {
    this.searchText = '';
    clearTimeout(this.searchTimer);
    this.searchChange.emit('');
  }

  toggleSort(col: GridColumn): void {
    if (!col.sortable) return;

    if (this.sortField !== col.field) {
      this.sortField = col.field;
      this.sortDirection = 'asc';
    } else if (this.sortDirection === 'asc') {
      this.sortDirection = 'desc';
    } else {
      this.sortField = null;
      this.sortDirection = null;
    }

    this.sortChange.emit({
      field: this.sortField || col.field,
      direction: this.sortDirection,
    });
  }

  get displayedRows(): any[] {
    let rows = this.data || [];
    if (this.serverSide) return rows;

    const q = this.searchText.trim().toLowerCase();
    if (q) {
      const searchableCols = this.columns.filter((c) => c.type !== 'actions' && c.type !== 'index');
      rows = rows.filter((row) =>
        searchableCols.some((c) => String(this.readValue(row, c.field) ?? '').toLowerCase().includes(q))
      );
    }

    if (this.sortField && this.sortDirection) {
      const field = this.sortField;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        const av = this.readValue(a, field);
        const bv = this.readValue(b, field);
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
        return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
      });
    }

    return rows;
  }

  readValue(row: any, field: string): any {
    if (!row || !field) return undefined;
    return field.includes('.')
      ? field.split('.').reduce((acc, k) => (acc != null ? acc[k] : undefined), row)
      : row[field];
  }

  formatCell(row: any, col: GridColumn, index: number): string {
    if (col.format) return col.format(row, index);
    if (col.type === 'index') return String(index + 1);
    const val = this.readValue(row, col.field);
    if (val === undefined || val === null || val === '') return '—';
    if (col.type === 'date') {
      return this.datePipe.transform(val, col.dateFormat || 'MMM dd, yyyy | hh:mm a') || '—';
    }
    return String(val);
  }

  isTruncated(el: HTMLElement): boolean {
    return el.scrollWidth > el.clientWidth;
  }

  alignClass(align?: 'left' | 'center' | 'right'): string {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-right';
    return 'text-left';
  }

  actionColorClass(severity?: 'default' | 'danger' | 'success'): string {
    if (severity === 'danger') {
      return 'text-slate-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40';
    }
    if (severity === 'success') {
      return 'text-slate-500 dark:text-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40';
    }
    return 'text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60';
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchTimer);
    this.observer?.disconnect();
  }
}
