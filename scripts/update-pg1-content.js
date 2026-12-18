/**
 * Updates praktijkboek-gedragstherapie-1 (PG1) book.json with real chapter
 * titles + content for Inhoudsopgave and Hoofdstuk 1.
 * Content is stored in pages[] (original format) and summaries.nl.detailed;
 * concise gets a short summary where available.
 * Run: node scripts/update-pg1-content.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

const TITLES = [
  'H1 - De geschiedenis van de cognitieve gedragstherapie',
  'H2 - Functieanalyse: analyse van disfunctioneel gedrag',
  'H3 - Betekenisanalyse: analyse van disfunctionele emotionele reacties',
  'H4 - Het gedragstherapeutisch proces: problemsamenhang en behandelplan',
  'H5 - Technieken: gedragsverandering en vaardigheidstraining',
  'H6 - Technieken: veranderen van emotionele reacties',
  'H7 - Cognitieve therapie',
  'H8 - Schematherapie',
  'H9 - Mindfulness en acceptance and commitment therapy',
  'H10 - De therapeutische context',
];

const TOC_CONTENT = `Inhoudsopgave

- H1 - De geschiedenis van de cognitieve gedragstherapie
- H2 - Functieanalyse: analyse van disfunctioneel gedrag
- H3 - Betekenisanalyse: analyse van disfunctionele emotionele reacties
- H4 - Het gedragstherapeutisch proces: problemsamenhang en behandelplan
- H5 - Technieken: gedragsverandering en vaardigheidstraining
- H6 - Technieken: veranderen van emotionele reacties
- H7 - Cognitieve therapie
- H8 - Schematherapie
- H9 - Mindfulness en acceptance and commitment therapy
- H10 - De therapeutische context`;

const H1_CONTENT = `Samenvatting H1 - De geschiedenis van de cognitieve gedragstherapie

De cognitieve gedragstherapie, ook wel afgekort als CGT, heeft zich in drie opeenvolgende generaties ontwikkeld. Deze ontwikkeling loopt van een pure focus op gedrag naar aandacht voor gedachten, en uiteindelijk naar acceptatie.

1. De Eerste Generatie: Gedragstherapie
In het begin van de twintigste eeuw lag de nadruk op laboratoriumonderzoek en het aanleren van gedrag en emotionele reacties. Er zijn twee hoofdvormen van leren.

Klassieke conditionering: het aanleren van emotionele reacties
Ivan Pavlov: bekend van zijn onderzoek naar de speekselreflex bij honden.
John B. Watson: bekend van angstconditionering bij het kind Little Albert.
  Voorbeeld uit dagelijks leven: Een kind wordt gebeten door een hond en is vanaf dat moment bang voor alle honden, zelfs voor kleine, ongevaarlijke puppy's. De angst is onbewust geconditioneerd aan het zien van de hond.
UCS of ongeconditioneerde stimulus: een biologisch relevante prikkel die van nature een reactie oproept, zoals voedsel of een harde knal.
  Voorbeeld uit dagelijks leven: De geur van versgebakken brood bij de bakker zorgt automatisch voor een hongerig gevoel en speekselproductie.
  Klinische toepassing: Bij een patiënt met posttraumatische stressstoornis is de geur van verbrand rubber de UCS die direct een paniekreactie triggert, omdat dit gekoppeld is aan een auto-ongeluk.
UCR of ongeconditioneerde respons: de automatische en natuurlijke reactie op de prikkel, zoals speekselen of schrikken.
  Voorbeeld uit dagelijks leven: Het schrikken en je hartslag die omhoog schiet wanneer er onverwacht een ballon knapt.
CS of geconditioneerde stimulus: een oorspronkelijk neutrale prikkel die door herhaalde koppeling een emotionele lading krijgt, zoals een bel of een wit konijn.
  Voorbeeld uit dagelijks leven: Het geluid van de ijscoman. Oorspronkelijk doet dit geluid niets, maar door de koppeling aan het lekkere ijsje gaan kinderen er blij van worden en naar buiten rennen.
  Klinische toepassing: Een patiënt met een alcoholverslaving loopt langs zijn oude stamcafé. Het café is de CS. Zonder dat de patiënt drinkt, krijgt hij hevige trek in alcohol door enkel het zien van de locatie.
CR of geconditioneerde respons: de aangeleerde reactie op de voorheen neutrale prikkel, zoals speekselen bij het horen van de bel of angst bij het zien van het konijn.
  Voorbeeld uit dagelijks leven: Je voelt je gespannen en je hartslag versnelt zodra je de tandartsboor hoort, nog voordat de behandeling begint.
Joseph Wolpe: hij ontwikkelde systematische desensitisatie en het principe van reciproque inhibitie. Reciproque inhibitie betekent het opwekken van een tegenovergestelde reactie, zoals spierontspanning, om de angstreactie te remmen.
  Klinische toepassing: Een patiënt heeft extreme rijangst. Je maakt samen met de patiënt een angsthiërarchie. Je begint in de praktijk met ontspanningsoefeningen terwijl de patiënt zich enkel voorstelt dat hij in een stilstaande auto zit. Langzaam werk je toe naar daadwerkelijk autorijden. Omdat ontspanning en angst niet tegelijk kunnen bestaan, dooft de angstreactie uit.

Operante conditionering: het veranderen van gedrag
Edward L. Thorndike: bekend van de puzzlebox, trial-and-error leren en de Law of Effect. De Law of Effect stelt dat gedrag toeneemt als het wordt beloond en afneemt als het wordt gestraft.
  Voorbeeld uit dagelijks leven: Je probeert verschillende sleutels op een nieuw slot. Zodra de juiste sleutel de deur opent, gebruik je die sleutel voortaan altijd.
B.F. Skinner: bekend van de Skinnerbox en het radicale behaviorisme. Hij benadrukte dat gedrag wordt bepaald door de consequenties die erop volgen.
S-R-C leren: dit staat voor stimulus, respons en consequentie. Gedrag ontstaat in een bepaalde context en wordt beïnvloed door wat er daarna gebeurt.
  Klinische toepassing: De stimulus is een drukke supermarkt. De respons is de winkel direct verlaten. De consequentie is het verdwijnen van de paniek. Dit bevestigt en versterkt het vermijdingsgedrag.
Positieve bekrachtiging: het toevoegen van iets prettigs om gedrag te laten toenemen.
  Voorbeeld uit dagelijks leven: Een kind ruimt zijn kamer op en krijgt als beloning een compliment en een koekje. De kans dat het kind vaker zijn kamer opruimt, neemt toe.
  Klinische toepassing: Een patiënt met een depressie is passief. Je spreekt af dat hij na een wandeling van 15 minuten zichzelf trakteert op een kopje van zijn favoriete thee. De thee is de positieve bekrachtiger die het wandelgedrag stimuleert.
Negatieve bekrachtiging: het wegnemen van iets onaangenaams om gedrag te laten toenemen, wat vaak zichtbaar is bij vermijdingsgedrag.
  Voorbeeld uit dagelijks leven: Je neemt paracetamol omdat je hoofdpijn hebt. De pijn verdwijnt, waardoor je in de toekomst sneller weer een paracetamol zult nemen bij hoofdpijn.
  Klinische toepassing: Een patiënt met smetvrees wast dwangmatig zijn handen om de angst voor bacteriën weg te nemen. Het wegnemen van dit onaangename gevoel is een negatieve bekrachtiging. Als therapeut moet je dit doorbreken via exposure met responspreventie. Je zorgt ervoor dat de patiënt zijn handen niet wast, waardoor de negatieve bekrachtigingslus doorbroken wordt en de angst vanzelf zal zakken via gewenning.
Positieve straf: het toevoegen van iets onaangenaams om gedrag te laten afnemen.
  Voorbeeld uit dagelijks leven: Je rijdt te hard en krijgt een hoge boete. De kans dat je in de toekomst te hard rijdt op dat traject, neemt af.
Negatieve straf: het wegnemen van iets prettigs om gedrag te laten afnemen.
  Voorbeeld uit dagelijks leven: Een tiener komt te laat thuis en mag een week niet uitgaan. Het wegnemen van het uitgaan zorgt ervoor dat de tiener voortaan op tijd komt.
Bekrachtigingsschema's: de manier waarop beloningen worden gegeven. Een variabel interval, waarbij de beloning onvoorspelbaar is, is het meest effectief om gedrag op de lange termijn in stand te houden.
  Voorbeeld uit dagelijks leven: Gokken op een fruitautomaat. Je weet nooit wanneer je wint, waardoor je maar doorgaat met spelen.
  Klinische toepassing: Een patiënt is verslaafd aan het checken van social media likes. Omdat de likes onvoorspelbaar binnenkomen, blijft het check-gedrag hardnekkig in stand. Uitleg over dit variabele schema helpt de patiënt zijn eigen verslaving te begrijpen en doorbreken.

2. De Tweede Generatie: Cognitieve Gedragstherapie
Halverwege de twintigste eeuw ontstond er kritiek op het mechanische stimulus-respons model. Interne processen bleken cruciaal te zijn voor het verklaren van gedrag.

Het S-O-R-C model: een uitbreiding van het eerdere model met de letter O. Deze O staat voor het organisme en benadrukt dat interne processen, zoals interpretaties en gedachten, bepalend zijn voor de uiteindelijke reactie.
  Voorbeeld uit dagelijks leven: Twee mensen krijgen een afwijzing voor een date. Persoon A denkt dat hij niet leuk is en wordt verdrietig. Persoon B denkt dat de ander toch niet bij hem past en gaat verder. De interpretatie bepaalt de emotie.
Albert Ellis: grondlegger van de rationeel-emotieve therapie of RET. Hij hanteert een filosofische insteek en focust op irrationele gedachten en musturbation. Musturbation betekent dat mensen star vasthouden aan het idee dat bepaalde dingen absoluut moeten gebeuren.
  Klinische toepassing: Een patiënt met faalangst zegt dat hij altijd een 8 moet halen, anders is hij een loser. Je daagt deze musturbation uit door te vragen of er ergens staat geschreven dat dat moet en wat het ergste is dat er gebeurt bij een 6. Je leert de patiënt om 'moeten' om te buigen naar 'willen' of 'prefereren'.
Aaron Beck: grondlegger van de cognitieve therapie. Hij hanteert een meer wetenschappelijke insteek, gebruikt de socratische dialoog en focust op denkfouten en onderliggende kernschema's.
  Klinische toepassing: Een depressieve patiënt zegt dat niemand hem aardig vindt, wat een denkfout is door te overgeneraliseren. Je past de socratische dialoog toe door te vragen of er echt niemand is en hoe zijn collega gisteren reageerde. Zo zoek je samen naar bewijs dat de denkfout tegenspreekt.
Kernfilosofie van Epictetus: niet de gebeurtenissen zelf, maar onze visie op deze gebeurtenissen veroorzaakt onze emoties.
Integratie tot CGT: gedragstherapie en cognitieve therapie smolten samen tot één bewezen effectieve methode. Cognities worden hierbij actief getoetst via gedragsexperimenten in de praktijk.
  Klinische toepassing: Een patiënt met een sociale angst heeft de overtuiging dat iedereen hem zal uitlachen als hij zijn mening geeft tijdens een vergadering. Het gedragsexperiment is dat de patiënt in de volgende vergadering expres één korte mening geeft. Achteraf evalueer je samen of er daadwerkelijk is gelachen. Zo verliest de irrationele overtuiging zijn geloofwaardigheid.

3. De Derde Generatie: Acceptatie en Mindfulness
Sinds de jaren negentig is er aandacht voor het verdragen en accepteren van klachten die niet direct oplosbaar zijn, in plaats van ze uitsluitend te willen controleren of veranderen.

Kernfocus: metacognitie, wat betekent dat je nadenkt over je eigen gedachten, en detachment, wat betekent dat je afstand neemt van je gedachten.
  Voorbeeld uit dagelijks leven: Je merkt dat je piekert over een aankomende presentatie. In plaats van mee te gaan in het gepieker, zeg je tegen jezelf dat je opmerkt dat je nu de gedachte hebt dat je gaat falen. Je observeert de gedachte als een voorbijkomende wolk, zonder erin te geloven of ertegen te vechten.
  Klinische toepassing: Bij een patiënt met dwanggedachten over het per ongeluk kwetsen van een ander, leer je hem via metacognitie dat de gedachte niet hetzelfde is als de daad. De patiënt leert de gedachte te accepteren als slechts een gedachte in plaats van er dwangrituelen op uit te voeren.
Belangrijke stromingen: mindfulness, Acceptance and Commitment Therapy of ACT, Mindfulness-Based Cognitive Therapy of MBCT, en Dialectische Gedragstherapie of DBT. Die laatste is door Masha Linehan ontwikkeld specifiek voor borderlinepatiënten.
  Klinische toepassing: Een patiënt met borderline voelt intense verlatingangst en de drang om zichzelf te beschadigen. In plaats van de emotie weg te drukken, leert de patiënt via noodtolerantie de intense pijn te verdragen en te accepteren dat de emotie er is, zonder ernaar te handelen.

Definitie en Kern van CGT
Definitie: een systematische methode waarbij therapeut en patiënt disfunctionele patronen van gevoel, gedachte en gedrag inventariseren en behandelen met bewezen effectieve methoden.
Focus op het verleden: een veelvoorkomend misverstand is dat CGT alleen gericht is op symptoombestrijding in het hier en nu. De leergeschiedenis wordt juist actief betrokken om patronen fundamenteel te doorbreken.
Affect bridge: een techniek waarbij de therapeut samen met de patiënt terugzoekt naar het moment in het verleden waarop een specifieke emotie of overtuiging voor het eerst ontstond.
  Klinische toepassing: Een patiënt is extreem bang om fouten te maken op zijn werk en raakt in paniek bij kleine typefouten. Je vraagt wanneer hij deze specifieke angst voor het eerst voelde. De patiënt herinnert zich dat hij vroeger door zijn vader streng werd gestraft bij een slecht cijfer. Door deze brug naar het verleden begrijpt de patiënt dat zijn huidige angst een aangeleerde overlevingsstrategie is uit zijn jeugd. Dit helpt om de huidige emotie te relativeren en los te koppelen van de huidige werksituatie.`;

const H1_CONCISE = 'De cognitieve gedragstherapie (CGT) ontwikkelde zich in drie generaties: van gedragstherapie (classical en operante conditionering) naar cognitieve therapie (Ellis, Beck, S-O-R-C model) en uiteindelijk acceptatie- en mindfulness-gebaseerde stromingen (ACT, MBCT, DBT).';

const makeChapter = (id, order, title, content, concise) => ({
  id,
  order,
  title,
  keyConcepts: [],
  learningOutcomes: [],
  summaries: {
    nl: {
      concise: concise || '',
      detailed: content || '',
    },
  },
  pages: content
    ? [{ pageNumber: 1, content: [content] }]
    : [],
});

const chapters = [
  makeChapter('inhoudsopgave', 1, 'Inhoudsopgave', TOC_CONTENT, 'Overzicht van de hoofdstukken in dit praktijkboek.'),
  makeChapter('hoofdstuk-1', 2, TITLES[0], H1_CONTENT, H1_CONCISE),
];
for (let i = 2; i <= 10; i++) {
  chapters.push(makeChapter(`hoofdstuk-${i}`, i + 1, TITLES[i - 1], '', ''));
}

book.chapters = chapters;
fs.writeFileSync(file, JSON.stringify(book, null, 2));

// Sync public mirror
const pubDir = path.join(__dirname, '..', 'public', 'content', 'books', 'praktijkboek-gedragstherapie-1');
fs.mkdirSync(pubDir, { recursive: true });
fs.copyFileSync(file, path.join(pubDir, 'book.json'));

console.log('Updated', book.chapters.length, 'chapters:');
book.chapters.forEach((c) => console.log(` ${c.order}. ${c.title} (${(c.pages[0]?.content[0] || '').length} chars)`));
