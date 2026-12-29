// More real news, for the years news.js did not have: the west in 1915 and 1916, from both sides, and Germany in 1918. Same rules as news.js:
//   on: the day of the dispatch   head: the words the paper printed (`ours: true` where the headline is ours)   en: what a German line says   text: the substance, in our words
//   wrong: what the paper could not know. The page prints it in small type, as ours
// Read through the libraries' machine reading of the page, or a summary of it, with obvious misreadings put right. None of it was compared with the page itself.
//   Malaya Tribune, Singapore, which printed Reuter's London cables: NewspaperSG, National Library Board, Singapore
//   Wiesbaden, Limburg, Weilburg, Camberg and Lahnstein papers: Hessian regional newspapers, Hochschul- und Landesbibliothek RheinMain
//   Kurier für Niederbayern, Landshut: Digitalisierte historische Zeitungen, Universität Passau
//   Cambria Daily Leader, Swansea: Welsh Newspapers, National Library of Wales. Its day is worked out from the number of the issue
//   Wilhelmsburger Zeitung: Staats- und Universitätsbibliothek Hamburg
//   Rüstringen and Wilhelmshaven papers: Landesbibliothek Oldenburg
//   Karlsruhe, Ettlingen and Sinsheim papers: Badische Landesbibliothek
const SG = 'https://eresources.nlb.gov.sg/newspapers/digitised/issue/maltribune', HE = 'https://hlbrm.digitale-sammlungen.hebis.de/download/pdf/', PA = 'https://dhz.uni-passau.de/kurier-fuer-niederbayern/', KA = 'https://digital.blb-karlsruhe.de/download/pdf/';
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], day = iso => `${+iso.slice(8)} ${MONTH[iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const sg = (on, printed, head, text, more) => ({ on, head, text, from: `Malaya Tribune, Singapore, ${day(printed)}`, url: `${SG}${printed.replaceAll('-', '')}-1`, ...more });
const de = (paper, base) => (on, printed, file, head, en, text, more) => ({ on, head, en, text, from: `${paper}, ${day(printed)}`, url: base + file + '.pdf', ...more });
const rv = de('Rheinische Volkszeitung, Wiesbaden', HE), lt = de('Lahnsteiner Tageblatt', HE), kn = (on, printed, ...x) => de('Kurier für Niederbayern, Landshut', PA)(on, printed, printed.split('-').map(Number).join('/'), ...x);

export const EARLY_A = [
  sg('1916-02-29', '1916-03-02', 'Fight for Verdun. The battle still continues', 'Paris reports the guns busiest east of the Meuse. Night attacks on the village of Douaumont were renewed several times.'),
  sg('1916-02-29', '1916-03-02', 'French withdraw three miles', 'The main battleground is now on the heights four to five miles north of the town: Douaumont, the Talou crest and the Poivre ridge.'),
  sg('1916-03-24', '1916-03-27', 'Still hammering at Verdun', 'Paris thinks still more furious assaults are coming. The British have now taken over the front from Souchez to north of Arras, opposite Vimy Ridge.'),
  sg('1916-03-25', '1916-03-27', 'A North Sea affair', 'The German raider Greif, disguised as a Norwegian merchantman, met the armed liner Alcantara on 29 February. Both ships were lost.'),
  sg('1916-03-26', '1916-03-27', 'Seaplanes attack airship sheds', 'They went for the sheds on the Schleswig coast, with cruisers and destroyers in support. “Three seaplanes are missing.”', { ours: true }),
  sg('1916-04-03', '1916-04-04', 'Mines and counter mines', 'On the French front the guns were busy between the Somme and the Oise, and wrecked German trenches there.'),
  sg('1916-04-03', '1916-04-04', 'Krupps’ agent arrested', 'A Captain Taucher is held in New York. He is charged with a plot to blow up the Welland Canal in Canada.'),
  sg('1916-04-26', '1916-04-27', 'The Western Front. Aerial successes', 'Mines went up near Fricourt and Souchez, without loss to us. Our guns shelled the enemy north of the Somme.'),
  sg('1916-04-25', '1916-04-27', 'Four or five Zeppelins over Norfolk and Suffolk', 'Only two made a real attempt to come inland. Seventy bombs fell, and one man was badly hurt.', { ours: true }),
  sg('1916-04-25', '1916-04-27', 'A small affair', 'Serious disturbances broke out in Dublin at noon on the 24th. Armed men have occupied St. Stephen’s Green.', { wrong: 'It was the Easter Rising.' }),
  sg('1916-04-30', '1916-05-02', 'The Irish revolt. Situation satisfactory', 'The Commander-in-Chief in Ireland finds Dublin “much more satisfactory”. Rebels in the centre of the city are giving themselves up.'),
  sg('1916-05-01', '1916-05-02', 'Gas attacks fail', 'Sir Douglas Haig reports gas and bomb attacks beaten off north of Messines and at Wulverghem. A raid near Fricourt failed as well.'),
  sg('1916-05-01', '1916-05-02', 'The fall of Kut', 'The garrison in Mesopotamia has surrendered. In Paris the Temps calls it an unfortunate event “which had become almost inevitable”.'),
  sg('1916-05-20', '1916-05-22', 'Artillery and air activity', 'The guns were at work between the Somme and the Ancre. At the north end of Vimy Ridge the enemy took a small piece of a crater.'),
  sg('1916-05-19', '1916-05-22', 'Attack on Verdun resumed', 'Two fresh German divisions came on at dusk against Avocourt Wood and Hill 304.'),
  sg('1916-06-17', '1916-06-19', 'Pays the penalty', '“The famous German airman Boelke has been brought down at Verdun,” by a Frenchman named Ribière. So says the French report.', { wrong: 'He had not. Boelcke lived until 28 October.' }),
  sg('1916-06-18', '1916-06-19', 'Russians take Czernowitz', 'The capital of the Bukovina fell after desperate fighting. It lies 420 miles east of Vienna.'),
  sg('1916-06-16', '1916-06-19', 'Successful mining', 'Sir Douglas Haig reports mines fired near the Souchez quarries and at Cuinchy. The enemy’s own, near Givenchy, did no damage.'),
  sg('1916-06-27', '1916-06-29', 'Germans exhausted. French firmly established', 'A half-official French note explains the quiet at Verdun by the violent effort at Fleury on 21 and 24 June. The losses there, it says, were far beyond the gain.'),
  sg('1916-07-02', '1916-07-03', 'Fricourt is taken', 'Sir Douglas Haig reports 800 more prisoners between the Ancre and the Somme, which makes 3,500. Heavy fighting went on all day.', { ours: true }),
  sg('1916-06-30', '1916-07-03', 'Great offensive begun', 'The bombardment lasted a week. After the idle winter “the troops are in the highest spirits”.'),
  sg('1916-07-19', '1916-07-21', 'Ground regained', 'Most of what was lost at Longueval and in Delville Wood is ours again. Heavy fighting goes on at both.'),
  sg('1916-07-20', '1916-07-21', 'Sir Victor Horsley dead', 'The great surgeon had volunteered for medical service in Mesopotamia. He died there of heatstroke.', { ours: true }),
  sg('1916-07-22', '1916-07-24', 'Lull in main arena. Many air fights', 'Our airmen destroyed six hostile aeroplanes. Several more were forced to the ground damaged.'),
  sg('1916-08-10', '1916-08-11', 'Australians to the fore', 'North-west of Pozières they went forward 200 yards on a front of 600.'),
  sg('1916-08-09', '1916-08-11', 'Gorizia captured', '“The Italians have entered Gorizia.” They count about ten thousand prisoners so far.'),
  sg('1916-08-09', '1916-08-11', 'Airship sheds bombed at Evere', 'Naval aeroplanes went down to 200 feet over the sheds near Brussels. Eight bombs were seen to hit.', { ours: true }),
  sg('1916-08-15', '1916-08-17', 'King George in the trenches', 'He went to the front with the Prince of Wales and watched the shelling of Pozières.'),
  sg('1916-08-16', '1916-08-17', 'Lively bombardment at Verdun', 'Paris reports a calm night but for the guns at Thiaumont, Fleury and Vaux. Enemy aircraft bombed Belfort and hurt nobody.', { ours: true }),
  sg('1916-09-03', '1916-09-04', 'Huns send record fleet to England', 'Thirteen airships came over in the night, more than ever before. One was brought down in flames.'),
  sg('1916-09-02', '1916-09-04', 'Rumania’s offensive has begun', 'Vienna’s own reports, by way of Switzerland, put the Rumanians eighteen miles inside Hungary after two days.', { ours: true }),
  sg('1916-09-01', '1916-09-04', 'Fine artillery work', 'The guns of both sides were busy from the Ancre to Hébuterne, and north of Arras.'),
  sg('1916-10-25', '1916-10-26', 'Great French success near Verdun', 'The attack came after intense artillery preparation. Paris says that it broke through the enemy.'),
  { on: '1916-10-27', head: 'Air fights in France', text: '“One British ’plane shatters ten enemy machines.” In one large air fight five machines fell, two of them British. In another, a single pilot scattered ten.', from: 'Cambria Daily Leader, Swansea, 28 October 1916', url: 'https://newspapers.library.wales/view/4102462' },
  { on: '1916-10-27', head: 'The Channel raid', text: 'Ten German destroyers tried to break into the cross-Channel transport service. Two of them were lost.', from: 'Cambria Daily Leader, Swansea, 28 October 1916', url: 'https://newspapers.library.wales/view/4102462' },
  sg('1916-12-16', '1916-12-18', 'France’s reply to Germany', 'After several days of gunfire the French attacked north of Douaumont. London takes it as the answer to the German peace proposal.'),
  sg('1916-12-17', '1916-12-18', 'Ten thousand prisoners', 'The French followed up their success on the right of the Meuse, in Caurières Wood, and took the village of Bezonvaux. A German attack on Pepper Hill was beaten off.'),
];

// The German army reports of the day, and what else the home papers carried. The army report is always the enemy's own claim
const hf = de('Hausfreund für den goldenen Grund, Camberg', HE), kz = de('Karlsruher Zeitung', KA), nb = de('Nassauer Bote, Limburg', HE), wz = de('Wiesbadener Zeitung', HE), mc = de('Mittelbadischer Courier, Ettlingen', KA), wa = de('Anzeiger für Weilburg', HE), la = de('Der Landbote, Sinsheim', KA), ol = (paper) => de(paper, 'https://digital.lb-oldenburg.de/download/pdf/');
const hh = (on, file, ...x) => de('Wilhelmsburger Zeitung, Hamburg', 'https://pdf.sub.uni-hamburg.de/kitodo/PPN1012345335_')(on, `${file.slice(0, 4)}-${file.slice(4, 6)}-${file.slice(6)}`, file, ...x);
export const EARLY_C = [
  kn('1915-08-02', '1915-08-03', 'Vor den Toren Iwangorods', 'At the gates of Ivangorod', 'The army stands before the Russian fortress on the Vistula. In the west an armoured aeroplane forced an enemy to land at Longemer.'),
  kn('1915-08-02', '1915-08-03', 'Opfertag in Landshut', 'Day of giving in Landshut', 'The town’s collection for the war brought in 3,927.73 marks.', { ours: true }),
  hh('1915-08-28', '19150830', 'Verheerende Beschießung von Compiègne', 'Compiègne shelled with terrible effect', 'It went on for an hour. Seven fires broke out, most of them near the railway station.'),
  hh('1915-08-28', '19150830', 'Fliegerangriffe in Flandern', 'Air raids in Flanders', 'French bombers attacked Ostend, Middelkerke and Bruges, without success. At Müllheim in Baden bombs killed three civilians.', { ours: true }),
  hh('1915-09-09', '19150910', 'Die französische Argonnenfront durchbrochen', 'The French front in the Argonne broken through', 'Several strongpoints were stormed. 30 officers and 1,999 men were captured with 48 machine guns.', { ours: true }),
  hh('1915-09-09', '19150910', 'Luftschiffe über den Londoner Docks', 'Airships over the London docks', 'The army report tells of the raid, and of aeroplane squadrons that attacked Nancy.', { ours: true }),
  hh('1915-09-10', '19150910', 'Französischer Graben bei Souchez genommen', 'French trench at Souchez taken', 'It lies in front of our line, north of the village.', { ours: true }),
  hh('1915-09-21', '19150922', 'Trommelfeuer zwischen Souchez und Arras', 'Drumfire between Souchez and Arras', 'The French guns hardly stop. At Neuville they fight with hand grenades.', { ours: true }),
  hh('1915-10-09', '19151011', 'Englischer Angriff bei Vermelles gescheitert', 'English attack at Vermelles fails', 'It was a strong one, and cost them heavily, the army report says.', { ours: true }),
  hh('1915-10-10', '19151011', 'Die Höhe östlich von Souchez', 'The height east of Souchez', 'The French have lost some trenches there, and a machine gun. In Champagne a counter-attack at Tahure won back several hundred metres.', { ours: true }),
  hh('1915-11-06', '19151108', 'Nisch und Kraljevo erobert', 'Nish and Kraljevo captured', 'The advance through Serbia goes on.'),
  hh('1915-11-07', '19151108', 'Nichts Neues', 'Nothing new', 'That is the whole army report from the west.'),
  hf('1915-10-27', '1915-10-28', '3354513', 'Drei feindliche Flugzeuge im Westen abgeschossen', 'Three enemy aircraft shot down in the west', 'Leutnant Immelmann won his fifth victory, over a two-seater. The English officers in it were captured.'),
  hf('1915-10-27', '1915-10-28', '3354513', 'Serbien vor dem Ende', 'Serbia near its end', 'The advance goes on. Twelve heavy guns were taken.'),
  hf('1915-10-26', '1915-10-28', '3354513', 'Handgranatenangriffe bei Souchez', 'Grenade attacks at Souchez', 'North-east of the village the enemy came on with hand grenades and was beaten off.', { ours: true }),
  hh('1915-12-15', '19151215', 'Vier feindliche Flugzeuge verloren', 'Four enemy aircraft lost', 'The enemy sent whole squadrons against Bapaume, Péronne, Lorraine and Müllheim in Baden. Four did not get back, one of them a big machine with two engines.', { ours: true }),
  hh('1915-12-14', '19151215', '2500 Gefangene bei Plevlje', '2,500 prisoners at Plevlje', 'Austro-Hungarian troops took them in the mountains of Montenegro. In the west nothing of importance happened.', { ours: true }),
  hh('1915-12-29', '19151230', 'Neue Kämpfe am Hartmannsweilerkopf', 'New fighting on the Hartmannsweilerkopf', 'The French got into some trenches on the mountain, and the fight for them goes on. They lost five officers and over 200 men as prisoners.'),
  hh('1915-12-28', '19151230', 'Großes Kampfflugzeug bei Ham abgeschossen', 'Large fighting aeroplane shot down at Ham', 'It fell in an air fight north of the town. Guns forced another English machine to land north-east of Lens, and a third burned west of Lille the day before.', { ours: true }),
  hh('1916-01-06', '19160106', 'Leutnant Boelckes siebtes Flugzeug', 'Leutnant Boelcke’s seventh aircraft', 'Our airmen shot down two English machines, and one of them was his. Lens lies under steady fire, and an enemy air raid on Douai came to nothing.', { ours: true }),
  hh('1916-01-05', '19160106', 'Artillerie- und Minenkämpfe an der Front', 'Fighting with guns and mines at the front', 'That is all the army report has from the west. In the east and in the Balkans nothing has changed.'),
  kz('1916-01-13', '1916-01-13', '1960165', 'Der Pour le Mérite für Boelcke und Immelmann', 'The Pour le Mérite for Boelcke and Immelmann', 'Each shot down an English aeroplane, north-east of Tourcoing and at Bapaume. The Kaiser has given both lieutenants his highest order.', { ours: true }),
  kn('1916-01-13', '1916-01-14', 'Vor Cetinje', 'Before Cetinje', 'Austro-Hungarian troops stand six kilometres from the capital of Montenegro.', { ours: true }),
  rv('1916-01-08', '1916-01-10', '1619411', 'Kampf am Hartmannsweilerkopf', 'Fighting on the Hartmannsweilerkopf', 'A trench on the mountain in the Vosges was fought for, and more than sixty chasseurs were captured.', { ours: true }),
  rv('1916-03-13', '1916-03-14', '1619477', 'Heftige Artillerietätigkeit', 'Violent artillery activity', '“Es wurden drei feindliche Flugzeuge vernichtet,” two in Champagne and one near the Meuse. The railway from Clermont to Verdun was bombed.'),
  rv('1916-03-09', '1916-03-10', '1619473', 'Die Reichs-Fleischkarte', 'The meat card for the whole Reich', 'Meat is to be given out by card in every part of the country.'),
  rv('1916-03-09', '1916-03-10', '1619473', 'Luftkämpfe bei Verdun', 'Air fights at Verdun', 'Our airmen came out the winners in many fights. Three French aircraft are certain.', { ours: true }),
  rv('1916-03-30', '1916-03-31', '1619494', 'Das zwölfte feindliche Flugzeug', 'The twelfth enemy aircraft', 'Leutnant Immelmann put an English biplane out of action east of Bapaume. Its two men were captured.'),
  rv('1916-03-30', '1916-03-31', '1619494', 'Handstreich bei Lihons', 'Raid at Lihons', 'A small German party brought back a captain and 57 men.', { ours: true }),
  de('Newspaper of the Rheingau, Eltville and Oestrich', HE)('1916-04-17', '1916-04-18', '1934891', 'Das fünfte Flugzeug des Oberleutnants Berthold', 'Oberleutnant Berthold’s fifth aircraft', 'It fell north-west of Péronne. The paper calls the airman a worthy successor of Immelmann and Boelcke.', { ours: true }),
  kn('1916-06-19', '1916-06-20', 'Moltkes Tod', 'Moltke’s death', 'Generaloberst von Moltke, who led the General Staff in 1914, died during a memorial speech in Berlin.'),
  kn('1916-06-19', '1916-06-20', 'Die russische Offensive', 'The Russian offensive', 'The fighting in the east goes on. In the west the army report names two English biplanes, brought down near Lens and north of Arras.'),
  rv('1916-03-01', '1916-03-02', '1619465', 'Artillerietätigkeit im Westen', 'The guns are busy in the west', 'An English two-seater was brought down near Menin and two French ones at Soissons.'),
  rv('1916-04-25', '1916-04-26', '1619519', 'Erfolglose Angriffe', 'Attacks without success', 'French attacks in several waves failed east of the Toter Mann. In the air both sides were very busy, and two enemy aircraft fell.'),
  rv('1916-05-15', '1916-05-16', '1619540', 'Ein französisches Luftschiff verloren', 'A French airship lost', 'It fell into the sea off Sardinia with its crew of six.'),
  rv('1916-05-15', '1916-05-16', '1619540', 'Oesterreichische Flugangriffe', 'Austrian air attacks', 'They bombed the Adria works at Monfalcone and the station at Cervignano. All the aircraft came back.'),
  rv('1916-05-30', '1916-05-31', '1619554', '1348 Franzosen gefangen', '1,348 Frenchmen captured', 'French positions were taken south of the Cumières wood at Verdun. German airmen attacked a flotilla of destroyers off Ostend.'),

  rv('1918-03-18', '1918-03-20', '1620182', 'Der letzte Neutrale', 'The last neutral', 'What is to become of Holland and Scandinavia under England’s pressure, the paper asks. The army report has 23 enemy aircraft and two balloons shot down.'),
  rv('1918-04-01', '1918-04-02', '1620194', 'Die Schlacht im Westen', 'The battle in the west', 'The heights north of Moreuil are taken. The count of prisoners has passed 70,000.'),
  rv('1918-05-16', '1918-05-17', '1620239', 'Die Brotration wird gekürzt', 'The bread ration is cut', 'It starts in the middle of June, because the grain from the Ukraine has not come in time.'),
  rv('1918-05-16', '1918-05-17', '1620239', 'Elf Flugzeuge für das Geschwader Richthofen', 'Eleven aircraft for Richthofen’s wing', 'The army report gives them to the airmen whom the late Rittmeister once led.', { ours: true }),
  rv('1918-06-14', '1918-06-15', '1620266', 'Frankreichs letzte Reserven', 'France’s last reserves', 'General Foch has had to put them in, the paper says, with eleven divisions and tanks. The day before, 28 enemy aircraft were shot down.'),
  kn('1918-03-13', '1918-03-14', 'Heftige Luftkämpfe im Westen', 'Violent air fights in the west', 'Naval airships raided the Humber in the night of 12 March. All of them came home.'),
  kn('1918-03-13', '1918-03-14', 'Deutsche Truppen in Odessa', 'German troops in Odessa', 'They have entered the great port on the Black Sea.'),
  rv('1918-03-22', '1918-03-23', '1620186', 'Die Schlacht im Westen', 'The battle in the west', 'We have broken into the English lines between Arras and La Fère. “16000 Gefangene und 200 Geschütze gemeldet.”'),
  rv('1918-03-25', '1918-03-26', '1620188', '45 000 Gefangene, 600 Geschütze', '45,000 prisoners, 600 guns', 'The armies of Crown Prince Rupprecht have broken through near Bapaume. The English and French are going back.', { ours: true }),
  rv('1918-03-26', '1918-03-27', '1620189', 'Der fünfte Kampftag', 'The fifth day of battle', 'Noyon and Roye are behind us and Albert is reached. Since the attack began the enemy has lost 83 aircraft and 6 balloons. Rittmeister von Richthofen won his 67th and 68th victories.'),
  nb('1918-03-28', '1918-03-30', '977836', 'Richthofens 73. Luftsieg', 'Richthofen’s 73rd victory in the air', 'The army report counts 93 enemy aircraft since 21 March.'),
  nb('1918-03-29', '1918-03-30', '977836', 'Erfolge an der Avre', 'Success on the Avre', 'The attack has reached the river. The army counts 1,100 captured guns.'),
  rv('1918-04-05', '1918-04-06', '1620198', 'Kämpfe südlich der Somme', 'Fighting south of the Somme', 'The army stands near Hamel. Since 21 March it has taken over 90,000 prisoners and 1,300 guns.', { ours: true }),
  rv('1918-04-05', '1918-04-06', '1620198', 'Die amerikanische Hilfe', 'The American help', 'What can America really send, and how soon? The paper takes a look at it.'),
  wz('1918-04-15', '1918-04-16', '339051', 'Wulverghem gestürmt', 'Wulverghem taken by storm', 'The attack in Flanders goes on towards the heights.', { ours: true }),
  rv('1918-04-21', '1918-04-22', '1620214', 'Der Gewinn des ersten Monats', 'What the first month has won', 'The count since 21 March: 117,000 prisoners and 1,550 guns.'),
  rv('1918-04-21', '1918-04-22', '1620214', 'Der Kampf mit den Amerikanern', 'The fight with the Americans', 'It was at Seicheprey. 183 of them were captured.'),
  mc('1918-04-23', '1918-04-24', '5901494', 'Rittmeister Frhr. v. Richthofen gefallen', 'Rittmeister Freiherr von Richthofen killed', 'On 21 April he followed an enemy over the battlefield on the Somme and did not come back.'),
  ol('Norddeutsches Volksblatt, Rüstringen')('1918-05-02', '1918-05-03', '814243', 'Sebastopol besetzt', 'Sevastopol occupied', 'Our troops entered the Russian naval port on 1 May without a fight. In the west only the guns at the Kemmelberg were busier.', { ours: true }),
  wa('1918-05-10', '1918-05-11', '342468', 'Fliegerangriff auf Zeebrügge', 'Air attack on Zeebrugge', 'Three Belgians were killed. Three of the attackers were shot down.'),
  lt('1918-06-06', '1918-06-07', '298264', 'Jagdgeschwader Richthofen: 15 Flugzeuge', 'Richthofen’s wing: 15 aircraft', 'All in one day. Leutnant Udet has 26 victories, Leutnant Kirschstein 22.', { ours: true }),
  la('1918-07-02', '1918-07-04', '6689295', 'Udets 37. und 38. Luftsieg', 'Udet’s 37th and 38th victories', 'Leutnant Kroll won his 28th and 29th.', { ours: true }),
  la('1918-07-02', '1918-07-04', '6689295', 'Der große Fliegerangriff auf Paris', 'The great air raid on Paris', 'The paper tells of the bombers’ latest visit to the French capital.'),
  ol('Wilhelmshavener Tageblatt')('1918-07-24', '1918-07-26', '1336074', 'Kampfflieger Loewenhardt', 'Loewenhardt, the fighter pilot', 'He has 43 victories, and is known in Breslau as a footballer. The naval fighters have won their hundredth.'),
  de('Friedberg daily paper', 'https://hwk1.hebis.de/download/pdf/')('1918-07-26', '1918-07-27', '221998', 'Deutsche Flieger über Calais', 'German airmen over Calais', 'The enemy lost 28 aircraft and a balloon. Loewenhardt has 44 victories and Lothar von Richthofen 30.'),
  lt('1918-08-09', '1918-08-10', '298531', 'Feindliche Flieger über Wien', 'Enemy airmen over Vienna', 'Six Italian aircraft came as far as the capital on 9 August. They dropped leaflets.', { ours: true }),
  lt('1918-08-09', '1918-08-10', '298531', 'Dreißig Flugzeuge über dem Schlachtfeld', 'Thirty aircraft over the battlefield', 'Loewenhardt has reached 51 victories, Udet 47 and Lothar von Richthofen 35.', { ours: true }),
];
