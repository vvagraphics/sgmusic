import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  // Logic remains consistent to provide the current year dynamically [cite: 712]
  currentYear = new Date().getFullYear();
}