import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss']
})
export class OverviewComponent implements OnInit {

  // Revenue & Payout Cluster
  financials = {
    earnedWhileAway: 1240.50,
    availablePayout: 4850.75,
    pendingClearance: 320.00
  };

  // AI Smart Action
  smartTip = {
    type: 'Inventory Tip',
    message: "Your 'Obsidian & Gold Hoodie' is selling fast. Restock now to avoid missing $400 in projected weekend sales.",
    actionText: 'Manage Inventory'
  };

  // Order Pulse (History)
  orderHistory = [
    { id: 'ORD-001', item: 'Vintage Reverb Pedal', destination: 'London, UK', status: 'Shipped', amount: 250 },
    { id: 'ORD-002', item: '1-on-1 Masterclass', destination: 'Zoom', status: 'Completed', amount: 75 },
    { id: 'ORD-003', item: 'RESON Hoodie', destination: 'New York, US', status: 'Needs Label', amount: 65 }
  ];

  // Academy Cluster
  nextLesson = {
    student: 'Sarah Jenkins',
    topic: 'Advanced Fingerpicking',
    time: 'In 45 mins',
    totalAttended: 124 
  };

  // Trending in the Network
  trendingProducts = [
    { name: 'Acoustic Guitar Pillow', category: 'Merch', trend: '+15%' },
    { name: 'Neo-Classical Synth Presets', category: 'Digital', trend: '+22%' },
    { name: 'Audiophile Vinyl Slipmat', category: 'Accessories', trend: '+8%' }
  ];

  constructor(public authService: AuthService) { }

  ngOnInit(): void {
  }

}