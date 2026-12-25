import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  constructor(private http: HttpClient) {}

  // Added 'total' as the 5th explicit argument
  submitOrder(customer: any, cartItems: any[], paymentIntentId: string, userId: string, total: number): Observable<any> {
    const payload = {
      customer: customer,
      items: cartItems,
      paymentIntentId: paymentIntentId,
      userId: userId,
      total: total // This now uses the number passed from the component
    };

    // Calls your Vercel serverless function
    return this.http.post('/api/save-order', payload);
  }
}