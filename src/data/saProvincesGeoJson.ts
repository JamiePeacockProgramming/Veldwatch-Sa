import type { ProvinceCode } from '../types';

export interface ProvinceFeatureProperties {
  code: ProvinceCode;
  name: string;
  capital: string;
  areaKm2: number;
}

export interface ProvinceGeoFeature {
  type: 'Feature';
  id: string;
  properties: ProvinceFeatureProperties;
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}

export interface SaProvincesFeatureCollection {
  type: 'FeatureCollection';
  features: ProvinceGeoFeature[];
}

type Coord = [number, number];

function stitch(...segments: Coord[][]): [Coord[]] {
  const ring: Coord[] = [];
  for (const seg of segments) {
    for (const pt of seg) {
      const prev = ring[ring.length - 1];
      if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
        ring.push(pt);
      }
    }
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
    ring.push([first[0], first[1]]);
  }
  return [ring];
}

function rev(seg: Coord[]): Coord[] {
  return [...seg].reverse();
}

// Topologically stitched South African provincial boundaries (WGS84 [lng, lat])
// Shared segments guarantee zero overlap and zero gaps across all 9 provinces & Lesotho enclave.
const B = {
  // Coastline segments (west to east)
  ncCoast: [
    [16.45, -28.63],
    [16.80, -29.25],
    [17.07, -29.75],
    [17.48, -30.58],
    [17.85, -31.28],
    [18.08, -31.68],
  ] as Coord[],
  wcCoast: [
    [18.08, -31.68],
    [18.31, -32.28],
    [18.14, -32.78],
    [17.90, -32.98],
    [18.32, -33.65],
    [18.42, -33.91],
    [18.34, -34.35],
    [18.84, -34.12],
    [19.45, -34.58],
    [20.01, -34.83],
    [20.92, -34.43],
    [22.12, -34.18],
    [23.40, -34.06],
    [23.62, -34.01],
  ] as Coord[],
  ecCoast: [
    [23.62, -34.01],
    [24.83, -34.21],
    [25.63, -33.98],
    [26.55, -33.72],
    [27.91, -33.02],
    [28.88, -32.22],
    [29.55, -31.63],
    [30.19, -31.08],
  ] as Coord[],
  kznCoast: [
    [30.19, -31.08],
    [30.52, -30.65],
    [30.90, -30.15],
    [31.05, -29.86],
    [31.50, -29.38],
    [32.10, -28.78],
    [32.45, -28.35],
    [32.68, -27.55],
    [32.89, -26.86],
  ] as Coord[],

  // International borders (west to northeast)
  ncNamibiaBotswana: [
    [16.45, -28.63],
    [17.20, -28.88],
    [17.65, -28.74],
    [18.35, -28.95],
    [19.32, -28.78],
    [20.00, -28.45],
    [20.00, -26.85],
    [20.00, -24.76],
    [20.65, -25.45],
    [20.72, -26.42],
    [21.55, -26.78],
    [22.35, -26.50],
    [22.85, -25.92],
  ] as Coord[],
  nwBotswana: [
    [22.85, -25.92],
    [23.58, -25.68],
    [24.48, -25.60],
    [25.18, -25.42],
    [25.75, -24.78],
    [26.15, -24.62],
    [26.78, -24.30],
  ] as Coord[],
  lpInternational: [
    [26.78, -24.30],
    [27.15, -23.72],
    [27.88, -23.22],
    [28.75, -22.72],
    [29.38, -22.21],
    [30.02, -22.22],
    [30.72, -22.35],
    [31.31, -22.42],
    [31.52, -23.15],
    [31.68, -23.92],
  ] as Coord[],
  mpInternational: [
    [31.68, -23.92],
    [31.95, -24.75],
    [32.03, -25.45],
    [31.98, -25.95],
    [31.42, -25.82],
    [31.02, -26.22],
    [30.88, -26.75],
    [31.12, -27.28],
  ] as Coord[],
  kznInternational: [
    [31.12, -27.28],
    [31.58, -27.32],
    [31.98, -27.25],
    [32.15, -26.85],
    [32.89, -26.86],
  ] as Coord[],

  // Lesotho borders
  fsLesotho: [
    [27.35, -30.38],
    [27.08, -29.88],
    [27.45, -29.32],
    [27.95, -28.88],
    [28.55, -28.68],
    [29.02, -28.72],
  ] as Coord[],
  kznLesotho: [
    [29.02, -28.72],
    [29.38, -29.18],
    [29.42, -29.62],
    [29.10, -29.95],
    [28.82, -30.10],
  ] as Coord[],
  ecLesotho: [
    [28.82, -30.10],
    [28.25, -30.22],
    [27.72, -30.58],
    [27.35, -30.38],
  ] as Coord[],

  // Inter-provincial boundaries
  ncWc: [
    [18.08, -31.68],
    [19.05, -31.55],
    [19.95, -31.98],
    [21.15, -31.72],
    [22.45, -32.05],
    [23.88, -32.25],
  ] as Coord[],
  wcEc: [
    [23.88, -32.25],
    [23.95, -32.92],
    [23.72, -33.55],
    [23.62, -34.01],
  ] as Coord[],
  ncEc: [
    [23.88, -32.25],
    [24.55, -31.65],
    [25.12, -31.18],
    [25.48, -30.65],
  ] as Coord[],
  ecFs: [
    [25.48, -30.65],
    [26.18, -30.55],
    [26.82, -30.48],
    [27.35, -30.38],
  ] as Coord[],
  ecKzn: [
    [28.82, -30.10],
    [29.25, -30.45],
    [29.75, -30.72],
    [30.19, -31.08],
  ] as Coord[],
  ncFs: [
    [25.48, -30.65],
    [24.82, -29.85],
    [24.62, -29.02],
    [24.85, -28.32],
    [25.15, -27.85],
  ] as Coord[],
  ncNw: [
    [25.15, -27.85],
    [24.48, -27.45],
    [23.78, -26.95],
    [23.22, -26.42],
    [22.85, -25.92],
  ] as Coord[],
  fsKzn: [
    [29.02, -28.72],
    [29.25, -28.25],
    [29.65, -27.82],
    [29.68, -27.38],
  ] as Coord[],
  kznMp: [
    [29.68, -27.38],
    [30.38, -27.32],
    [31.12, -27.28],
  ] as Coord[],
  fsMp: [
    [29.68, -27.38],
    [29.15, -27.08],
    [28.48, -26.82],
  ] as Coord[],
  fsGp: [
    [28.48, -26.82],
    [27.95, -26.80],
    [27.25, -26.85],
  ] as Coord[],
  fsNw: [
    [27.25, -26.85],
    [26.55, -27.15],
    [25.88, -27.52],
    [25.15, -27.85],
  ] as Coord[],
  gpNw: [
    [27.25, -26.85],
    [27.28, -26.25],
    [27.55, -25.72],
    [28.02, -25.25],
  ] as Coord[],
  gpLp: [
    [28.02, -25.25],
    [28.48, -25.20],
    [28.92, -25.35],
  ] as Coord[],
  gpMp: [
    [28.92, -25.35],
    [28.88, -26.05],
    [28.48, -26.82],
  ] as Coord[],
  nwLp: [
    [26.78, -24.30],
    [27.32, -24.75],
    [27.72, -25.02],
    [28.02, -25.25],
  ] as Coord[],
  lpMp: [
    [28.92, -25.35],
    [29.45, -24.92],
    [30.18, -24.55],
    [30.92, -24.22],
    [31.68, -23.92],
  ] as Coord[],
};

export const SA_PROVINCES_GEOJSON: SaProvincesFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 'NC',
      properties: {
        code: 'NC',
        name: 'Northern Cape',
        capital: 'Kimberley',
        areaKm2: 372889,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(
          B.ncNamibiaBotswana,
          rev(B.ncNw),
          rev(B.ncFs),
          rev(B.ncEc),
          rev(B.ncWc),
          rev(B.ncCoast)
        ),
      },
    },
    {
      type: 'Feature',
      id: 'WC',
      properties: {
        code: 'WC',
        name: 'Western Cape',
        capital: 'Cape Town',
        areaKm2: 129462,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(B.ncWc, B.wcEc, rev(B.wcCoast)),
      },
    },
    {
      type: 'Feature',
      id: 'EC',
      properties: {
        code: 'EC',
        name: 'Eastern Cape',
        capital: 'Bhisho',
        areaKm2: 168966,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(
          B.ncEc,
          B.ecFs,
          rev(B.ecLesotho),
          B.ecKzn,
          rev(B.ecCoast),
          rev(B.wcEc)
        ),
      },
    },
    {
      type: 'Feature',
      id: 'KZN',
      properties: {
        code: 'KZN',
        name: 'KwaZulu-Natal',
        capital: 'Pietermaritzburg',
        areaKm2: 94361,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(
          B.fsKzn,
          B.kznMp,
          B.kznInternational,
          rev(B.kznCoast),
          rev(B.ecKzn),
          rev(B.kznLesotho)
        ),
      },
    },
    {
      type: 'Feature',
      id: 'FS',
      properties: {
        code: 'FS',
        name: 'Free State',
        capital: 'Bloemfontein',
        areaKm2: 129825,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(
          B.ncFs,
          rev(B.fsNw),
          rev(B.fsGp),
          rev(B.fsMp),
          rev(B.fsKzn),
          rev(B.fsLesotho),
          rev(B.ecFs)
        ),
      },
    },
    {
      type: 'Feature',
      id: 'GP',
      properties: {
        code: 'GP',
        name: 'Gauteng',
        capital: 'Johannesburg',
        areaKm2: 18178,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(B.gpNw, B.gpLp, B.gpMp, B.fsGp),
      },
    },
    {
      type: 'Feature',
      id: 'NW',
      properties: {
        code: 'NW',
        name: 'North West',
        capital: 'Mahikeng',
        areaKm2: 104882,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(B.nwBotswana, B.nwLp, rev(B.gpNw), B.fsNw, B.ncNw),
      },
    },
    {
      type: 'Feature',
      id: 'LP',
      properties: {
        code: 'LP',
        name: 'Limpopo',
        capital: 'Polokwane',
        areaKm2: 125754,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(B.lpInternational, rev(B.lpMp), rev(B.gpLp), rev(B.nwLp)),
      },
    },
    {
      type: 'Feature',
      id: 'MP',
      properties: {
        code: 'MP',
        name: 'Mpumalanga',
        capital: 'Mbombela',
        areaKm2: 76495,
      },
      geometry: {
        type: 'Polygon',
        coordinates: stitch(B.lpMp, B.mpInternational, rev(B.kznMp), B.fsMp, rev(B.gpMp)),
      },
    },
  ],
};

// Documented scientific hazard & vulnerability overlays (derived from SANBI/CSIR/DWS public atlases)
export const SA_RISK_ZONES_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: {
        name: 'eThekwini–South Coast Cut-Off Low Flood Corridor',
        hazardType: 'Flash Flood & Slope Instability',
        severity: 'Critical',
        province: 'KZN',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[30.25, -30.75], [31.28, -29.45], [31.42, -29.75], [30.65, -30.88], [30.25, -30.75]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Nama-Karoo & Lower Orange Multi-Year Drought Zone',
        hazardType: 'Prolonged Hydrological & Agricultural Drought',
        severity: 'Severe',
        province: 'NC',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[18.2, -30.8], [22.8, -30.5], [23.2, -28.4], [19.4, -28.7], [18.2, -30.8]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Gauteng–Highveld Urban Flood & Hail Belt',
        hazardType: 'Convective Hail & Urban Stormwater Surge',
        severity: 'Elevated',
        province: 'GP',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[27.6, -26.55], [28.65, -26.48], [28.58, -25.68], [27.68, -25.75], [27.6, -26.55]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Algoa–Sarah Baartman Water Deficit Basin',
        hazardType: 'Municipal Dam Depletion Risk',
        severity: 'Severe',
        province: 'EC',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[24.3, -33.9], [25.9, -33.7], [25.8, -32.7], [24.4, -32.9], [24.3, -33.9]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Berg–Breede Mediterranean Fire-Drought Interface',
        hazardType: 'Wildland-Urban Fire & Winter Deficit',
        severity: 'Elevated',
        province: 'WC',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[18.4, -34.2], [20.1, -34.1], [19.8, -32.8], [18.3, -33.1], [18.4, -34.2]]],
      },
    },
  ],
};

// Major South African hydrological catchments & river corridors
export const SA_HYDROLOGY_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'Orange–Gariep–Vaal River System', basin: 'Orange Basin', meanFlowM3s: 365 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[28.9, -28.7], [27.4, -30.3], [25.5, -30.6], [24.6, -29.0], [22.0, -28.6], [20.2, -28.4], [17.6, -28.8], [16.5, -28.6]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Vaal Integrated Water Corridor', basin: 'Vaal Basin', meanFlowM3s: 125 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[29.8, -26.4], [28.4, -26.8], [27.3, -26.9], [26.1, -27.4], [24.6, -28.5], [23.8, -29.0]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Limpopo River Basin Corridor', basin: 'Limpopo Basin', meanFlowM3s: 170 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[26.8, -24.3], [27.9, -23.2], [29.4, -22.2], [30.8, -22.3], [31.3, -22.4]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Tugela (Thukela) Catchment', basin: 'KZN Coastal Basin', meanFlowM3s: 118 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[29.0, -28.7], [29.8, -28.7], [30.7, -28.9], [31.5, -29.2]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Olifants River Basin', basin: 'Olifants Basin', meanFlowM3s: 68 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[29.4, -26.2], [29.4, -25.1], [30.3, -24.3], [31.5, -24.0]],
      },
    },
  ],
};

// Economic exposure corridors (GDP density, freight logistics & agricultural belts)
export const SA_ECONOMIC_CORRIDORS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: {
        name: 'N3 Gauteng–Durban Freight & Port Corridor',
        exposureZarBillions: 1450,
        sector: 'Logistics, Manufacturing & Port Trade',
      },
      geometry: {
        type: 'LineString' as const,
        coordinates: [[28.05, -26.2], [28.9, -27.1], [29.7, -28.4], [30.38, -29.6], [31.02, -29.86]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Cape Winelands & Breede Export Agri-Belt',
        exposureZarBillions: 280,
        sector: 'Irrigated Horticulture & Viticulture',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[18.6, -34.0], [20.4, -34.0], [20.2, -33.2], [18.7, -33.2], [18.6, -34.0]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Free State–North West Maize Triangle',
        exposureZarBillions: 195,
        sector: 'Rain-Fed Staple Grain Production',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[25.5, -28.3], [28.2, -28.2], [28.1, -26.7], [25.6, -26.6], [25.5, -28.3]]],
      },
    },
  ],
};

// CJCM Layer 7: Water Commons & Dam Storage Nodes (DWS Major Water Supply Systems)
export const SA_WATER_COMMONS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: {
        name: 'Vaal Dam & Integrated Vaal System',
        province: 'GP',
        baselineStoragePct: 86.4,
        stressStatus: 'High Demand · Managed',
      },
      geometry: { type: 'Point' as const, coordinates: [28.14, -26.88] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Theewaterskloof / WCWSS Commons',
        province: 'WC',
        baselineStoragePct: 78.2,
        stressStatus: 'Winter Recharge Dependent',
      },
      geometry: { type: 'Point' as const, coordinates: [19.22, -34.03] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Midmar & uMgeni Supply Commons',
        province: 'KZN',
        baselineStoragePct: 84.1,
        stressStatus: 'Treatment & Flood Vulnerable',
      },
      geometry: { type: 'Point' as const, coordinates: [30.19, -29.50] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Kouga–Algoa Municipal Basin',
        province: 'EC',
        baselineStoragePct: 62.5,
        stressStatus: 'Elevated Municipal Deficit',
      },
      geometry: { type: 'Point' as const, coordinates: [24.59, -33.74] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Gariep & Vanderkloof Commons',
        province: 'FS',
        baselineStoragePct: 88.9,
        stressStatus: 'Buffered · Reticulation Loss',
      },
      geometry: { type: 'Point' as const, coordinates: [25.51, -30.62] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Flag Boshielo / Olifants Commons',
        province: 'LP',
        baselineStoragePct: 79.6,
        stressStatus: 'High Arid Deficit',
      },
      geometry: { type: 'Point' as const, coordinates: [29.42, -24.78] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Loskop & Inkomati Catchments',
        province: 'MP',
        baselineStoragePct: 87.3,
        stressStatus: 'AMD Quality Pressure',
      },
      geometry: { type: 'Point' as const, coordinates: [29.36, -25.42] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Molopo & Hartbeespoort Aquifers',
        province: 'NW',
        baselineStoragePct: 71.4,
        stressStatus: 'Dolomitic Over-Abstraction',
      },
      geometry: { type: 'Point' as const, coordinates: [26.15, -25.85] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Lower Orange / Boegoeberg Canal',
        province: 'NC',
        baselineStoragePct: 76.8,
        stressStatus: 'Extreme Evaporation Loss',
      },
      geometry: { type: 'Point' as const, coordinates: [22.20, -29.04] },
    },
  ],
};

// CJCM Layer 8: Food Sovereignty & Soil Moisture Stress Zones
export const SA_FOOD_SOVEREIGNTY_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: {
        name: 'Limpopo Smallholder & Citrus Food Basket',
        province: 'LP',
        vulnerability: 'High Dry-Spell & Heat Sensitivity',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[28.4, -24.2], [30.6, -24.1], [30.7, -22.7], [28.5, -22.8], [28.4, -24.2]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Eastern Cape Communal Livestock & Cropping Zone',
        province: 'EC',
        vulnerability: 'Severe Soil Degradation & Subsistence Exposure',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[26.8, -32.6], [29.4, -31.8], [29.1, -30.5], [26.9, -31.1], [26.8, -32.6]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Swartland–Overberg Rain-Fed Grain Commons',
        province: 'WC',
        vulnerability: 'Winter Frontal Deficit Sensitivity',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[18.1, -33.7], [19.4, -33.6], [19.3, -32.5], [18.1, -32.6], [18.1, -33.7]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'North West–Free State Staple Maize Commons',
        province: 'FS',
        vulnerability: 'Mid-Summer Dry Spell Crop Failure Risk',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[25.2, -28.4], [27.9, -28.4], [27.8, -26.8], [25.2, -26.8], [25.2, -28.4]]],
      },
    },
  ],
};

// CJCM Layer 9: Just Transition & Emissions Corridors (Air Quality Priority Areas & Community Renewables)
export const SA_JUST_TRANSITION_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: {
        name: 'Highveld Priority Area (eMalahleni–Secunda–Ermelo)',
        nodeType: 'Emissions Priority Corridor',
        province: 'MP',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[28.6, -26.7], [30.2, -26.7], [30.1, -25.6], [28.7, -25.6], [28.6, -26.7]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Vaal Triangle Airshed Priority Area',
        nodeType: 'Emissions Priority Corridor',
        province: 'GP',
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[[27.5, -26.9], [28.3, -26.9], [28.3, -26.3], [27.5, -26.3], [27.5, -26.9]]],
      },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Komati JET Repowering & Community Agrivoltaics',
        nodeType: 'Renewable Transition Node',
        province: 'MP',
      },
      geometry: { type: 'Point' as const, coordinates: [29.47, -26.09] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'De Aar & Upington Solar Commons Hub',
        nodeType: 'Renewable Transition Node',
        province: 'NC',
      },
      geometry: { type: 'Point' as const, coordinates: [24.01, -30.65] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Cookhouse Community Wind Commons',
        nodeType: 'Renewable Transition Node',
        province: 'EC',
      },
      geometry: { type: 'Point' as const, coordinates: [25.81, -32.74] },
    },
    {
      type: 'Feature' as const,
      properties: {
        name: 'Lephalale–Waterberg Coal Transition Node',
        nodeType: 'Emissions Priority Corridor',
        province: 'LP',
      },
      geometry: { type: 'Point' as const, coordinates: [27.74, -23.67] },
    },
  ],
};
