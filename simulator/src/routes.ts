export interface Waypoint {
  lat: number;
  lng: number;
  name: string;
  stopDuration: number; // seconds
}

export interface TruckRoute {
  id: string;
  name: string;
  waypoints: Waypoint[];
  productType: string;
  tempMin: number;
  tempMax: number;
  tempSetpoint: number;
}

// Real Buenos Aires area coordinates
export const TRUCK_ROUTES: TruckRoute[] = [
  {
    id: 'TK-001',
    name: 'Ruta CABA - Rosario',
    productType: 'Congelados',
    tempMin: -22,
    tempMax: -18,
    tempSetpoint: -20,
    waypoints: [
      { lat: -34.5975, lng: -58.4260, name: 'Almacén Central CABA', stopDuration: 1800 },
      { lat: -34.5815, lng: -58.4490, name: 'Cliente Belgrano', stopDuration: 900 },
      { lat: -34.5600, lng: -58.4580, name: 'Cliente Núñez', stopDuration: 600 },
      { lat: -34.4800, lng: -58.5100, name: 'Autopista Panamericana', stopDuration: 0 },
      { lat: -34.3200, lng: -58.7300, name: 'Área Descanso Km 60', stopDuration: 1200 },
      { lat: -33.8500, lng: -59.8500, name: 'San Nicolás', stopDuration: 600 },
      { lat: -32.9442, lng: -60.6505, name: 'Rosario - Depósito Central', stopDuration: 3600 },
    ],
  },
  {
    id: 'TK-002',
    name: 'Ruta Zona Norte GBA',
    productType: 'Congelados',
    tempMin: -22,
    tempMax: -18,
    tempSetpoint: -20,
    waypoints: [
      { lat: -34.5975, lng: -58.4260, name: 'Almacén Central CABA', stopDuration: 900 },
      { lat: -34.5200, lng: -58.4900, name: 'San Martín', stopDuration: 600 },
      { lat: -34.4790, lng: -58.5250, name: 'Palermo - Supermercado', stopDuration: 1200 },
      { lat: -34.4596, lng: -58.9145, name: 'Depósito Zona Norte Pilar', stopDuration: 1800 },
      { lat: -34.4200, lng: -58.8800, name: 'Cliente Nordelta', stopDuration: 600 },
      { lat: -34.4020, lng: -58.7500, name: 'Tigre - Distribuidora', stopDuration: 900 },
    ],
  },
  {
    id: 'TK-003',
    name: 'Ruta Refrigerados CABA',
    productType: 'Refrigerados',
    tempMin: 2,
    tempMax: 8,
    tempSetpoint: 4,
    waypoints: [
      { lat: -34.5975, lng: -58.4260, name: 'Almacén Central', stopDuration: 600 },
      { lat: -34.6100, lng: -58.3900, name: 'La Boca - Restaurante', stopDuration: 600 },
      { lat: -34.6050, lng: -58.3800, name: 'San Telmo - Hotel', stopDuration: 600 },
      { lat: -34.5950, lng: -58.3850, name: 'Puerto Madero - Casino', stopDuration: 900 },
      { lat: -34.5880, lng: -58.3780, name: 'Retiro - Hospital', stopDuration: 1200 },
      { lat: -34.5800, lng: -58.4000, name: 'Recoleta - Farmacia', stopDuration: 600 },
    ],
  },
  {
    id: 'TK-004',
    name: 'Ruta Farmacéutica AMBA',
    productType: 'Farmacéuticos',
    tempMin: 2,
    tempMax: 8,
    tempSetpoint: 5,
    waypoints: [
      { lat: -34.5975, lng: -58.4260, name: 'Almacén Central', stopDuration: 1200 },
      { lat: -34.6200, lng: -58.4500, name: 'Lomas de Zamora - Clínica', stopDuration: 1200 },
      { lat: -34.6450, lng: -58.4600, name: 'Banfield - Hospital', stopDuration: 900 },
      { lat: -34.6700, lng: -58.4800, name: 'Lanús - Laboratorio', stopDuration: 1800 },
      { lat: -34.7100, lng: -58.3900, name: 'Quilmes - Farmacéutica', stopDuration: 600 },
    ],
  },
  {
    id: 'TK-005',
    name: 'Ruta Congelados La Plata',
    productType: 'Congelados',
    tempMin: -22,
    tempMax: -18,
    tempSetpoint: -20,
    waypoints: [
      { lat: -34.5975, lng: -58.4260, name: 'Almacén Central', stopDuration: 1800 },
      { lat: -34.7000, lng: -58.2900, name: 'Bernal - Cliente', stopDuration: 600 },
      { lat: -34.7850, lng: -58.1400, name: 'Quilmes Centro', stopDuration: 600 },
      { lat: -34.8500, lng: -57.9600, name: 'Berisso - Puerto', stopDuration: 1200 },
      { lat: -34.9214, lng: -57.9544, name: 'La Plata - Mercado Central', stopDuration: 2400 },
    ],
  },
];
