
// This file mocks a database structure for device repair parts.
// In a real application, this data would come from a backend like Supabase.

interface ScreenPrice {
  id: string;
  created_at: string;
  modelo: string;
  nn_china?: string;
  wk?: string;
  nacional?: string;
  emporio?: string;
  wefix?: string;
  incell?: string;
}

export const telas_iphone: ScreenPrice[] = [
  { id: '1', created_at: '2023-10-01', modelo: 'iPhone 11', nn_china: 'R$ 350,00', wk: 'R$ 450,00', wefix: 'R$ 600,00' },
  { id: '2', created_at: '2023-10-01', modelo: 'iPhone 12', nn_china: 'R$ 550,00', wk: 'R$ 700,00', wefix: 'R$ 950,00' },
  { id: '3', created_at: '2023-10-01', modelo: 'iPhone X', nn_china: 'R$ 400,00', wk: 'R$ 520,00', wefix: 'R$ 750,00' },
];

export const telas_samsung: ScreenPrice[] = [
  { id: '1', created_at: '2023-10-01', modelo: 'Galaxy S21', incell: 'R$ 600,00', nn_china: 'R$ 750,00', wefix: 'R$ 1100,00' },
  { id: '2', created_at: '2023-10-01', modelo: 'Galaxy A52', incell: 'R$ 400,00', nn_china: 'R$ 500,00', wefix: 'R$ 720,00' },
  { id: '3', created_at: '2023-10-01', modelo: 'Galaxy S20 FE', incell: 'R$ 550,00', nn_china: 'R$ 680,00', wefix: 'R$ 980,00' },
];

export const telas_motorola: ScreenPrice[] = [
    { id: '1', created_at: '2023-10-01', modelo: 'Moto G9', nn_china: 'R$ 250,00', nacional: 'R$ 350,00' },
    { id: '2', created_at: '2023-10-01', modelo: 'Moto G30', nn_china: 'R$ 300,00', nacional: 'R$ 420,00' },
    { id: '3', created_at: '2023-10-01', modelo: 'Motorola Edge 20', nn_china: 'R$ 600,00', wefix: 'R$ 900,00' },
];

export const priceTables: Record<string, ScreenPrice[]> = {
  apple: telas_iphone,
  samsung: telas_samsung,
  motorola: telas_motorola,
};
