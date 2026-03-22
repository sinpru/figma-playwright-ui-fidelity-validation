import { Injectable } from '@angular/core';

export interface Medicine {
  id: number;
  name: string;
  category: string;
  description: string;
  dosage: string;
}

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private medicines: Medicine[] = [
    { id: 1,  name: 'Amoxicillin',      category: 'Antibiotic',      description: 'Penicillin-type antibiotic for bacterial infections.',        dosage: '250–500 mg every 8 hours' },
    { id: 2,  name: 'Ibuprofen',         category: 'NSAID',           description: 'Anti-inflammatory for pain, fever, and inflammation.',         dosage: '200–400 mg every 4–6 hours' },
    { id: 3,  name: 'Paracetamol',       category: 'Analgesic',       description: 'Relieves mild to moderate pain and reduces fever.',            dosage: '500–1000 mg every 4–6 hours' },
    { id: 4,  name: 'Metformin',         category: 'Antidiabetic',    description: 'First-line medication for type 2 diabetes.',                  dosage: '500–850 mg twice daily' },
    { id: 5,  name: 'Lisinopril',        category: 'ACE Inhibitor',   description: 'Treats high blood pressure and heart failure.',               dosage: '10–40 mg once daily' },
    { id: 6,  name: 'Atorvastatin',      category: 'Statin',          description: 'Lowers LDL cholesterol and triglycerides.',                   dosage: '10–80 mg once daily' },
    { id: 7,  name: 'Omeprazole',        category: 'PPI',             description: 'Reduces stomach acid for GERD and ulcers.',                   dosage: '20–40 mg once daily' },
    { id: 8,  name: 'Ciprofloxacin',     category: 'Antibiotic',      description: 'Broad-spectrum fluoroquinolone antibiotic.',                  dosage: '250–500 mg every 12 hours' },
    { id: 9,  name: 'Amlodipine',        category: 'Calcium Blocker', description: 'Treats hypertension and angina.',                             dosage: '5–10 mg once daily' },
    { id: 10, name: 'Salbutamol',        category: 'Bronchodilator',  description: 'Relieves bronchospasm in asthma and COPD.',                   dosage: '100–200 mcg inhaled as needed' },
    { id: 11, name: 'Cetirizine',        category: 'Antihistamine',   description: 'Treats allergic rhinitis and urticaria.',                     dosage: '10 mg once daily' },
    { id: 12, name: 'Losartan',          category: 'ARB',             description: 'Treats high blood pressure and diabetic kidney disease.',     dosage: '25–100 mg once daily' },
    { id: 13, name: 'Azithromycin',      category: 'Antibiotic',      description: 'Macrolide antibiotic for respiratory and skin infections.',   dosage: '500 mg on day 1, then 250 mg days 2–5' },
    { id: 14, name: 'Metronidazole',     category: 'Antibiotic',      description: 'Treats anaerobic bacterial and protozoal infections.',        dosage: '400 mg three times daily' },
    { id: 15, name: 'Dexamethasone',     category: 'Corticosteroid',  description: 'Powerful anti-inflammatory and immunosuppressant.',           dosage: '0.5–9 mg per day' },
    { id: 16, name: 'Warfarin',          category: 'Anticoagulant',   description: 'Prevents blood clots, strokes, and heart attacks.',          dosage: 'Individualized based on INR' },
    { id: 17, name: 'Furosemide',        category: 'Diuretic',        description: 'Loop diuretic for edema and hypertension.',                   dosage: '20–80 mg once or twice daily' },
    { id: 18, name: 'Sertraline',        category: 'SSRI',            description: 'Treats depression, anxiety, and OCD.',                       dosage: '50–200 mg once daily' },
    { id: 19, name: 'Gabapentin',        category: 'Anticonvulsant',  description: 'Treats epilepsy and neuropathic pain.',                      dosage: '300–600 mg three times daily' },
    { id: 20, name: 'Prednisolone',      category: 'Corticosteroid',  description: 'Treats inflammatory and autoimmune conditions.',             dosage: '5–60 mg once daily' },
    { id: 21, name: 'Pantoprazole',      category: 'PPI',             description: 'Treats erosive esophagitis and Zollinger-Ellison syndrome.', dosage: '40 mg once daily' },
    { id: 22, name: 'Simvastatin',       category: 'Statin',          description: 'Reduces cholesterol and cardiovascular risk.',               dosage: '10–40 mg at bedtime' },
    { id: 23, name: 'Clindamycin',       category: 'Antibiotic',      description: 'Treats serious anaerobic and gram-positive infections.',     dosage: '150–450 mg every 6 hours' },
    { id: 24, name: 'Diclofenac',        category: 'NSAID',           description: 'Anti-inflammatory for arthritis and acute pain.',            dosage: '50 mg two to three times daily' },
    { id: 25, name: 'Metoprolol',        category: 'Beta Blocker',    description: 'Treats hypertension, angina, and heart failure.',            dosage: '25–200 mg once or twice daily' },
    { id: 26, name: 'Hydrochlorothiazide', category: 'Diuretic',      description: 'Thiazide diuretic for high blood pressure and edema.',      dosage: '12.5–50 mg once daily' },
    { id: 27, name: 'Tramadol',          category: 'Opioid Analgesic',description: 'Moderate to severe pain relief.',                           dosage: '50–100 mg every 4–6 hours' },
    { id: 28, name: 'Clopidogrel',       category: 'Antiplatelet',    description: 'Prevents heart attacks and strokes.',                       dosage: '75 mg once daily' },
    { id: 29, name: 'Insulin Glargine',  category: 'Insulin',         description: 'Long-acting insulin for type 1 and type 2 diabetes.',       dosage: 'Individualized once daily' },
    { id: 30, name: 'Fluoxetine',        category: 'SSRI',            description: 'Treats major depression, OCD, and bulimia.',               dosage: '20–80 mg once daily' },
    { id: 31, name: 'Enalapril',         category: 'ACE Inhibitor',   description: 'Treats hypertension and congestive heart failure.',         dosage: '5–40 mg per day' },
    { id: 32, name: 'Clarithromycin',    category: 'Antibiotic',      description: 'Macrolide antibiotic for respiratory tract infections.',    dosage: '250–500 mg every 12 hours' },
    { id: 33, name: 'Levothyroxine',     category: 'Thyroid Hormone', description: 'Treats hypothyroidism and thyroid cancer.',                dosage: '25–200 mcg once daily' },
    { id: 34, name: 'Ranitidine',        category: 'H2 Blocker',      description: 'Reduces stomach acid for ulcers and GERD.',                dosage: '150 mg twice daily' },
    { id: 35, name: 'Ceftriaxone',       category: 'Antibiotic',      description: 'Third-generation cephalosporin for severe infections.',    dosage: '1–2 g once daily (IV/IM)' },
    { id: 36, name: 'Allopurinol',       category: 'Antigout',        description: 'Prevents gout attacks by reducing uric acid.',             dosage: '100–300 mg once daily' },
    { id: 37, name: 'Spironolactone',    category: 'Diuretic',        description: 'Potassium-sparing diuretic for heart failure and edema.',  dosage: '25–200 mg once daily' },
    { id: 38, name: 'Loratadine',        category: 'Antihistamine',   description: 'Non-drowsy allergy relief for hay fever.',                 dosage: '10 mg once daily' },
    { id: 39, name: 'Esomeprazole',      category: 'PPI',             description: 'Treats acid reflux and stomach ulcers.',                   dosage: '20–40 mg once daily' },
    { id: 40, name: 'Carvedilol',        category: 'Beta Blocker',    description: 'Treats heart failure and hypertension.',                   dosage: '3.125–25 mg twice daily' },
    { id: 41, name: 'Amitriptyline',     category: 'Tricyclic',       description: 'Treats depression and neuropathic pain.',                  dosage: '25–150 mg at bedtime' },
    { id: 42, name: 'Bisoprolol',        category: 'Beta Blocker',    description: 'Treats heart failure and high blood pressure.',            dosage: '1.25–10 mg once daily' },
    { id: 43, name: 'Naproxen',          category: 'NSAID',           description: 'Longer-acting anti-inflammatory for pain and arthritis.',  dosage: '250–500 mg twice daily' },
    { id: 44, name: 'Doxycycline',       category: 'Antibiotic',      description: 'Broad-spectrum tetracycline antibiotic.',                  dosage: '100 mg twice daily' },
    { id: 45, name: 'Valsartan',         category: 'ARB',             description: 'Treats high blood pressure and heart failure.',            dosage: '80–320 mg once daily' },
    { id: 46, name: 'Codeine',           category: 'Opioid Analgesic',description: 'Mild to moderate pain relief and cough suppression.',     dosage: '15–60 mg every 4–6 hours' },
    { id: 47, name: 'Tamsulosin',        category: 'Alpha Blocker',   description: 'Treats benign prostatic hyperplasia symptoms.',           dosage: '0.4 mg once daily' },
    { id: 48, name: 'Montelukast',       category: 'Leukotriene Ant.',description: 'Prevents asthma and treats seasonal allergies.',          dosage: '10 mg once daily at bedtime' },
    { id: 49, name: 'Folic Acid',        category: 'Vitamin',         description: 'Prevents neural tube defects and treats folate deficiency.',dosage: '400–800 mcg once daily' },
    { id: 50, name: 'Vitamin D3',        category: 'Vitamin',         description: 'Treats and prevents Vitamin D deficiency.',               dosage: '1000–2000 IU once daily' },
  ];

  getAll(): Medicine[] {
    return this.medicines;
  }

  search(query: string): Medicine[] {
    if (!query.trim()) return this.medicines;
    const q = query.toLowerCase().trim();
    return this.medicines.filter(m =>
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q)
    );
  }

  getPaginated(items: Medicine[], page: number, pageSize: number): Medicine[] {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }

  getTotalPages(items: Medicine[], pageSize: number): number {
    return Math.ceil(items.length / pageSize);
  }
}
