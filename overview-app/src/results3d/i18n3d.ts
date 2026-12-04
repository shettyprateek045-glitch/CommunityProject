export type Lang3D = 'en' | 'kn' | 'hi';

export interface Labels3D {
  dragHint: string;
  monthly3d: string;
  fiveYr3d: string;
  flyThrough: string;
  rainfallMm: string;
  avgTempC: string;
  step2Badge: string;
  autoTour: string;
  soilGridsTab: string;
  npkTubesTab: string;
  fertBagsTab: string;
  soilGridsTitle: string;
  phLevel: string;
  sandPct: string;
  clayPct: string;
  orgCarbon: string;
  soilClass: string;
  step3Badge: string;
  landSize: string;
  cultivationBudget: string;
  irrigationSystem: string;
  aerial: string;
  plotCanal: string;
  budgetSeason: string;
  step4Badge: string;
  previousCrop: string;
  clickCardHint: string;
  step5Badge: string;
  readOnlySummary: string;
  yourFieldToday: string;
  location: string;
  soil: string;
  fromSoilPhoto: string;
  rainfall: string;
  temperature: string;
  seasonFarmProfile: string;
  lastCrop: string;
  bestFitTitle: string;
  top3Crops: string;
  whyThisCrop: string;
  disclaimer: string;
  mandiAiVerify: string;
  costStores: string;
  edit: string;
  addInStep: string;
  strongFit: string;
  possibleFit: string;
  weakFit: string;
  allView: string;
  priceTowers: string;
  aiCore: string;
  aiAgentTitle: string;
  verificationReady: string;
  verify30dTrend: string;
  uploadPhotoDoc: string;
  printAdvisory: string;
  step7Badge: string;
}

const I18N_3D: Record<Lang3D, Labels3D> = {
  en: {
    dragHint: 'Drag to orbit · Scroll to zoom',
    monthly3d: 'Monthly 3D',
    fiveYr3d: '5-Year 3D',
    flyThrough: 'Fly-Through',
    rainfallMm: 'Rainfall (mm)',
    avgTempC: 'Avg Temp (°C)',
    step2Badge: 'STEP 2 OF 7 · Weather · Rainfall · Temperature · 5-year history',
    autoTour: 'Auto Tour',
    soilGridsTab: 'Soil & SoilGrids',
    npkTubesTab: 'N-P-K Tubes',
    fertBagsTab: 'Fertilizer Bags',
    soilGridsTitle: 'ISRIC SOILGRIDS 2.0 ESTIMATE',
    phLevel: 'pH Level',
    sandPct: 'Sand %',
    clayPct: 'Clay %',
    orgCarbon: 'Org. Carbon',
    soilClass: 'Soil Class',
    step3Badge: 'STEP 3 OF 7 · Soil & Fertilizer · SoilGrids · Soil Health Card · Fertilizer plan',
    landSize: 'Land Size (Acres)',
    cultivationBudget: 'Cultivation Budget',
    irrigationSystem: 'Irrigation System',
    aerial: 'Aerial',
    plotCanal: 'Plot & Canal',
    budgetSeason: 'Budget & Season',
    step4Badge: 'STEP 4 OF 7 · Farm Profile · Land size · Budget · Irrigation · Season',
    previousCrop: 'Previous crop:',
    clickCardHint: 'Click any 3D crop card to select',
    step5Badge: 'STEP 5 OF 7 · Last Crop · Previous crop & soil rotation impact',
    readOnlySummary: 'Read-Only Summary',
    yourFieldToday: 'Your field today',
    location: 'Location',
    soil: 'Soil',
    fromSoilPhoto: 'from your soil photo',
    rainfall: 'Rainfall',
    temperature: 'Temperature',
    seasonFarmProfile: 'Season & Farm Profile',
    lastCrop: 'Last Crop',
    bestFitTitle: 'Best Fit For This Field',
    top3Crops: 'Top 3 recommended crops',
    whyThisCrop: 'Why this crop',
    disclaimer: 'Recommendations are based on your soil, weather and season data. Always confirm with your local agriculture office before planting.',
    mandiAiVerify: '30-Day Mandi & AI Verify →',
    costStores: 'Cost & Stores',
    edit: 'Edit',
    addInStep: 'Add this in step',
    strongFit: 'Strong fit',
    possibleFit: 'Possible fit',
    weakFit: 'Weak fit',
    allView: 'All View',
    priceTowers: 'Price Towers',
    aiCore: 'AI Core',
    aiAgentTitle: '🤖 AI Crop & Market Verification Agent',
    verificationReady: 'Verification Ready',
    verify30dTrend: 'Verify 30d Trend',
    uploadPhotoDoc: 'Upload Photo/Doc',
    printAdvisory: 'Print Advisory',
    step7Badge: 'STEP 7 OF 7 · Market & Verification · 30-day Mandi prices · AI verification agent',
  },
  kn: {
    dragHint: 'ತಿರುಗಿಸಲು ಎಳೆಯಿರಿ · ಜೂಮ್ ಮಾಡಲು ಸ್ಕ್ರಾಲ್ ಮಾಡಿ',
    monthly3d: 'ಮಾಸಿಕ 3D',
    fiveYr3d: '5-ವರ್ಷ 3D',
    flyThrough: 'ಪ್ರವಾಸ',
    rainfallMm: 'ಮಳೆ (ಮಿ.ಮೀ)',
    avgTempC: 'ಸರಾಸರಿ ತಾಪಮಾನ (°C)',
    step2Badge: 'ಹಂತ 2 / 7 · ಹವಾಮಾನ · ಮಳೆ · ತಾಪಮಾನ · 5-ವರ್ಷದ ಇತಿಹಾಸ',
    autoTour: 'ಸ್ವಯಂ ನೋಟ',
    soilGridsTab: 'ಮಣ್ಣು & SoilGrids',
    npkTubesTab: 'N-P-K ಕೊಳವೆಗಳು',
    fertBagsTab: 'ಗೊಬ್ಬರದ ಚೀಲಗಳು',
    soilGridsTitle: 'ISRIC SOILGRIDS 2.0 ಅಂದಾಜು',
    phLevel: 'pH ಮಟ್ಟ',
    sandPct: 'ಮರಳು %',
    clayPct: 'ಜೇಡಿ %',
    orgCarbon: 'ಸಾವಯವ ಇಂಗಾಲ',
    soilClass: 'ಮಣ್ಣಿನ ವಿಧ',
    step3Badge: 'ಹಂತ 3 / 7 · ಮಣ್ಣು ಮತ್ತು ಗೊಬ್ಬರ · SoilGrids · ಆರೋಗ್ಯ ಕಾರ್ಡ್',
    landSize: 'ಜಮೀನು ವಿಸ್ತೀರ್ಣ',
    cultivationBudget: 'ಬೇಸಾಯದ ಬಜೆಟ್',
    irrigationSystem: 'ನೀರಾವರಿ ವ್ಯವಸ್ಥೆ',
    aerial: 'ವಾಯು ನೋಟ',
    plotCanal: 'ಜಮೀನು ಮತ್ತು ಕಾಲುವೆ',
    budgetSeason: 'ಬಜೆಟ್ ಮತ್ತು ಋತು',
    step4Badge: 'ಹಂತ 4 / 7 · ಜಮೀನು ವಿವರ · ವಿಸ್ತೀರ್ಣ · ಬಜೆಟ್ · ನೀರಾವರಿ',
    previousCrop: 'ಹಿಂದಿನ ಬೆಳೆ:',
    clickCardHint: 'ಆಯ್ಕೆ ಮಾಡಲು 3D ಕಾರ್ಡ್ ಕ್ಲಿಕ್ ಮಾಡಿ',
    step5Badge: 'ಹಂತ 5 / 7 · ಹಿಂದಿನ ಬೆಳೆ · ಬೆಳೆ ಸರದಿ ಪರಿಣಾಮ',
    readOnlySummary: 'ಜಮೀನಿನ ಸಾರಾಂಶ',
    yourFieldToday: 'ಇಂದಿನ ನಿಮ್ಮ ಜಮೀನು',
    location: 'ಸ್ಥಳ',
    soil: 'ಮಣ್ಣು',
    fromSoilPhoto: 'ಮಣ್ಣಿನ ಫೋಟೋದಿಂದ',
    rainfall: 'ಮಳೆ',
    temperature: 'ತಾಪಮಾನ',
    seasonFarmProfile: 'ಋತು ಮತ್ತು ಜಮೀನು',
    lastCrop: 'ಹಿಂದಿನ ಬೆಳೆ',
    bestFitTitle: 'ನಿಮ್ಮ ಜಮೀನಿಗೆ ಅತ್ಯುತ್ತಮ ಬೆಳೆ',
    top3Crops: 'ಅಗ್ರ 3 ಶಿಫಾರಸು ಬೆಳೆಗಳು',
    whyThisCrop: 'ಈ ಬೆಳೆ ಏಕೆ ಸೂಕ್ತ',
    disclaimer: 'ಶಿಫಾರಸುಗಳು ನಿಮ್ಮ ಮಣ್ಣು, ಹವಾಮಾನ ಮತ್ತು ಋತುವಿನ ಆಧಾರದ ಮೇಲೆ ಇವೆ. ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಕೃಷಿ ಅಧಿಕಾರಿಗಳೊಂದಿಗೆ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
    mandiAiVerify: '30-ದಿನದ ಮಂಡಿ & AI ಪರಿಶೀಲನೆ →',
    costStores: 'ವೆಚ್ಚ ಮತ್ತು ಮಳಿಗೆಗಳು',
    edit: 'ಬದಲಿಸಿ',
    addInStep: 'ಹಂತದಲ್ಲಿ ಸೇರಿಸಿ',
    strongFit: 'ಅತ್ಯುತ್ತಮ',
    possibleFit: 'ಸಾಧ್ಯ',
    weakFit: 'ಕಡಿಮೆ ಸೂಕ್ತ',
    allView: 'ಸಂಪೂರ್ಣ ನೋಟ',
    priceTowers: 'ಬೆಲೆ ಗೋಪುರಗಳು',
    aiCore: 'AI ಕೋರ್',
    aiAgentTitle: '🤖 AI ಬೆಳೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಪರಿಶೀಲನಾ ಏಜೆಂಟ್',
    verificationReady: 'ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧ',
    verify30dTrend: '30 ದಿನದ ಬೆಲೆ ಪರಿಶೀಲಿಸಿ',
    uploadPhotoDoc: 'ಫೋಟೋ/ದಾಖಲೆ ಅಪ್‌ಲೋಡ್',
    printAdvisory: 'ವರದಿ ಮುದ್ರಿಸಿ',
    step7Badge: 'ಹಂತ 7 / 7 · ಮಾರುಕಟ್ಟೆ ಮತ್ತು AI ಪರಿಶೀಲನೆ · 30-ದಿನದ ಮಂಡಿ ಧಾರಣೆ',
  },
  hi: {
    dragHint: 'घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल करें',
    monthly3d: 'मासिक 3D',
    fiveYr3d: '5-वर्षीय 3D',
    flyThrough: 'फ्लाई-थ्रू',
    rainfallMm: 'वर्षा (मिमी)',
    avgTempC: 'औसत तापमान (°C)',
    step2Badge: 'चरण 2 / 7 · मौसम · वर्षा · तापमान · 5-वर्षीय इतिहास',
    autoTour: 'ऑटो टूर',
    soilGridsTab: 'मिट्टी & SoilGrids',
    npkTubesTab: 'N-P-K ट्यूब',
    fertBagsTab: 'उर्वरक बैग',
    soilGridsTitle: 'ISRIC SOILGRIDS 2.0 अनुमान',
    phLevel: 'pH स्तर',
    sandPct: 'रेत %',
    clayPct: 'चिकनी मिट्टी %',
    orgCarbon: 'जैविक कार्बन',
    soilClass: 'मिट्टी वर्ग',
    step3Badge: 'चरण 3 / 7 · मिट्टी और उर्वरक · SoilGrids · स्वास्थ्य कार्ड',
    landSize: 'भूमि क्षेत्र (एकड़)',
    cultivationBudget: 'खेती बजट',
    irrigationSystem: 'सिंचाई प्रणाली',
    aerial: 'हवाई दृश्य',
    plotCanal: 'खेत और नहर',
    budgetSeason: 'बजट और मौसम',
    step4Badge: 'चरण 4 / 7 · खेत प्रोफ़ाइल · क्षेत्र · बजट · सिंचाई',
    previousCrop: 'पिछली फसल:',
    clickCardHint: 'चुनने के लिए 3D कार्ड पर क्लिक करें',
    step5Badge: 'चरण 5 / 7 · पिछली फसल · फसल चक्र प्रभाव',
    readOnlySummary: 'खेत का सारांश',
    yourFieldToday: 'आज आपका खेत',
    location: 'स्थान',
    soil: 'मिट्टी',
    fromSoilPhoto: 'मिट्टी की फोटो से',
    rainfall: 'वर्षा',
    temperature: 'तापमान',
    seasonFarmProfile: 'मौसम और खेत विवरण',
    lastCrop: 'पिछली फसल',
    bestFitTitle: 'इस खेत के लिए सर्वोत्तम',
    top3Crops: 'शीर्ष 3 अनुशंसित फसलें',
    whyThisCrop: 'यह फसल क्यों चुनें',
    disclaimer: 'सुझाव आपकी मिट्टी, मौसम और सीजन डेटा पर आधारित हैं। बुवाई से पहले अपने स्थानीय कृषि कार्यालय से पुष्टि अवश्य करें।',
    mandiAiVerify: '30-दिन मंडी & AI सत्यापन →',
    costStores: 'लागत और भंडार',
    edit: 'बदलें',
    addInStep: 'चरण में जोड़ें',
    strongFit: 'उत्तम उपयुक्त',
    possibleFit: 'संभव',
    weakFit: 'कम उपयुक्त',
    allView: 'सभी दृश्य',
    priceTowers: 'मूल्य टॉवर',
    aiCore: 'AI कोर',
    aiAgentTitle: '🤖 AI फसल और बाजार सत्यापन एजेंट',
    verificationReady: 'सत्यापन तैयार',
    verify30dTrend: '30 दिन ट्रेंड जांचें',
    uploadPhotoDoc: 'फोटो/दस्तावेज़ अपलोड',
    printAdvisory: 'सलाह प्रिंट करें',
    step7Badge: 'चरण 7 / 7 · बाजार और AI सत्यापन · 30-दिन मंडी भाव',
  },
};

export function getLabels3D(lang?: string): Labels3D {
  if (lang === 'kn') return I18N_3D.kn;
  if (lang === 'hi') return I18N_3D.hi;
  return I18N_3D.en;
}
