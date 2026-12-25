import { Component, OnInit } from '@angular/core';
@Component({
  selector: 'app-wallet',
  templateUrl: './wallet.component.html',
  styleUrls: ['./wallet.component.scss']
})
export class WalletComponent implements OnInit {
  // Payout Variables
  salePrice = 500;      // (S) Merch/Gear Sales
  lessonPrice = 50;     // (L) Academy Lessons
  commissionRate = 0.10; // (c) 10% Platform fee
  fixedFee = 0.30;       // (f) Processing fee

  transactions = [
    { type: 'Merch Sale', item: 'RESON Obsidian Hoodie', amount: 65.00, date: 'Today, 2:14 PM', status: 'Pending' },
    { type: 'Academy', item: 'Cello Masterclass 101', amount: 50.00, date: 'Today, 10:45 AM', status: 'Cleared' },
    { type: 'Gear Sale', item: 'Vintage Reverb Pedal', amount: 250.00, date: 'Yesterday', status: 'Cleared' },
    { type: 'Payout', item: 'Transfer to Bank (...4421)', amount: -1200.00, date: 'May 1, 2026', status: 'Completed' }
  ];

  constructor() { }

  ngOnInit(): void { }

  // P = ((S + L) * (1 - c)) - f
  calculateNet(): number {
    const gross = this.salePrice + this.lessonPrice;
    const afterCommission = gross * (1 - this.commissionRate);
    return afterCommission - this.fixedFee;
  }
}