import { AppLanguage, ScenarioCategory } from '../types/knowiq';

export interface GeneratorLocale {
  numberSeriesDefault: (seq: string) => string;
  numberSeriesScenario: (scenario: ScenarioCategory, seq: string) => string;
  numberSeriesHint1: string;
  numberSeriesHint2: string;
  numberSeriesStepIntro: string;
  matrixStem: string;
  matrixHint1: string;
  matrixHint2: string;
  matrixRowRule: string;
  matrixColRuleCount: string;
  matrixColRuleShape: string;
  rotationStem: (deg: number) => string;
  tileLabel: (letter: string) => string;
  rotationHint1: (deg: number) => string;
  rotationHint2: string;
  rotationExplain1: (deg: number) => string;
  rotationExplain2: (letter: string) => string;
  memoryGridStem: (count: number) => string;
  memoryGridHint1: string;
  memoryGridHint2: string;
  memoryGridExplain1: (count: number, squares: string) => string;
  memoryGridExplain2: string;
  wmReverseStem: (seq: string) => string;
  wmAscStem: (seq: string) => string;
  wmHintReverse: (last: string) => string;
  wmHintAsc: (first: string) => string;
  wmHint2: string;
  wmExplainOrig: (seq: string) => string;
  wmExplainRev: (exp: string) => string;
  wmExplainAsc: (exp: string) => string;
  symbolSearchStem: (target: string) => string;
  symbolSearchHint1: string;
  symbolSearchHint2: (count: number, target: string) => string;
  symbolSearchExplain1: (count: number, target: string, gridSize: number) => string;
  symbolSearchExplain2: string;
  pairsStem: (themeName: string) => string;
  pairsHint1: string;
  pairsHint2: string;
  pairsConnect: (a: string, b: string) => string;
  arithL1: (a: number, b: number, c: number) => string;
  arithL2: (packs: number, perPack: number, bonus: number) => string;
  arithL3: (price: number, pct: number) => string;
  arithL4: (m: number, k: number, total: number) => string;
  arithL5Speed: (speed: number, hours: number, extraMin: number) => string;
  arithL5Rate: (liters1: number, t1: number, t2: number) => string;
  arithStepIntro: string;
  arithHintEstimate: string;
}

const EN_GEN: GeneratorLocale = {
  numberSeriesDefault: (seq) => `What number completes this sequence? ${seq}, ?`,
  numberSeriesScenario: (scenario, seq) => {
    if (scenario === 'planning') return `A study planner logs daily minutes as ${seq}, ?. What comes next?`;
    if (scenario === 'travel') return `Highway mileposts appear at ${seq}, ?. Which milepost is next?`;
    if (scenario === 'everyday') return `Numbered boxes on a shelf read ${seq}, ?. What belongs next?`;
    return `What number completes this sequence? ${seq}, ?`;
  },
  numberSeriesHint1: 'Check the difference or multiplier between the first two numbers.',
  numberSeriesHint2: 'See whether the step stays constant, alternates, or grows steadily.',
  numberSeriesStepIntro: 'Compare how each number changes from one step to the next.',
  matrixStem: 'Which tile completes the 3×3 pattern?',
  matrixHint1: 'Check the bottom row to see which color and fill belong in the final corner.',
  matrixHint2: 'Look down the third column to find which shape is still missing.',
  matrixRowRule: 'Each row keeps the same color and fill pattern.',
  matrixColRuleCount: 'Shapes shift across columns, and item count matches the column (1, 2, 3).',
  matrixColRuleShape: 'Each of the three shapes appears once in every row and column.',
  rotationStem: (deg) => `Which tile shows the exact shape rotated ${deg}° clockwise (not flipped)?`,
  tileLabel: (letter) => `Tile ${letter}`,
  rotationHint1: (deg) => `Follow the longest edge first after a ${deg}° clockwise turn.`,
  rotationHint2: 'Rule out mirror-flipped tiles where the shorter branch points the wrong way.',
  rotationExplain1: (deg) => `Rotating ${deg}° clockwise turns the whole shape like clock hands without mirroring.`,
  rotationExplain2: (letter) => `Only Tile ${letter} keeps the exact handedness of the original shape.`,
  memoryGridStem: (count) => `Memorize the ${count} glowing tiles, then tap the exact same squares.`,
  memoryGridHint1: 'Connect the lit squares into a quick shape or letter during the flash.',
  memoryGridHint2: 'Count how many lit tiles appeared in the top row versus the bottom row.',
  memoryGridExplain1: (count, squares) => `${count} tiles lit up at squares ${squares}.`,
  memoryGridExplain2: 'Grouping lit tiles into a quick visual pattern makes spatial recall easier.',
  wmReverseStem: (seq) => `Tap these numbers in REVERSE order (right to left): ${seq}`,
  wmAscStem: (seq) => `Tap these numbers from SMALLEST to LARGEST: ${seq}`,
  wmHintReverse: (last) => `Start with the last number (${last}) and move left.`,
  wmHintAsc: (first) => `Find the smallest number (${first}) first.`,
  wmHint2: 'Chunk the sequence in pairs as you tap each item.',
  wmExplainOrig: (seq) => `Original sequence: ${seq}.`,
  wmExplainRev: (exp) => `Reading backwards gives: ${exp}.`,
  wmExplainAsc: (exp) => `Smallest to largest gives: ${exp}.`,
  symbolSearchStem: (target) => `Tap every ${target} symbol in the grid. Focus on accuracy first.`,
  symbolSearchHint1: 'Scan one row at a time from left to right.',
  symbolSearchHint2: (count, target) => `There are ${count} matching ${target} tiles in total.`,
  symbolSearchExplain1: (count, target, gridSize) => `There are ${count} matching ${target} symbols across the ${gridSize} tiles.`,
  symbolSearchExplain2: 'Scanning row by row left-to-right keeps accuracy high without rushing.',
  pairsStem: (themeName) => `Match each ${themeName.toLowerCase()} concept on the left with its partner on the right.`,
  pairsHint1: 'Lock in the most unmistakable match first to shrink the remaining choices.',
  pairsHint2: 'Picture a vivid mental link connecting the two words.',
  pairsConnect: (a, b) => `${a} connects naturally with ${b}.`,
  arithL1: (a, b, c) => `Quick Arithmetic: Compute ${a} + ${b} − ${c} = ?`,
  arithL2: (packs, perPack, bonus) => `${packs} boxes hold ${perPack} pens each, plus ${bonus} spare pens. Total pens?`,
  arithL3: (price, pct) => `An item costs ${price} coins with a ${pct}% discount. Final price?`,
  arithL4: (m, k, total) => `Balance Puzzle: If ${m} × ★ + ${k} = ${total}, what number is ★?`,
  arithL5Speed: (speed, hours, extraMin) => `Traveling at ${speed} km/h for ${hours}h ${extraMin}m covers how many km?`,
  arithL5Rate: (liters1, t1, t2) => `A steady pump fills ${liters1} liters in ${t1} min. How many liters in ${t2} min?`,
  arithStepIntro: 'Break the problem into clean step-by-step operations.',
  arithHintEstimate: 'Estimate the rough ballpark first to rule out far-off choices.',
};

const HI_GEN: GeneratorLocale = {
  numberSeriesDefault: (seq) => `इस क्रम को पूरा करने वाली अगली संख्या कौन-सी है? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `इस संख्या पैटर्न में अगला मान क्या होगा? ${seq}, ?`,
  numberSeriesHint1: 'पहले दो अंकों के बीच का अंतर या गुणा देखें।',
  numberSeriesHint2: 'जांचें कि अंतर स्थिर है, बदल रहा है या बढ़ रहा है।',
  numberSeriesStepIntro: 'हर कदम पर संख्या कैसे बदल रही है, इसकी तुलना करें।',
  matrixStem: 'कौन-सी टाइल 3×3 पैटर्न को पूरा करती है?',
  matrixHint1: 'आखिरी पंक्ति में रंग और भराव (fill) का पैटर्न देखें।',
  matrixHint2: 'तीसरे कॉलम में कौन-सी आकृति छूटी है, यह जांचें।',
  matrixRowRule: 'हर पंक्ति में एक ही रंग और भराव रहता है।',
  matrixColRuleCount: 'आकृतियाँ बदलती हैं और संख्या कॉलम (1, 2, 3) से मेल खाती है।',
  matrixColRuleShape: 'तीनों आकृतियाँ हर पंक्ति और कॉलम में एक-एक बार आती हैं।',
  rotationStem: (deg) => `कौन-सी टाइल इस आकृति को घड़ी की दिशा में ${deg}° घुमाने (पलटे बिना) पर दिखाती है?`,
  tileLabel: (l) => `टाइल ${l}`,
  rotationHint1: (deg) => `${deg}° घड़ी की दिशा में घुमाने के बाद सबसे लंबी भुजा की दिशा देखें।`,
  rotationHint2: 'दर्पण जैसी उलटी (mirror) टाइलों को हटा दें।',
  rotationExplain1: (deg) => `${deg}° घड़ी की दिशा में घुमाने पर आकृति बिना पलटे घूमती है।`,
  rotationExplain2: (l) => `केवल टाइल ${l} मूल आकृति का सही अभिविन्यास रखती है।`,
  memoryGridStem: (c) => `${c} चमकती टाइलों को याद रखें, फिर उन्हीं वर्गों पर टैप करें।`,
  memoryGridHint1: 'चमकते समय वर्गों को एक छोटी आकृति या अक्षर की तरह याद रखें।',
  memoryGridHint2: 'ऊपरी और निचली पंक्ति में चमकने वाले वर्गों की गिनती याद रखें।',
  memoryGridExplain1: (c, sq) => `${c} टाइलें स्थान ${sq} पर चमकीं।`,
  memoryGridExplain2: 'वर्गों को एक दृश्य पैटर्न में जोड़कर याद रखना आसान होता है।',
  wmReverseStem: (seq) => `इन संख्याओं को उलटे क्रम (दाएँ से बाएँ) में टैप करें: ${seq}`,
  wmAscStem: (seq) => `इन संख्याओं को सबसे छोटी से सबसे बड़ी के क्रम में टैप करें: ${seq}`,
  wmHintReverse: (last) => `आखिरी संख्या (${last}) से शुरू करके बाईं ओर बढ़ें।`,
  wmHintAsc: (first) => `सबसे छोटी संख्या (${first}) पहले चुनें।`,
  wmHint2: 'संख्याओं को दो-दो के समूह में याद रखकर टैप करें।',
  wmExplainOrig: (seq) => `मूल क्रम: ${seq}।`,
  wmExplainRev: (exp) => `उलटा क्रम: ${exp}।`,
  wmExplainAsc: (exp) => `बढ़ता क्रम: ${exp}।`,
  symbolSearchStem: (t) => `ग्रिड में हर ${t} प्रतीक पर टैप करें। पहले सटीकता पर ध्यान दें।`,
  symbolSearchHint1: 'एक समय में एक पंक्ति बाएँ से दाएँ स्कैन करें।',
  symbolSearchHint2: (c, t) => `कुल ${c} मिलान वाले ${t} प्रतीक हैं।`,
  symbolSearchExplain1: (c, t, g) => `${g} टाइलों में कुल ${c} बार ${t} प्रतीक है।`,
  symbolSearchExplain2: 'पंक्ति-दर-पंक्ति देखने से गलती की संभावना कम होती है।',
  pairsStem: (name) => `बाईं ओर के प्रत्येक शब्द (${name}) को दाईं ओर उसके सही जोड़ीदार से मिलाएँ।`,
  pairsHint1: 'सबसे आसान और स्पष्ट जोड़ी पहले मिलाएँ।',
  pairsHint2: 'दोनों शब्दों के बीच एक स्पष्ट मानसिक संबंध सोचें।',
  pairsConnect: (a, b) => `${a} का सही संबंध ${b} से है।`,
  arithL1: (a, b, c) => `त्वरित गणित: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} डिब्बों में हर एक में ${pp} पेन हैं, और ${b} अतिरिक्त पेन हैं। कुल पेन कितने हैं?`,
  arithL3: (price, pct) => `एक वस्तु का मूल्य ${price} सिक्के है और ${pct}% छूट है। अंतिम मूल्य क्या है?`,
  arithL4: (m, k, tot) => `संतुलन पहेली: यदि ${m} × ★ + ${k} = ${tot}, तो ★ का मान क्या है?`,
  arithL5Speed: (sp, hr, min) => `${sp} किमी/घंटा की गति से ${hr}घं ${min}मि में कितनी दूरी तय होगी?`,
  arithL5Rate: (l1, t1, t2) => `एक पंप ${t1} मिनट में ${l1} लीटर भरता है। ${t2} मिनट में कितने लीटर भरेगा?`,
  arithStepIntro: 'समस्या को आसान चरणों में बाँटकर हल करें।',
  arithHintEstimate: 'पहले मोटा अंदाज़ा लगाकर गलत विकल्प हटाएँ।',
};

const GU_GEN: GeneratorLocale = {
  numberSeriesDefault: (seq) => `આ શ્રેણી પૂરી કરતી આગળની સંખ્યા કઈ છે? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `આ સંખ્યા પેટર્નમાં આગળ કયો અંક આવશે? ${seq}, ?`,
  numberSeriesHint1: 'પહેલા બે અંકો વચ્ચેનો તફાવત અથવા ગુણાકાર જુઓ.',
  numberSeriesHint2: 'તપાસો કે તફાવત સરખો રહે છે કે ક્રમશઃ વધે છે.',
  numberSeriesStepIntro: 'દરેક પગલે સંખ્યા કેવી રીતે બદલાય છે તે સરખાવો.',
  matrixStem: 'કઈ ટાઇલ 3×3 પેટર્નને પૂર્ણ કરે છે?',
  matrixHint1: 'છેલ્લી હરોળમાં કયો રંગ અને ફિલ આવે છે તે જુઓ.',
  matrixHint2: 'ત્રીજા કોલમમાં કયો આકાર બાકી છે તે શોધો.',
  matrixRowRule: 'દરેક હરોળમાં સમાન રંગ અને ફિલ પેટર્ન રહે છે.',
  matrixColRuleCount: 'આકાર બદલાય છે અને સંખ્યા કોલમ (1, 2, 3) મુજબ છે.',
  matrixColRuleShape: 'દરેક હરોળ અને કોલમમાં ત્રણેય આકાર એક-એક વાર આવે છે.',
  rotationStem: (deg) => `કઈ ટાઇલ આ આકારને ઘડિયાળની દિશામાં ${deg}° ફેરવ્યા (ઊંધો કર્યા વિના) પછી બતાવે છે?`,
  tileLabel: (l) => `ટાઇલ ${l}`,
  rotationHint1: (deg) => `${deg}° ઘડિયાળની દિશામાં ફેરવ્યા પછી સૌથી લાંબી બાજુની દિશા જુઓ.`,
  rotationHint2: 'અરીસાની જેમ ઊલટી થયેલી ટાઇલ્સને બાકાત રાખો.',
  rotationExplain1: (deg) => `${deg}° ઘડિયાળની દિશામાં ફેરવવાથી આકાર ઊંધો થયા વિના ફરે છે.`,
  rotationExplain2: (l) => `ફક્ત ટાઇલ ${l} મૂળ આકારની સાચી દિશા જાળવી રાખે છે.`,
  memoryGridStem: (c) => `${c} ચમકતી ટાઇલ્સ યાદ રાખો, પછી તે જ ચોરસ પર ટેપ કરો.`,
  memoryGridHint1: 'ચમકતી વખતે ચોરસને કોઈ આકાર કે અક્ષર તરીકે યાદ રાખો.',
  memoryGridHint2: 'ઉપરની અને નીચેની હરોળમાં કેટલી ટાઇલ્સ ચમકી તે ગણી લો.',
  memoryGridExplain1: (c, sq) => `${c} ટાઇલ્સ ${sq} સ્થાને ચમકી હતી.`,
  memoryGridExplain2: 'ચમકતી ટાઇલ્સને નાની આકૃતિમાં જોડીને યાદ રાખવું સહેલું છે.',
  wmReverseStem: (seq) => `આ સંખ્યાઓને ઊલટા ક્રમમાં (જમણેથી ડાબે) ટેપ કરો: ${seq}`,
  wmAscStem: (seq) => `આ સંખ્યાઓને નાનાથી મોટા ક્રમમાં ટેપ કરો: ${seq}`,
  wmHintReverse: (last) => `છેલ્લી સંખ્યા (${last}) થી શરૂ કરી ડાબી તરફ વધો.`,
  wmHintAsc: (first) => `પહેલા સૌથી નાની સંખ્યા (${first}) પસંદ કરો.`,
  wmHint2: 'સંખ્યાઓને બે-બેના જૂથમાં યાદ રાખો.',
  wmExplainOrig: (seq) => `મૂળ ક્રમ: ${seq}.`,
  wmExplainRev: (exp) => `ઊલટો ક્રમ: ${exp}.`,
  wmExplainAsc: (exp) => `ચડતો ક્રમ: ${exp}.`,
  symbolSearchStem: (t) => `ગ્રિડમાં દરેક ${t} પ્રતીક પર ટેપ કરો. પહેલા ચોકસાઈ પર ધ્યાન આપો.`,
  symbolSearchHint1: 'એક સમયે એક હરોળ ડાબેથી જમણે સ્કેન કરો.',
  symbolSearchHint2: (c, t) => `કુલ ${c} મેચ થતા ${t} પ્રતીકો છે.`,
  symbolSearchExplain1: (c, t, g) => `${g} ટાઇલ્સમાં કુલ ${c} વખત ${t} પ્રતીક છે.`,
  symbolSearchExplain2: 'હરોળ મુજબ જોવાથી ભૂલ થવાની શક્યતા ઘટે છે.',
  pairsStem: (name) => `ડાબી બાજુના દરેક શબ્દ (${name}) ને જમણી બાજુની સાચી જોડી સાથે મેળવો.`,
  pairsHint1: 'સૌથી સ્પષ્ટ જોડી પહેલા મેળવી લો.',
  pairsHint2: 'બંને શબ્દો વચ્ચેનો સ્પષ્ટ સંબંધ કલ્પો.',
  pairsConnect: (a, b) => `${a} નો કુદરતી સંબંધ ${b} સાથે છે.`,
  arithL1: (a, b, c) => `ઝડપી ગણિત: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} બોક્સમાં દરેકમાં ${pp} પેન છે, અને ${b} વધારાની પેન છે. કુલ પેન કેટલી?`,
  arithL3: (price, pct) => `એક વસ્તુની કિંમત ${price} સિક્કા છે અને ${pct}% ડિસ્કાઉન્ટ છે. અંતિમ કિંમત?`,
  arithL4: (m, k, tot) => `સંતુલન કોયડો: જો ${m} × ★ + ${k} = ${tot}, તો ★ ની કિંમત શું છે?`,
  arithL5Speed: (sp, hr, min) => `${sp} કિમી/કલાકની ઝડપે ${hr}ક ${min}મિ માં કેટલા કિમી અંતર કપાય?`,
  arithL5Rate: (l1, t1, t2) => `એક પંપ ${t1} મિનિટમાં ${l1} લિટર ભરે છે. ${t2} મિનિટમાં કેટલા લિટર ભરશે?`,
  arithStepIntro: 'દાખલાને સરળ તબક્કામાં વહેંચીને ગણો.',
  arithHintEstimate: 'પહેલા અંદાજ કાઢીને દૂરના વિકલ્પો કાઢી નાખો.',
};

const MR_GEN: GeneratorLocale = {
  ...HI_GEN,
  numberSeriesDefault: (seq) => `या मालिकेत पुढील संख्या कोणती येईल? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `या संख्या नमुन्यात पुढचा अंक कोणता? ${seq}, ?`,
  matrixStem: 'कोणती टाइल 3×3 नमुना पूर्ण करते?',
  rotationStem: (deg) => `घड्याळाच्या दिशेने ${deg}° फिरवल्यावर (न उलटता) कोणती आकृती बरोबर दिसेल?`,
  memoryGridStem: (c) => `${c} चमकणाऱ्या टाइल्स लक्षात ठेवा आणि त्याच चौकोनांवर टॅप करा.`,
  wmReverseStem: (seq) => `या संख्या उलट क्रमाने (उजवीकडून डावीकडे) टॅप करा: ${seq}`,
  wmAscStem: (seq) => `या संख्या लहानापासून मोठ्या क्रमाने टॅप करा: ${seq}`,
  symbolSearchStem: (t) => `ग्रिडमधील प्रत्येक ${t} चिन्हावर टॅप करा.`,
  pairsStem: (name) => `डावीकडील प्रत्येक शब्दाची (${name}) उजवीकडील योग्य जोडी जुळवा.`,
  arithL1: (a, b, c) => `झटपट गणित: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} खोक्यांत प्रत्येकी ${pp} पेन आणि ${b} जादा पेन आहेत. एकूण पेन किती?`,
  arithL3: (price, pct) => `एका वस्तूची किंमत ${price} नाणी असून ${pct}% सूट आहे. अंतिम किंमत किती?`,
  arithL4: (m, k, tot) => `जर ${m} × ★ + ${k} = ${tot}, तर ★ ची किंमत किती?`,
  arithL5Speed: (sp, hr, min) => `${sp} किमी/तास वेगाने ${hr}ता ${min}मि मध्ये किती किमी अंतर पार होईल?`,
  arithL5Rate: (l1, t1, t2) => `एक पंप ${t1} मिनिटांत ${l1} लिटर भरतो. ${t2} मिनिटांत किती लिटर भरेल?`,
};

const ES_GEN: GeneratorLocale = {
  numberSeriesDefault: (seq) => `¿Qué número completa esta secuencia? ${seq}, ?`,
  numberSeriesScenario: (s, seq) =>
    s === 'travel'
      ? `Los marcadores de ruta muestran ${seq}, ?. ¿Cuál sigue?`
      : `¿Qué número completa esta secuencia? ${seq}, ?`,
  numberSeriesHint1: 'Comprueba la diferencia o el factor entre los primeros dos números.',
  numberSeriesHint2: 'Observa si el paso es constante, alterno o creciente.',
  numberSeriesStepIntro: 'Compara cómo cambia cada número en cada paso.',
  matrixStem: '¿Qué ficha completa el patrón de 3×3?',
  matrixHint1: 'Mira la fila inferior para ver qué color y relleno corresponden.',
  matrixHint2: 'Revisa la tercera columna para identificar la figura que falta.',
  matrixRowRule: 'Cada fila mantiene el mismo color y relleno.',
  matrixColRuleCount: 'Las figuras rotan por columna y la cantidad sigue 1, 2, 3.',
  matrixColRuleShape: 'Cada una de las tres figuras aparece una vez por fila y columna.',
  rotationStem: (deg) => `¿Qué ficha muestra la figura rotada ${deg}° en sentido horario (sin voltear)?`,
  tileLabel: (l) => `Ficha ${l}`,
  rotationHint1: (deg) => `Sigue el lado más largo tras girar ${deg}° en sentido horario.`,
  rotationHint2: 'Descarta las fichas volteadas en espejo.',
  rotationExplain1: (deg) => `Girar ${deg}° en sentido horario rota la figura sin reflejarla.`,
  rotationExplain2: (l) => `Solo la Ficha ${l} conserva la orientación original exacta.`,
  memoryGridStem: (c) => `Memoriza las ${c} casillas iluminadas y toca exactamente las mismas.`,
  memoryGridHint1: 'Une mentalmente las casillas en una forma o letra rápida.',
  memoryGridHint2: 'Cuenta cuántas aparecieron en la fila superior frente a la inferior.',
  memoryGridExplain1: (c, sq) => `Se iluminaron ${c} casillas en las posiciones ${sq}.`,
  memoryGridExplain2: 'Agrupar las casillas como una constelación facilita recordarlas.',
  wmReverseStem: (seq) => `Toca estos números en orden INVERSO (de derecha a izquierda): ${seq}`,
  wmAscStem: (seq) => `Toca estos números de MENOR a MAYOR: ${seq}`,
  wmHintReverse: (last) => `Empieza por el último número (${last}) y avanza a la izquierda.`,
  wmHintAsc: (first) => `Encuentra primero el número más pequeño (${first}).`,
  wmHint2: 'Agrupa la secuencia en pares mientras tocas cada elemento.',
  wmExplainOrig: (seq) => `Secuencia original: ${seq}.`,
  wmExplainRev: (exp) => `En orden inverso: ${exp}.`,
  wmExplainAsc: (exp) => `De menor a mayor: ${exp}.`,
  symbolSearchStem: (t) => `Toca cada símbolo ${t} en la cuadrícula. Prioriza la precisión.`,
  symbolSearchHint1: 'Escanea una fila a la vez de izquierda a derecha.',
  symbolSearchHint2: (c, t) => `Hay ${c} símbolos ${t} en total.`,
  symbolSearchExplain1: (c, t, g) => `Hay ${c} símbolos ${t} entre las ${g} casillas.`,
  symbolSearchExplain2: 'Revisar fila por fila mantiene alta precisión sin apresurarse.',
  pairsStem: (name) => `Empareja cada concepto (${name}) de la izquierda con su pareja de la derecha.`,
  pairsHint1: 'Fija primero la pareja más evidente para reducir opciones.',
  pairsHint2: 'Imagina una conexión visual clara entre ambas palabras.',
  pairsConnect: (a, b) => `${a} se conecta con ${b}.`,
  arithL1: (a, b, c) => `Cálculo rápido: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} cajas tienen ${pp} lápices cada una, más ${b} extra. ¿Total?`,
  arithL3: (price, pct) => `Un artículo cuesta ${price} monedas con ${pct}% de descuento. ¿Precio final?`,
  arithL4: (m, k, tot) => `Equilibrio: Si ${m} × ★ + ${k} = ${tot}, ¿cuánto vale ★?`,
  arithL5Speed: (sp, hr, min) => `Viajando a ${sp} km/h durante ${hr}h ${min}m, ¿cuántos km recorres?`,
  arithL5Rate: (l1, t1, t2) => `Una bomba llena ${l1} litros en ${t1} min. ¿Cuántos litros en ${t2} min?`,
  arithStepIntro: 'Divide el problema en operaciones simples paso a paso.',
  arithHintEstimate: 'Estima el valor aproximado para descartar opciones lejanas.',
};

const FR_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `Quel nombre complète cette suite ? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `Quel nombre suit dans cette séquence ? ${seq}, ?`,
  numberSeriesHint1: 'Vérifiez la différence ou le multiplicateur entre les deux premiers nombres.',
  numberSeriesHint2: 'Observez si le pas est constant, alterné ou progressif.',
  numberSeriesStepIntro: 'Comparez comment chaque nombre évolue d’une étape à l’autre.',
  matrixStem: 'Quelle tuile complète le motif 3×3 ?',
  matrixHint1: 'Regardez la dernière ligne pour la couleur et le remplissage.',
  matrixHint2: 'Vérifiez la troisième colonne pour la forme manquante.',
  rotationStem: (deg) => `Quelle tuile montre la figure tournée de ${deg}° sens horaire (sans miroir) ?`,
  tileLabel: (l) => `Tuile ${l}`,
  rotationHint1: (deg) => `Suivez le bord le plus long après une rotation de ${deg}° sens horaire.`,
  rotationHint2: 'Écartez les tuiles inversées en miroir.',
  memoryGridStem: (c) => `Mémorisez les ${c} cases lumineuses, puis touchez les mêmes.`,
  wmReverseStem: (seq) => `Touchez ces nombres dans l'ordre INVERSE (droite à gauche) : ${seq}`,
  wmAscStem: (seq) => `Touchez ces nombres du PLUS PETIT au PLUS GRAND : ${seq}`,
  symbolSearchStem: (t) => `Touchez chaque symbole ${t} dans la grille avec précision.`,
  pairsStem: (name) => `Associez chaque notion (${name}) à gauche à son partenaire à droite.`,
  arithL1: (a, b, c) => `Calcul rapide : ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} boîtes contiennent ${pp} stylos chacune, plus ${b} stylos. Total ?`,
  arithL3: (price, pct) => `Un article coûte ${price} pièces avec ${pct}% de remise. Prix final ?`,
  arithL4: (m, k, tot) => `Équation : Si ${m} × ★ + ${k} = ${tot}, que vaut ★ ?`,
  arithL5Speed: (sp, hr, min) => `À ${sp} km/h pendant ${hr}h ${min}m, quelle distance parcourt-on ?`,
  arithL5Rate: (l1, t1, t2) => `Une pompe remplit ${l1} L en ${t1} min. Combien de litres en ${t2} min ?`,
};

const PT_GEN: GeneratorLocale = {
  ...ES_GEN,
  numberSeriesDefault: (seq) => `Qual número completa esta sequência? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `Qual número vem a seguir? ${seq}, ?`,
  matrixStem: 'Qual peça completa o padrão 3×3?',
  rotationStem: (deg) => `Qual peça mostra a forma girada ${deg}° no sentido horário (sem espelhar)?`,
  tileLabel: (l) => `Peça ${l}`,
  memoryGridStem: (c) => `Memorize os ${c} quadrados brilhantes e toque nos mesmos.`,
  wmReverseStem: (seq) => `Toque estes números na ordem INVERSA (direita para esquerda): ${seq}`,
  wmAscStem: (seq) => `Toque estes números do MENOR para o MAIOR: ${seq}`,
  symbolSearchStem: (t) => `Toque em cada símbolo ${t} na grade com precisão.`,
  pairsStem: (name) => `Combine cada conceito (${name}) à esquerda com seu par à direita.`,
  arithL1: (a, b, c) => `Cálculo rápido: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} caixas têm ${pp} canetas cada, mais ${b} extras. Total?`,
  arithL3: (price, pct) => `Um item custa ${price} moedas com ${pct}% de desconto. Preço final?`,
  arithL4: (m, k, tot) => `Se ${m} × ★ + ${k} = ${tot}, qual número é ★?`,
  arithL5Speed: (sp, hr, min) => `Viajando a ${sp} km/h por ${hr}h ${min}m, quantos km são percorridos?`,
  arithL5Rate: (l1, t1, t2) => `Uma bomba enche ${l1} L em ${t1} min. Quantos litros em ${t2} min?`,
};

const ZH_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `哪个数能补全这个数列？ ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `观察规律，下一个数是多少？ ${seq}, ?`,
  numberSeriesHint1: '先看前两个数之间的差值或倍数关系。',
  numberSeriesHint2: '判断变化幅度是固定、交替还是逐步递增。',
  numberSeriesStepIntro: '比较每一步数字的变化规律。',
  matrixStem: '哪一块能补全这个 3×3 图形规律？',
  matrixHint1: '观察最后一行，确定右下角应有的颜色和填充。',
  matrixHint2: '看第三列，找出缺少的那种图形。',
  rotationStem: (deg) => `哪一项是原图形顺时针旋转 ${deg}°（未镜像翻转）后的结果？`,
  tileLabel: (l) => `选项 ${l}`,
  rotationHint1: (deg) => `先追踪最长边顺时针旋转 ${deg}° 后的方向。`,
  rotationHint2: '排除左右镜像翻转的干扰项。',
  memoryGridStem: (c) => `记住这 ${c} 个亮起的格子，然后依次点出相同位置。`,
  wmReverseStem: (seq) => `请按【倒序】（从右到左）点击这些数字：${seq}`,
  wmAscStem: (seq) => `请按【从小到大】顺序点击这些数字：${seq}`,
  symbolSearchStem: (t) => `点出网格中所有的 ${t} 符号，先求准确。`,
  pairsStem: (name) => `将左侧每个概念（${name}）与右侧对应的伙伴配对。`,
  arithL1: (a, b, c) => `速算：${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} 个盒子每盒有 ${pp} 支笔，另外还有 ${b} 支备用笔。一共多少支？`,
  arithL3: (price, pct) => `商品原价 ${price} 枚金币，优惠 ${pct}%，折后价格是多少？`,
  arithL4: (m, k, tot) => `平衡谜题：若 ${m} × ★ + ${k} = ${tot}，★ 是多少？`,
  arithL5Speed: (sp, hr, min) => `以 ${sp} km/h 的速度行驶 ${hr}小时${min}分钟，共行驶多少公里？`,
  arithL5Rate: (l1, t1, t2) => `水泵 ${t1} 分钟注水 ${l1} 升，${t2} 分钟能注水多少升？`,
};

const AR_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `ما الرقم الذي يُكمل هذه المتسلسلة؟ ${seq}، ؟`,
  numberSeriesScenario: (_s, seq) => `ما الرقم التالي في هذا النمط؟ ${seq}، ؟`,
  numberSeriesHint1: 'تحقق من الفرق أو الضرب بين أول رقمين.',
  numberSeriesHint2: 'لاحظ هل الخطوة ثابتة أم متناوبة أم متزايدة.',
  matrixStem: 'أي بطاقة تُكمل نمط الشبكة 3×3؟',
  rotationStem: (deg) => `أي بطاقة تُظهر الشكل مدوّراً ${deg}° مع عقارب الساعة (دون عكس)؟`,
  tileLabel: (l) => `البطاقة ${l}`,
  memoryGridStem: (c) => `احفظ المربعات المضيئة (${c}) ثم انقر على نفس المربعات.`,
  wmReverseStem: (seq) => `انقر على الأرقام بالترتيب العكسي (من اليمين لليسار): ${seq}`,
  wmAscStem: (seq) => `انقر على الأرقام من الأصغر إلى الأكبر: ${seq}`,
  symbolSearchStem: (t) => `انقر على كل رمز ${t} في الشبكة بدقة.`,
  pairsStem: (name) => `طابق كل مفهوم (${name}) مع شريكه الصحيح.`,
  arithL1: (a, b, c) => `حساب سريع: ${a} + ${b} − ${c} = ؟`,
  arithL2: (p, pp, b) => `${p} صناديق في كل منها ${pp} قلماً، إضافة إلى ${b} أقلام. ما المجموع؟`,
  arithL3: (price, pct) => `سلعة سعرها ${price} عملة بخصم ${pct}%. ما السعر النهائي؟`,
  arithL4: (m, k, tot) => `إذا كان ${m} × ★ + ${k} = ${tot}، فما قيمة ★؟`,
  arithL5Speed: (sp, hr, min) => `بسرعة ${sp} كم/س لمدة ${hr}س ${min}د، كم كيلومتراً تُقطع؟`,
  arithL5Rate: (l1, t1, t2) => `مضخة تملأ ${l1} لتراً في ${t1} دقيقة. كم لتراً في ${t2} دقيقة؟`,
};

const UR_GEN: GeneratorLocale = {
  ...AR_GEN,
  numberSeriesDefault: (seq) => `اس سلسلے کو مکمل کرنے والا اگلا نمبر کون سا ہے؟ ${seq}، ؟`,
  numberSeriesScenario: (_s, seq) => `اس پیٹرن میں اگلا نمبر کیا ہوگا؟ ${seq}، ؟`,
  matrixStem: 'کون سی ٹائل 3×3 پیٹرن مکمل کرتی ہے؟',
  rotationStem: (deg) => `کون سی ٹائل اس شکل کو گھڑی کی سمت ${deg}° گھمانے (الٹے بغیر) پر دکھاتی ہے؟`,
  tileLabel: (l) => `ٹائل ${l}`,
  memoryGridStem: (c) => `${c} چمکتی ہوئی ٹائلوں کو یاد رکھیں اور انہی خانوں پر ٹیپ کریں۔`,
  wmReverseStem: (seq) => `ان نمبروں کو الٹی ترتیب (دائیں سے بائیں) میں ٹیپ کریں: ${seq}`,
  wmAscStem: (seq) => `ان نمبروں کو چھوٹے سے بڑے کی ترتیب میں ٹیپ کریں: ${seq}`,
  symbolSearchStem: (t) => `گرڈ میں ہر ${t} علامت پر ٹیپ کریں۔`,
  arithL1: (a, b, c) => `تیز حساب: ${a} + ${b} − ${c} = ؟`,
  arithL3: (price, pct) => `ایک چیز کی قیمت ${price} سکے اور ${pct}% رعایت ہے۔ حتمی قیمت کیا ہے؟`,
  arithL4: (m, k, tot) => `اگر ${m} × ★ + ${k} = ${tot}، تو ★ کیا ہے؟`,
};

const BN_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `এই ক্রমের পরবর্তী সংখ্যাটি কত? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `এই প্যাটার্নের পরের সংখ্যা কী হবে? ${seq}, ?`,
  matrixStem: 'কোন টাইলটি 3×3 প্যাটার্ন সম্পূর্ণ করে?',
  rotationStem: (deg) => `কোন টাইলটি আকারটিকে ঘড়ির কাঁটার দিকে ${deg}° ঘোরালে (না উল্টিয়ে) দেখায়?`,
  tileLabel: (l) => `টাইল ${l}`,
  memoryGridStem: (c) => `${c}টি উজ্জ্বল ঘর মনে রাখুন এবং ঠিক সেই ঘরগুলোতে ট্যাপ করুন।`,
  wmReverseStem: (seq) => `সংখ্যাগুলো উল্টো ক্রমে (ডান থেকে বামে) ট্যাপ করুন: ${seq}`,
  wmAscStem: (seq) => `সংখ্যাগুলো ছোট থেকে বড় ক্রমে ট্যাপ করুন: ${seq}`,
  symbolSearchStem: (t) => `গ্রিডের প্রতিটি ${t} চিহ্নে ট্যাপ করুন।`,
  pairsStem: (name) => `বাম পাশের প্রতিটি শব্দের (${name}) সাথে ডান পাশের সঠিক জুটি মেলান।`,
  arithL1: (a, b, c) => `দ্রুত গণিত: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p}টি বাক্সে প্রতিটিতে ${pp}টি কলম ও আরও ${b}টি বাড়তি কলম আছে। মোট কতটি?`,
  arithL3: (price, pct) => `একটি পণ্যের দাম ${price} কয়েন, ছাড় ${pct}%। চূড়ান্ত দাম কত?`,
  arithL4: (m, k, tot) => `যদি ${m} × ★ + ${k} = ${tot} হয়, তবে ★ কত?`,
};

const ID_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `Angka berapa yang melengkapi urutan ini? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `Angka apa yang muncul berikutnya? ${seq}, ?`,
  matrixStem: 'Ubin mana yang melengkapi pola 3×3 ini?',
  rotationStem: (deg) => `Ubin mana yang menunjukkan bentuk diputar ${deg}° searah jarum jam (tidak dibalik)?`,
  tileLabel: (l) => `Ubin ${l}`,
  memoryGridStem: (c) => `Hafalkan ${c} kotak menyala, lalu ketuk kotak yang sama persis.`,
  wmReverseStem: (seq) => `Ketuk angka-angka ini dalam urutan TERBALIK (kanan ke kiri): ${seq}`,
  wmAscStem: (seq) => `Ketuk angka-angka ini dari TERKECIL ke TERBESAR: ${seq}`,
  symbolSearchStem: (t) => `Ketuk setiap simbol ${t} di dalam kotak dengan teliti.`,
  pairsStem: (name) => `Pasangkan setiap konsep (${name}) di kiri dengan pasangannya di kanan.`,
  arithL1: (a, b, c) => `Hitung Cepat: ${a} + ${b} − ${c} = ?`,
  arithL2: (p, pp, b) => `${p} kotak berisi masing-masing ${pp} pena, plus ${b} cadangan. Total pena?`,
  arithL3: (price, pct) => `Barang seharga ${price} koin mendapat diskon ${pct}%. Harga akhir?`,
  arithL4: (m, k, tot) => `Jika ${m} × ★ + ${k} = ${tot}, berapakah ★?`,
};

const TE_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `ఈ క్రమంలో తదుపరి సంఖ్య ఏది? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `తదుపరి వచ్చే సంఖ్య ఏది? ${seq}, ?`,
  matrixStem: 'ఏ టైల్ 3×3 నమూనాను పూర్తి చేస్తుంది?',
  rotationStem: (deg) => `ఆకారాన్ని గడియారపు దిశలో ${deg}° తిప్పినప్పుడు (తిరగవేయకుండా) ఏ టైల్ సరిగ్గా చూపుతుంది?`,
  tileLabel: (l) => `టైల్ ${l}`,
  memoryGridStem: (c) => `మెరిసే ${c} గదులను గుర్తుంచుకొని, అవే గదులపై ట్యాప్ చేయండి.`,
  wmReverseStem: (seq) => `ఈ సంఖ్యలను రివర్స్ క్రమంలో (కుడి నుండి ఎడమకు) ట్యాప్ చేయండి: ${seq}`,
  wmAscStem: (seq) => `ఈ సంఖ్యలను చిన్న నుండి పెద్ద క్రమంలో ట్యాప్ చేయండి: ${seq}`,
  symbolSearchStem: (t) => `గ్రిడ్‌లో ఉన్న ప్రతి ${t} గుర్తుపై ట్యాప్ చేయండి.`,
  arithL1: (a, b, c) => `వేగవంతమైన గణితం: ${a} + ${b} − ${c} = ?`,
  arithL3: (price, pct) => `${price} నాణేల వస్తువుపై ${pct}% తగ్గింపు ఉంది. తుది ధర ఎంత?`,
  arithL4: (m, k, tot) => `${m} × ★ + ${k} = ${tot} అయితే, ★ విలువ ఎంత?`,
};

const TA_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `இந்த வரிசையில் அடுத்து வரும் எண் எது? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `அடுத்து வரும் எண் என்ன? ${seq}, ?`,
  matrixStem: '3×3 அமைப்பை நிறைவு செய்யும் கட்டம் எது?',
  rotationStem: (deg) => `வடிவத்தை கடிகார திசையில் ${deg}° சுழற்றினால் (திருப்பாமல்) எது சரியானது?`,
  tileLabel: (l) => `கட்டம் ${l}`,
  memoryGridStem: (c) => `ஒளிரும் ${c} கட்டங்களை நினைவில் வைத்து அதே கட்டங்களைத் தட்டவும்.`,
  wmReverseStem: (seq) => `இந்த எண்களை தலைகீழ் வரிசையில் (வலமிருந்து இடமாக) தட்டவும்: ${seq}`,
  wmAscStem: (seq) => `இந்த எண்களை சிறியதிலிருந்து பெரியதாக தட்டவும்: ${seq}`,
  symbolSearchStem: (t) => `கட்டத்தில் உள்ள அனைத்து ${t} குறியீடுகளையும் தட்டவும்.`,
  arithL1: (a, b, c) => `விரைவு கணிதம்: ${a} + ${b} − ${c} = ?`,
  arithL3: (price, pct) => `${price} நாணயப் பொருளுக்கு ${pct}% தள்ளுபடி. இறுதி விலை என்ன?`,
  arithL4: (m, k, tot) => `${m} × ★ + ${k} = ${tot} எனில், ★ எவ்வளவு?`,
};

const KN_GEN: GeneratorLocale = {
  ...EN_GEN,
  numberSeriesDefault: (seq) => `ಈ ಸರಣಿಯಲ್ಲಿ ಮುಂದಿನ ಸಂಖ್ಯೆ ಯಾವುದು? ${seq}, ?`,
  numberSeriesScenario: (_s, seq) => `ಮುಂದೆ ಬರುವ ಸಂಖ್ಯೆ ಯಾವುದು? ${seq}, ?`,
  matrixStem: 'ಯಾವ ಟೈಲ್ 3×3 ಮಾದರಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸುತ್ತದೆ?',
  rotationStem: (deg) => `ಆಕಾರವನ್ನು ಗಡಿಯಾರದ ದಿಕ್ಕಿನಲ್ಲಿ ${deg}° ತಿರುಗಿಸಿದಾಗ (ತಿರುಗಿಸದೆ) ಯಾವುದು ಸರಿ?`,
  tileLabel: (l) => `ಟೈಲ್ ${l}`,
  memoryGridStem: (c) => `ಹೊಳೆಯುವ ${c} ಚೌಕಗಳನ್ನು ನೆನಪಿಡಿ ಮತ್ತು ಅವುಗಳನ್ನೇ ಟ್ಯಾಪ್ ಮಾಡಿ.`,
  wmReverseStem: (seq) => `ಈ ಸಂಖ್ಯೆಗಳನ್ನು ವಿರುದ್ಧ ಕ್ರಮದಲ್ಲಿ (ಬಲದಿಂದ ಎಡಕ್ಕೆ) ಟ್ಯಾಪ್ ಮಾಡಿ: ${seq}`,
  wmAscStem: (seq) => `ಈ ಸಂಖ್ಯೆಗಳನ್ನು ಚಿಕ್ಕದರಿಂದ ದೊಡ್ಡದಕ್ಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ: ${seq}`,
  symbolSearchStem: (t) => `ಗ್ರಿಡ್‌ನಲ್ಲಿರುವ ಪ್ರತಿಯೊಂದು ${t} ಚಿಹ್ನೆಯನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.`,
  arithL1: (a, b, c) => `ತ್ವರಿತ ಗಣಿತ: ${a} + ${b} − ${c} = ?`,
  arithL3: (price, pct) => `${price} ನಾಣ್ಯಗಳ ವಸ್ತುವಿಗೆ ${pct}% ರಿಯಾಯಿತಿ. ಅಂತಿಮ ಬೆಲೆ ಎಷ್ಟು?`,
  arithL4: (m, k, tot) => `${m} × ★ + ${k} = ${tot} ಆದರೆ, ★ ಎಷ್ಟು?`,
};

const GENERATOR_LOCALES: Record<AppLanguage, GeneratorLocale> = {
  en: EN_GEN,
  zh: ZH_GEN,
  hi: HI_GEN,
  es: ES_GEN,
  ar: AR_GEN,
  fr: FR_GEN,
  bn: BN_GEN,
  pt: PT_GEN,
  id: ID_GEN,
  ur: UR_GEN,
  mr: MR_GEN,
  te: TE_GEN,
  ta: TA_GEN,
  gu: GU_GEN,
  kn: KN_GEN,
};

export function getGeneratorLocale(lang: AppLanguage): GeneratorLocale {
  return GENERATOR_LOCALES[lang] ?? EN_GEN;
}
