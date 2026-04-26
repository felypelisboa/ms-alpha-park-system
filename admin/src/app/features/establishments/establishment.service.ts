import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateEstablishmentRequest,
  Establishment,
  PageResponse,
  UpdateEstablishmentRequest
} from '../../core/models/establishment.model';

@Injectable({ providedIn: 'root' })
export class EstablishmentService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/establishments`;

  list(page = 0, size = 20): Observable<PageResponse<Establishment>> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'name,asc');
    return this.http.get<PageResponse<Establishment>>(this.base, { params });
  }

  getById(id: string): Observable<Establishment> {
    return this.http.get<Establishment>(`${this.base}/${id}`);
  }

  create(req: CreateEstablishmentRequest): Observable<Establishment> {
    return this.http.post<Establishment>(this.base, req);
  }

  update(id: string, req: UpdateEstablishmentRequest): Observable<Establishment> {
    return this.http.put<Establishment>(`${this.base}/${id}`, req);
  }
}
