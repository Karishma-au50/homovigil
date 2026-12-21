import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, catchError, Observable, of, tap, throwError } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { User } from '../models/user.model';
import { MessageService } from 'primeng/api';
import { HemoVigilHttpService } from '../services/hemovigil.http.service';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../models/api-response.model';
import { BagAllocation } from '../models/bag.modal';

export interface Credentials {
    mobile: string;
    password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private hemoVigilService = inject(HemoVigilHttpService);
    private messageService = inject(MessageService);

    private _user$ = new BehaviorSubject<User | null>(null);
    public readonly user$ = this._user$.asObservable();

    constructor() {
        this.initialize();
    }

    // Token management
    set authToken(token: string) {
        localStorage.setItem('slcAuthToken', token);
    }

    get authToken(): string {
        return localStorage.getItem('slcAuthToken') ?? '';
    }

    get currentUser(): User | null {
        return this._user$.value;
    }

    get isLoggedIn(): boolean {
        return !!this._user$.value;
    }

    // Login
    login(credentials: Credentials): Observable<any> {
        return this.hemoVigilService.login(credentials).pipe(
            tap((response: any) => {
                if (response.data.token) {
                    this.authToken = response.data.token;
                    this.decodeAndStoreUser(response.data.token);
                }
                this.messageService.add({
                    severity: 'success',
                    summary: 'Login Successful',
                    detail: 'Logged in successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Login Failed',
                    detail: error.error?.message || 'An error occurred during login.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Patient registration
    registerPatient(patientData: any): Observable<any> {
        return this.hemoVigilService.registerPatient(patientData).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Registration Successful',
                    detail: 'Patient registered successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Registration Failed',
                    detail: error.error?.message || 'An error occurred during registration.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Patient search
    searchPatient(uhid: string, label: string): Observable<any> {
        return this.hemoVigilService.searchPatient(uhid, label).pipe(
            tap((response: any) => {

                if (response?.data && response.data.length > 0) {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Patient Fetched',
                        detail: 'Patient fetched successfully.',
                        life: 3000
                    });
                }

            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Fetch Failed',
                    detail: error.error?.message || 'An error occurred during patient fetch.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Get all patients
    getAllPatients(): Observable<any> {
        return this.hemoVigilService.getAllPatients().pipe(
            tap(() => {
                // this.messageService.add({
                //     severity: 'success',
                //     summary: 'Patients Loaded',
                //     detail: 'All patients loaded successfully.',
                //     life: 3000
                // });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: error.error?.message || 'An error occurred while loading patients.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Get all allocation bags
    getAllocationBag(): Observable<ApiResponse<BagAllocation[]>> {
        return this.hemoVigilService.getAllocationBag().pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: error.error?.message || 'An error occurred while loading bags.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getAllocationBagPaginated(page: number, limit: number, status?: string): Observable<any> {
        return this.hemoVigilService.getAllocationBagPaginated(page, limit, status).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: error.error?.message || 'An error occurred while loading bags.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Update patient
    updatePatient(patient: any, id: string): Observable<any> {
        return this.hemoVigilService.updatePatient(patient, id).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Update Successful',
                    detail: 'Patient updated successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Update Failed',
                    detail: error.error?.message || 'An error occurred during update.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Delete patient
    deletePatient(id: string): Observable<any> {
        return this.hemoVigilService.deletePatient(id).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Delete Successful',
                    detail: 'Patient deleted successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Delete Failed',
                    detail: error.error?.message || 'An error occurred during deletion.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Allocate bag
    allocateBag(bagData: any): Observable<any> {
        return this.hemoVigilService.allocateBag(bagData).pipe(
            tap(() => {
                // this.messageService.add({
                //     severity: 'success',
                //     summary: 'Bag Allocation Successful',
                //     detail: 'Bag allocated successfully.',
                //     life: 3000
                // });
            }),
            catchError((error) => {
                // this.messageService.add({
                //     severity: 'error',
                //     summary: 'Allocation Failed',
                //     detail: error.error?.message || 'An error occurred during bag allocation.',
                //     life: 3000
                // });
                return throwError(() => error);
            })
        );
    }

    allocateMultipleBags(bagDataArray: any[]): Observable<any> {
        return this.hemoVigilService.allocateMultipleBags(bagDataArray).pipe(
            catchError((error) => {
                return throwError(() => error);
            })
        );
    }

    addBloodbagId(bagId: string, bagObjectId: string, allocationId?: string, transporterBoxId?: string): Observable<any> {
        return this.hemoVigilService.addBloodbagId(bagId, bagObjectId, allocationId, transporterBoxId).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Bag ID Saved',
                    detail: 'Bag ID saved successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Save Failed',
                    detail: error.error?.message || 'Failed to save Bag ID.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    // Logout
    signOut(): Observable<any> {
        localStorage.removeItem('slcAuthToken');
        this._user$.next(null);
        return of(true);
    }

    // Initialization on app load
    private initialize(): void {
        const token = this.authToken;
        if (token) {
            this.decodeAndStoreUser(token);
        }
    }

    // Decode user and check expiration
    private decodeAndStoreUser(token: string): void {
        try {
            const decoded = jwtDecode<User & { exp: number }>(token);
            const currentTimeInSeconds = Math.floor(Date.now() / 1000);

            if (decoded.exp && decoded.exp < currentTimeInSeconds) {
                console.warn('Token expired');
                this.signOut().subscribe();
                return;
            }

            this._user$.next(decoded);
        } catch (error) {
            console.error('Invalid token:', error);
            this._user$.next(null);
        }
    }
    // Release allocated bag
    releaseAllocatedBag(allocationId: string, payload: any): Observable<any> {
        return this.hemoVigilService.releaseAllocatedBag(allocationId, payload).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Bag Issued',
                    detail: 'Allocated bag issued successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Issued Failed',
                    detail: error.error?.message || 'An error occurred during bag issue.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }
    // Reserve allocated bag
    reserveAllocatedBag(allocationId: string): Observable<any> {
        return this.hemoVigilService.reserveAllocatedBag(allocationId).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Bag Reserved',
                    detail: 'Allocated bag reserved successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Reservation Failed',
                    detail: error.error?.message || 'An error occurred during bag reservation.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    deleteAllocation(allocationId: string): Observable<any> {
        return this.hemoVigilService.deleteAllocation(allocationId).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Bag Deleted',
                    detail: 'Allocated bag deleted successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Delete Failed',
                    detail: error.error?.message || 'An error occurred during deletion.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getPatientDetailsWithBags(patientId: string): Observable<any> {
        return this.hemoVigilService.getPatientDetailsWithBags(patientId).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: error.error?.message || 'An error occurred while fetching patient details.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getTransporterKey(patientId: string): Observable<any> {
        return this.hemoVigilService.getTransporterKey(patientId).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Fetch Failed',
                    detail: error.error?.message || 'Could not fetch Transporter Key.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    checkAllocationLimit(patientId: string): Observable<any> {
        return this.hemoVigilService.checkAllocationLimit(patientId);
    }
    rotateHaemovigil(patientId: string): Observable<any> {
        return this.hemoVigilService.rotateHaemovigil(patientId);
    }
    getAllAllocationsNoPagination() {
        return this.hemoVigilService.getAllAllocationsNoPagination();
    }

    getAllBloodbags(params?: any): Observable<any> {
        return this.hemoVigilService.getAllBloodbags(params).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Load Failed',
                    detail: error.error?.message || 'Failed to load blood bags.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getBloodbagStats(): Observable<any> {
        return this.hemoVigilService.getBloodbagStats().pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Stats Load Failed',
                    detail: error.error?.message || 'Failed to load statistics.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getBloodbagByRfid(rfid: string): Observable<any> {
        return this.hemoVigilService.getBloodbagByRfid(rfid).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Search Failed',
                    detail: error.error?.message || 'Blood bag search failed.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    checkBloodbagRfid(rfid: string): Observable<any | null> {
        return this.hemoVigilService.getBloodbagByRfid(rfid, true).pipe(
            catchError(() => of(null))
        );
    }

    createBloodbag(bloodbag: any): Observable<any> {
        return this.hemoVigilService.createBloodbag(bloodbag).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Registration Successful',
                    detail: 'Blood bag registered successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Registration Failed',
                    detail: error.error?.message || 'Failed to register blood bag.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    updateBloodbag(id: string, bloodbag: any): Observable<any> {
        return this.hemoVigilService.updateBloodbag(id, bloodbag).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Update Successful',
                    detail: 'Blood bag updated successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Update Failed',
                    detail: error.error?.message || 'Failed to update blood bag.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    deleteBloodbag(id: string): Observable<any> {
        return this.hemoVigilService.deleteBloodbag(id).pipe(
            tap(() => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Delete Successful',
                    detail: 'Blood bag deleted successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Delete Failed',
                    detail: error.error?.message || 'Failed to delete blood bag.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    dispatchBloodbag(id: string, payload: { destination: 'testing' | 'patient'; patientId?: string; notes?: string }): Observable<any> {
        return this.hemoVigilService.dispatchBloodbag(id, payload).pipe(
            tap((res: any) => {
                this.messageService.add({
                    severity: 'success',
                    summary: payload.destination === 'testing' ? 'Sent to Testing' : 'Dispatched to Patient',
                    detail: res?.message || 'Blood bag dispatched successfully.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Dispatch Failed',
                    detail: error.error?.message || 'Failed to dispatch blood bag.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    returnBloodbagFromTesting(id: string): Observable<any> {
        return this.hemoVigilService.returnBloodbagFromTesting(id).pipe(
            tap((res: any) => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Returned to Stock',
                    detail: res?.message || 'Blood bag returned to stock.',
                    life: 3000
                });
            }),
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Action Failed',
                    detail: error.error?.message || 'Failed to return blood bag to stock.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

    getBloodbagAuditLogs(params?: { search?: string; action?: string; page?: number; limit?: number }): Observable<any> {
        return this.hemoVigilService.getBloodbagAuditLogs(params).pipe(
            catchError((error) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Audit Load Failed',
                    detail: error.error?.message || 'Failed to load audit logs.',
                    life: 3000
                });
                return throwError(() => error);
            })
        );
    }

}
