import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment'; // Adjust path if needed
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NewsService {
  private apiUrl = 'https://content.guardianapis.com/search';
  private apiKey = environment.GUARDIAN_API_KEY;

  constructor(private http: HttpClient) { }

  getNews(): Observable<any> {
    // We request 'music' section and 'fields' to get the images and descriptions
    const params = `?section=music&show-fields=thumbnail,trailText&api-key=${this.apiKey}`;
    return this.http.get(`${this.apiUrl}${params}`);
  }
}