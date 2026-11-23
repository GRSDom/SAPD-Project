import type { PhotoCredit, PoiContent, Question } from "../domain/content.js";

/**
 * Stories and quizzes for the Lucera places, written in Italian from `docs/city/lucera/history-and-monuments.md`.
 * VERIFIED: the team checked every place's story and quiz against its sources (the sources are
 * listed next to each place in that document) before the open beta, on 2026-11-23. A place added or
 * rewritten later goes in with `draft` until it is checked again. Disputed facts (the canonisation
 * year of Fasani, the start of the Saracen colony) are deliberately not used.
 */
const q = (poiId: string, n: number, text: string, options: readonly string[], answer: number, explanation: string): Question => ({
  id: `${poiId}-${n}`,
  text,
  options,
  answer,
  explanation,
});

const commons = (file: string, alt: string, author: string, licence: string, licenceUrl: string | undefined, page: string): PhotoCredit => ({
  file: `photos/${file}.webp`,
  alt,
  author,
  licence,
  ...(licenceUrl ? { licenceUrl } : {}),
  sourceUrl: `https://commons.wikimedia.org/wiki/File:${page}`,
});

/** Content the team has checked against its sources. */
const checked = (c: Omit<PoiContent, "verified">): PoiContent => ({ ...c, verified: true });
/** New or rewritten content, not checked yet (none at the moment). */
export const draft = (c: Omit<PoiContent, "verified">): PoiContent => ({ ...c, verified: false });

export const luceraContent: readonly PoiContent[] = [
  checked({
    poiId: "fasani",
    subtitle: "Piazza Tribunali · XIV secolo",
    story:
      "La chiesa di San Francesco, del Trecento, fu la casa di frate Francesco Antonio Fasani, nato a Lucera il 6 agosto 1681 e chiamato dai lucerini «Padre Maestro». Predicò, aiutò i poveri e fece restaurare la chiesa dopo il terremoto del 20 marzo 1731; morì il 29 novembre 1742. Il suo corpo riposa sotto l'altare maggiore.",
    quiz: [
      q("fasani", 1, "Con quale soprannome i lucerini chiamano Francesco Antonio Fasani?", ["Fra Francesco", "Padre Maestro", "Padre Pio"], 1, "Il frate è ricordato a Lucera come «Padre Maestro»."),
      q("fasani", 2, "Per quanti anni l'amministrazione carceraria ha tenuto la sua cella prima di restituirla ai frati nel 2010?", ["44 anni", "99 anni", "144 anni"], 2, "La cella tornò ai frati il 16 novembre 2010, dopo 144 anni."),
      q("fasani", 3, "In quale secolo fu costruita originariamente la chiesa di San Francesco a Lucera?", ["Nel Trecento (XIV secolo)", "Nel Cinquecento (XVI secolo)", "Nell'Ottocento (XIX secolo)"], 0, "La chiesa risale al XIV secolo, in piena epoca angioina."),
      q("fasani", 4, "A seguito di quale evento naturale Padre Maestro si dedicò a un profondo restauro della chiesa?", ["Il terremoto del 1731", "L'alluvione del Tavoliere", "L'incendio del 1750"], 0, "Dopo il grave terremoto del 20 marzo 1731 promosse importanti restauri."),
      q("fasani", 5, "Dove nacque Padre Maestro?", ["A Lucera", "A Foggia", "A Bari"], 0, "Nacque a Lucera il 6 agosto 1681."),
      q("fasani", 6, "In che mese si celebra l'anniversario della sua morte?", ["Novembre", "Agosto", "Maggio"], 0, "Morì il 29 novembre 1742."),
      q("fasani", 7, "Quale Papa lo ha canonizzato diventando santo?", ["Giovanni Paolo II", "Paolo VI", "Benedetto XVI"], 0, "Fu canonizzato da Papa Giovanni Paolo II nel 1986."),
      q("fasani", 8, "A quale ordine religioso apparteneva?", ["Francescano dei Frati Minori Conventuali", "Domenicano", "Gesuita"], 0, "Era un frate francescano dei Frati Minori Conventuali."),
      q("fasani", 9, "Dove riposa oggi il suo corpo?", ["Sotto l'altare maggiore della chiesa", "In una cripta segreta", "Al cimitero cittadino"], 0, "Il suo corpo riposa sotto l'altare maggiore del santuario."),
      q("fasani", 10, "Cosa usava fare Padre Maestro per aiutare i poveri?", ["Distribuiva aiuti e raccoglieva fondi", "Costruiva case di tasca sua", "Donava terre coltivate"], 0, "Si dedicò alla predicazione e all'aiuto concreto per i più poveri e i carcerati."),
    ],
    photo: commons("fasani", "Facciata del santuario di San Francesco Antonio Fasani a Lucera", "Sim85 (Wikipedia in italiano)", "Pubblico dominio", undefined, "Santuario_di_San_Francesco_Antonio_Fasani.JPG"),
  }),
  checked({
    poiId: "cattedrale",
    subtitle: "Piazza Duomo",
    story:
      "Dopo la fine della colonia saracena, nel 1300, Carlo II d'Angiò fece costruire una nuova cattedrale, forse dove sorgeva una moschea demolita; fu consacrata il 14 ottobre 1302. All'interno c'è l'icona lignea della Vergine che è la patrona della città. Secondo la tradizione, nel 1304 Carlo II donò simbolicamente alla Vergine le chiavi di Lucera.",
    quiz: [
      q("cattedrale", 1, "Quale sovrano fece costruire la cattedrale dopo la fine della colonia saracena?", ["Federico II", "Carlo II d'Angiò", "Carlo I d'Angiò"], 1, "Fu Carlo II d'Angiò; la cattedrale fu consacrata nel 1302."),
      q("cattedrale", 2, "Che cosa offrì Carlo II simbolicamente all'icona della Vergine nel 1304, secondo la tradizione?", ["Le chiavi della città", "La sua corona", "Il tesoro reale"], 0, "Secondo la tradizione consegnò alla Vergine le chiavi della città."),
      q("cattedrale", 3, "In quale anno fu solennemente consacrata la Cattedrale?", ["Nel 1302", "Nel 1250", "Nel 1400"], 0, "La cattedrale fu consacrata il 14 ottobre 1302."),
      q("cattedrale", 4, "Quale stile architettonico gotico contraddistingue l'edificio sacro?", ["Gotico-angioino", "Gotico fiammeggiante", "Romanico puro"], 0, "È un capolavoro dello stile gotico-angioino nell'Italia meridionale."),
      q("cattedrale", 5, "Quale evento segnò la fine della colonia saracena prima della costruzione della Cattedrale?", ["La distruzione della colonia da parte angioina", "Una migrazione pacifica", "Una pestilenza diffusa"], 0, "La cattedrale fu voluta per celebrare l'annientamento della colonia saracena nel 1300."),
      q("cattedrale", 6, "Quali materiali caratterizzano l'aspetto cromatico della facciata?", ["Mattoni in cotto e pietra chiara", "Marmo bianco purissimo", "Tufo vulcanico nero"], 0, "Presenta il tipico contrasto tra mattoni di cotto rossicci e pietra chiara."),
      q("cattedrale", 7, "Quante navate compongono l'interno della Cattedrale?", ["Tre navate", "Una navata unica", "Cinque navate"], 0, "La struttura interna è maestosamente divisa in tre navate."),
      q("cattedrale", 8, "Qual è la forma della pianta dell'edificio?", ["Croce latina", "Circolare", "Croce greca"], 0, "Presenta una classica pianta a croce latina."),
      q("cattedrale", 9, "A chi è dedicata ufficialmente la Cattedrale di Lucera?", ["A Santa Maria Assunta", "A San Pietro", "A Santa Lucia"], 0, "È intitolata alla Vergine, Santa Maria Assunta patrona cittadina."),
      q("cattedrale", 10, "Quale statua sacra è particolarmente venerata al suo interno?", ["L'icona lignea della Vergine patrona", "La statua di San Michele", "Il crocefisso di Giotto"], 0, "Conserva l'antica e veneratissima icona lignea trecentesca della Vergine."),
    ],
    photo: commons("cattedrale", "Facciata della cattedrale di Santa Maria Assunta a Lucera", "Antonio Carbone (caricata da Rg2550 su Wikipedia in italiano)", "Pubblico dominio", undefined, "Façade_of_Lucera%27s_Cathedral.jpg"),
  }),
  checked({
    poiId: "museo-diocesano",
    subtitle: "Palazzo Vescovile · Piazza Duomo",
    story:
      "Ospitato all'interno del Palazzo Vescovile adiacente alla Cattedrale, il Museo Diocesano conserva preziose opere d'arte sacra provenienti dalle chiese della ex diocesi di Lucera-Troia. Tra le sue sale spiccano dipinti, reliquiari, paramenti sacri e statue lignee medievali.",
    quiz: [
      q("museo-diocesano", 1, "Dove si trova il Museo Diocesano di Lucera?", ["Nel Palazzo Vescovile", "Nel Castello Svevo", "Nella Fortezza"], 0, "Il Museo Diocesano ha sede all'interno del Palazzo Vescovile."),
      q("museo-diocesano", 2, "Quale tipo di collezioni custodisce principalmente il museo?", ["Reperti romani", "Opere d'arte sacra e arredi liturgici", "Armi medievali"], 1, "Custodisce opere d'arte sacra, pittura, scultura e paramenti sacri della diocesi."),
      q("museo-diocesano", 3, "Da quale storica diocesi provengono le opere d'arte custodite?", ["Dall'ex diocesi di Lucera-Troia", "Dalla diocesi di Manfredonia", "Dall'arcidiocesi di Bari"], 0, "Provengono dall'antica diocesi di Lucera-Troia."),
      q("museo-diocesano", 4, "Quale importante piazza cittadina ospita l'ingresso?", ["Piazza Duomo", "Piazza Matteotti", "Piazza del Carmine"], 0, "Il Palazzo Vescovile affianca la Cattedrale in Piazza Duomo."),
      q("museo-diocesano", 5, "Che tipo di oggetti sono i 'paramenti sacri' esposti?", ["Abiti decorati usati dai vescovi e sacerdoti", "Armi cerimoniali svizzere", "Strumenti musicali antichi"], 0, "Sono preziose vesti liturgiche ricamate d'oro e seta."),
      q("museo-diocesano", 6, "A chi apparteneva la residenza che oggi ospita il museo?", ["Al Vescovo di Lucera", "Al Re di Napoli", "Al Podestà"], 0, "Si trova nell'ala storica del Palazzo del Vescovo."),
      q("museo-diocesano", 7, "Oltre ai dipinti, quale altro manufatto è molto presente?", ["Reliquiari e statue", "Monete d'oro", "Corone d'alloro"], 0, "Spiccano numerosi e preziosi reliquiari d'argento e statue lignee."),
      q("museo-diocesano", 8, "Quale materiale è spesso usato per le statue medievali della collezione?", ["Legno policromo", "Bronzo fuso", "Marmo bianco di Carrara"], 0, "Conserva importanti esempi di scultura medievale in legno dipinto."),
      q("museo-diocesano", 9, "A quale edificio sacro è letteralmente adiacente il museo?", ["Alla Cattedrale", "Al Convento dei Cappuccini", "Alla Fortezza Sveva"], 0, "È direttamente adiacente alla mole della Cattedrale."),
      q("museo-diocesano", 10, "Lo scopo principale di questo museo è salvaguardare cosa?", ["Il patrimonio artistico ecclesiastico del territorio", "L'arte contemporanea astratta", "I reperti bellici della seconda guerra mondiale"], 0, "Nasce per tutelare e mostrare l'arte sacra delle parrocchie della zona."),
    ],
    photo: commons("museo-diocesano", "Museo Diocesano di Lucera", "Autore locale", "Pubblico dominio", undefined, "Museo_Diocesano_Lucera.jpg"),
  }),
  checked({
    poiId: "vico-ciacianella",
    subtitle: "Centro Storico · Il vicolo più stretto",
    story:
      "Vico Ciacianella è famoso per essere il vicolo più stretto di Lucera e uno dei più stretti d'Europa, con una larghezza che nei punti più stretti misura solo circa 45 centimetri. Secondo la tradizione popolare, consentiva il passaggio di una sola persona alla volta ed era luogo di incontri e leggende cittadine.",
    quiz: [
      q("vico-ciacianella", 1, "Per quale caratteristica è famoso Vico Ciacianella?", ["È la strada più lunga di Lucera", "È il vicolo più stretto della città", "È una piazza coperta"], 1, "È famoso per essere il vicolo più stretto di Lucera e d'Europa (circa 45 cm)."),
      q("vico-ciacianella", 2, "Quante persone alla volta possono passare nei punti più stretti del vicolo?", ["Una sola persona", "Due persone affiancate", "Gruppi turistici"], 0, "Nelle sezioni più strette può passare soltanto una persona alla volta."),
      q("vico-ciacianella", 3, "Qual è la larghezza minima riscontrata?", ["Circa 45 centimetri", "Circa 90 centimetri", "Circa 120 centimetri"], 0, "Misura appena 45 centimetri di larghezza minima."),
      q("vico-ciacianella", 4, "A cosa servivano storicamente vicoli così stretti nelle città medievali?", ["A ostacolare le incursioni a cavallo dei nemici", "A far scorrere le barche", "A dividere le classi nobiliari"], 0, "Rappresentavano un deterrente difensivo contro gli invasori a cavallo."),
      q("vico-ciacianella", 5, "Cosa succede se due passanti si incrociano al centro del vicolo?", ["Devono stringersi o uno deve cedere il passo", "Devono pagare una multa", "Possono camminare affiancati"], 0, "Viste le dimensioni, uno dei due deve mettersi di profilo o cedere il passo."),
      q("vico-ciacianella", 6, "Dove si trova esattamente questo vicolo?", ["Nel dedalo del Centro Storico", "Nella periferia moderna nord", "Sulle pendici della collina della fortezza"], 0, "Si trova incastonato tra i palazzi antichi del centro storico."),
      q("vico-ciacianella", 7, "Di cosa è espressione questo vicolo?", ["Dell'urbanistica spontanea e difensiva medievale", "Del piano regolatore romano a scacchiera", "Dell'arte barocca"], 0, "È un classico esempio di viabilità medievale sorta spontaneamente e per difesa."),
      q("vico-ciacianella", 8, "Oltre alla ristrettezza, qual è una caratteristica tipica di questi vicoli del sud?", ["Poca esposizione diretta alla luce solare", "Presenza di grandi fontane monumentali", "Assenza totale di pavimentazione"], 0, "Essendo molto stretti e circondati da case alte, il sole vi batte per poco tempo."),
      q("vico-ciacianella", 9, "Che materiale pavimenta tradizionalmente i vicoli antichi di Lucera come questo?", ["Basolato e pietra locale", "Asfalto moderno drenante", "Sabbia pressata"], 0, "Conservano la tipica pavimentazione in lastre di pietra."),
      q("vico-ciacianella", 10, "In Europa come si posiziona Vico Ciacianella per le sue dimensioni?", ["Tra i vicoli in assoluto più stretti", "È nella media dei vicoli", "È in realtà considerato molto largo per l'epoca"], 0, "È considerato uno dei vicoli più stretti d'Italia e d'Europa."),
    ],
    photo: commons("vico-ciacianella", "Vico Ciacianella a Lucera", "Autore locale", "Pubblico dominio", undefined, "Vico_Ciacianella.jpg"),
  }),
  checked({
    poiId: "porta-troia",
    subtitle: "Inizio di Corso Manfredi",
    story:
      "La porta si trova all'inizio di Corso Manfredi, all'ingresso sud della città vecchia. In età romana lo stesso punto era Porta Ecana, l'uscita verso Aecae, l'odierna Troia; l'arco a sesto acuto con grandi conci rettangolari che si vede oggi risale agli ultimi anni di Roberto d'Angiò.",
    quiz: [
      q("porta-troia", 1, "Con quale nome romano era nota questa porta?", ["Porta Sacra", "Porta Albana", "Porta Ecana"], 2, "In età romana era Porta Ecana."),
      q("porta-troia", 2, "Verso quale città conduceva la porta romana?", ["Arpi", "Aecae (l'odierna Troia)", "Tiati"], 1, "Conduceva ad Aecae, oggi Troia."),
      q("porta-troia", 3, "A quale sovrano angioino risale l'arco a sesto acuto giunto fino a noi?", ["Roberto d'Angiò", "Carlo Martello", "Filippo di Taranto"], 0, "L'arco attuale fu realizzato negli ultimi anni di Roberto d'Angiò."),
      q("porta-troia", 4, "Quale corso del centro storico inizia proprio da Porta Troia?", ["Corso Manfredi", "Corso Garibaldi", "Via Zuppetta"], 0, "Segna l'accesso meridionale a Corso Manfredi."),
      q("porta-troia", 5, "Che forma ha l'arco visibile di Porta Troia?", ["A sesto acuto", "A tutto sesto", "A ferro di cavallo"], 0, "Presenta una struttura architettonica a sesto acuto (gotica)."),
      q("porta-troia", 6, "Insieme a quale altra porta storica è sopravvissuta agli abbattimenti ottocenteschi?", ["Porta Foggia", "Porta San Severo", "Porta Croce"], 0, "Oggi restano in piedi solo Porta Troia e Porta Foggia."),
      q("porta-troia", 7, "Da quale materiale sono formati i conci dell'arco?", ["Grandi conci di pietra rettangolari", "Piccoli mattoni rossi", "Marmo levigato a specchio"], 0, "È costituita da massicci conci di pietra rettangolari."),
      q("porta-troia", 8, "L'uscita romana verso Troia corrispondeva a quale lato cardinale di Lucera?", ["A Sud", "A Nord", "A Est"], 0, "La porta funge da storico ingresso sud della città."),
      q("porta-troia", 9, "A quale periodo stilistico è riconducibile la modifica angioina dell'arco?", ["Architettura gotica", "Architettura rinascimentale", "Architettura barocca"], 0, "Il sesto acuto e le forme robuste sono tipiche del gotico angioino fortificato."),
      q("porta-troia", 10, "Da dove partivano coloro che uscivano da questa porta in antichità?", ["Dal centro urbano per andare in direzione della via Appia-Traiana", "Dal porto marittimo cittadino", "Dal castello verso la pianura nord"], 0, "Uscivano dalla città verso Troia per intercettare i grandi collegamenti consolari."),
    ],
    photo: commons("porta-troia", "Porta Troia a Lucera, arco angioino", "Ra Boe", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "Lucera_-_Porta_Troia.jpg"),
  }),
  checked({
    poiId: "teatro-garibaldi",
    subtitle: "Corso Garibaldi",
    story:
      "Il Comune comprò il palazzo Mozzagrugno nel 1826 per farne il municipio, e al suo interno nacque un teatro che aprì il 7 giugno 1838 con «Lucia di Lammermoor» di Donizetti e «La sonnambula» di Bellini. Prese prima il nome di Maria Teresa Isabella di Borbone, poi quello di Giuseppe Garibaldi. Dopo decenni di abbandono, è stato riaperto nel marzo 2005.",
    quiz: [
      q("teatro-garibaldi", 1, "Con quale opera di Donizetti aprì il teatro il 7 giugno 1838?", ["L'elisir d'amore", "Lucia di Lammermoor", "Don Pasquale"], 1, "Si aprì con «Lucia di Lammermoor» e «La sonnambula»."),
      q("teatro-garibaldi", 2, "Chi diede per primo il nome al teatro, prima di Garibaldi?", ["Maria Teresa Isabella di Borbone", "La regina Margherita", "Ruggiero Bonghi"], 0, "Fu intitolato a Maria Teresa Isabella di Borbone."),
      q("teatro-garibaldi", 3, "In quale palazzo nobiliare ottocentesco fu inserito il teatro?", ["Palazzo Mozzagrugno", "Palazzo de Nicastri", "Palazzo Vescovile"], 0, "Fu ricavato all'interno del monumentale Palazzo Mozzagrugno."),
      q("teatro-garibaldi", 4, "In quale anno è stato riaperto al pubblico dopo lunghi restauri?", ["2005", "1990", "2015"], 0, "Il teatro è tornato in attività nel marzo 2005."),
      q("teatro-garibaldi", 5, "Che ruolo istituzionale ha l'edificio che ospita il teatro?", ["Ospita anche il Municipio cittadino", "È la stazione di polizia", "È una scuola superiore"], 0, "Il Palazzo Mozzagrugno è la sede del Comune di Lucera."),
      q("teatro-garibaldi", 6, "In quale anno il Comune acquistò originariamente il palazzo?", ["Nel 1826", "Nel 1700", "Nel 1950"], 0, "Fu acquistato dalla famiglia Mozzagrugno nel 1826."),
      q("teatro-garibaldi", 7, "Quale compositore scrisse 'La sonnambula', eseguita all'inaugurazione?", ["Vincenzo Bellini", "Gioachino Rossini", "Giacomo Puccini"], 0, "Fu scritta da Bellini ed eseguita all'inaugurazione del 1838."),
      q("teatro-garibaldi", 8, "Su quale importante arteria del centro affaccia l'edificio?", ["Corso Garibaldi", "Via Appia Antica", "Viale della Stazione"], 0, "Affaccia direttamente su Corso Garibaldi."),
      q("teatro-garibaldi", 9, "A quale famoso eroe risorgimentale è oggi intitolato il teatro?", ["Giuseppe Garibaldi", "Camillo Cavour", "Nino Bixio"], 0, "Prese in seguito il nome definitivo di Giuseppe Garibaldi."),
      q("teatro-garibaldi", 10, "In che stato ha versato il teatro prima del recupero del 2005?", ["In uno stato di abbandono per decenni", "È sempre stato attivo ininterrottamente", "Fu usato come stalla militare"], 0, "Rimase chiuso e abbandonato per decenni prima degli importanti restauri."),
    ],
    photo: commons("teatro-garibaldi", "Teatro Garibaldi", "Autore locale", "Pubblico dominio", undefined, "Teatro_Garibaldi.jpg"),
  }),
  checked({
    poiId: "biblioteca-comunale",
    subtitle: "Ex Convento del SS. Salvatore",
    story:
      "La Biblioteca Comunale «Ruggiero Bonghi» è una delle più antiche e ricche istituzioni culturali della Daunia. Custodisce decine di migliaia di volumi, preziosi incunaboli, cinquecentine, manoscritti rari e un'ampia sezione dedicata alla storia locale di Lucera e della Capitanata.",
    quiz: [
      q("biblioteca-comunale", 1, "A chi è intitolata la Biblioteca Comunale di Lucera?", ["Ruggiero Bonghi", "Padre Maestro", "Federico II"], 0, "È intitolata allo statista e letterato Ruggiero Bonghi."),
      q("biblioteca-comunale", 2, "Quali volumi rari sono conservati nella biblioteca?", ["Manoscritti e incunaboli", "Quotidiani sportivi", "Mappe militari moderne"], 0, "Ospita importanti incunaboli, cinquecentine e manoscritti di valore storico."),
      q("biblioteca-comunale", 3, "In quale complesso storico ha sede la biblioteca?", ["Ex Convento del SS. Salvatore", "Castello Svevo", "Stadio Comunale"], 0, "Ha sede negli ampi ambienti dell'ex Convento del Santissimo Salvatore."),
      q("biblioteca-comunale", 4, "Cosa si intende con il termine 'incunabolo'?", ["Libro stampato prima del 1501", "Un antico papiro egizio", "Una pergamena moderna finta"], 0, "Gli incunaboli sono i primi libri a stampa a caratteri mobili (entro l'anno 1500)."),
      q("biblioteca-comunale", 5, "Cosa sono le 'cinquecentine' custodite in archivio?", ["Libri stampati nel XVI secolo", "Dipinti di paesaggi del 1500", "Monete medievali in argento"], 0, "Si definiscono così le preziose edizioni a stampa realizzate nel 1500."),
      q("biblioteca-comunale", 6, "A quale area territoriale è dedicata la grande 'sezione locale'?", ["Alla storia di Lucera e della Capitanata/Daunia", "Alla storia della Toscana", "Alla storia della Magna Grecia calabrese"], 0, "Possiede una vasta sezione dedicata specificamente alla storia del territorio dauno e lucerino."),
      q("biblioteca-comunale", 7, "Cosa ospitava l'edificio della biblioteca prima della sua attuale funzione laica?", ["Era un convento religioso", "Era una prigione angioina", "Era un ospedale militare romano"], 0, "In precedenza era l'attivo convento del SS. Salvatore."),
      q("biblioteca-comunale", 8, "Perché la figura di Ruggiero Bonghi è legata alla cultura?", ["Fu un celebre saggista e Ministro della Pubblica Istruzione", "Inventò la stampa", "Scoprì le rovine di Pompei"], 0, "Bonghi fu un erudito, filosofo e Ministro della Pubblica Istruzione."),
      q("biblioteca-comunale", 9, "Di quale antico territorio pugliese la biblioteca rappresenta un fulcro culturale?", ["Della Daunia", "Del Salento", "Della Terra di Bari"], 0, "È considerata una delle più ricche istituzioni culturali della Daunia (nord Puglia)."),
      q("biblioteca-comunale", 10, "Quale tipologia di documenti scritti a mano vi si trova?", ["Manoscritti rari", "Solo libri digitalizzati", "Nessun documento scritto a mano"], 0, "Conserva preziosi codici e manoscritti rari non stampati."),
    ],
    photo: commons("biblioteca-comunale", "Biblioteca Comunale di Lucera", "Autore locale", "Pubblico dominio", undefined, "Biblioteca_Comunale.jpg"),
  }),
  checked({
    poiId: "villa-comunale",
    subtitle: "Piazza Matteotti · Giardini Pubblici",
    story:
      "La Villa Comunale di Lucera, intitolata a Giuseppe Mazzini, è un parco pubblico realizzato nella seconda metà dell'Ottocento. Con i suoi alberi secolari e le sue passeggiate, offre un celebre panorama affacciato sull'ampia pianura del Tavoliere delle Puglie.",
    quiz: [
      q("villa-comunale", 1, "A chi è intitolata la Villa Comunale di Lucera?", ["Giuseppe Mazzini", "Giuseppe Garibaldi", "Camillo Benso di Cavour"], 0, "La Villa Comunale è intitolata a Giuseppe Mazzini."),
      q("villa-comunale", 2, "Su quale paesaggio della Puglia si affaccia la vista panoramica della Villa?", ["Gargano", "Tavoliere delle Puglie", "Salento"], 1, "Offre uno scorcio panoramico sul Tavoliere delle Puglie."),
      q("villa-comunale", 3, "In quale periodo storico sono stati istituiti i giardini della villa?", ["Seconda metà dell'Ottocento", "Nel Medioevo angioino", "Nel primo Novecento"], 0, "Furono progettati e realizzati come passeggio pubblico nell'Ottocento."),
      q("villa-comunale", 4, "Quale piazza costituisce l'ingresso principale alla villa?", ["Piazza Matteotti", "Piazza Duomo", "Piazza Tribunali"], 0, "L'accesso monumentale avviene da Piazza Giacomo Matteotti."),
      q("villa-comunale", 5, "Cosa caratterizza storicamente la vegetazione del parco?", ["La presenza di alberi secolari", "Esclusivamente piccoli arbusti fioriti", "È priva di alberi per favorire la visuale"], 0, "È ricca di grandi alberi secolari e viali ombrosi."),
      q("villa-comunale", 6, "Che funzione svolgeva e svolge tuttora questo luogo per i cittadini?", ["Storico luogo di passeggio e ritrovo", "Foro commerciale permanente", "Sede del municipio"], 0, "Nasce proprio come parco pubblico per il passeggio e la socialità della borghesia e del popolo."),
      q("villa-comunale", 7, "Cosa si può osservare affacciandosi dai suoi parapetti?", ["Un panorama a perdita d'occhio della pianura agricola", "Il cortile interno del castello", "Esclusivamente palazzi moderni adiacenti"], 0, "Il suo celebre belvedere domina dall'alto la pianura sottostante."),
      q("villa-comunale", 8, "La conformazione geografica di Lucera rispetto alla Villa è?", ["In altura, tanto da dominare la piana", "A livello del mare", "In una stretta gola tra montagne"], 0, "Lucera sorge su tre colli che dominano la piana sottostante, regalando alla villa la sua vista."),
      q("villa-comunale", 9, "Giuseppe Mazzini, a cui è dedicata, è una figura chiave di quale epoca?", ["Del Risorgimento italiano", "Dell'Impero Romano", "Del Rinascimento letterario"], 0, "Mazzini fu uno dei padri della patria del periodo risorgimentale."),
      q("villa-comunale", 10, "Quale sensazione paesaggistica tipica pugliese evoca l'affaccio sul Tavoliere?", ["Quella di un vastissimo 'mare d'erba' e grano", "Quella di una fitta foresta pluviale", "Quella di alte cime rocciose inaccessibili"], 0, "Il Tavoliere, piatto e sconfinato, è spesso definito come un vasto mare giallo di grano."),
    ],
    photo: commons("villa-comunale", "Villa Comunale di Lucera", "Autore locale", "Pubblico dominio", undefined, "Villa_Comunale.jpg"),
  }),
  checked({
    poiId: "porta-foggia",
    subtitle: "Inizio di Corso Garibaldi",
    story:
      "È l'ingresso sud-est della città vecchia, davanti a piazza di Vagno. La porta medievale, in rovina, fu demolita nel 1842 e ricostruita; i lavori finirono nel giugno 1844. Ogni 16 agosto l'icona di Santa Maria Patrona, portata in processione, arriva a questa porta.",
    quiz: [
      q("porta-foggia", 1, "Quale porta, insieme a Porta Troia, si conserva oggi dopo la demolizione ottocentesca delle mura?", ["Porta Croce", "Porta San Severo", "Porta Foggia"], 2, "Porta Foggia e Porta Troia sono le porte che restano."),
      q("porta-foggia", 2, "In quale secolo fu ricostruita l'attuale Porta Foggia?", ["Nel XIII secolo", "Nel XIX secolo", "Nel XVII secolo"], 1, "Fu demolita nel 1842 e ricostruita fino al 1844: Ottocento."),
      q("porta-foggia", 3, "Quale evento religioso coinvolge la porta ogni 16 agosto?", ["L'arrivo della processione dell'icona di Santa Maria Patrona", "Il rogo delle effigi del carnevale", "Una rievocazione cavalleresca medievale"], 0, "Il 16 agosto la solenne processione patronale giunge tradizionalmente alla porta."),
      q("porta-foggia", 4, "Quale piazza si apre proprio davanti a Porta Foggia?", ["Piazza Giuseppe Di Vagno", "Piazza Duomo", "Piazza Matteotti"], 0, "La porta affaccia direttamente sullo slargo di Piazza Di Vagno."),
      q("porta-foggia", 5, "In quale anno terminarono i lavori di ricostruzione ottocentesca?", ["1844", "1905", "1800"], 0, "I lavori terminarono nel giugno del 1844."),
      q("porta-foggia", 6, "In quale direzione geografica rispetto al centro è orientato questo accesso?", ["Sud-Est (direzione Foggia)", "Ovest", "Pieno Nord"], 0, "Funge storicamente da varco per chi arrivava e partiva in direzione Foggia a sud-est."),
      q("porta-foggia", 7, "Perché l'antica porta medievale fu demolita nel 1842?", ["Perché era in rovina e fatiscente", "Perché era troppo piccola per i treni", "Per ordine di un invasore straniero"], 0, "Fu demolita perché considerata pericolante e in rovina."),
      q("porta-foggia", 8, "Quale importante asse viario cittadino si imbocca entrando dalla porta?", ["Corso Garibaldi", "Via Aldo Moro", "Via Appia"], 0, "Segna l'inizio, sul versante sud-est, di Corso Garibaldi."),
      q("porta-foggia", 9, "Che funzione svolgeva originariamente la porta nel Medioevo?", ["Garantire e controllare l'accesso attraverso la cinta muraria", "Sostenere un acquedotto cittadino", "Essere un arco di trionfo puramente estetico"], 0, "Le porte erano i fondamentali varchi di ingresso protetti delle mura della città."),
      q("porta-foggia", 10, "L'icona che arriva qui il 16 agosto, dove risiede normalmente?", ["Nella Cattedrale (Santa Maria Assunta)", "In un santuario campestre esterno", "Nella chiesa del Carmine"], 0, "L'icona di Santa Maria Patrona dimora abitualmente nel Duomo di Lucera."),
    ],
    photo: commons("porta-foggia", "Porta Foggia", "Autore locale", "Pubblico dominio", undefined, "Porta_Foggia.jpg"),
  }),
  checked({
    poiId: "piazza-san-giacomo",
    subtitle: "Centro Storico",
    story:
      "Piazza San Giacomo prende il nome dallo storico luogo di culto dedicato a San Giacomo Maggiore. Rappresenta uno degli scorci più caratteristici del centro antico di Lucera, contornata da vicoli storici e architetture tradizionali.",
    quiz: [
      q("piazza-san-giacomo", 1, "A quale santo è intitolata la piazza?", ["San Giacomo Maggiore", "San Francesco", "San Gennaro"], 0, "La piazza prende il nome dalla chiesa di San Giacomo Maggiore."),
      q("piazza-san-giacomo", 2, "Quale atmosfera caratterizza questa zona di Lucera?", ["Centro antico e vicoli storici", "Zona industriale moderna", "Area portuale"], 0, "È un punto caratteristico del centro antico cittadino."),
      q("piazza-san-giacomo", 3, "Quale materiale compone la tradizionale pavimentazione pedonale della piazza?", ["Basolato in lastre di pietra locale", "Asfalto drenante", "Sabbia marina pressata"], 0, "La piazza, come le vie attigue, conserva il tipico basolato in pietra."),
      q("piazza-san-giacomo", 4, "A quale celebre itinerario europeo si lega il culto di San Giacomo?", ["Al Cammino di Santiago (per i pellegrini in transito)", "Alla Via della Seta asiatica", "Alla rotta delle spezie di Venezia"], 0, "Le chiese intitolate a San Giacomo sorgevano spesso sulle rotte dei pellegrinaggi."),
      q("piazza-san-giacomo", 5, "In quale contesto geografico della città si trova la piazza?", ["All'interno del perimetro delle vecchie mura del centro", "In piena campagna", "Accanto alla nuova zona industriale"], 0, "Si trova stretta nel tessuto urbano della Lucera intra moenia (dentro le mura)."),
      q("piazza-san-giacomo", 6, "Oltre alla chiesa, cosa incornicia la piazza?", ["Palazzi storici residenziali e vicoli", "Grandi centri commerciali moderni", "Unicamente terreni agricoli coltivati"], 0, "È circondata da abitazioni antiche e vicoli caratteristici."),
      q("piazza-san-giacomo", 7, "Perché città come Lucera avevano importanti chiese dedicate al culto dei pellegrini?", ["Perché snodo obbligato verso il Gargano (San Michele) e i porti pugliesi", "Perché era l'unica città cristiana in Italia", "Perché ospitava il Papa in estate"], 0, "Era una tappa fissa per i pellegrini in viaggio verso il Gargano o l'Oriente via mare."),
      q("piazza-san-giacomo", 8, "Come si può definire l'architettura dei palazzi che vi si affacciano?", ["Architettura spontanea e palazzi signorili tradizionali", "Stile Bauhaus moderno", "Esclusivamente gotico nordeuropeo"], 0, "Presenta l'architettura locale spontanea stratificatasi nei secoli e alcune facciate signorili."),
      q("piazza-san-giacomo", 9, "Che ruolo hanno oggi piazze del genere nel centro storico?", ["Sono silenziose piazzette residenziali e scorci suggestivi", "Ospitano aeroporti per elicotteri", "Sono ampi snodi per mezzi pesanti"], 0, "Offrono scorci molto pittoreschi ed evocativi della vita di un tempo."),
      q("piazza-san-giacomo", 10, "A quale santo apostolo (il Maggiore) fa riferimento San Giacomo?", ["Giacomo figlio di Zebedeo, fratello di Giovanni", "Giacomo il Minore, figlio di Alfeo", "Giuda Taddeo"], 0, "La devozione classica pellegrina è per San Giacomo il Maggiore (quello di Compostela)."),
    ],
    photo: commons("piazza-san-giacomo", "Piazza San Giacomo a Lucera", "Autore locale", "Pubblico dominio", undefined, "Piazza_San_Giacomo.jpg"),
  }),
  checked({
    poiId: "piazza-del-carmine",
    subtitle: "Chiesa di Santa Maria del Carmine",
    story:
      "Piazza del Carmine è dominata dalla presenza della Chiesa di Santa Maria del Carmine, edificata dai Padri Carmelitani. La piazza costituisce un importante punto di passaggio nel centro storico e un luogo legato a ricorrenze storiche e religiose lucerine.",
    quiz: [
      q("piazza-del-carmine", 1, "Quale ordine religioso ha fondato la chiesa che si affaccia sulla piazza?", ["Carmelitani", "Francescano", "Domenicano"], 0, "La chiesa fu edificata dai Carmelitani."),
      q("piazza-del-carmine", 2, "Dove si trova Piazza del Carmine?", ["Nel centro storico di Lucera", "Fuori dalle mura esterne", "Presso la stazione"], 0, "Si trova nel cuore del centro storico cittadino."),
      q("piazza-del-carmine", 3, "In che mese cade la solenne festività rionale legata alla piazza?", ["Luglio (il 16)", "Ottobre", "Marzo"], 0, "Il 16 luglio si festeggia in onore della Beata Vergine del Monte Carmelo."),
      q("piazza-del-carmine", 4, "Quale stile architettonico caratterizza i ricchi interni della chiesa affacciata sulla piazza?", ["Barocco napoletano", "Gotico francese a guglie", "Architettura romanica nuda"], 0, "L'interno è impreziosito da altari e stucchi di chiaro gusto barocco del Regno di Napoli."),
      q("piazza-del-carmine", 5, "La chiesa del Carmine a chi è ufficialmente dedicata?", ["Alla Beata Vergine del Monte Carmelo", "A San Pietro e Paolo", "A Santa Rita da Cascia"], 0, "È dedicata al culto mariano legato al Monte Carmelo in Terra Santa."),
      q("piazza-del-carmine", 6, "In passato i conventi degli ordini mendicanti, come i Carmelitani, dove sorgevano di solito?", ["All'interno dei nuclei abitati per stare a contatto col popolo", "Solo in cima a montagne isolate inaccessibili", "Esclusivamente nei boschi oscuri"], 0, "Gli ordini mendicanti inserivano i loro conventi nelle piazze cittadine per predicare tra la gente."),
      q("piazza-del-carmine", 7, "Cosa rappresenta l'edificio del Carmine per la devozione lucerina?", ["Uno dei fulcri della sentita devozione rionale e mariana", "Un edificio ormai del tutto dimenticato", "Un tribunale civile di giustizia"], 0, "È storicamente un punto di riferimento per le celebrazioni religiose del rione."),
      q("piazza-del-carmine", 8, "Cosa abbellisce solitamente l'altare maggiore nelle chiese carmelitane dell'epoca?", ["Grandi tele e marmi policromi intarsiati", "Nudi blocchi di cemento", "Solo croci di legno grezzo"], 0, "Il gusto barocco si esprime nell'uso di sculture marmoree e policromie vistose."),
      q("piazza-del-carmine", 9, "Oltre all'aspetto religioso, qual è la funzione urbanistica della piazza?", ["Slargo di passaggio e snodo viario del centro storico", "Isola ecologica per lo smaltimento dei rifiuti", "Sede dei mercati rionali all'ingrosso per camion"], 0, "Funge da piccolo respiro urbano nell'intricata maglia del centro storico."),
      q("piazza-del-carmine", 10, "Molti degli altari interni, tipici di quel periodo (XVII-XVIII sec.), venivano commissionati da chi?", ["Dalle nobili famiglie locali come patronato", "Da mercanti vichinghi", "Dal re di Spagna in persona"], 0, "Le cappelle gentilizie venivano abbellite a spese delle facoltose famiglie del quartiere."),
    ],
    photo: commons("piazza-del-carmine", "Piazza del Carmine a Lucera", "Autore locale", "Pubblico dominio", undefined, "Piazza_del_Carmine.jpg"),
  }),
  checked({
    poiId: "piazza-ruggero-bonghi",
    subtitle: "Centro cittadino",
    story:
      "Dedicata all'illustre uomo politico, accademico e saggista dell'Ottocento Ruggiero Bonghi (legato a Lucera dove fu eletto deputato), Piazza Bonghi è un punto nevralgico della vita sociale e commerciale del centro cittadino.",
    quiz: [
      q("piazza-ruggero-bonghi", 1, "Chi era Ruggiero Bonghi?", ["Un politico, saggista e accademico dell'Ottocento", "Un re di Napoli", "Un pittore medievale"], 0, "Ruggiero Bonghi fu un celebre politico e uomo di cultura."),
      q("piazza-ruggero-bonghi", 2, "Quale legame politico ebbe Bonghi con la città di Lucera?", ["Fu eletto deputato nel suo collegio", "Fu il primo podestà", "Fu il progettista del Duomo"], 0, "Legò il suo nome a Lucera rappresentandola in Parlamento come deputato."),
      q("piazza-ruggero-bonghi", 3, "Quale importante ministero guidò Bonghi nel governo nazionale?", ["Ministero della Pubblica Istruzione", "Ministero degli Esteri", "Ministero della Guerra"], 0, "Fu Ministro della Pubblica Istruzione tra il 1874 e il 1876."),
      q("piazza-ruggero-bonghi", 4, "Quale ruolo ha oggi Piazza Bonghi nella mappa urbana di Lucera?", ["È un punto nevralgico della vita sociale e commerciale cittadina", "È una zona militare chiusa al pubblico", "È un sobborgo rurale periferico"], 0, "Ospita passeggiate e attività, fungendo da salotto cittadino."),
      q("piazza-ruggero-bonghi", 5, "In quale fazione politica del neonato Regno d'Italia si distinse Bonghi?", ["Nella Destra Storica", "Nel Partito Socialista", "Nel Movimento Repubblicano Mazziniano"], 0, "Fu uno degli esponenti di spicco e moderati della Destra Storica post-cavouriana."),
      q("piazza-ruggero-bonghi", 6, "Dove nacque Ruggiero Bonghi, benché poi legato alla Puglia?", ["A Napoli (nel 1828)", "A Lucera stessa", "A Torino"], 0, "Nacque a Napoli, ma la sua carriera politica si intrecciò saldamente con il collegio lucerino."),
      q("piazza-ruggero-bonghi", 7, "Che impatto ebbe la legge che porta il suo nome in materia accademica?", ["Riordinò l'istruzione e l'autonomia delle università", "Abolì le scuole primarie obbligatorie", "Fondò le accademie militari"], 0, "La 'Legge Bonghi' fu cruciale per il riordino delle istituzioni universitarie italiane."),
      q("piazza-ruggero-bonghi", 8, "Cosa ospita o ospitava l'ex convento cittadino intitolato a lui?", ["La ricca Biblioteca Comunale 'Ruggiero Bonghi'", "Il tribunale penale", "L'archivio militare"], 0, "Anche la biblioteca cittadina porta il suo illustre nome."),
      q("piazza-ruggero-bonghi", 9, "A livello estetico, le piazze intitolate a tali statisti a fine '800 assumevano che forma?", ["Piazze di rappresentanza borghese, ariose e regolarizzate", "Slarghetti sterrati", "Castra militari fortificati"], 0, "Rispondono al gusto ottocentesco per il 'salotto buono' e ordinato della borghesia cittadina."),
      q("piazza-ruggero-bonghi", 10, "Cosa scrisse Bonghi durante la sua lunga carriera letteraria e giornalistica?", ["Moltissimi saggi storici, filosofici e fondò riviste", "Esclusivamente poesie d'amore in rima", "Manuali di agricoltura intensiva"], 0, "Fu un autore prolifico, traduttore di Platone e fondatore di periodici come 'La Cultura'."),
    ],
    photo: commons("piazza-ruggero-bonghi", "Piazza Ruggero Bonghi a Lucera", "Autore locale", "Pubblico dominio", undefined, "Piazza_Ruggero_Bonghi.jpg"),
  }),
  checked({
    poiId: "museo-fiorelli",
    subtitle: "Via de Nicastri",
    story:
      "Il museo nacque come piccola raccolta civica di antichità locali e aprì il 9 gennaio 1905; dal 1936 è in un palazzo del Settecento. Prende il nome da Giuseppe Fiorelli (1823-1896), l'archeologo nato a Lucera. Tra i pezzi: il deposito votivo del santuario di Atena Iliàs sul Colle Belvedere e un mosaico romano a tema marino trovato nel 1899. Il celebre «carrello di Lucera» in bronzo è esposto solo in copia.",
    quiz: [
      q("museo-fiorelli", 1, "Dove si trovano oggi i bronzi originali del «carrello di Lucera»?", ["Al Louvre di Parigi", "All'Ashmolean Museum di Oxford", "Al Museo Nazionale di Napoli"], 1, "Gli originali sono all'Ashmolean Museum di Oxford."),
      q("museo-fiorelli", 2, "In quale anno fu inaugurato il museo civico di Lucera?", ["1905", "1860", "1936"], 0, "Fu inaugurato il 9 gennaio 1905; il 1936 è l'anno del trasferimento nel palazzo attuale."),
      q("museo-fiorelli", 3, "Quale rivoluzionaria tecnica archeologica a Pompei è legata al lucerino Giuseppe Fiorelli?", ["Il metodo dei calchi in gesso dei corpi delle vittime", "L'uso della dinamite per scavare in fretta", "L'impiego del sonar sottomarino"], 0, "Fiorelli inventò il celebre e drammatico metodo per ricavare i calchi in gesso versandolo nei vuoti lasciati dai corpi."),
      q("museo-fiorelli", 4, "A quale divinità classica apparteneva il santuario sul Colle Belvedere (i cui reperti sono qui)?", ["Ad Atena Iliàs (Pallade Atena)", "A Venere Ericina", "A Giove Ottimo Massimo"], 0, "Sul colle sorgeva l'antico tempio italico dedicato ad Atena Iliàs."),
      q("museo-fiorelli", 5, "Quale tema raffigura il grande mosaico romano rinvenuto nel 1899 a Lucera?", ["Presenta soggetti a tema marino e acquatico", "Raffigura una celebre battaglia di gladiatori", "Mostra il volto dell'imperatore Augusto"], 0, "È un notevole mosaico pavimentale decorato con creature ed elementi marini."),
      q("museo-fiorelli", 6, "In quale tipo di edificio si trova la sede del museo dal 1936?", ["In un signorile palazzo nobiliare del Settecento (Palazzo De Nicastri)", "In un ex magazzino portuale", "All'interno di un grattacielo di vetro"], 0, "Il palazzo nobiliare settecentesco De Nicastri ospita le preziose collezioni."),
      q("museo-fiorelli", 7, "Cosa raccoglie in sostanza la collezione del Museo Fiorelli?", ["Le più importanti antichità e testimonianze storico-archeologiche del territorio", "Esclusivamente opere d'arte contemporanea del XXI secolo", "Modellini di treni dell'epoca fascista"], 0, "È un grande museo archeologico e civico territoriale che racconta la storia millenaria di Lucera e dintorni."),
      q("museo-fiorelli", 8, "Cosa rappresenta l'oggetto noto come 'Carrello di Lucera'?", ["Un prezioso gruppo di figure in bronzo usate per culti o riti di passaggio", "Un'antica carrozza romana per il trasporto truppe", "Un carrello per servire vivande dei re angioini"], 0, "Si tratta di un raffinatissimo gruppo di figure rituali in bronzo del periodo dauno/ellenistico."),
      q("museo-fiorelli", 9, "Giuseppe Fiorelli diresse anche un altro importantissimo incarico nazionale, quale?", ["Fu Direttore Generale delle Antichità e Belle Arti per il neonato Regno d'Italia", "Fu il primo comandante dei Carabinieri", "Fu Ministro delle Finanze del Piemonte"], 0, "Diventò la massima autorità nazionale nell'archeologia dell'Italia unita, dettando le regole per gli scavi in tutta la nazione."),
      q("museo-fiorelli", 10, "Cosa si intende per 'deposito votivo' conservato nel museo?", ["Un accumulo di oggetti (statuette, monete, vasi) donati ai templi antichi come offerta", "Un bunker militare per nascondere armi", "La banca dove i Romani depositavano le tasse"], 0, "Erano fosse rituali in cui si seppellivano gli ex-voto, utilissimi oggi per capire cosa la gente offrisse agli dèi."),
    ],
    photo: commons("museo-fiorelli", "Museo Civico Fiorelli", "Autore locale", "Pubblico dominio", undefined, "Museo_Fiorelli.jpg"),
  }),
  checked({
    poiId: "terme-romane",
    subtitle: "Resti romani",
    story: "I resti di antichi impianti termali testimoniano l'importanza della città durante l'età imperiale romana, quando il centro fu elevato a colonia romana. Gli scavi portarono alla luce grandi vasche per bagni pubblici, resti di murature, pavimenti a mosaico, condutture idrauliche e un'iscrizione dedicatoria all'imperatore Divo Commodo.",
    quiz: [
      q("terme-romane", 1, "A quale epoca risale il complesso delle Terme Romane di Lucera?", ["All'età angioina (XIV secolo)", "All'età imperiale romana (I-II sec. d.C.)", "Al periodo barocco (XVII secolo)"], 1, "Le terme risalgono all'età imperiale romana, tra il I e il II secolo d.C."),
      q("terme-romane", 2, "Quale elemento decorativo caratteristico è stato rinvenuto nella pavimentazione delle terme?", ["Mosaici romani", "Piastrelle in maiolica", "Affreschi rinascimentali"], 0, "I pavimenti degli ambienti termali erano decorati con mosaici romani."),
      q("terme-romane", 3, "A quale imperatore fa esplicitamente riferimento l'iscrizione trovata negli scavi?", ["All'imperatore Divo Commodo", "All'imperatore Nerone", "All'imperatore Giulio Cesare (che non fu mai imperatore)"], 0, "L'epigrafe dedicatoria superstite menziona espressamente l'imperatore Commodo, figlio di Marco Aurelio."),
      q("terme-romane", 4, "Quale ambiente tipico e caldissimo non mancava mai nelle terme romane e qui rinvenuto?", ["Il Calidarium (sala calda)", "Il Senato", "Il circo per i cavalli"], 0, "Il calidarium era la sala dotata di riscaldamento a pavimento per i bagni di vapore."),
      q("terme-romane", 5, "Quale status giuridico aveva Lucera in epoca imperiale che giustificava questi lussi pubblici?", ["Era elevata a fiorente 'Colonia Romana'", "Era una remota e povera provincia barbara", "Era un regno indipendente ostile a Roma"], 0, "Come Colonia godeva di cittadinanza, diritti e ricche infrastrutture sul modello della capitale."),
      q("terme-romane", 6, "Oltre alle murature in laterizio, quale altro reperto tecnico è emerso?", ["Le antiche condutture idrauliche (fistulae) in piombo o terracotta", "I fili elettrici per l'illuminazione", "Tubi in PVC per gli scarichi"], 0, "Sono state rinvenute le intricate condotte (tubature) che alimentavano e scaricavano l'acqua delle enormi vasche."),
      q("terme-romane", 7, "A chi era destinato abitualmente l'uso delle terme nelle città romane?", ["Erano bagni pubblici aperti a tutti i cittadini, a prezzi irrisori o gratuiti", "Solo al governatore e ai generali", "Erano carceri in cui i prigionieri venivano torturati con l'acqua calda"], 0, "Le terme erano centri di socialità e igiene quotidiana accessibili a quasi tutta la popolazione, spesso sovvenzionati da ricchi benefattori."),
      q("terme-romane", 8, "Cosa comportava la pratica del bagno termale ideale?", ["Un percorso alternato in stanze con temperature progressivamente calde e poi fredde", "Bagnarsi unicamente in acqua ghiacciata per un'ora", "Nuotare bendati in vasche buie"], 0, "Prevedeva un iter: apodyterium (spogliatoio), tepidarium, calidarium (sudore e acqua calda) e infine frigidarium (immersione fredda tonificante)."),
      q("terme-romane", 9, "Che materiale da costruzione veniva impiegato abbondantemente dai Romani per isolare l'umidità delle pareti in mattoni termali?", ["Lastre fittili distanziatrici dette 'tegulae mammatae' o tubuli cavi", "Gomma piuma e poliuretano espanso", "Muschio essiccato"], 0, "Usavano ingegnosi mattoni cavi dietro gli intonaci o tegole con chiodi di distanziamento per far circolare l'aria calda del focolare (ipocausto) senza far condensare l'acqua sui muri."),
      q("terme-romane", 10, "L'esistenza delle terme e dell'anfiteatro cosa testimonia della Luceria antica?", ["Un altissimo grado di romanizzazione, ricchezza demografica e urbanistica monumentale", "Che la città era popolata esclusivamente da soldati in attesa di combattere", "Che i cittadini non sapevano fare nient'altro che lavarsi e guardare spettacoli"], 0, "Conferma che Lucera era uno dei capoluoghi regionali più prosperi, strutturati e importanti di tutto il meridione romano."),
    ],
    photo: commons("terme-romane", "Terme Romane", "Autore locale", "Pubblico dominio", undefined, "Terme_Romane.jpg"),
  }),
  checked({
    poiId: "fortezza",
    subtitle: "Colle Albano",
    story:
      "Intorno al 1233 Federico II fece costruire sul colle un palazzo, il Palatium, sopra la città dove vivevano i musulmani deportati dalla Sicilia. Dopo la conquista angioina, Carlo I lo chiuse, dal 1269-1270 al 1283, dentro una cinta di circa 900 metri con molte torri, le maggiori delle quali sono la Torre del Leone e la Torre della Leonessa. Nel Settecento l'interno fu smontato per recuperare materiale; nel 1871 la fortezza fu dichiarata monumento nazionale.",
    quiz: [
      q("fortezza", 1, "Quale sovrano fece costruire il Palatium sul colle Albano intorno al 1233?", ["Carlo I d'Angiò", "Federico II", "Costante II"], 1, "Fu Federico II, imperatore e re di Sicilia."),
      q("fortezza", 2, "Come si chiamano le due grandi torri cilindriche della fortezza?", ["Torre Saracena e Torre Imperiale", "Torre Maggiore e Torre Troia", "Torre del Leone e Torre della Leonessa"], 2, "Sono la Torre del Leone e la Torre della Leonessa."),
      q("fortezza", 3, "Quale dinastia subentrò sconfiggendo gli Svevi e volle rafforzare il controllo costruendo le enormi mura?", ["Gli Angioini (Carlo I d'Angiò)", "Gli Aragonesi", "I Borbone"], 0, "Furono i re francesi d'Angiò, per schiacciare i focolai di ribellione."),
      q("fortezza", 4, "Quanto misura la circonferenza dell'imponente e ininterrotta cinta muraria in mattoni?", ["Circa 900 metri", "Poco meno di 300 metri", "Oltre 4 chilometri"], 0, "Sviluppa un impressionante perimetro pentagonale di quasi un chilometro (900m)."),
      q("fortezza", 5, "Chi fu deportato in massa per popolare la piana sotto la collina imperiale?", ["Le popolazioni musulmane ribelli deportate dalla Sicilia", "I Normanni provenienti dalla Francia", "Gli ebrei scappati dalla Spagna"], 0, "Federico vi fondò una fiorente colonia popolata da decine di migliaia di Saraceni siciliani (la 'Lucera Saracenorum')."),
      q("fortezza", 6, "In quale secolo il complesso subì un tragico smantellamento interno per farne una cava di materiali edili?", ["Nel Settecento (XVIII sec.)", "Appena dopo la morte di Federico II", "Durante la seconda guerra mondiale dai bombardieri alleati"], 0, "Fu sistematicamente spoliata e usata come cava cittadina nel Settecento, cancellando quasi del tutto i palazzi interni."),
      q("fortezza", 7, "In quale anno il Regno d'Italia riconobbe il valore del rudere salvandolo dalla distruzione definitiva?", ["Fu dichiarata monumento nazionale nel 1871", "Fu protetta solo nel 1948", "Venne recintata nel 1999"], 0, "Nel 1871 entrò nella lista dei monumenti nazionali da tutelare."),
      q("fortezza", 8, "Perché Carlo I d'Angiò decise di inglobare il vecchio palazzo federiciano in queste smisurate mura militari?", ["Per difendersi dalle rivolte della stessa Lucera, ancora legata alla memoria sveva e popolata da musulmani ostili", "Perché voleva proteggere il palazzo dagli assalti navali saraceni", "Per usarlo come prigione per il figlio"], 0, "La fortezza angioina nasce contro la città ribelle, come presidio militare permanente."),
      q("fortezza", 9, "Che materiale edile spicca nel colore e nella compattezza dell'intera muraglia esterna?", ["I massicci e innumerevoli mattoni in cotto rosso intervallati da conci in pietra", "Il granito grigio nordico d'importazione", "Solo ciottoli di fiume impilati a secco"], 0, "L'estesa cortina è un mirabile capolavoro dell'ingegneria in laterizio medievale, unita a zoccoli e torri in pietra."),
      q("fortezza", 10, "Che tragica fine fece, nel 1300 esatto, la grande e operosa colonia saracena che abitava ai piedi del colle?", ["Venne annientata, massacrata o venduta in schiavitù per ordine del re angioino", "I saraceni si convertirono volontariamente in massa e vissero felici", "Migrarono in Marocco pacificamente fondando una nuova Lucera"], 0, "Carlo II d'Angiò decretò la pulizia etnica totale: distruzione dell'insediamento, uccisioni e vendita dei superstiti come schiavi."),
    ],
    photo: commons("fortezza", "La Fortezza svevo-angioina di Lucera sul colle Albano", "Biagiofg", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0", "Fortezza_svevo-angioina.jpg"),
  }),
  checked({
    poiId: "anfiteatro",
    subtitle: "Viale Augusto",
    story:
      "In età augustea il magistrato locale Marco Vecilio Campo pagò di tasca propria un enorme anfiteatro ai margini orientali di Luceria, nell'incavo naturale del terreno. Poteva ospitare, secondo le stime, 16.000-18.000 spettatori. Dopo i danni della conquista del 663 fu abbandonato, usato come cava e lentamente interrato; gli scavi lo riportarono alla luce dal 13 ottobre 1932.",
    quiz: [
      q("anfiteatro", 1, "Chi pagò la costruzione dell'anfiteatro?", ["L'imperatore Augusto in persona", "Il magistrato locale Marco Vecilio Campo", "Il generale Pompeo"], 1, "Fu il magistrato lucerino Marco Vecilio Campo."),
      q("anfiteatro", 2, "Che cosa gli accadde dopo la conquista del 663?", ["Fu trasformato in un castello", "Fu abbandonato, usato come cava e interrato", "Fu trasformato in una chiesa"], 1, "Fu abbandonato, usato come cava di pietre e si interrò."),
      q("anfiteatro", 3, "Qual era la capienza stimata di folla che poteva riversarsi sugli spalti per assistere ai giochi?", ["Tra i 16.000 e i 18.000 spettatori", "Non più di mille persone in tutto", "Almeno 60.000 spettatori, come il Colosseo"], 0, "Rientra tra i più grandi del meridione, potendo accogliere circa 18 mila persone."),
      q("anfiteatro", 4, "Per ridurre enormemente costi e fatiche, come ingegnerizzarono lo scavo delle gradinate (la cavea)?", ["Sfruttarono e modellarono un incavo o avvallamento naturale del terreno (come le pendenze di una valle)", "Costruirono finte montagne di terra trasportata da Napoli", "Usarono enormi pilastri in titanio per tenere su gli spalti"], 0, "La forma ellittica fu adagiata sfruttando saggiamente la depressione orografica naturale del suolo."),
      q("anfiteatro", 5, "A quale preciso periodo imperiale risale la sua costruzione?", ["All'età augustea (intorno all'anno zero/primo secolo d.C.)", "Alla tarda antichità sotto Costantino", "All'età repubblicana arcaica"], 0, "L'anfiteatro è cronologicamente inquadrato nella fiorente epoca dell'imperatore Augusto."),
      q("anfiteatro", 6, "In quale decennio e anno esatto furono inaugurati gli scavi sistematici che lo hanno restituito al mondo?", ["Dal 13 ottobre 1932", "Agli inizi dell'Ottocento sotto i Borbone", "Solo nel 1999 con fondi europei"], 0, "La mastodontica campagna di scavo per svuotarlo dalla terra cominciò nel 1932 sotto il periodo fascista."),
      q("anfiteatro", 7, "Quale evento militare accelerò drasticamente il declino dell'edificio già nel 663 d.C.?", ["I danni provocati dalla violenta conquista da parte dell'imperatore bizantino Costante II", "Lo scoppio di una bomba angioina fortuita", "Un'invasione di pirati vichinghi arrivati via mare fino in collina"], 0, "La conquista della città da parte di Costante II comportò saccheggi, distruzioni e un brusco declino urbano della zona."),
      q("anfiteatro", 8, "Cosa vi si svolgeva all'interno nel corso della sua gloriosa vita romana?", ["Gladiatori, cacce ad animali esotici (venationes) e macabri spettacoli esecutivi", "Esclusivamente recitazione di commedie teatrali greche in versi", "Gare di nuoto olimpioniche e battaglie navali fisse"], 0, "L'anfiteatro era il regno dei munera (combattimenti cruenti tra gladiatori) e degli spettacoli sanguinosi che eccitavano le folle."),
      q("anfiteatro", 9, "Dove sono finiti i preziosissimi architravi e blocchi di pietra bianca che decoravano gli ingressi antichi?", ["Sono visibili nelle chiese, case e monumenti del centro storico e nelle porte cittadine, usati come materiale di riciclo nei secoli successivi", "Sono stati fusi per farci armi da fuoco", "Furono donati e spediti a Roma come omaggio al Papa"], 0, "Come accadde al Colosseo, l'anfiteatro funzionò come cava: i pezzi pregiati furono prelevati per abbellire la Lucera successiva."),
      q("anfiteatro", 10, "Dal punto di vista della posizione, dove si trovava l'anfiteatro rispetto al centro urbano antico?", ["Ai margini orientali della città, fuori dal cuore fitto delle abitazioni per gestire l'afflusso delle folle e gli odori", "Esattamente al centro del foro, nella piazza principale del mercato cittadino", "Sulla cima del colle Albano, dove oggi c'è il castello svevo"], 0, "Come spesso accadeva (e come a Pompei), enormi arene sorgevano nelle aree periferiche per ragioni di logistica e sicurezza del grande pubblico."),
    ],
    photo: commons("anfiteatro", "Anfiteatro Romano", "Autore locale", "Pubblico dominio", undefined, "anfiteatro.jpg"),
  }),
  checked({
    poiId: "mosaici",
    subtitle: "Ex Convento del SS. Salvatore",
    story:
      "Negli anni Novanta, durante i lavori per la diga sul torrente Celone a pochi chilometri da Lucera, emerse per caso uno straordinario complesso paleocristiano del V secolo d.C., sorto su un'antica villa rustica romana. Il sito custodiva circa 500 metri quadri di mosaici policromi e una rarissima 'chiesa doppia' con battistero circolare, abbandonata alla fine del VII secolo. Dal dicembre 2018 l'intero tappeto musivo, intreccio di motivi adriatici, greci e nordafricani, è visitabile negli orti dell'Ex Convento del SS. Salvatore.",
    quiz: [
      q("mosaici", 1, "A quale epoca risale il grande pavimento musivo della basilica di San Giusto?", ["XIII secolo (epoca federiciana)", "V secolo d.C. (epoca paleocristiana)", "II secolo a.C. (epoca repubblicana)"], 1, "Il ciclo musivo principale risale al V secolo d.C., in piena età paleocristiana."),
      q("mosaici", 2, "In che modo vennero scoperti i Mosaici di San Giusto negli anni Novanta?", ["Durante gli scavi per la costruzione della diga sul torrente Celone", "Sotto il pavimento della Cattedrale di Lucera", "Durante il restauro dell'Anfiteatro romano"], 0, "Furono rinvenuti nella valle del Celone proprio grazie ai lavori per la diga."),
      q("mosaici", 3, "Dove sono conservati ed esposti oggi al pubblico i mosaici a Lucera?", ["Nei sotterranei del Castello", "Dentro il Museo Civico Fiorelli", "Negli orti dell'Ex Convento del SS. Salvatore"], 2, "Dal dicembre 2018 sono musealizzati in un padiglione dedicato negli orti dell'Ex Convento del SS. Salvatore."),
      q("mosaici", 4, "Quanto è grande complessivamente il tappeto musivo recuperato?", ["Circa 500 metri quadri", "Circa 40 metri quadri", "Oltre 3.000 metri quadri"], 0, "Ricopriva per intero la basilica con un'estensione di circa 500 m²."),
      q("mosaici", 5, "Cosa sorgeva sul sito prima della costruzione della basilica cristiana?", ["Un tempio dedicato ad Apollo", "Una villa rustica romana con impianti per la produzione del vino", "Un accampamento militare medievale"], 1, "La basilica nacque su un'ampia villa romana dotata di torchio, vasche e magazzini."),
      q("mosaici", 6, "Quale rarissima particolarità architettonica caratterizzava il complesso di San Giusto?", ["Era interamente scavato nel tufo", "Aveva una cupola rivestita d'oro", "Era una 'chiesa doppia' con due basiliche affiancate e battistero circolare"], 2, "L'aggiunta di una chiesa gemella tra V e VI secolo lo rese un rarissimo esempio di chiesa doppia."),
      q("mosaici", 7, "Quali motivi decorativi dominano la navata centrale del mosaico?", ["Cerchi concentrici e spirali di tradizione adriatica e greca", "Scene di battaglie navali", "Ritratti di imperatori romani"], 0, "La navata centrale presenta raffinati giochi geometrici di cerchi concentrici e spirali."),
      q("mosaici", 8, "Quali simboli e geometrie caratterizzano invece le navate laterali?", ["Solo iscrizioni in latino", "Rombi, nodi, losanghe e croci greche con echi nordafricani", "Mosaici monocromi bianchi"], 1, "Le navate laterali fondono motivi geometrici e croci greche di ispirazione nordafricana."),
      q("mosaici", 9, "A partire da quale periodo il complesso di San Giusto andò incontro al declino e all'abbandono?", ["Dalla fine del VII secolo d.C.", "Dopo il terremoto del 1980", "Nel XV secolo"], 0, "Il sito conobbe un progressivo degrado dalla fine del VII secolo d.C., venendo poi sigillato dal fango."),
      q("mosaici", 10, "In quale anno il padiglione espositivo a Lucera è stato aperto al pubblico?", ["Nel 1995", "Nel dicembre 2018", "Nel 2005"], 1, "Dopo vent'anni dal ritrovamento, i mosaici sono stati aperti al pubblico il 15 dicembre 2018."),
    ],
    photo: commons("mosaici", "Mosaici Di San Giusto", "Autore locale", "Pubblico dominio", undefined, "mosaici.png"),
  }),
  checked({
    poiId: "santa-caterina",
    subtitle: "Centro Storico",
    story:
      "Incastonata nel cuore del centro storico di Lucera e dominata dall'antica chiesa omonima, Piazza Santa Caterina è da secoli uno degli angoli più raccolti e suggestivi della città vecchia. Luogo di incontro quotidiano tra vicoli storici e palazzi d'epoca, la piazza è stata oggetto di un importante intervento di riqualificazione urbana per valorizzarne la pavimentazione, l'illuminazione e il decoro. Nel 2026 il sindaco Giuseppe Pitta l'ha ufficialmente reinaugurata, restituendo a cittadini ed esploratori un salotto urbano rinnovato, accogliente e pienamente vivibile.",
    quiz: [
      q("santa-caterina", 1, "Chi ha reinaugurato Piazza Santa Caterina nel 2026 dopo i lavori di riqualificazione?", ["Il sindaco Giuseppe Pitta", "Federico II di Svevia", "Carlo I d'Angiò"], 0, "Nel 2026 il sindaco Giuseppe Pitta ha ufficialmente reinaugurato la piazza rinnovata."),
      q("santa-caterina", 2, "In quale anno si è svolta la cerimonia di reinaugurazione di Piazza Santa Caterina?", ["Nel 1932", "Nel 2026", "Nel 1871"], 1, "La piazza è stata restituita alla città dopo i lavori di restyling proprio nel 2026."),
      q("santa-caterina", 3, "In quale zona di Lucera si trova Piazza Santa Caterina?", ["Nel cuore del centro storico", "Sul colle Albano accanto alla Fortezza", "Lungo il torrente Celone"], 0, "È una delle piazzette più caratteristiche incastonate nel tessuto antico del centro storico."),
      q("santa-caterina", 4, "Quale edificio religioso storico si affaccia sulla piazza dandole il nome?", ["La Basilica di San Giusto", "La Chiesa di Santa Caterina", "Il Santuario di San Francesco"], 1, "La piazza prende il nome dall'antica Chiesa di Santa Caterina che vi si affaccia."),
      q("santa-caterina", 5, "Qual era l'obiettivo principale degli interventi conclusi con la riapertura del 2026?", ["Valorizzare pavimentazione, illuminazione e arredo urbano", "Costruire un grande stadio moderno", "Trasformarla in una fortificazione militare"], 0, "La riqualificazione ha puntato a rinnovare pavimentazione, luci e spazi pedonali nel rispetto del contesto storico."),
      q("santa-caterina", 6, "Che ruolo ha sempre svolto Piazza Santa Caterina nella vita del quartiere?", ["Un raccolto punto di ritrovo tra i vicoli della città vecchia", "Il porto mercantile della città", "La polveriera principale del castello"], 0, "Da sempre rappresenta un luogo intimo di socialità e passaggio per i residenti del centro."),
      q("santa-caterina", 7, "Cosa caratterizza l'architettura che circonda Piazza Santa Caterina?", ["Palazzi d'epoca, scorci raccolti e vicoli storici", "Grattacieli contemporanei in vetro e acciaio", "Mura ciclopiche dell'età del ferro"], 0, "La piazza è abbracciata da edifici storici e tipiche stradine del centro antico lucerino."),
      q("santa-caterina", 8, "Perché la reinaugurazione del 2026 è stata significativa per la comunità lucerina?", ["Perché ha restituito alla cittadinanza uno spazio storico rinnovato e vivibile", "Perché ha segnato la fondazione della colonia romana", "Perché vi fu firmato un trattato internazionale"], 0, "L'intervento ha ridato nuova luce e piena fruibilità a uno degli angoli più amati del centro storico."),
      q("santa-caterina", 9, "Cosa rende speciale questa tappa durante l'esplorazione a piedi di Lucera?", ["Il connubio tra l'atmosfera storica dei vicoli e il decoro dello spazio rinnovato", "La vista diretta sul mare Adriatico", "La presenza di una funivia panoramica"], 0, "Permette di respirare l'autenticità del centro storico valorizzato dal restyling urbano."),
      q("santa-caterina", 10, "Qual è il modo migliore per apprezzare Piazza Santa Caterina durante la visita?", ["Soffermarsi a osservare la facciata della chiesa, i palazzi storici e la nuova illuminazione", "Attraversarla di corsa senza guardarsi intorno", "Cercarvi i resti delle gradinate dell'anfiteatro romano"], 0, "Merita una sosta per ammirare l'armonia tra gli edifici storici e il nuovo arredo urbano."),
    ],
    photo: commons("santa-caterina", "Piazza Santa Caterina", "Autore locale", "Pubblico dominio", undefined, "santa-caterina.png"),
  }),
  checked({
    poiId: "sfasani",
    subtitle: "Via Torretta · Centro Storico",
    story:
      "Tra i vicoli del centro storico di Lucera, in Via Torretta, si conserva la modesta abitazione in cui il 6 agosto 1681 nacque Giovanniello Fasani, passato alla storia come San Francesco Antonio Fasani e venerato dai lucerini come 'Padre Maestro'. Entrato giovanissimo nei Frati Minori Conventuali, unì una brillante cultura teologica a un'instancabile carità verso i poveri, i malati e i carcerati della città. Canonizzato da Papa Giovanni Paolo II nel 1986, la sua casa natale resta una tappa simbolo della storia e dell'identità lucerina.",
    quiz: [
      q("sfasani", 1, "Con quale affettuoso appellativo è conosciuto San Francesco Antonio Fasani a Lucera?", ["Il Padre Maestro", "Il Frate Guerriero", "Il Priore del Colle"], 0, "I lucerini lo chiamavano 'Padre Maestro' per la sua sapienza teologica unita a una profonda umiltà."),
      q("sfasani", 2, "Qual era il nome di battesimo del Santo prima di prendere i voti religiosi?", ["Giovanniello Fasani", "Giuseppe Pitta", "Marco Vecilio"], 0, "Nacque a Lucera il 6 agosto 1681 con il nome di Donato Antonio Giovanniello Fasani."),
      q("sfasani", 3, "In quale anno nacque a Lucera San Francesco Antonio Fasani?", ["Nel 1681", "Nel 1233", "Nel 1871"], 0, "Venne alla luce il 6 agosto 1681 nella modesta casa di famiglia in Via Torretta."),
      q("sfasani", 4, "A quale ordine religioso appartenne per tutta la vita?", ["Frati Minori Conventuali", "Cavalieri Templari", "Monaci Benedettini"], 0, "Entrò nell'Ordine dei Frati Minori Conventuali, vestendo l'abito francescano fin da giovanissimo."),
      q("sfasani", 5, "In quale città completò gli studi ottenendo il titolo accademico di 'Magister' in teologia?", ["Ad Assisi", "A Parigi", "A Venezia"], 0, "Studiò e conseguì il titolo di Magister presso il Sacro Convento di Assisi nel 1709."),
      q("sfasani", 6, "Verso chi era rivolta principalmente l'opera quotidiana di carità del Padre Maestro a Lucera?", ["Verso i poveri, i malati, gli orfani e i carcerati", "Esclusivamente verso i nobili del regno", "Solo verso i mercanti stranieri"], 0, "Dedicò l'intera esistenza agli ultimi della città, visitando continuamente infermi e detenuti."),
      q("sfasani", 7, "Quale Pontefice proclamò Santo Francesco Antonio Fasani nel 1986?", ["Papa Giovanni Paolo II", "Papa Gregorio IX", "Papa Pio IX"], 0, "Fu canonizzato in Piazza San Pietro da Papa Giovanni Paolo II il 13 aprile 1986."),
      q("sfasani", 8, "In quale via del centro storico di Lucera si trova la sua casa natale?", ["Via Torretta", "Viale Augusto", "Colle Albano"], 0, "La casa natale è situata in Via Torretta, nel cuore del tessuto antico della città."),
      q("sfasani", 9, "Dove sono custodite oggi le spoglie mortali di San Francesco Antonio Fasani?", ["Nel Santuario di San Francesco a Lucera", "Nella Fortezza Svevo-Angioina", "Nell'Anfiteatro Romano"], 0, "Le sue reliquie riposano sotto l'altare maggiore della Chiesa di San Francesco, divenuta Santuario a lui dedicato."),
      q("sfasani", 10, "Che cosa testimonia l'aspetto semplice e raccolto della sua casa natale?", ["Le sue umili origini familiari e lo spirito di povertà francescana", "La ricchezza di una grande famiglia feudale", "La sede dell'antico tribunale angioino"], 0, "La dimora conserva la semplicità della famiglia di modesti lavoratori in cui crebbe il Santo."),
    ],
    photo: commons("sfasani", "Casa Natale di San Francesco Antonio Fasani", "Autore locale", "Pubblico dominio", undefined, "sfasani.png"),
  }),
  checked({
    poiId: "piazza-della-repubblica",
    subtitle: "Cuore del Centro Storico · Corso Garibaldi",
    story:
      "Considerata da sempre il «salotto buono» di Lucera, Piazza della Repubblica è il cuore pulsante della vita sociale e cittadina, situata al culmine di Corso Garibaldi a pochi passi da Piazza Duomo. Incorniciata da eleganti palazzi nobiliari sette-ottocenteschi come Palazzo Lombardi e dai caratteristici portici con storici caffè e botteghe, la piazza deve il suo nome attuale alla nascita della Repubblica Italiana nel 1946. Da generazioni è il punto d'incontro privilegiato per la tradizionale passeggiata dei lucerini e il teatro naturale delle principali feste civili e patronali.",
    quiz: [
      q("piazza-della-repubblica", 1, "Quale arteria principale del centro storico di Lucera culmina direttamente in Piazza della Repubblica?", ["Via Appia Antica", "Corso Garibaldi", "Viale Augusto"], 1, "Corso Garibaldi attraversa il centro da Porta Foggia e sbocca proprio in Piazza della Repubblica."),
      q("piazza-della-repubblica", 2, "Con quale espressione è tradizionalmente conosciuta Piazza della Repubblica tra i lucerini?", ["Il «salotto buono» della città", "La cittadella militare", "Il borgo antico fuori le mura"], 0, "Per la sua eleganza e centralità è da sempre considerata il salotto buono di Lucera."),
      q("piazza-della-repubblica", 3, "A quale evento storico italiano del 1946 è dedicato il nome attuale della piazza?", ["All'Unità d'Italia", "Alla nascita della Repubblica Italiana", "Alla firma dei Patti Lateranensi"], 1, "Prese il nome di Piazza della Repubblica dopo il referendum istituzionale del 2 giugno 1946."),
      q("piazza-della-repubblica", 4, "Quale importante monumento religioso si trova a pochissimi passi a piedi da Piazza della Repubblica?", ["L'Anfiteatro Romano", "La Fortezza Svevo-Angioina", "La Cattedrale di Santa Maria Assunta"], 2, "Basta percorrere pochi metri lungo Via D'Auria per raggiungere Piazza Duomo e la Cattedrale."),
      q("piazza-della-repubblica", 5, "Quale elemento architettonico caratterizza il piano terra degli edifici che affacciano sulla piazza?", ["I portici che ospitano caffè storici e botteghe", "Un fossato difensivo pieno d'acqua", "Una cinta di torri cilindriche medievali"], 0, "I portici offrono riparo e ospitano storici locali e attività commerciali del centro."),
      q("piazza-della-repubblica", 6, "Quale noto palazzo storico lucerino si affaccia su Piazza della Repubblica?", ["Palazzo Vescovile", "Palazzo Lombardi", "Palazzo De Nicastri"], 1, "Palazzo Lombardi è uno degli edifici nobiliari più rappresentativi affacciati sulla piazza."),
      q("piazza-della-repubblica", 7, "Che ruolo svolge quotidianamente Piazza della Repubblica nella vita dei cittadini?", ["È il punto di ritrovo centrale per la passeggiata e la socialità", "È un'area industriale riservata ai mezzi pesanti", "È un parco archeologico recintato"], 0, "È il fulcro dello «struscio» serale e degli incontri quotidiani dei lucerini."),
      q("piazza-della-repubblica", 8, "In quale zona urbanistica di Lucera è collocata Piazza della Repubblica?", ["Nella periferia moderna", "Sul Colle Albano", "All'interno del perimetro antico del centro storico"], 2, "Sorge nel cuore della città storica, lungo l'asse principale intra moenia."),
      q("piazza-della-repubblica", 9, "A quale epoca risale prevalentemente l'aspetto elegante dei palazzi signorili che circondano la piazza?", ["All'età imperiale romana", "Al Settecento e all'Ottocento", "Al XXI secolo"], 1, "Le facciate e gli isolati circostanti riflettono il gusto signorile sette-ottocentesco."),
      q("piazza-della-repubblica", 10, "Durante quale celebre ricorrenza lucerina di agosto la piazza si anima particolarmente di luci, musica e cittadini?", ["Durante le feste patronali in onore di Santa Maria Patrona", "Durante il carnevale estivo marinaro", "Durante la fiera agricola invernale"], 0, "A metà agosto Piazza della Repubblica è uno dei centri principali dei festeggiamenti patronali."),
    ],
    photo: commons("piazza-della-repubblica", "Piazza della Repubblica a Lucera", "Autore locale", "Pubblico dominio", undefined, "Piazza_della_Repubblica_Lucera.webp"),
  }),
  checked({
    poiId: "san-domenico",
    subtitle: "Piazza San Domenico · XIV secolo",
    story:
      "Edificata a partire dal 1300 per volere di Carlo II d'Angiò subito dopo la fine della colonia saracena, la Chiesa di San Domenico fu affidata ai Frati Predicatori nell'ambito della rinascita cristiana di Lucera, allora ribattezzata Civitas Sanctae Mariae. Alla fondazione del complesso contribuì anche Giovanni Pipino da Barletta, protagonista della campagna angioina del 1300. Nata secondo i canoni del gotico angioino, la chiesa fu profondamente rinnovata in veste barocca nel Settecento, soprattutto dopo il terremoto del 1731, conservando accanto a sé lo storico ex convento con il suo chiostro.",
    quiz: [
      q("san-domenico", 1, "Quale sovrano volle l'edificazione della Chiesa di San Domenico a partire dal 1300?", ["Federico II di Svevia", "Carlo II d'Angiò", "Roberto il Guiscardo"], 1, "Fu voluta da Carlo II d'Angiò nel quadro della ricostruzione cristiana della città."),
      q("san-domenico", 2, "A quale ordine religioso fu affidato il complesso fin dalla sua fondazione?", ["Ai Frati Predicatori (Domenicani)", "Ai Monaci Benedettini", "Ai Cavalieri Templari"], 0, "La chiesa e l'annesso convento furono affidati all'Ordine dei Frati Predicatori fondato da San Domenico."),
      q("san-domenico", 3, "Quale evento storico precedette immediatamente la nascita della chiesa nel 1300?", ["La fine della colonia saracena di Lucera", "La scoperta dell'Anfiteatro Romano", "L'Unità d'Italia"], 0, "Sorse subito dopo lo smantellamento della Lucera Saracenorum nel 1300."),
      q("san-domenico", 4, "Quale celebre funzionario e condottiero angioino contribuì alla fondazione delle chiese trecentesche lucerine?", ["Giovanni Pipino da Barletta", "Marco Vecilio Campo", "Giuseppe Fiorelli"], 0, "Giovanni Pipino da Barletta guidò l'operazione del 1300 e finanziò diverse fondazioni religiose angioine a Lucera."),
      q("san-domenico", 5, "Con quale nuovo nome Carlo II d'Angiò ribattezzò Lucera durante la rifondazione cristiana?", ["Civitas Sanctae Mariae", "Luceria Augusta", "Monte Albano"], 0, "In onore della Vergine, Carlo II ribattezzò la città Civitas Sanctae Mariae."),
      q("san-domenico", 6, "Qual era lo stile architettonico originario della chiesa trecentesca?", ["Gotico angioino", "Rinascimentale toscano", "Neoclassico ottocentesco"], 0, "Come la Cattedrale coeva, l'impianto originario seguiva le forme sobrie del gotico angioino."),
      q("san-domenico", 7, "Quale calamità naturale del 1731 portò a un profondo rifacimento barocco degli interni?", ["Un devastante terremoto", "Un'eruzione vulcanica", "Una grande alluvione"], 0, "Il sisma del 20 marzo 1731 danneggiò gravemente l'edificio, dando impulso alla ricostruzione barocca settecentesca."),
      q("san-domenico", 8, "Quale elemento architettonico caratterizza l'adiacente ex convento domenicano?", ["Il chiostro porticato", "Una torre cilindrica di avvistamento", "Un teatro all'aperto"], 0, "Accanto alla chiesa si sviluppa lo storico ex convento con il suo chiostro."),
      q("san-domenico", 9, "Quale celebre vescovo domenicano, venerato come Beato, guidò la diocesi di Lucera tra il 1322 e il 1323?", ["Il Beato Agostino Casotti (Kažotić)", "San Francesco Antonio Fasani", "San Giusto"], 0, "Il domenicano Agostino Casotti fu vescovo di Lucera negli ultimi anni della sua vita ed è venerato in città."),
      q("san-domenico", 10, "In quale area di Lucera si trova la Chiesa di San Domenico?", ["Nel centro storico, a breve distanza da Piazza Duomo", "Sulla cima del Colle Albano accanto alla Fortezza", "Lungo il torrente Celone fuori città"], 0, "Sorge nel cuore del centro storico lucerino, lungo l'asse tra Piazza Duomo e Piazza del Carmine."),
    ],
    photo: commons("san-domenico", "Chiesa di San Domenico a Lucera", "Autore locale", "Pubblico dominio", undefined, "san-domenico.jpg"),
  }),
  checked({
    poiId: "madonna-della-pieta",
    subtitle: "Piazza della Pietà · Centro Storico",
    story:
      "Affacciata sull'omonima piazzetta nel cuore del centro storico di Lucera, la Chiesa della Madonna della Pietà è uno scrigno di arte sacra e devozione popolare legato da secoli all'antica Confraternita della Pietà. Edificata tra la fine del Cinquecento e gli inizi del Seicento e profondamente rinnovata nel Settecento dopo il terremoto del 1731, presenta una facciata sobria ed elegante con portale in pietra sormontato da un timpano e un interno a navata unica impreziosito da stucchi barocchi, altari policromi e tele dedicate alla Passione. La chiesa è uno dei fulcri delle celebrazioni della Settimana Santa lucerina, da cui prendono avvio suggestivi riti e processioni tradizionali.",
    quiz: [
      q("madonna-della-pieta", 1, "In quale piazza del centro storico di Lucera sorge la Chiesa della Madonna della Pietà?", ["Piazza Duomo", "Piazza della Pietà", "Piazza Tribunali"], 1, "La chiesa dà il nome alla raccolta Piazza della Pietà nel cuore della città vecchia."),
      q("madonna-della-pieta", 2, "A quale antica istituzione laica e religiosa è storicamente legata la chiesa?", ["Alla Confraternita della Pietà", "Ai Cavalieri di Malta", "Ai Monaci Certosini"], 0, "È da secoli sede e punto di riferimento della storica Confraternita della Pietà."),
      q("madonna-della-pieta", 3, "Quale evento del 1731 rese necessari importanti lavori di ricostruzione e ridecorazione barocca?", ["L'incendio del Palazzo Vescovile", "Un'alluvione del Tavoliere", "Il devastante terremoto del 20 marzo 1731"], 2, "Come molti edifici sacri lucerini, fu danneggiata dal sisma del 1731 e rinnovata nel Settecento."),
      q("madonna-della-pieta", 4, "Com'è strutturato l'impianto architettonico interno della Chiesa della Madonna della Pietà?", ["A cinque navate con transetto", "A navata unica decorata con stucchi settecenteschi", "A pianta circolare con cupola dorata"], 1, "L'interno si sviluppa su un'unica navata armoniosa, arricchita da stucchi e altari barocchi."),
      q("madonna-della-pieta", 5, "A quale momento dell'anno liturgico sono particolarmente legati i riti e le processioni di questa chiesa?", ["Alla Settimana Santa e al Venerdì Santo", "Alla festa di San Martino in autunno", "Al Carnevale cittadino"], 0, "La chiesa e la sua confraternita sono protagoniste delle tradizionali processioni della Settimana Santa."),
      q("madonna-della-pieta", 6, "Quale soggetto iconografico dà il nome alla chiesa e ne ispira la devozione principale?", ["La Natività con i Re Magi", "L'Ascensione al cielo", "La Pietà, ovvero la Vergine che sorregge il Cristo deposto"], 2, "Il titolo richiama la Vergine Addolorata che accoglie il corpo di Gesù deposto dalla croce."),
      q("madonna-della-pieta", 7, "Quale elemento caratterizza l'ingresso principale sulla facciata della chiesa?", ["Un portale in pietra locale sormontato da un timpano", "Un portico gotico a tre archi ogivali", "Un rosone romanico con colonnine tortili"], 0, "La facciata sobria è scandita dal portale lapideo coronato da un elegante timpano."),
      q("madonna-della-pieta", 8, "Quale ruolo svolgevano tradizionalmente le confraternite come quella della Pietà nella Lucera storica?", ["Gestivano esclusivamente le dogane cittadine", "Assistevano i bisognosi, i malati e curavano opere di carità e suffragio", "Armavano le guarnigioni della Fortezza"], 1, "Le confraternite laicali avevano finalità assistenziali, caritative e di culto per la comunità."),
      q("madonna-della-pieta", 9, "A quale stile artistico appartengono gli apparati decorativi e gli altari realizzati nel XVIII secolo?", ["Al Gotico angioino", "Al Neoclassicismo ottocentesco", "Al Barocco e tardo-Barocco settecentesco"], 2, "Gli stucchi, le cornici e gli altari policromi riflettono il gusto barocco del Settecento."),
      q("madonna-della-pieta", 10, "In quale contesto urbano si trova Piazza della Pietà rispetto al centro di Lucera?", ["All'interno del centro storico antico (intra moenia)", "Sulla sommità del Colle Albano", "Nella zona industriale moderna"], 0, "È incastonata nel tessuto storico intra moenia, a breve distanza da Corso Garibaldi."),
    ],
    photo: commons("madonna-della-pieta", "Chiesa della Madonna della Pietà a Lucera", "Autore locale", "Pubblico dominio", undefined, "madonna-della-pieta.jpg"),
  }),
  checked({
    poiId: "opera-san-giuseppe",
    subtitle: "Via Padre Angelo Cuomo · 1882",
    story:
      "Fondata nel 1882 dal sacerdote lucerino Padre Angelo Cuomo (1836-1918), dichiarato Venerabile, l'Opera Pia San Giuseppe nacque per accogliere gli orfani e i ragazzi più poveri di Lucera e della Capitanata, offrendo loro una casa, l'istruzione scolastica e una formazione professionale. Ospitata negli ambienti dell'antico complesso conventuale adiacente a San Domenico, l'istituzione avviò storici laboratori artigianali — tra cui tipografia, falegnameria, sartoria e calzoleria — insieme allo studio della musica, diventando per oltre un secolo un pilastro della solidarietà sociale ed educativa della città.",
    quiz: [
      q("opera-san-giuseppe", 1, "Chi fondò l'Opera San Giuseppe a Lucera nel 1882?", ["Padre Angelo Cuomo", "Ruggiero Bonghi", "Giuseppe Fiorelli"], 0, "Fu fondata nel 1882 dal sacerdote lucerino Padre Angelo Cuomo per assistere i giovani bisognosi."),
      q("opera-san-giuseppe", 2, "Qual era la missione principale dell'Opera San Giuseppe fin dalla sua fondazione?", ["Accogliere orfani e ragazzi poveri offrendo istruzione e un mestiere", "Ospitare esclusivamente pellegrini di passaggio verso il Gargano", "Fungere da caserma per la guarnigione cittadina"], 0, "L'istituto nacque per dare vitto, istruzione e formazione artigiana agli orfani e ai fanciulli indigenti."),
      q("opera-san-giuseppe", 3, "In quale anno Padre Angelo Cuomo diede avvio all'Opera San Giuseppe?", ["Nel 1731", "Nel 1882", "Nel 1946"], 1, "L'opera prese avvio nel 1882, rispondendo alle gravi emergenze sociali della Lucera post-unitaria."),
      q("opera-san-giuseppe", 4, "Quale titolo riconosce la Chiesa cattolica a Padre Angelo Cuomo per le sue virtù eroiche?", ["Beato", "Cardinale", "Venerabile"], 2, "La Chiesa ha riconosciuto l'eroicità delle sue virtù dichiarandolo Venerabile."),
      q("opera-san-giuseppe", 5, "Quali laboratori artigianali caratterizzarono storicamente la formazione dei giovani nell'istituto?", ["Tipografia, falegnameria, sartoria e calzoleria", "Cantieristica navale e pesca d'altura", "Estrazione mineraria e metallurgia pesante"], 0, "I ragazzi apprendevano mestieri concreti nelle officine interne di tipografia, falegnameria, sartoria e calzoleria."),
      q("opera-san-giuseppe", 6, "In quale città nacque e operò per tutta la vita Padre Angelo Cuomo?", ["A Lucera", "A Napoli", "A Bari"], 0, "Nacque a Lucera nel 1836 e vi morì nel 1918 dopo aver dedicato l'intera esistenza ai giovani della sua città."),
      q("opera-san-giuseppe", 7, "A quale santo protettore dei lavoratori e dei padri di famiglia è intitolata l'opera?", ["San Giuseppe", "San Giacomo Maggiore", "San Giusto"], 0, "Padre Angelo Cuomo affidò l'istituto alla protezione di San Giuseppe, modello di padre e lavoratore."),
      q("opera-san-giuseppe", 8, "In quale area del centro storico di Lucera sorge il complesso dell'Opera San Giuseppe?", ["Sulla cima del Colle Albano", "Lungo il torrente Celone", "Nell'area storica adiacente a San Domenico"], 2, "L'istituto trovò sede stabile negli spazi dell'ex complesso conventuale accanto a San Domenico."),
      q("opera-san-giuseppe", 9, "Oltre ai mestieri artigiani, quale disciplina artistica aveva un ruolo importante nell'educazione dei ragazzi?", ["La musica e la banda dell'istituto", "La scultura su marmo di Carrara", "La pittura ad affresco"], 0, "Lo studio della musica affiancava l'alfabetizzazione e il lavoro nei laboratori."),
      q("opera-san-giuseppe", 10, "Che cosa rappresenta oggi l'Opera San Giuseppe nella memoria civile di Lucera?", ["Una testimonianza fondamentale di carità, riscatto sociale ed educazione", "Un antico anfiteatro di età augustea", "La sede storica del Parlamento del Regno"], 0, "Rappresenta una delle pagine più significative della storia sociale ed educativa lucerina tra Otto e Novecento."),
    ],
    photo: commons("opera-san-giuseppe", "Opera San Giuseppe e Padre Angelo Cuomo a Lucera", "Autore locale", "Pubblico dominio", undefined, "opera-san-giuseppe.jpg"),
  }),
];

const byPoi = new Map(luceraContent.map((c) => [c.poiId, c]));

/** The content of a place, or undefined if none was written. */
export function luceraContentFor(poiId: string): PoiContent | undefined {
  return byPoi.get(poiId);
}

/** The same content as a map, for deriveProgress. */
export const luceraContentById: ReadonlyMap<string, PoiContent> = byPoi;
