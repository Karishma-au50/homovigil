import { Component, Input, Output, EventEmitter, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { UsersService, User } from '../../service/users.service';
import { AuthService } from '../../../../core/auth/auth.service';

const MALE_AVATARS = [
  'assets/avatars/m1.png',
  'assets/avatars/m2.png',
  'assets/avatars/m3.png',
  'assets/avatars/m4.png',
  'assets/avatars/m5.png',
];

const FEMALE_AVATARS = [
  'assets/avatars/f1.png',
  'assets/avatars/f2.png',
  'assets/avatars/f3.png',
  'assets/avatars/f4.png',
  'assets/avatars/f5.png',
];

@Component({
  selector: 'app-users-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users-detail.component.html',
  styleUrl: './users-detail.component.scss'
})
export class UsersDetailComponent implements OnInit {
  @Input() formData: User | null = null;
  @Input() modalTitle = 'Add New User';
  @Output() closeDialog = new EventEmitter<boolean>();

  user: Partial<User> = {};

  isAdmin = false;
  showPassword = false;
  isSaving = false;
  isClosing = false;

  roles = [
    { label: 'User', value: 'user' },
    { label: 'Admin', value: 'admin' },
    { label: 'Ward', value: 'ward' }
  ];

  constructor(
    private usersService: UsersService,
    private messageService: MessageService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.user = this.formData ? { ...this.formData } : {};
    // Default to male for old users without a gender
    if (this.user.gender !== 'female') {
      this.user.gender = 'male';
    }
    if (!this.user.avatar) {
      this.user.avatar = this.user.gender === 'female' ? FEMALE_AVATARS[0] : MALE_AVATARS[0];
    }

    const currentUser = this.authService.currentUser;
    if (currentUser && currentUser.role === 'admin') {
      this.isAdmin = true;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (!this.isSaving) {
      this.cancel();
    }
  }

  get availableAvatars(): string[] {
    return this.user.gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;
  }

  setGender(gender: 'male' | 'female') {
    this.user.gender = gender;
    const list = gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;
    if (!this.user.avatar || !list.includes(this.user.avatar)) {
      this.user.avatar = list[0];
    }
  }

  selectAvatar(avatar: string) {
    this.user.avatar = avatar;
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  isFormInvalid(): boolean {
    const isNameValid = !!this.user.name?.trim();
    const isPhoneValid = !!(this.user.phone && this.user.phone.length > 0);
    const isRoleValid = !!this.user.role;

    if (!this.user._id) {
      const isPasswordValid = !!this.user.password;
      return !isNameValid || !isPhoneValid || !isRoleValid || !isPasswordValid;
    }

    return !isNameValid || !isPhoneValid || !isRoleValid;
  }

  saveUser() {
    this.isSaving = true;

    const action = this.user._id
      ? this.usersService.updateUser(this.user._id, this.user)
      : this.usersService.registerUser(this.user);

    action.subscribe({
      next: () => {
        this.isSaving = false;
        this.animateClose(true);
      },
      error: (err) => {
        this.isSaving = false;
        const errorMessage = err.error?.message || 'Something went wrong';

        if (err.status === 400 && errorMessage.includes('already exists')) {
          this.messageService.add({
            severity: 'error',
            summary: 'Duplicate Entry',
            detail: 'This phone number is already registered to another user.'
          });
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: errorMessage
          });
        }
      }
    });
  }

  cancel() {
    this.animateClose(false);
  }

  private animateClose(result: boolean) {
    if (this.isClosing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.closeDialog.emit(result);
      return;
    }
    this.isClosing = true;
    setTimeout(() => this.closeDialog.emit(result), 170);
  }
}
