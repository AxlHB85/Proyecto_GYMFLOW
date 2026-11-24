import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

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
}
