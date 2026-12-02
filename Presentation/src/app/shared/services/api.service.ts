import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HttpParams } from '@angular/common/http';
import { API_BASE_URL } from './api-base-url';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors: unknown;
  pagination: unknown;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = API_BASE_URL;
  constructor(private http: HttpClient) {}
  list<T>(resource: string) { return this.http.get<ApiEnvelope<T[]>>(`${this.baseUrl}/${resource}?page=1&pageSize=100`); }
  get<T>(resource: string, id: number) { return this.http.get<ApiEnvelope<T>>(`${this.baseUrl}/${resource}/${id}`); }
  create<T>(resource: string, body: unknown) { return this.http.post<ApiEnvelope<T>>(`${this.baseUrl}/${resource}`, body); }
  update<T>(resource: string, id: number, body: unknown) { return this.http.put<ApiEnvelope<T>>(`${this.baseUrl}/${resource}/${id}`, body); }
  delete<T>(resource: string, id: number) { return this.http.delete<ApiEnvelope<T>>(`${this.baseUrl}/${resource}/${id}`); }
  searchMembers(query: string) {
    const params = new HttpParams().set('q', query);
    return this.http.get<ApiEnvelope<MemberSearchResult[]>>(`${this.baseUrl}/members/search`, { params });
  }
  createAccount(body: AccountInput) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/accounts`, body);
  }
  renewMembership(memberId: number, planId: number, facilityAccessCode: string) {
    return this.http.post<ApiEnvelope<MembershipRenewal>>(`${this.baseUrl}/memberships/renew`, {
      member_id: memberId, plan_id: planId, facility_access_code: facilityAccessCode
    });
  }
  createGymClass(body: GymClassInput) {
    return this.create<GymClass>('classes', body);
  }
  enrollMemberInClass(body: ClassReservationInput) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/reservations`, body);
  }
  setUserRole(userId: number, role: string) {
    return this.http.put<ApiEnvelope<unknown>>(`${this.baseUrl}/users/${userId}/role`, { role });
  }
  setUserActive(userId: number, active: boolean) {
    return this.http.put<ApiEnvelope<{ id: number; active: boolean }>>(`${this.baseUrl}/users/${userId}/active`, { active });
  }
  searchAdminUsers(query: string) {
    const params = new HttpParams().set('q', query);
    return this.http.get<ApiEnvelope<AdminUserSearchResult[]>>(`${this.baseUrl}/admin/users/search`, { params });
  }
  adminTrainerClients(trainerId: number) {
    return this.http.get<ApiEnvelope<TrainerClient[]>>(`${this.baseUrl}/admin/trainers/${trainerId}/clients`);
  }
  removeAdminTrainerClient(trainerId: number, memberId: number) {
    return this.http.delete<ApiEnvelope<unknown>>(`${this.baseUrl}/admin/trainers/${trainerId}/clients/${memberId}`);
  }
  trainerClients() { return this.http.get<ApiEnvelope<TrainerClient[]>>(`${this.baseUrl}/trainer/clients`); }
  trainerMeasurements(memberId: number) {
    return this.http.get<ApiEnvelope<Measurement[]>>(`${this.baseUrl}/trainer/clients/${memberId}/measurements`);
  }
  trainerClientConditions(memberId: number) {
    return this.http.get<ApiEnvelope<MemberCondition[]>>(`${this.baseUrl}/trainer/clients/${memberId}/conditions`);
  }
  addTrainerClientCondition(memberId: number, body: MemberConditionInput) {
    return this.http.post<ApiEnvelope<MemberCondition>>(`${this.baseUrl}/trainer/clients/${memberId}/conditions`, body);
  }
  searchTrainerClients(query: string) {
    const params = new HttpParams().set('q', query);
    return this.http.get<ApiEnvelope<TrainerClient[]>>(`${this.baseUrl}/trainer/member-search`, { params });
  }
  addTrainerClient(memberId: number) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/trainer/clients`, { member_id: memberId });
  }
  trainerAssignments(date: string) {
    const params = new HttpParams().set('date', date);
    return this.http.get<ApiEnvelope<TrainingAssignment[]>>(`${this.baseUrl}/trainer/assignments`, { params });
  }
  createTrainingAssignment(body: TrainingAssignmentInput) {
    return this.http.post<ApiEnvelope<TrainingAssignment>>(`${this.baseUrl}/trainer/assignments`, body);
  }
  updateTrainingAssignment(id: number, body: Partial<TrainingAssignmentInput>) {
    return this.http.put<ApiEnvelope<TrainingAssignment>>(`${this.baseUrl}/trainer/assignments/${id}`, body);
  }
  deleteTrainingAssignment(id: number) {
    return this.http.delete<ApiEnvelope<unknown>>(`${this.baseUrl}/trainer/assignments/${id}`);
  }
  removeTrainerClient(memberId: number) {
    return this.http.delete<ApiEnvelope<unknown>>(`${this.baseUrl}/trainer/clients/${memberId}`);
  }
  memberOverview() { return this.http.get<ApiEnvelope<MemberOverview>>(`${this.baseUrl}/me/overview`); }
  memberAssignments(date: string) {
    const params = new HttpParams().set('date', date);
    return this.http.get<ApiEnvelope<TrainingAssignment[]>>(`${this.baseUrl}/me/assignments`, { params });
  }
  memberMeasurements() { return this.http.get<ApiEnvelope<Measurement[]>>(`${this.baseUrl}/me/measurements`); }
  addMemberMeasurement(body: MeasurementInput) {
    return this.http.post<ApiEnvelope<Measurement>>(`${this.baseUrl}/me/measurements`, body);
  }
  reviewTrainingAssignment(id: number, body: AssignmentReview) {
    return this.http.post<ApiEnvelope<TrainingAssignment>>(`${this.baseUrl}/me/assignments/${id}/review`, body);
  }
  availableTrainers() {
    return this.http.get<ApiEnvelope<TrainerInfo[]>>(`${this.baseUrl}/me/trainers/available`);
  }
  assignTrainer(trainerId: number) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/me/trainers/${trainerId}/assign`, {});
  }
  removeTrainer(trainerId: number) {
    return this.http.delete<ApiEnvelope<unknown>>(`${this.baseUrl}/me/trainers/${trainerId}`);
  }
}

export interface Plan {
  id: number;
  name: string;
  duration_days: number;
  price: number;
  active: boolean | number;
}

export interface FacilityAccessOption {
  code: string;
  name: string;
  description: string;
  price_multiplier: number;
  active: boolean | number;
}

export interface AccountInput {
  username: string;
  password: string;
  role: 'Admin' | 'Coach' | 'Member';
  full_name: string;
  phone?: string;
  email?: string;
  document_id?: string;
  birth_date?: string;
  plan_id?: number;
  facility_access_code?: string;
  discipline?: string;
  license_number?: string;
}

export interface MemberSearchResult {
  id: number;
  full_name: string;
  document_id: string;
  phone: string | null;
  email: string | null;
  membership_active: boolean | number;
  membership: {
    id: number;
    start_date: string;
    end_date: string;
    status: string;
    plan_name: string;
    days_remaining: number;
    facility_access_code: string;
    facility_access_name: string;
  } | null;
}

export interface AdminUserSearchResult {
  id: number;
  username: string;
  full_name: string;
  role: 'Admin' | 'Coach' | 'Member';
  pendingRole?: 'Admin' | 'Coach' | 'Member';
  active: boolean | number;
  membership_active: boolean | number;
}

export interface MembershipRenewal {
  id: number;
  member_id: number;
  plan_name: string;
  facility_access_code: string;
  facility_access_name: string;
  amount: number;
  start_date: string;
  end_date: string;
  duration_days: number;
  days_remaining: number;
}

export interface GymClass {
  id: number;
  trainer_id: number;
  name: string;
  discipline: string;
  starts_at: string;
  ends_at: string;
  registration_opens_at: string;
  registration_closes_at: string;
  capacity: number;
  booked_count: number;
  active: boolean | number;
}

export interface GymClassInput {
  trainer_id: number;
  name: string;
  discipline: string;
  starts_at: string;
  ends_at: string;
  registration_opens_at: string;
  registration_closes_at: string;
  capacity: number;
}

export interface ClassReservationInput {
  member_id: number;
  class_id: number;
}

export interface TrainerClient {
  id: number;
  full_name: string;
  document_id: string;
  phone?: string | null;
  email?: string | null;
}

export interface TrainingAssignment {
  id: number;
  member_id: number;
  full_name?: string;
  assignment_type: 'routine' | 'diet';
  title: string;
  details: string;
  assigned_for: string;
  trainer_name?: string;
  status?: 'active' | 'accepted' | 'rejected' | 'change_requested';
  member_request?: string | null;
  reviewed_at?: string | null;
}

export interface TrainingAssignmentInput {
  member_id: number;
  assignment_type: 'routine' | 'diet';
  title: string;
  details: string;
  assigned_for: string;
}

export interface Measurement {
  id: number;
  weight_kg: number | null;
  height_cm: number | null;
  notes: string | null;
  measured_on: string;
}

export interface MeasurementInput {
  weight_kg?: number | null;
  height_cm?: number | null;
  notes?: string;
}

export interface MemberCondition {
  id: number;
  member_id?: number;
  title: string;
  details: string;
  recorded_on: string;
  coach_name: string;
}

export interface MemberConditionInput {
  title: string;
  details: string;
}

export interface MemberOverview {
  member: { id: number; full_name: string; email: string | null; phone: string | null };
  membership_active: boolean;
  membership: {
    id: number;
    start_date: string;
    end_date: string;
    status: string;
    plan_name: string;
    days_remaining: number;
    facility_access_code: string;
    facility_access_name: string;
  } | null;
  today_assignments: TrainingAssignment[];
  trainers: { id: number; full_name: string; discipline: string }[];
  latest_measurement: Measurement | null;
  notifications: MemberNotification[];
}

export interface AssignmentReview {
  status: 'accepted' | 'rejected' | 'change_requested';
  request?: string;
}

export interface TrainerInfo {
  id: number;
  full_name: string;
  discipline: string;
  active?: boolean | number;
}

export interface MemberNotification {
  type: 'membership' | 'training';
  title: string;
  message: string;
}
