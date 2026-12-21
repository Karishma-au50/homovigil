import { Injectable, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { AuditLogEntry, BloodBag, PatientOption, StockBucket, StockState } from './bloodbank.model';

function createBucket(defaultSortField: string): StockBucket {
  return {
    items: [],
    page: 1,
    totalCount: 0,
    hasMore: false,
    loaded: false,
    loading: false,
    loadingMore: false,
    search: '',
    bloodGroup: null,
    sortField: defaultSortField,
    sortOrder: 'desc'
  };
}

const PAGE_SIZE = 20;

@Injectable({ providedIn: 'root' })
export class BloodbankStore {
  private authService = inject(AuthService);

  // Stats cache
  statsLoaded = false;
  loadingStats = false;
  totalBagsCount = 0;
  groupStats: { [key: string]: number } = {};

  // Server-side infinite scroll buckets
  inStock = createBucket('createdAt');
  outOfStock = createBucket('dispatchedAt');

  // Patients & per-bag audit cache
  patients: PatientOption[] = [];
  patientsLoaded = false;
  loadingPatients = false;
  private bagLogsCache = new Map<string, AuditLogEntry[]>();

  bucket(state: StockState): StockBucket {
    return state === 'in_stock' ? this.inStock : this.outOfStock;
  }

  loadStats(force = false): void {
    if ((this.statsLoaded && !force) || this.loadingStats) return;
    this.loadingStats = !this.statsLoaded;
    this.authService.getBloodbagStats().subscribe({
      next: (res: any) => {
        const stats = res.data;
        this.totalBagsCount = stats?.overview?.totalBloodbags || 0;
        this.groupStats = stats?.overview?.bloodGroupStats || {};
        this.statsLoaded = true;
        this.loadingStats = false;
      },
      error: () => {
        this.loadingStats = false;
      }
    });
  }

  loadStock(
    state: StockState,
    opts: {
      force?: boolean;
      search?: string;
      bloodGroup?: string | null;
      sortField?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): void {
    const b = this.bucket(state);
    const nextSearch = opts.search !== undefined ? opts.search : b.search;
    const nextGroup = opts.bloodGroup !== undefined ? opts.bloodGroup : b.bloodGroup;
    const nextSortField = opts.sortField || b.sortField;
    const nextSortOrder = opts.sortOrder || b.sortOrder;

    const queryUnchanged =
      b.loaded &&
      nextSearch === b.search &&
      nextGroup === b.bloodGroup &&
      nextSortField === b.sortField &&
      nextSortOrder === b.sortOrder;

    if (queryUnchanged && !opts.force) return;

    b.search = nextSearch;
    b.bloodGroup = nextGroup;
    b.sortField = nextSortField;
    b.sortOrder = nextSortOrder;
    b.page = 1;
    // Show shimmer only when no cached rows are available yet
    b.loading = !b.loaded;

    this.authService
      .getAllBloodbags({
        stockState: state,
        page: 1,
        limit: PAGE_SIZE,
        search: b.search.trim() || undefined,
        bloodGroup: b.bloodGroup || undefined,
        sortBy: b.sortField,
        sortOrder: b.sortOrder
      })
      .subscribe({
        next: (res: any) => {
          const rows: BloodBag[] = res.data?.bloodbags || [];
          b.items = rows;
          b.totalCount = res.data?.pagination?.totalCount ?? rows.length;
          b.hasMore = Boolean(res.data?.pagination?.hasNext);
          b.loaded = true;
          b.loading = false;
        },
        error: () => {
          b.loading = false;
        }
      });
  }

  loadMore(state: StockState): void {
    const b = this.bucket(state);
    if (b.loading || b.loadingMore || !b.hasMore) return;

    b.page += 1;
    b.loadingMore = true;

    this.authService
      .getAllBloodbags({
        stockState: state,
        page: b.page,
        limit: PAGE_SIZE,
        search: b.search.trim() || undefined,
        bloodGroup: b.bloodGroup || undefined,
        sortBy: b.sortField,
        sortOrder: b.sortOrder
      })
      .subscribe({
        next: (res: any) => {
          const chunk: BloodBag[] = res.data?.bloodbags || [];
          b.items = [...b.items, ...chunk];
          b.totalCount = res.data?.pagination?.totalCount ?? b.items.length;
          b.hasMore = Boolean(res.data?.pagination?.hasNext);
          b.loadingMore = false;
        },
        error: () => {
          b.loadingMore = false;
        }
      });
  }

  loadOutOfStockCountIfNeeded(): void {
    if (this.outOfStock.loaded) return;
    this.authService.getAllBloodbags({ stockState: 'out_of_stock', page: 1, limit: 1 }).subscribe({
      next: (res: any) => {
        this.outOfStock.totalCount = res.data?.pagination?.totalCount ?? 0;
      },
      error: () => {}
    });
  }

  loadPatientsIfNeeded(): void {
    if (this.patientsLoaded || this.loadingPatients) return;
    this.loadingPatients = true;
    this.authService.getAllPatients().subscribe({
      next: (res: any) => {
        const list = res.data?.patients || res.data || [];
        this.patients = list.map((p: any) => {
          const name = [p.firstname, p.lastname].filter(Boolean).join(' ').trim() || 'Unknown';
          const uhid = p.UHID ? `UHID: ${p.UHID}` : '';
          const bg = p.bloodGroup ? ` • ${p.bloodGroup}` : '';
          return {
            _id: p._id,
            label: `${name}${uhid ? ' (' + uhid + ')' : ''}${bg}`,
            bloodGroup: p.bloodGroup || null,
            uhid: p.UHID || null
          };
        });
        this.patientsLoaded = true;
        this.loadingPatients = false;
      },
      error: () => {
        this.loadingPatients = false;
      }
    });
  }

  getCachedBagLogs(bloodBagId: string): AuditLogEntry[] | undefined {
    return this.bagLogsCache.get(bloodBagId);
  }

  fetchBagLogs(bloodBagId: string, onDone: (logs: AuditLogEntry[]) => void): void {
    const cached = this.bagLogsCache.get(bloodBagId);
    if (cached) {
      onDone(cached);
      return;
    }
    this.authService.getBloodbagAuditLogs({ search: bloodBagId, page: 1, limit: 50 }).subscribe({
      next: (res: any) => {
        const logs: AuditLogEntry[] = (res.data?.logs || [])
          .filter((l: AuditLogEntry) => l.bloodBagId === bloodBagId)
          .sort((a: AuditLogEntry, b: AuditLogEntry) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        this.bagLogsCache.set(bloodBagId, logs);
        onDone(logs);
      },
      error: () => onDone([])
    });
  }

  refreshAfterMutation(activeTab: StockState): void {
    this.bagLogsCache.clear();
    this.loadStats(true);
    if (activeTab === 'in_stock') {
      this.outOfStock.loaded = false;
      this.loadStock('in_stock', { force: true });
      this.loadOutOfStockCountIfNeeded();
    } else {
      this.inStock.loaded = false;
      this.loadStock('out_of_stock', { force: true });
    }
  }
}
