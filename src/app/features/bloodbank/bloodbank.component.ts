import { Component, OnInit, OnDestroy, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { AutoCompleteModule, AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { DatePickerModule } from 'primeng/datepicker';
import { ToastModule } from 'primeng/toast';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../core/auth/auth.service';
import { DataGridComponent, GridColumn, GridSortEvent } from '../../shared/components/data-grid';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { AuditLogEntry, BloodBag, PatientOption, StockBucket } from './bloodbank.model';
import { BloodbankStore } from './bloodbank.store';

@Component({
  selector: 'app-bloodbank',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DropdownModule,
    AutoCompleteModule,
    DatePickerModule,
    ToastModule,
    InputTextModule,
    TooltipModule,
    DataGridComponent,
    ConfirmDialogComponent
  ],
  providers: [MessageService],
  templateUrl: './bloodbank.component.html',
  styleUrls: ['./bloodbank.component.scss']
})
export class BloodbankComponent implements OnInit, OnDestroy {
  @ViewChild('groupTpl', { static: true }) groupTpl!: TemplateRef<any>;
  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild('noteTpl', { static: true }) noteTpl!: TemplateRef<any>;

  // View Tab
  activeTab: 'in_stock' | 'out_of_stock' = 'in_stock';
  selectedGroupFilter: string | null = null;

  // Grid Columns
  inventoryColumns: GridColumn<BloodBag>[] = [];
  outOfStockColumns: GridColumn<BloodBag>[] = [];

  // Bag Detail & Audit History Modal
  selectedBagDetail: BloodBag | null = null;
  isClosingBagDetail = false;
  bagDetailLogs: AuditLogEntry[] = [];
  isLoadingBagDetailLogs = false;
  selectedAuditNote: AuditLogEntry | null = null;

  // Reusable Confirm Modal State
  confirmState = {
    visible: false,
    title: '',
    subtitle: '',
    message: '',
    badgeText: '',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    icon: 'pi pi-exclamation-triangle',
    variant: 'primary' as 'danger' | 'primary' | 'warning',
    loading: false,
    onConfirm: () => {}
  };

  // Dialog Controls
  registerDialog = false;
  dispatchDialog = false;
  isClosingRegister = false;
  isClosingDispatch = false;
  isClosingNote = false;
  isSaving = false;
  isDispatching = false;
  minExpiryDate = new Date();

  // Form State (New Bag)
  newBag: BloodBag = {
    bloodBagId: '',
    bloodGroup: '',
    bloodcomponent: '',
    volume: undefined,
    expiryDate: ''
  };

  // Dispatch Form State
  dispatchDestination: 'testing' | 'patient' = 'patient';
  selectedPatient: PatientOption | null = null;
  dispatchNotes = '';
  patients: PatientOption[] = [];
  filteredPatients: PatientOption[] = [];
  isLoadingPatients = false;

  // RFID Scanner & Service States
  socket: WebSocket | null = null;
  isScannerConnected = false;
  rfidStatus: 'checking' | 'connected' | 'offline' | 'outdated' = 'checking';
  runningVersion = '';
  expectedVersion = '2.0.0';

  // RFID Mode States
  isScanningForRegister = false;
  isScanningForDispatch = false;
  scannedDispatchBag: BloodBag | null = null;
  manualDispatchRfid = '';

  // Dropdown Options
  bloodGroups = [
    { label: 'A+', value: 'A+' },
    { label: 'A-', value: 'A-' },
    { label: 'B+', value: 'B+' },
    { label: 'B-', value: 'B-' },
    { label: 'AB+', value: 'AB+' },
    { label: 'AB-', value: 'AB-' },
    { label: 'O+', value: 'O+' },
    { label: 'O-', value: 'O-' }
  ];

  bloodComponents = [
    { label: 'WB', value: 'WB' },
    { label: 'PRBC+FFP', value: 'PRBC+FFP' },
    { label: 'PRBC + FFP + RDP', value: 'PRBC + FFP + RDP' },
    { label: 'PRBC + FFP + BC-RDP + Buffycoat', value: 'PRBC + FFP + BC-RDP + Buffycoat' },
    { label: 'PRBC + Plasma', value: 'PRBC + Plasma' },
    { label: 'LR-PRBC + FFP + BC-RDP + Buffy Coat', value: 'LR-PRBC + FFP + BC-RDP + Buffy Coat' },
    { label: 'LR-PRBC + FFP + Buffy Coat', value: 'LR-PRBC + FFP + Buffy Coat' },
    { label: 'LD-PRBC + FFP + BC-RDP + Buffycoat', value: 'LD-PRBC + FFP + BC-RDP + Buffycoat' },
    { label: 'PRBC+PRP', value: 'PRBC+PRP' }
  ];

  constructor(
    private authService: AuthService,
    private messageService: MessageService,
    public store: BloodbankStore
  ) {}

  ngOnInit(): void {
    this.inventoryColumns = [
      { field: 'bloodBagId', header: 'RFID Tag UID', sortable: true, width: '17%' },
      { field: 'bloodGroup', header: 'Group', type: 'template', template: this.groupTpl, sortable: true, width: '8%', align: 'center' },
      { field: 'bloodcomponent', header: 'Component', sortable: true, width: '16%' },
      { field: 'status', header: 'Status', type: 'template', template: this.statusTpl, sortable: true, width: '12%' },
      { field: 'volume', header: 'Volume', sortable: true, width: '9%', format: (b) => (b.volume ? `${b.volume} ml` : '—') },
      { field: 'createdAt', header: 'Registered', type: 'date', dateFormat: 'MMM d, y, h:mm a', sortable: true, width: '17%' },
      { field: 'expiryDate', header: 'Expiry', type: 'date', dateFormat: 'mediumDate', sortable: true, width: '12%' },
      {
        field: '_actions',
        header: 'Actions',
        type: 'actions',
        width: '9%',
        align: 'center',
        actions: [
          { icon: 'pi pi-trash', tooltip: 'Delete bag', severity: 'danger', onClick: (b) => this.confirmDelete(b) }
        ]
      }
    ];

    this.outOfStockColumns = [
      { field: 'bloodBagId', header: 'RFID Tag UID', sortable: true, width: '17%' },
      { field: 'bloodGroup', header: 'Group', type: 'template', template: this.groupTpl, sortable: true, width: '8%', align: 'center' },
      { field: 'bloodcomponent', header: 'Component', sortable: true, width: '15%' },
      { field: 'status', header: 'Status', type: 'template', template: this.statusTpl, sortable: true, width: '13%' },
      { field: 'patientId', header: 'Dispatched To', sortable: true, width: '17%', format: (b) => this.formatDispatchedPatient(b) },
      { field: 'dispatchedAt', header: 'Dispatched On', type: 'date', dateFormat: 'MMM d, y, h:mm a', sortable: true, width: '18%' },
      { field: 'expiryDate', header: 'Expiry', type: 'date', dateFormat: 'mediumDate', sortable: true, width: '12%' }
    ];

    this.store.loadStats(false);
    this.store.loadStock('in_stock', { force: false });
    this.store.loadOutOfStockCountIfNeeded();
    this.connectToRfidScanner();
  }

  ngOnDestroy(): void {
    if (this.socket) {
      this.socket.close();
    }
  }

  connectToRfidScanner(): void {
    try {
      this.rfidStatus = 'checking';
      this.socket = new WebSocket('ws://localhost:8080');

      const connTimeout = setTimeout(() => {
        if (this.socket && this.socket.readyState !== WebSocket.OPEN) {
          this.rfidStatus = 'offline';
          this.isScannerConnected = false;
        }
      }, 1500);

      this.socket.onopen = () => {
        clearTimeout(connTimeout);
        this.isScannerConnected = true;
        this.rfidStatus = 'connected';
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.event === 'card' && data.uid) {
            this.handleRfidScan(data.uid);
          } else if (data.event === 'status') {
            this.isScannerConnected = data.readersCount > 0;
            this.runningVersion = data.version || '1.0.0';
            this.rfidStatus = this.runningVersion !== this.expectedVersion ? 'outdated' : 'connected';
          } else if (data.event === 'reader-connected') {
            this.isScannerConnected = true;
            this.messageService.add({ severity: 'info', summary: 'Scanner Connected', detail: data.reader });
          } else if (data.event === 'reader-disconnected') {
            this.isScannerConnected = false;
            this.messageService.add({ severity: 'warn', summary: 'Scanner Disconnected', detail: 'RFID Reader unplugged' });
          }
        } catch (err) {
          console.error('[RFID] Parse error:', err);
        }
      };

      this.socket.onclose = () => {
        clearTimeout(connTimeout);
        this.isScannerConnected = false;
        this.rfidStatus = 'offline';
        setTimeout(() => this.connectToRfidScanner(), 5000);
      };

      this.socket.onerror = (err) => {
        console.error('[RFID] WebSocket error:', err);
      };
    } catch (e) {
      this.rfidStatus = 'offline';
      console.error('[RFID] Connection failed:', e);
    }
  }

  handleRfidScan(uid: string): void {
    this.messageService.add({ severity: 'success', summary: 'Card Scanned', detail: `UID: ${uid}` });

    const cleanUid = uid.trim();
    const matchedBag = this.store.inStock.items.find(bag => bag.bloodBagId === cleanUid);

    if (this.registerDialog && this.isScanningForRegister) {
      if (matchedBag) {
        this.messageService.add({
          severity: 'warn',
          summary: 'RFID Already Used',
          detail: 'This ID is already used.'
        });
        return;
      }
      this.authService.checkBloodbagRfid(cleanUid).subscribe((res: any) => {
        if (res?.data) {
          this.messageService.add({
            severity: 'warn',
            summary: 'RFID Already Used',
            detail: 'This ID is already used.'
          });
        } else {
          this.newBag.bloodBagId = cleanUid;
        }
      });
      return;
    }

    if (this.isScanningForDispatch) {
      if (matchedBag) {
        this.scannedDispatchBag = matchedBag;
        this.isScanningForDispatch = false;
        return;
      }

      this.authService.checkBloodbagRfid(cleanUid).subscribe((res: any) => {
        const existing = res?.data;
        if (existing && !existing.isDeleted) {
          if (existing.status === 'in_stock' || existing.status === 'in_testing') {
            this.scannedDispatchBag = existing;
            this.isScanningForDispatch = false;
          } else {
            this.messageService.add({
              severity: 'warn',
              summary: 'RFID Already Used',
              detail: 'This ID is already used.'
            });
          }
          return;
        }

        this.messageService.add({
          severity: 'error',
          summary: 'Bag Not Found',
          detail: `No active bag registered with RFID UID: ${cleanUid}`
        });
      });
      return;
    }

    if (matchedBag) {
      if (matchedBag.status === 'in_testing') {
        this.confirmReturnToStock(matchedBag);
      } else {
        this.openDispatchForBag(matchedBag);
      }
      return;
    }

    this.authService.checkBloodbagRfid(cleanUid).subscribe((res: any) => {
      const existing = res?.data;
      if (existing) {
        const isActive = !existing.isDeleted && (existing.status === 'in_stock' || existing.status === 'in_testing');
        if (isActive) {
          if (existing.status === 'in_testing') {
            this.confirmReturnToStock(existing);
          } else {
            this.openDispatchForBag(existing);
          }
        } else {
          this.messageService.add({
            severity: 'warn',
            summary: 'RFID Already Used',
            detail: 'This ID is already used.'
          });
        }
        return;
      }

      this.confirmState = {
        visible: true,
        title: 'New Tag Detected',
        subtitle: 'Unregistered RFID Tag',
        badgeText: cleanUid,
        message: 'This RFID tag is not registered yet. Would you like to register a new blood bag with this tag?',
        confirmLabel: 'Register Bag',
        cancelLabel: 'Dismiss',
        icon: 'pi pi-plus-circle',
        variant: 'primary',
        loading: false,
        onConfirm: () => {
          this.confirmState.visible = false;
          this.openRegisterDialog();
          this.newBag.bloodBagId = cleanUid;
        }
      };
    });
  }

  switchTab(tab: 'in_stock' | 'out_of_stock'): void {
    if (this.activeTab === tab) return;
    this.activeTab = tab;
    this.store.loadStock(tab, { bloodGroup: this.selectedGroupFilter, force: false });
  }

  get activeBucket(): StockBucket {
    return this.store.bucket(this.activeTab);
  }

  get activeGridColumns(): GridColumn<any>[] {
    return this.activeTab === 'in_stock' ? this.inventoryColumns : this.outOfStockColumns;
  }

  get activeGridEmptyMessage(): string {
    return this.activeTab === 'in_stock' ? 'No blood bags currently in stock.' : 'No out-of-stock bags.';
  }

  onGridSearch(query: string): void {
    this.store.loadStock(this.activeTab, { search: query });
  }

  onGridSort(event: GridSortEvent): void {
    const defaultField = this.activeTab === 'in_stock' ? 'createdAt' : 'dispatchedAt';
    this.store.loadStock(this.activeTab, {
      sortField: event.direction ? event.field : defaultField,
      sortOrder: event.direction || 'desc'
    });
  }

  onGridLoadMore(): void {
    this.store.loadMore(this.activeTab);
  }

  openBagDetailModal(bag: BloodBag): void {
    this.isClosingBagDetail = false;
    this.selectedBagDetail = bag;
    this.bagDetailLogs = [];
    if (!bag.bloodBagId) return;

    const cached = this.store.getCachedBagLogs(bag.bloodBagId);
    if (cached) {
      this.bagDetailLogs = cached;
      this.isLoadingBagDetailLogs = false;
      return;
    }

    this.isLoadingBagDetailLogs = true;
    this.store.fetchBagLogs(bag.bloodBagId, (logs) => {
      this.bagDetailLogs = logs;
      this.isLoadingBagDetailLogs = false;
    });
  }

  closeBagDetailModal(): void {
    if (this.isClosingBagDetail) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.selectedBagDetail = null;
      this.bagDetailLogs = [];
      return;
    }
    this.isClosingBagDetail = true;
    setTimeout(() => {
      this.selectedBagDetail = null;
      this.bagDetailLogs = [];
      this.isClosingBagDetail = false;
    }, 170);
  }

  get bagDetailSummary(): {
    patientName: string | null;
    uhid: string | null;
    haemovigilId: string | null;
    lastAction: string | null;
    status: string;
  } {
    const latest = this.bagDetailLogs[0];
    const p = this.selectedBagDetail?.patientId;
    const pObj = p && typeof p === 'object' ? p : null;
    const fallbackName = pObj ? [pObj.firstname, pObj.lastname].filter(Boolean).join(' ').trim() : '';

    return {
      patientName: latest?.patientName || fallbackName || null,
      uhid: latest?.patientUHID || pObj?.UHID || null,
      haemovigilId: latest?.patientHaemovigilId || pObj?.haemovigilId || null,
      lastAction: latest ? this.actionLabel(latest.action) : null,
      status: this.statusLabel(this.selectedBagDetail?.status)
    };
  }

  get bagDetailHasPatient(): boolean {
    return this.bagDetailLogs.some((l) => Boolean(l.patientName));
  }

  statusLabel(status?: BloodBag['status']): string {
    if (status === 'dispatched') return 'Out of Stock';
    if (status === 'in_testing') return 'In Testing';
    return 'In Stock';
  }

  formatDispatchedPatient(bag: BloodBag): string {
    const p = bag.patientId;
    if (!p || typeof p === 'string') return '—';
    const name = [p.firstname, p.lastname].filter(Boolean).join(' ').trim();
    if (!name) return '—';
    return p.UHID ? `${name} (${p.UHID})` : name;
  }

  toggleGroupFilter(group: string): void {
    this.selectedGroupFilter = this.selectedGroupFilter === group ? null : group;
    this.store.loadStock(this.activeTab, { bloodGroup: this.selectedGroupFilter });
  }

  loadPatientsIfNeeded(): void {
    this.store.loadPatientsIfNeeded();
    if (this.store.patientsLoaded && this.filteredPatients.length === 0) {
      this.filteredPatients = [...this.store.patients];
    }
  }

  openRegisterDialog(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    this.minExpiryDate = today;
    this.newBag = {
      bloodBagId: '',
      bloodGroup: '',
      bloodcomponent: '',
      volume: undefined,
      expiryDate: ''
    };
    this.isScanningForRegister = true;
    this.isClosingRegister = false;
    this.registerDialog = true;
  }

  closeRegisterDialog(): void {
    if (this.isClosingRegister) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.registerDialog = false;
      this.isScanningForRegister = false;
      return;
    }
    this.isClosingRegister = true;
    setTimeout(() => {
      this.registerDialog = false;
      this.isClosingRegister = false;
      this.isScanningForRegister = false;
    }, 170);
  }

  toggleRegisterScanner(): void {
    if (!this.isScannerConnected) {
      this.messageService.add({ severity: 'warn', summary: 'Scanner Offline', detail: 'Please start your local RFID Node.js service.' });
      return;
    }
    this.isScanningForRegister = !this.isScanningForRegister;
  }

  saveBloodBag(): void {
    if (!this.newBag.bloodGroup || !this.newBag.bloodcomponent) {
      this.messageService.add({ severity: 'error', summary: 'Validation Error', detail: 'Blood Group and Component are required.' });
      return;
    }

    this.isSaving = true;
    this.authService.createBloodbag(this.newBag).subscribe({
      next: () => {
        this.isSaving = false;
        this.closeRegisterDialog();
        this.store.refreshAfterMutation(this.activeTab);
      },
      error: () => {
        this.isSaving = false;
      }
    });
  }

  openDispatchDialog(): void {
    this.scannedDispatchBag = null;
    this.manualDispatchRfid = '';
    this.resetDispatchOptions();
    this.isScanningForDispatch = true;
    this.isClosingDispatch = false;
    this.dispatchDialog = true;
    this.loadPatientsIfNeeded();
  }

  openDispatchForBag(bag: BloodBag): void {
    this.scannedDispatchBag = bag;
    this.manualDispatchRfid = '';
    this.resetDispatchOptions();
    this.isScanningForDispatch = false;
    this.isClosingDispatch = false;
    this.dispatchDialog = true;
    this.loadPatientsIfNeeded();
  }

  filterPatients(event: AutoCompleteCompleteEvent): void {
    const q = (event.query || '').trim().toLowerCase();
    const all = this.store.patients;
    this.filteredPatients = q
      ? all.filter((p) => p.label.toLowerCase().includes(q))
      : [...all];
  }

  private resetDispatchOptions(): void {
    this.dispatchDestination = 'patient';
    this.selectedPatient = null;
    this.dispatchNotes = '';
  }

  closeDispatchDialog(): void {
    if (this.isClosingDispatch) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.isScanningForDispatch = false;
      this.dispatchDialog = false;
      this.scannedDispatchBag = null;
      this.manualDispatchRfid = '';
      this.resetDispatchOptions();
      return;
    }
    this.isClosingDispatch = true;
    setTimeout(() => {
      this.isScanningForDispatch = false;
      this.dispatchDialog = false;
      this.isClosingDispatch = false;
      this.scannedDispatchBag = null;
      this.manualDispatchRfid = '';
      this.resetDispatchOptions();
    }, 170);
  }

  get selectedPatientMismatch(): boolean {
    if (this.dispatchDestination !== 'patient' || !this.selectedPatient || !this.scannedDispatchBag) {
      return false;
    }
    return Boolean(this.selectedPatient.bloodGroup && this.selectedPatient.bloodGroup !== this.scannedDispatchBag.bloodGroup);
  }

  dispatchManual(): void {
    if (!this.manualDispatchRfid) return;

    this.authService.getBloodbagByRfid(this.manualDispatchRfid.trim()).subscribe({
      next: (res: any) => {
        const bag = res.data;
        if (bag) {
          this.scannedDispatchBag = bag;
          this.isScanningForDispatch = false;
        }
      },
      error: () => {
        console.warn('RFID tag search failed.');
      }
    });
  }

  executeDispatch(): void {
    if (!this.scannedDispatchBag || !this.scannedDispatchBag._id) return;

    if (this.dispatchDestination === 'patient' && !this.selectedPatient?._id) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Patient Required',
        detail: 'Please select a patient before dispatching from stock.'
      });
      return;
    }

    this.isDispatching = true;
    this.authService.dispatchBloodbag(this.scannedDispatchBag._id, {
      destination: this.dispatchDestination,
      patientId: this.dispatchDestination === 'patient' ? this.selectedPatient?._id : undefined,
      notes: this.dispatchNotes.trim() || undefined
    }).subscribe({
      next: () => {
        this.isDispatching = false;
        this.store.refreshAfterMutation(this.activeTab);
        this.closeDispatchDialog();
      },
      error: () => {
        this.isDispatching = false;
      }
    });
  }

  returnToStock(bag: BloodBag): void {
    if (!bag._id) return;
    this.authService.returnBloodbagFromTesting(bag._id).subscribe({
      next: () => {
        this.store.refreshAfterMutation(this.activeTab);
      }
    });
  }

  confirmReturnToStock(bag: BloodBag): void {
    this.confirmState = {
      visible: true,
      title: 'Return to Stock',
      subtitle: 'Testing completed',
      badgeText: bag.bloodBagId || '',
      message: 'This blood bag is currently in testing. Confirm to return it back to active stock?',
      confirmLabel: 'Return to Stock',
      cancelLabel: 'Cancel',
      icon: 'pi pi-replay',
      variant: 'warning',
      loading: false,
      onConfirm: () => {
        if (!bag._id) return;
        this.confirmState.loading = true;
        this.authService.returnBloodbagFromTesting(bag._id).subscribe({
          next: () => {
            this.confirmState.loading = false;
            this.confirmState.visible = false;
            this.store.refreshAfterMutation(this.activeTab);
          },
          error: () => {
            this.confirmState.loading = false;
          }
        });
      }
    };
  }

  returnScannedBagToStock(): void {
    if (!this.scannedDispatchBag?._id) return;
    this.isDispatching = true;
    this.authService.returnBloodbagFromTesting(this.scannedDispatchBag._id).subscribe({
      next: (res: any) => {
        this.isDispatching = false;
        this.scannedDispatchBag = res?.data || { ...this.scannedDispatchBag!, status: 'in_stock', dispatchedTo: null };
        this.store.refreshAfterMutation(this.activeTab);
      },
      error: () => {
        this.isDispatching = false;
      }
    });
  }

  confirmDelete(bag: BloodBag): void {
    this.confirmState = {
      visible: true,
      title: 'Remove from Stock',
      subtitle: 'Confirm removal',
      badgeText: '',
      message: 'Are you sure you want to remove this blood bag from stock? This action cannot be undone.',
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      icon: 'pi pi-trash',
      variant: 'danger',
      loading: false,
      onConfirm: () => {
        if (!bag._id) return;
        this.confirmState.loading = true;
        this.authService.deleteBloodbag(bag._id).subscribe({
          next: () => {
            this.confirmState.loading = false;
            this.confirmState.visible = false;
            this.store.refreshAfterMutation(this.activeTab);
          },
          error: () => {
            this.confirmState.loading = false;
          }
        });
      }
    };
  }

  clearDispatchBag(): void {
    this.scannedDispatchBag = null;
    this.manualDispatchRfid = '';
    this.resetDispatchOptions();
    this.isScanningForDispatch = true;
  }

  getGroupCount(group: string): number {
    return this.store.groupStats[group] || 0;
  }

  actionLabel(action: AuditLogEntry['action']): string {
    switch (action) {
      case 'REGISTERED': return 'Registered';
      case 'DISPATCH_TESTING': return 'Sent to Testing';
      case 'RETURN_TO_STOCK': return 'Returned to Stock';
      case 'DISPATCH_PATIENT': return 'Dispatched to Patient';
      case 'REMOVED': return 'Removed';
    }
  }

  openNoteModal(log: AuditLogEntry): void {
    if (!log.notes) return;
    this.isClosingNote = false;
    this.selectedAuditNote = log;
  }

  closeNoteModal(): void {
    if (this.isClosingNote) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.selectedAuditNote = null;
      return;
    }
    this.isClosingNote = true;
    setTimeout(() => {
      this.selectedAuditNote = null;
      this.isClosingNote = false;
    }, 170);
  }
}
