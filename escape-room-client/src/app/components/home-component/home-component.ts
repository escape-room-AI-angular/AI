import { Component, inject,OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SettingsService } from '../../services/settings/settings';

@Component({
  imports: [FormsModule],
  selector: 'app-home-component',
  styleUrl: './home-component.css',
  templateUrl: './home-component.html',
})
export class HomeComponent implements OnInit {
  private router = inject(Router);
  settings = inject(SettingsService);

  ngOnInit() {
    this.settings.load();
  }

  navigateToGame() {
    this.router.navigate(['/login']);
  }
}