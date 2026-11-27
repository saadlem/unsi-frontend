import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import {
  SENDIT_MAIN_RATES,
  SENDIT_SOURCE_URL,
  SENDIT_TIERS
} from '../../data/sendit-tarifs';

@Component({
  selector: 'app-livraison',
  standalone: true,
  imports: [TranslatePipe, FormsModule],
  templateUrl: './livraison.component.html',
  styleUrls: ['./livraison.component.css']
})
export class LivraisonComponent implements OnInit {
  private seo = inject(SeoService);

  readonly tiers = SENDIT_TIERS;
  readonly sourceUrl = SENDIT_SOURCE_URL;
  readonly query = signal('');

  readonly filteredRates = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return SENDIT_MAIN_RATES;
    return SENDIT_MAIN_RATES.filter(
      (r) =>
        r.city.toLowerCase().includes(q) ||
        r.cityAr.includes(q) ||
        String(r.price).includes(q)
    );
  });

  ngOnInit(): void {
    this.seo.updateTags({
      title: 'Livraison',
      description:
        'Tarifs et délais de livraison UNSI via Sendit partout au Maroc. Grille officielle Sendit.',
      url: '/livraison'
    });
  }

  onSearch(value: string): void {
    this.query.set(value);
  }
}
