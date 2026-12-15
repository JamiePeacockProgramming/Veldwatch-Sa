import type { GlossaryEntry } from '../types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'spi',
    term: 'Standardized Precipitation Index (SPI)',
    symbol: 'SPI',
    category: 'Climatology',
    latexEquation: '\\text{SPI} = \\Phi^{-1}\\!\\left(G(x)\\right) = \\frac{x - \\mu_{\\gamma}}{\\sigma_{\\gamma}} \\quad \\text{(equivalently via Gamma CDF } G(x)\\text{)}',
    variables: [
      { symbol: 'x', definition: 'Accumulated precipitation over timescale k (e.g. 3, 6, 12 months)', unit: 'mm' },
      { symbol: 'G(x)', definition: 'Fitted two-parameter Gamma cumulative probability distribution', unit: 'dimensionless' },
      { symbol: '\\Phi^{-1}', definition: 'Inverse standard normal cumulative distribution function', unit: 'z-score' },
    ],
    definition:
      'A probability-based drought index expressing precipitation departure from the long-term climatological distribution in standard deviations. Values below -1.5 indicate severe drought; values below -2.0 indicate extreme drought.',
    southAfricanContext:
      'Used operationally by SAWS and the Agricultural Research Council (ARC) across SPI-3 (agricultural dry spells in the Free State maize belt) and SPI-24 (multi-year hydrological deficits in the Western and Eastern Cape).',
    plainLanguageSummaries: {
      en: 'Measures whether recent rainfall is much drier or wetter than normal for a specific area. When SPI drops below -1.5, dams, crops, and grazing land are entering serious drought.',
      zu: 'Linganisa ukuthi imvula yakamuva iyomile noma inetha kakhulu kunokujwayelekile endaweni ethile. Uma i-SPI yehla ngaphansi kuka -1.5, amadamu nezilimo kusengozini enkulu yesomiso.',
      xh: 'Ilinganisa ukuba imvula yakutshanje incinci okanye ininzi kunesiqhelo kwindawo ethile. Xa i-SPI yehla ngaphantsi ko -1.5, amadama nezityalo zikwingxaki enkulu yembalela.',
      af: 'Meet of onlangse reënval baie droër of natter as normaal vir ’n gebied is. Sodra SPI onder -1.5 daal, ervaar damme, oeste en weiding ernstige droogte.',
      st: 'E lekanya hore na pula ea morao-rao e fokola kapa e ngata ho feta tloaelo sebakeng seo. Ha SPI e theoha ka tlase ho -1.5, matamo le lijalo li kotsing e kholo ea komello.',
    },
    citation: 'McKee, T.B., Doesken, N.J. & Kleist, J. (1993). The relationship of drought frequency and duration to time scales. 8th Conf. on Applied Climatology.',
    citationUrl: 'https://drought.unl.edu/Monitoring/SPI.aspx',
  },
  {
    id: 'rational-runoff',
    term: 'Rational Method Peak Runoff Equation',
    symbol: 'Q',
    category: 'Hydrology',
    latexEquation: 'Q = \\frac{C \\cdot i \\cdot A}{3.6}',
    variables: [
      { symbol: 'Q', definition: 'Peak surface runoff discharge', unit: 'm³/s' },
      { symbol: 'C', definition: 'Dimensionless runoff coefficient (imperviousness & soil saturation)', unit: '0–1' },
      { symbol: 'i', definition: 'Design rainfall intensity for storm duration equal to time of concentration', unit: 'mm/h' },
      { symbol: 'A', definition: 'Drainage catchment area', unit: 'km²' },
    ],
    definition:
      'Estimates peak stormflow discharge from small-to-medium catchments as a function of rainfall intensity, catchment area, and surface permeability.',
    southAfricanContext:
      'Standard baseline equation in the SANRAL Drainage Manual for South African municipal stormwater design and flash-flood screening in dense Gauteng and eThekwini catchments.',
    plainLanguageSummaries: {
      en: 'Calculates how fast rainwater rushes off roads, roofs, and soaked soil into rivers. Paved cities and waterlogged ground push almost all rain straight into flash floods.',
      zu: 'Ibala isivinini amanzi emvula agijima ngaso emigwaqweni nasemhlabathini omanzi eya emifuleni. Imiphakathi enetiyela nomhlabathi osugcwele amanzi idala izikhukhula ngokushesha.',
      xh: 'Ibala isantya amanzi emvula abaleka ngaso ezindleleni nasemhlabeni omanzi ukuya emilanjeni. Iindawo ezinetiyela zikhawulezisa iimpuphuma ezikhawulezayo.',
      af: 'Bereken hoe vinnig stormwater vanaf paaie, dakke en versadigde grond na riviere afloop. Verharde stede en nat grond veroorsaak vinnige kitsvloede.',
      st: 'E bala lebelo leo metsi a pula a phallang ka lona litseleng le mobung o kolobileng ho ea linokeng. Literopo tse nang le sekontiri li potlakisa likhohola.',
    },
    citation: 'SANRAL (2013). Drainage Manual (6th Edition), South African National Roads Agency SOC Ltd.',
    citationUrl: 'https://www.nra.co.za/',
  },
  {
    id: 'return-period',
    term: 'Weibull Return Period (Recurrence Interval)',
    symbol: 'T',
    category: 'Statistical Methods',
    latexEquation: 'T = \\frac{n + 1}{m}, \\qquad P(X \\ge x_m) = \\frac{1}{T}',
    variables: [
      { symbol: 'T', definition: 'Expected return period (average recurrence interval)', unit: 'years' },
      { symbol: 'n', definition: 'Total number of annual maximum observations in the station record', unit: 'years' },
      { symbol: 'm', definition: 'Rank of the event in descending order (m = 1 is largest)', unit: 'integer' },
      { symbol: 'P', definition: 'Annual exceedance probability', unit: 'year⁻¹' },
    ],
    definition:
      'Non-parametric plotting position formula estimating the average interval between hydrological or meteorological events of equal or greater magnitude.',
    southAfricanContext:
      'Used to benchmark extreme events such as the 2022 KwaZulu-Natal floods (~1-in-20 to 1-in-50 year event under current climate, roughly doubled in likelihood compared to pre-industrial baselines).',
    plainLanguageSummaries: {
      en: 'Shows how rare a major flood or storm is (like a "1-in-50-year flood"). Climate change makes these rare extreme events happen much more often than before.',
      zu: 'Kukhombisa ukuthi isikhukhula esikhulu sijwayeleke kangakanani (njengokuthi kanye eminyakeni engama-50). Ukushintsha kwesimo sezulu kwenza lezi zehlakalo zenzeke kaningi kunakuqala.',
      xh: 'Ibonisa ukuba inqabile kangakanani impuphuma enkulu (njengokuba kanye kwiminyaka engama-50). Utshintsho lwemozulu lwenza ezi ziganeko zenzeke rhoqo ngoku.',
      af: 'Wys hoe seldsaam ’n groot vloed of storm gemiddeld is (soos ’n 1-in-50-jaar vloed). Klimaatsverandering laat sulke uiterstes nou baie meer gereeld voorkom.',
      st: 'E bontša hore na moroallo o moholo o etsahala ha kae (joalo ka hanngoe ka lilemo tse 50). Phetoho ea tlelaemete e etsa hore likotsi tsena li etsahale khafetsa.',
    },
    citation: 'Weibull, W. (1939). A statistical theory of the strength of materials. Ingeniörsvetenskapsakademiens Handlingar.',
    citationUrl: 'https://www.worldweatherattribution.org/',
  },
  {
    id: 'pdsi',
    term: 'Palmer Drought Severity Index (Moisture Anomaly)',
    symbol: 'Z / PDSI',
    category: 'Climatology',
    latexEquation: 'X_i = 0.897\\,X_{i-1} + \\frac{Z_i}{3}, \\qquad Z_i = K_j\\left(P_i - \\hat{P}_i\\right)',
    variables: [
      { symbol: 'X_i', definition: 'Palmer Drought Severity Index at month i', unit: 'dimensionless' },
      { symbol: 'Z_i', definition: 'Palmer moisture anomaly index', unit: 'dimensionless' },
      { symbol: 'P_i - \\hat{P}_i', definition: 'Difference between observed and Climatically Appropriate Precipitation', unit: 'mm' },
      { symbol: 'K_j', definition: 'Local climate weighting factor for month j', unit: 'mm⁻¹' },
    ],
    definition:
      'Water-balance drought metric incorporating precipitation, potential evapotranspiration (PET), soil moisture recharge, and runoff persistence.',
    southAfricanContext:
      'Critical in semi-arid South African basins (Northern Cape, Karoo, Limpopo) where rising temperatures amplify evaporative demand even when seasonal rainfall appears near average.',
    plainLanguageSummaries: {
      en: 'Tracks both rain coming in and heat drying out the soil. Even if rain falls, hotter weather can evaporate moisture so quickly that farmers still face drought.',
      zu: 'Ibheka kokubili imvula enethayo nokushisa okomisa umhlabathi. Ngisho noma imvula ina, ukushisa okukhulu kungahwamukisa umswakama ngokushesha.',
      xh: 'Ijonge imvula enayo kunye nobushushu obomisa umhlaba. Naxa imvula isina, ubushushu obukhulu bunokukhawulezisa ukomisa umhlaba.',
      af: 'Hou rekening met beide reënval en hitte wat grondvog verdamp. Selfs met gemiddelde reënval kan uiterste hitte steeds droogte vir boere veroorsaak.',
      st: 'E lekola pula e nang le mocheso o omisang mobu. Le ha pula e ka na, mocheso o phahameng o ka omisa mongobo kapele mobung.',
    },
    citation: 'Palmer, W.C. (1965). Meteorological Drought. U.S. Weather Bureau Research Paper No. 45.',
    citationUrl: 'https://climatedataguide.ucar.edu/climate-data/palmer-drought-severity-index-pdsi',
  },
  {
    id: 'clausius-clapeyron',
    term: 'Clausius–Clapeyron Moisture Scaling Relation',
    symbol: 'e_s(T)',
    category: 'Climatology',
    latexEquation: '\\frac{\\mathrm{d}e_s}{\\mathrm{d}T} = \\frac{L_v\\, e_s}{R_v\\, T^2} \\;\\approx\\; +7\\% \\text{ per } ^\\circ\\text{C}',
    variables: [
      { symbol: 'e_s', definition: 'Saturation vapour pressure', unit: 'hPa' },
      { symbol: 'T', definition: 'Absolute air temperature', unit: 'K' },
      { symbol: 'L_v', definition: 'Latent heat of vaporization (2.501 × 10⁶)', unit: 'J/kg' },
      { symbol: 'R_v', definition: 'Specific gas constant for water vapour (461.5)', unit: 'J/(kg·K)' },
    ],
    definition:
      'Thermodynamic law governing the exponential increase in atmospheric water-holding capacity (~6.5–7% per °C of warming), driving heavier extreme precipitation bursts.',
    southAfricanContext:
      'Explains why warming over the Southwest Indian Ocean and Agulhas Current intensifies convective downpours along the KZN and Eastern Cape coasts.',
    plainLanguageSummaries: {
      en: 'Warmer air acts like a bigger sponge: for every 1°C the air warms, it can hold about 7% more water vapour, leading to much heavier cloudbursts when storms form.',
      zu: 'Umoya ofudumele ubamba amanzi amaningi: ngokukhuphuka kwe-1°C, umoya ungathwala umswakama ongaphezulu ngo-7%, okudala izimvula ezinamandla kakhulu.',
      xh: 'Umoya oshushu ubamba amanzi amaninzi: nge-1°C nganye efudumeleyo, umoya ungathwala amanzi angaphezulu nge-7%, okubangela iimvula ezinkulu.',
      af: 'Warmer lug hou meer vog vas: vir elke 1°C verwarming kan die atmosfeer sowat 7% meer waterdamp dra, wat swaarder stortreën veroorsaak.',
      st: 'Moea o futhumetseng o tšoara metsi a mangata: ha mocheso o nyoloha ka 1°C, moea o nka mongobo o eketsehileng ka 7%, e leng se bakang lipula tse matla.',
    },
    citation: 'IPCC AR6 Working Group I (2021), Chapter 8: Water Cycle Changes.',
    citationUrl: 'https://www.ipcc.ch/report/ar6/wg1/',
  },
  {
    id: 'ndvi',
    term: 'Normalized Difference Vegetation Index (NDVI)',
    symbol: 'NDVI',
    category: 'Remote Sensing',
    latexEquation: '\\text{NDVI} = \\frac{\\rho_{\\text{NIR}} - \\rho_{\\text{Red}}}{\\rho_{\\text{NIR}} + \\rho_{\\text{Red}}}',
    variables: [
      { symbol: '\\rho_{\\text{NIR}}', definition: 'Surface reflectance in Near-Infrared band (~0.84 µm)', unit: '0–1' },
      { symbol: '\\rho_{\\text{Red}}', definition: 'Surface reflectance in visible Red band (~0.66 µm)', unit: '0–1' },
    ],
    definition:
      'Satellite spectral ratio measuring live green vegetation density and photosynthetic vigor on a scale from -1 to +1.',
    southAfricanContext:
      'Tracked across South Africa’s Savanna, Grassland, and Fynbos biomes by SANSA and ARC to detect rangeland degradation and crop stress early.',
    plainLanguageSummaries: {
      en: 'A satellite "greenness score" showing how healthy crops, pastures, and bushveld vegetation are from space, helping spot grazing and crop failure early.',
      zu: 'Isikolo sesathelayithi sokuhlaza kwezitshalo esikhombisa impilo yamasimu namadlelo, esisiza ukubona ukoma kwezitshalo kusenesikhathi.',
      xh: 'Umlinganiselo wesathelayithi wobuhlaza bezityalo obonisa impilo yamasimi namadlelo, ukuze kubonakale ukoma kwazo kwangethuba.',
      af: '’n Satelliet-groenheidtelling wat wys hoe gesond oeste, weiding en veldplantegroei is, sodat vee- en oesstres vroeg opgespoor kan word.',
      st: 'Ke tekanyo ea sathelaete e bontšang botala le bophelo ba lijalo le makhulo, ho thusa ho bona komello ea lijalo kapele.',
    },
    citation: 'Rouse, J.W. et al. (1974). Monitoring vegetation systems in the Great Plains with ERTS. NASA SP-351.',
    citationUrl: 'https://earthobservatory.nasa.gov/features/MeasuringVegetation',
  },
  {
    id: 'heat-index',
    term: 'Apparent Heat Stress & Wet-Bulb Sensitivity',
    symbol: 'HI / T_a',
    category: 'Socio-Economic Risk',
    latexEquation: 'e = \\frac{\\text{RH}}{100}\\cdot 6.105\\exp\\!\\left(\\frac{17.27\\,T}{237.7 + T}\\right), \\quad T_a = T + 0.33e - 0.70v - 4.00',
    variables: [
      { symbol: 'T_a', definition: 'Australian Bureau of Meteorology Apparent Temperature', unit: '°C' },
      { symbol: 'T', definition: 'Dry-bulb ambient air temperature', unit: '°C' },
      { symbol: '\\text{RH}', definition: 'Relative humidity', unit: '%' },
      { symbol: 'v', definition: '10m wind speed', unit: 'm/s' },
    ],
    definition:
      'Composite thermal comfort and occupational heat-stress metric combining ambient temperature, atmospheric vapour pressure, and convective wind cooling.',
    southAfricanContext:
      'Crucial for occupational health assessments in Limpopo citrus farms, Northern Cape solar/mining operations, and densely built informal settlements lacking passive cooling.',
    plainLanguageSummaries: {
      en: 'Measures what heat actually feels like to the human body when humidity and wind are included. High humidity stops sweat from cooling farm and outdoor workers.',
      zu: 'Ilinganisa indlela ukushisa okuzwakala ngayo emzimbeni womuntu uma kuhlangene nomswakama nomoya. Umswakama ophezulu uvimbela umzimba ekupholeni.',
      xh: 'Ilinganisa indlela ubushushu obuvakala ngayo emzimbeni xa kudityaniswa nokufuma nomoya. Ukufuma okuphezulu kuthintela umzimba ekupholiseni.',
      af: 'Meet hoe warm die lug werklik vir die menslike liggaam voel wanneer humiditeit en wind ingereken word, veral belangrik vir buitelugwerkers.',
      st: 'E lekanya kamoo mocheso o ikutloang kateng mmeleng oa motho ha mongobo le moea li kopanngoa, e leng ntho ea bohlokoa ho basebetsi ba kantle.',
    },
    citation: 'Steadman, R.G. (1994). Norms of apparent temperature in Australia. Australian Meteorological Magazine.',
    citationUrl: 'https://www.open-meteo.com/en/docs',
  },
  {
    id: 'economic-vulnerability',
    term: 'Sectoral Hazard Exposure & Resilience Attenuation',
    symbol: 'E_{\\text{loss}}',
    category: 'Socio-Economic Risk',
    latexEquation: 'E_{\\text{loss}} = G_{\\text{prov}} \\cdot \\left(\\alpha_h H_f + \\alpha_t H_t\\right) \\cdot \\left(1 - 0.55\\, R_{\\text{infra}}\\right)',
    variables: [
      { symbol: 'G_{\\text{prov}}', definition: 'Provincial annual Gross Domestic Product exposure baseline', unit: 'ZAR Billions' },
      { symbol: 'H_f, H_t', definition: 'Normalized flood and thermal stress hazard indices', unit: '0–1' },
      { symbol: 'R_{\\text{infra}}', definition: 'Infrastructure & institutional resilience factor', unit: '0.2–1.0' },
    ],
    definition:
      'First-order scenario-modelling damage function used in VELDWATCH Simulation Lab to illustrate how infrastructure investment attenuates direct shock losses.',
    southAfricanContext:
      'Explicitly tagged as a simplified scenario-modelling equation rather than an empirical econometric forecast; aligned with CJCM public-interest disaster risk frameworks.',
    plainLanguageSummaries: {
      en: 'Shows how well-maintained drains, clinics, and power lines protect communities from losing jobs and homes when floods or heatwaves strike.',
      zu: 'Ikhombisa ukuthi imisele yamanzi, imitholampilo, nogesi oqinile kuvikela kanjani imiphakathi ekulahlekelweni yimisebenzi nemizi ngesikhathi sezinhlekelele.',
      xh: 'Ibonisa indlela imibhobho yamanzi, iikliniki, nombane okhuselekileyo ezikhusela ngayo abantu ekulahlekelweni yimisebenzi namakhaya xa kukho iintlekele.',
      af: 'Wys hoe goed onderhoude dreinering, klinieke en kragnetwerke gemeenskappe beskerm teen werk- en behuisingsverlies tydens vloede of hittegolwe.',
      st: 'E bontša kamoo likanale tsa metsi, litleliniki le motlakase o sireletsehileng li sireletsang sechaba ho lahleheloa ke mesebetsi le mahae nakong ea likoluoa.',
    },
    citation: 'UNDRR (2015). Sendai Framework for Disaster Risk Reduction; VELDWATCH Scenario Methodology.',
    citationUrl: 'https://www.undrr.org/implementing-sendai-framework/what-sendai-framework',
  },
];
