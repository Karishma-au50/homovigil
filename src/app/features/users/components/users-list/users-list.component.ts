import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';

import { UsersDetailComponent } from '../users-detail/users-detail.component';
import { UsersService, User } from '../../service/users.service';
import { DataGridComponent, GridColumn, GridSortEvent } from '../../../../shared/components/data-grid';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    UsersDetailComponent,
    TitleCasePipe,
    ConfirmDialogModule,
    ToastModule,
    DataGridComponent
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss'
})
export class UsersListComponent implements OnInit {
  @ViewChild('nameTpl', { static: true }) nameTpl!: TemplateRef<any>;
  @ViewChild('roleTpl', { static: true }) roleTpl!: TemplateRef<any>;

  rows: User[] = [];
  columns: GridColumn<User>[] = [];
  isLoading = true;
  isLoadingMore = false;
  hasMore = false;
  totalCount = 0;

  // Server-side query state (20 per chunk, latest first)
  pageSize = 20;
  currentPage = 1;
  searchQuery = '';
  sortBy = 'createdAt';
  sortOrder: 'asc' | 'desc' = 'desc';

  // Dialog & Form Variables
  visible = false;
  modalTitle = 'Add New User';
  selectedUser: User | null = null;

  constructor(
    private usersService: UsersService,
    private confirmationService: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.columns = [
      { field: '_index', header: 'S.No', type: 'index', width: '70px', align: 'center' },
      { field: 'name', header: 'Name', type: 'template', template: this.nameTpl, sortable: true, width: '210px' },
      { field: 'phone', header: 'Phone', sortable: true, width: '140px' },
      { field: 'email', header: 'Email', sortable: true, width: '220px' },
      { field: 'password', header: 'Password', width: '120px', align: 'center' },
      { field: 'role', header: 'Role', type: 'template', template: this.roleTpl, sortable: true, width: '120px' },
      { field: 'createdAt', header: 'Created On', type: 'date', sortable: true, width: '190px' },
      {
        field: '_actions',
        header: 'Action',
        type: 'actions',
        width: '110px',
        align: 'center',
        actions: [
          { icon: 'pi pi-pencil', tooltip: 'Edit', onClick: (row) => this.editUser(row) },
          { icon: 'pi pi-trash', tooltip: 'Delete', severity: 'danger', onClick: (row) => this.confirmDelete(row) }
        ]
      }
    ];

    this.loadUsers(true);
  }

  loadUsers(reset = true): void {
    if (reset) {
      this.currentPage = 1;
      this.isLoading = true;
    } else {
      if (this.isLoading || this.isLoadingMore || !this.hasMore) return;
      this.currentPage += 1;
      this.isLoadingMore = true;
    }

    this.usersService
      .getAllUsers({
        page: this.currentPage,
        limit: this.pageSize,
        search: this.searchQuery || undefined,
        sortBy: this.sortBy,
        sortOrder: this.sortOrder,
      })
      .subscribe({
        next: (res: any) => {
          const payload = res?.data;
          const chunk: User[] = Array.isArray(payload) ? payload : payload?.users || [];
          const pagination = payload?.pagination;

          this.rows = reset ? chunk : [...this.rows, ...chunk];
          this.totalCount = pagination?.totalCount ?? this.rows.length;
          this.hasMore = Boolean(pagination?.hasNext);
          this.isLoading = false;
          this.isLoadingMore = false;
        },
        error: (err) => {
          console.error('Failed to load users:', err);
          this.isLoading = false;
          this.isLoadingMore = false;
        }
      });
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.loadUsers(true);
  }

  onSort(event: GridSortEvent): void {
    if (event.direction) {
      this.sortBy = event.field;
      this.sortOrder = event.direction;
    } else {
      this.sortBy = 'createdAt';
      this.sortOrder = 'desc';
    }
    this.loadUsers(true);
  }

  loadMore(): void {
    this.loadUsers(false);
  }

  addUser(): void {
    this.selectedUser = {
      name: '',
      phone: '',
      email: '',
      role: 'user',
      gender: 'male',
      avatar: 'assets/avatars/m1.png',
      isDeleted: false
    } as User;

    this.modalTitle = 'Add New User';
    this.visible = true;
  }

  editUser(user: User): void {
    this.selectedUser = { ...user };
    this.modalTitle = 'Edit User';
    this.visible = true;
  }

  getRoleColors(role: string): string {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'border-rose-200 bg-rose-50 text-rose-700';
      case 'ward':
        return 'border-blue-200 bg-blue-50 text-blue-700';
      case 'user':
      default:
        return 'border-slate-200 bg-slate-50 text-slate-700';
    }
  }

  getRoleIcon(role: string): string {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'pi-shield';
      case 'ward':
      case 'sales':
        return 'pi-building';
      case 'user':
      default:
        return 'pi-user';
    }
  }

  confirmDelete(user: User): void {
    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${user.name}?`,
      header: 'Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        if (user._id) {
          this.usersService.deleteUser(user._id).subscribe({
            next: () => this.loadUsers(true),
            error: () => alert('Failed to delete user.')
          });
        }
      }
    });
  }

  closeDialog(fetchData: boolean): void {
    this.visible = false;
    if (fetchData) {
      this.loadUsers(true);
    }
  }
}
