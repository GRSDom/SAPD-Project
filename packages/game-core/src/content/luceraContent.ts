import type { PhotoCredit, PoiContent, Question } from "../domain/content.js";

/**
 * Stories and quizzes for the Lucera places, written in Italian from `docs/city/lucera/history-and-monuments.md`.
 * DRAFT: every item has `verified: false` until a team member has checked each statement against
 * its source (the sources are listed next to each place in that document). Disputed facts (the
 * canonisation year of Fasani, the start of the Saracen colony) are deliberately not used.
 */
const q = (poiId: string, n: number, text: string, options: readonly string[], answer: number, explanation: string): Question => ({
  id: `${poiId}-${n}`,
  text,
  options,
  answer,
  explanation,
});

const commons = (file: string, alt: string, author: string, licence: string, licenceUrl: string | undefined, page: string): PhotoCredit => ({
  file: `photos/${file}.jpg`,
  alt,
  author,
  licence,
  ...(licenceUrl ? { licenceUrl } : {}),
  sourceUrl: `https://commons.wikimedia.org/wiki/File:${page}`,
});

const draft = (c: Omit<PoiContent, "verified">): PoiContent => ({ ...c, verified: false });

export const luceraContent: readonly PoiContent[] = [
  draft({
    poiId: "fasani",
    subtitle: "Piazza Tribunali · XIV secolo",
    story:
      "La chiesa di San Francesco, del Trecento, fu la casa di frate Francesco Antonio Fasani, nato a Lucera il 6 agosto 1681 e chiamato dai lucerini «Padre Maestro». Predicò, aiutò i poveri e fece restaurare la chiesa dopo il terremoto del 20 marzo 1731; morì il 29 novembre 1742. Il suo corpo riposa sotto l'altare maggiore.",
    quiz: [
      q("fasani", 1, "Con quale soprannome i lucerini chiamano Francesco Antonio Fasani?", ["Fra Diavolo", "Padre Maestro", "Padre Pio"], 1, "Il frate è ricordato a Lucera come «Padre Maestro»."),
      q("fasani", 2, "Per quanti anni l'amministrazione carceraria ha tenuto la sua cella prima di restituirla ai frati nel 2010?", ["44 anni", "99 anni", "144 anni"], 2, "La cella tornò ai frati il 16 novembre 2010, dopo 144 anni."),
    ],
    photo: commons("fasani", "Facciata del santuario di San Francesco Antonio Fasani a Lucera", "Sim85 (Wikipedia in italiano)", "Pubblico dominio", undefined, "Santuario_di_San_Francesco_Antonio_Fasani.JPG"),
  }),
  draft({
    poiId: "san-domenico",
    subtitle: "Fondazione domenicana del XIV secolo",
    story:
      "Roberto d'Angiò portò da Avignone a Lucera il vescovo domenicano Agostino Casotti, che morì il 3 agosto 1323. Fu sepolto a San Domenico, dove il corpo restò fino all'inizio dell'Ottocento, poi passò in cattedrale. Una cella dell'ex monastero, oggi caserma dei Carabinieri, secondo la tradizione fu il suo luogo di preghiera. (Una sola fonte: da ricontrollare.)",
    quiz: [
      q("san-domenico", 1, "Quale vescovo domenicano fu sepolto nella chiesa di San Domenico?", ["Agostino Casotti", "Francesco Basso", "Giovanni Pardo"], 0, "Il corpo di Agostino Casotti restò a San Domenico fino all'inizio dell'Ottocento."),
      q("san-domenico", 2, "Da chi è usato oggi l'ex monastero della chiesa?", ["Dalla biblioteca comunale", "Dalla caserma dei Carabinieri", "Dal museo diocesano"], 1, "L'ex monastero ospita oggi una caserma dei Carabinieri."),
    ],
  }),
  draft({
    poiId: "cattedrale",
    subtitle: "Piazza Duomo",
    story:
      "Dopo la fine della colonia saracena, nel 1300, Carlo II d'Angiò fece costruire una nuova cattedrale, forse dove sorgeva una moschea demolita; fu consacrata il 14 ottobre 1302. All'interno c'è l'icona lignea della Vergine che è la patrona della città. Secondo la tradizione, nel 1304 Carlo II donò simbolicamente alla Vergine le chiavi di Lucera.",
    quiz: [
      q("cattedrale", 1, "Quale sovrano fece costruire la cattedrale dopo la fine della colonia saracena?", ["Federico II", "Carlo II d'Angiò", "Carlo I d'Angiò"], 1, "Fu Carlo II d'Angiò; la cattedrale fu consacrata nel 1302."),
      q("cattedrale", 2, "Che cosa offrì Carlo II simbolicamente all'icona della Vergine nel 1304, secondo la tradizione?", ["Le chiavi della città", "La sua corona", "Il tesoro reale"], 0, "Secondo la tradizione consegnò alla Vergine le chiavi della città."),
    ],
    photo: commons("cattedrale", "Facciata della cattedrale di Santa Maria Assunta a Lucera", "Antonio Carbone (caricata da Rg2550 su Wikipedia in italiano)", "Pubblico dominio", undefined, "Façade_of_Lucera%27s_Cathedral.jpg"),
  }),
  draft({
    poiId: "porta-troia",
    subtitle: "Inizio di Corso Manfredi",
    story:
      "La porta si trova all'inizio di Corso Manfredi, all'ingresso sud della città vecchia. In età romana lo stesso punto era Porta Ecana, l'uscita verso Aecae, l'odierna Troia; l'arco a sesto acuto con grandi conci rettangolari che si vede oggi risale agli ultimi anni di Roberto d'Angiò.",
    quiz: [
      q("porta-troia", 1, "Con quale nome romano era nota questa porta?", ["Porta Sacra", "Porta Albana", "Porta Ecana"], 2, "In età romana era Porta Ecana."),
      q("porta-troia", 2, "Verso quale città conduceva la porta romana?", ["Arpi", "Aecae (l'odierna Troia)", "Tiati"], 1, "Conduceva ad Aecae, oggi Troia."),
    ],
    photo: commons("porta-troia", "Porta Troia a Lucera, arco angioino", "Ra Boe", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "Lucera_-_Porta_Troia.jpg"),
  }),
  draft({
    poiId: "teatro-garibaldi",
    subtitle: "Corso Garibaldi",
    story:
      "Il Comune comprò il palazzo Mozzagrugno nel 1826 per farne il municipio, e al suo interno nacque un teatro che aprì il 7 giugno 1838 con «Lucia di Lammermoor» di Donizetti e «La sonnambula» di Bellini. Prese prima il nome di Maria Teresa Isabella di Borbone, poi quello di Giuseppe Garibaldi. Dopo decenni di abbandono, è stato riaperto nel marzo 2005.",
    quiz: [
      q("teatro-garibaldi", 1, "Con quale opera di Donizetti aprì il teatro il 7 giugno 1838?", ["L'elisir d'amore", "Lucia di Lammermoor", "Don Pasquale"], 1, "Si aprì con «Lucia di Lammermoor» e «La sonnambula»."),
      q("teatro-garibaldi", 2, "Chi diede per primo il nome al teatro, prima di Garibaldi?", ["Maria Teresa Isabella di Borbone", "La regina Margherita", "Ruggiero Bonghi"], 0, "Fu intitolato a Maria Teresa Isabella di Borbone."),
    ],
  }),
  draft({
    poiId: "porta-foggia",
    subtitle: "Inizio di Corso Garibaldi",
    story:
      "È l'ingresso sud-est della città vecchia, davanti a piazza di Vagno. La porta medievale, in rovina, fu demolita nel 1842 e ricostruita; i lavori finirono nel giugno 1844. Ogni 16 agosto l'icona di Santa Maria Patrona, portata in processione, arriva a questa porta.",
    quiz: [
      q("porta-foggia", 1, "Quale porta, insieme a Porta Troia, si conserva oggi dopo la demolizione ottocentesca delle mura?", ["Porta Croce", "Porta San Severo", "Porta Foggia"], 2, "Porta Foggia e Porta Troia sono le porte che restano."),
      q("porta-foggia", 2, "In quale secolo fu ricostruita l'attuale Porta Foggia?", ["Nel XIII secolo", "Nel XIX secolo", "Nel XVII secolo"], 1, "Fu demolita nel 1842 e ricostruita fino al 1844: Ottocento."),
    ],
  }),
  draft({
    poiId: "museo-fiorelli",
    subtitle: "Via de Nicastri",
    story:
      "Il museo nacque come piccola raccolta civica di antichità locali e aprì il 9 gennaio 1905; dal 1936 è in un palazzo del Settecento. Prende il nome da Giuseppe Fiorelli (1823-1896), l'archeologo nato a Lucera. Tra i pezzi: il deposito votivo del santuario di Atena Iliàs sul Colle Belvedere e un mosaico romano a tema marino trovato nel 1899. Il celebre «carrello di Lucera» in bronzo è esposto solo in copia.",
    quiz: [
      q("museo-fiorelli", 1, "Dove si trovano oggi i bronzi originali del «carrello di Lucera»?", ["Al Louvre di Parigi", "All'Ashmolean Museum di Oxford", "Al Museo Nazionale di Napoli"], 1, "Gli originali sono all'Ashmolean Museum di Oxford."),
      q("museo-fiorelli", 2, "In quale anno fu inaugurato il museo civico di Lucera?", ["1905", "1860", "1936"], 0, "Fu inaugurato il 9 gennaio 1905; il 1936 è l'anno del trasferimento nel palazzo attuale."),
    ],
  }),
  draft({
    poiId: "terme-romane",
    subtitle: "Contenuto in preparazione",
    story: "Questo luogo non è ancora stato studiato: la storia e le domande vanno scritte e verificate dal team.",
    quiz: [],
  }),
  draft({
    poiId: "fortezza",
    subtitle: "Colle Albano",
    story:
      "Intorno al 1233 Federico II fece costruire sul colle un palazzo, il Palatium, sopra la città dove vivevano i musulmani deportati dalla Sicilia. Dopo la conquista angioina, Carlo I lo chiuse, dal 1269-1270 al 1283, dentro una cinta di circa 900 metri con molte torri, le maggiori delle quali sono la Torre del Leone e la Torre della Leonessa. Nel Settecento l'interno fu smontato per recuperare materiale; nel 1871 la fortezza fu dichiarata monumento nazionale.",
    quiz: [
      q("fortezza", 1, "Quale sovrano fece costruire il Palatium sul colle Albano intorno al 1233?", ["Carlo I d'Angiò", "Federico II", "Costante II"], 1, "Fu Federico II, imperatore e re di Sicilia."),
      q("fortezza", 2, "Come si chiamano le due grandi torri cilindriche della fortezza?", ["Torre Saracena e Torre Imperiale", "Torre Maggiore e Torre Troia", "Torre del Leone e Torre della Leonessa"], 2, "Sono la Torre del Leone e la Torre della Leonessa."),
    ],
    photo: commons("fortezza", "La Fortezza svevo-angioina di Lucera sul colle Albano", "Biagiofg", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0", "Fortezza_svevo-angioina.jpg"),
  }),
  draft({
    poiId: "anfiteatro",
    subtitle: "Viale Augusto",
    story:
      "In età augustea il magistrato locale Marco Vecilio Campo pagò di tasca propria un enorme anfiteatro ai margini orientali di Luceria, nell'incavo naturale del terreno. Poteva ospitare, secondo le stime, 16.000-18.000 spettatori. Dopo i danni della conquista del 663 fu abbandonato, usato come cava e lentamente interrato; gli scavi lo riportarono alla luce dal 13 ottobre 1932.",
    quiz: [
      q("anfiteatro", 1, "Chi pagò la costruzione dell'anfiteatro?", ["L'imperatore Augusto in persona", "Il magistrato locale Marco Vecilio Campo", "Il generale Pompeo"], 1, "Fu il magistrato lucerino Marco Vecilio Campo."),
      q("anfiteatro", 2, "Che cosa gli accadde dopo la conquista del 663?", ["Fu trasformato in un castello", "Fu abbandonato, usato come cava e interrato", "Fu trasformato in una chiesa"], 1, "Fu abbandonato, usato come cava di pietre e si interrò."),
    ],
  }),
];

const byPoi = new Map(luceraContent.map((c) => [c.poiId, c]));

/** The content of a place, or undefined if none was written. */
export function luceraContentFor(poiId: string): PoiContent | undefined {
  return byPoi.get(poiId);
}

/** The same content as a map, for deriveProgress. */
export const luceraContentById: ReadonlyMap<string, PoiContent> = byPoi;
