import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { RevealDirective } from '../../directives/reveal.directive';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-infos',
  standalone: true,
  imports: [RouterLink, TranslatePipe, RevealDirective, PageThemeDirective],
  templateUrl: './infos.component.html',
  styleUrls: ['./infos.component.css']
})
export class InfosComponent implements OnInit {
  private seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.updateTags({
      title: 'À propos',
      description: 'Découvrez UNSI — objets pour un quotidien plus chaleureux. Détails pensés, vie joyeuse.',
      url: '/infos'
    });
  }
}
