import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MedicineService, Medicine } from '../../services/medicine.service';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements OnInit {
  readonly PAGE_SIZE = 10;

  searchQuery = '';
  currentPage = 1;
  filteredMedicines: Medicine[] = [];
  pagedMedicines: Medicine[] = [];
  selectedMedicine: Medicine | null = null;
  totalPages = 1;
  searchMode = false;

  constructor(
    private auth: AuthService,
    private medicineService: MedicineService
  ) {}

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.filteredMedicines = this.medicineService.getAll();
    this.totalPages = this.medicineService.getTotalPages(this.filteredMedicines, this.PAGE_SIZE);
    this.currentPage = 1;
    this.updatePage();
  }

  updatePage() {
    this.pagedMedicines = this.medicineService.getPaginated(
      this.filteredMedicines, this.currentPage, this.PAGE_SIZE
    );
  }

  onSearch() {
    const q = this.searchQuery.trim();
    this.searchMode = !!q;
    this.filteredMedicines = this.medicineService.search(q);
    this.totalPages = this.medicineService.getTotalPages(this.filteredMedicines, this.PAGE_SIZE);
    this.currentPage = 1;
    this.selectedMedicine = null;
    this.updatePage();
  }

  clearSearch() {
    this.searchQuery = '';
    this.searchMode = false;
    this.selectedMedicine = null;
    this.loadAll();
  }

  selectMedicine(medicine: Medicine) {
    this.selectedMedicine = this.selectedMedicine?.id === medicine.id ? null : medicine;
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.selectedMedicine = null;
    this.updatePage();
  }

  get pages(): number[] {
    const pages: number[] = [];
    const delta = 2;
    for (let i = Math.max(1, this.currentPage - delta);
         i <= Math.min(this.totalPages, this.currentPage + delta); i++) {
      pages.push(i);
    }
    return pages;
  }

  get showFirstEllipsis(): boolean {
    return this.currentPage - 2 > 1;
  }

  get showLastEllipsis(): boolean {
    return this.currentPage + 2 < this.totalPages;
  }

  logout() {
    this.auth.logout();
  }
}
