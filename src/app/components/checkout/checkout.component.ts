import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CheckoutService } from './checkout.service';
import { CartService } from '../cart/cart.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { loadStripe, Stripe, StripeElements, StripePaymentElement, StripeAddressElement } from '@stripe/stripe-js';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  checkoutForm: FormGroup;
  orderPlaced = false;
  isProcessing = false;
  isStripeLoading = false;
  isGuestSessionActive = false;
  discountAmount = 0;
  taxRate = 0.07;
  paymentError: string | null = null;

  stripe: Stripe | null = null;
  elements: StripeElements | null = null;
  paymentElement: StripePaymentElement | null = null;
  addressElement: StripeAddressElement | null = null;

  constructor(
    public cartService: CartService,
    private checkoutService: CheckoutService,
    public authService: AuthService,
    public router: Router,
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.checkoutForm = this.fb.group({
      email: [
        this.authService.userData?.email || '', 
        [
          Validators.required, 
          Validators.email,
          // Tightens email to ensure a proper domain TLD (e.g., .com)
          Validators.pattern("^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$")
        ]
      ],
      couponCode: [''],
    });
  }

  ngOnInit(): void {
    if (this.authService.isLoggedIn) {
      this.initializeStripe();
    }
  }

  async startGuestCheckout() {
    try {
      await this.authService.signInAnonymously();
      this.isGuestSessionActive = true;
      this.initializeStripe();
    } catch (error) {
      console.error('Guest Auth Failed', error);
    }
  }

  async initializeStripe() {
  this.isStripeLoading = true;
  this.paymentError = null;

  try {
    this.stripe = await loadStripe(environment.stripePublicKey);
    if (!this.stripe) return;

    const payload = {
      items: this.cartService.getItems(),
      total: this.getFinalTotal(),
      isGuest: !this.authService.isLoggedIn,
      email: this.checkoutForm.value.email
    };

    this.http.post<{clientSecret: string}>('/api/create-payment-intent', payload).subscribe({
      next: (res) => {
        if (!res.clientSecret) return;

        const appearance = { theme: 'night' as const };
        this.elements = this.stripe!.elements({ clientSecret: res.clientSecret, appearance });
        
        // Create the elements
        this.paymentElement = this.elements.create('payment');
        this.addressElement = this.elements.create('address', { 
          mode: 'shipping',
          // Optional: Force phone number collection to further deter "jokers"
          fields: { phone: 'always' }, 
          validation: { phone: { required: 'always' } }
        });

        // Use setTimeout to give Angular a split-second to render the HTML containers
        setTimeout(() => {
          if (document.getElementById('address-element')) {
            this.addressElement?.mount('#address-element');
          }
          if (document.getElementById('payment-element')) {
            this.paymentElement?.mount('#payment-element');
          }
        }, 0);

        this.paymentElement.on('ready', () => {
          this.isStripeLoading = false;
        });
      },
      error: (err) => {
        this.isStripeLoading = false;
        console.error("Backend Error:", err);
      }
    });
  } catch (error) {
    this.isStripeLoading = false;
  }
}

  applyCoupon() {
    const code = this.checkoutForm.get('couponCode')?.value;
    if (code === 'TESTER10') {
      this.discountAmount = 10.00;
      if (this.paymentElement) this.paymentElement.destroy();
      if (this.addressElement) this.addressElement.destroy();
      this.initializeStripe();
    }
  }

  getSubtotal(): number { return this.cartService.getTotalPrice(); }
  getEstimatedTax(): number { return Math.max(0, this.getSubtotal() - this.discountAmount) * this.taxRate; }
  getFinalTotal(): number { return Math.max(0, this.getSubtotal() - this.discountAmount) + this.getEstimatedTax(); }

  async onSubmit() {
    if (this.checkoutForm.invalid || this.isProcessing || !this.stripe || !this.elements) return;

    this.isProcessing = true;
    this.paymentError = null;

    // We confirm the payment. Stripe handles the Address data if entered in the Address Element.
    const { error, paymentIntent } = await this.stripe.confirmPayment({
      elements: this.elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout-success`,
        receipt_email: this.checkoutForm.value.email,
      },
      redirect: 'if_required'
    });

    if (error) {
      this.paymentError = error.message || 'An unexpected error occurred.';
      this.isProcessing = false;
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      const userId = this.authService.userData?.uid || 'guest';
      const finalAmount = this.getFinalTotal();

      this.checkoutService.submitOrder(
        this.checkoutForm.value,
        this.cartService.getItems(),
        paymentIntent.id,
        userId,
        finalAmount
      ).subscribe({
        next: () => {
          this.orderPlaced = true;
          this.cartService.clearCart();
          this.isProcessing = false;
          this.router.navigate(['/checkout-success']);
        },
        error: (err) => {
          this.paymentError = "Payment successful, but order saving failed. Contact support.";
          this.isProcessing = false;
        }
      });
    }
  }
}