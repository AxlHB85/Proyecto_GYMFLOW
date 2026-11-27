import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HttpParams } from '@angular/common/http';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors: unknown;
  pagination: unknown;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = 'http://localhost:9090/api';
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
  renewMembership(memberId: number, planId: number) {
    return this.http.post<ApiEnvelope<MembershipRenewal>>(`${this.baseUrl}/memberships/renew`, {
      member_id: memberId, plan_id: planId
    });
  }
  setUserRole(userId: number, role: string) {
    return this.http.put<ApiEnvelope<unknown>>(`${this.baseUrl}/users/${userId}/role`, { role });
  }
  trainerClients() { return this.http.get<ApiEnvelope<TrainerClient[]>>(`${this.baseUrl}/trainer/clients`); }
  trainerMeasurements(memberId: number) {
    return this.http.get<ApiEnvelope<Measurement[]>>(`${this.baseUrl}/trainer/clients/${memberId}/measurements`);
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
  memberOverview() { return this.http.get<ApiEnvelope<MemberOverview>>(`${this.baseUrl}/me/overview`); }
  memberMeasurements() { return this.http.get<ApiEnvelope<Measurement[]>>(`${this.baseUrl}/me/measurements`); }
  addMemberMeasurement(body: MeasurementInput) {
    return this.http.post<ApiEnvelope<Measurement>>(`${this.baseUrl}/me/measurements`, body);
  }
}

export interface Plan {
  id: number;
  name: string;
  duration_days: number;
  price: number;
  active: boolean | number;
}

export interface AccountInput {
  username: string;
  password: string;
  role: 'Admin' | 'Trainer' | 'Member';
  full_name: string;
  phone?: string;
  email?: string;
  document_id?: string;
  birth_date?: string;
  plan_id?: number;
  discipline?: string;
  license_number?: string;
}

export interface MemberSearchResult {
  id: number;
  full_name: string;
  document_id: string;
  phone: string | null;
  email: string | null;
  membership: {
    id: number;
    start_date: string;
    end_date: string;
    status: string;
    plan_name: string;
    days_remaining: number;
  } | null;
}

export interface MembershipRenewal {
  id: number;
  member_id: number;
  plan_name: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  days_remaining: number;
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

export interface MemberOverview {
  member: { id: number; full_name: string; email: string | null; phone: string | null };
  membership: {
    id: number;
    start_date: string;
    end_date: string;
    status: string;
    plan_name: string;
    days_remaining: number;
  } | null;
  today_assignments: TrainingAssignment[];
  trainers: { id: number; full_name: string; discipline: string }[];
  latest_measurement: Measurement | null;
}
