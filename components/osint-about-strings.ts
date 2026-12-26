import type { Locale } from "@/lib/i18n";

/**
 * Copy for the About and methodology drawer. It is deliberately separate from
 * `lib/dictionaries.ts` so the canonical layer dictionary stays exactly as the
 * feed contract expects. Every string exists in all seven locales.
 *
 * Claims here describe what the code actually does: server-side feed proxying,
 * an in-memory cache, no database, and optional analytics that stay off unless
 * a build supplies an identifier.
 */
export type AboutStrings = {
  open: string;
  title: string;
  close: string;
  introTitle: string;
  introBody: string;
  maintainerTitle: string;
  maintainerBody: string;
  useCasesTitle: string;
  useCases: { title: string; body: string }[];
  snapshotTitle: string;
  snapshotBody: string;
  /** `{time}`, `{observations}` and `{layers}` are replaced at render time. */
  snapshotCaptured: string;
  snapshotNone: string;
  methodTitle: string;
  methodBody: string;
  healthTitle: string;
  healthIntro: string;
  healthLegend: string;
  healthIntegration: string;
  healthObservations: string;
  healthLast: string;
  healthLayer: string;
  healthProvider: string;
  healthReachable: string;
  healthFailing: string;
  healthUnconfigured: string;
  healthExcluded: string;
  healthPending: string;
  healthHasData: string;
  healthNoData: string;
  healthNone: string;
  scopeTitle: string;
  scopeBody: string;
  licenceTitle: string;
  licenceBody: string;
  dataTitle: string;
  dataItems: string[];
  cadenceTitle: string;
  cadenceBody: string;
  authorisationTitle: string;
  authorisationBody: string;
  misuseTitle: string;
  misuseBody: string;
  healthUnavailableLink: string;
  sourceNote: string;
  docsLink: string;
  privacyLink: string;
  aupLink: string;
};

export const aboutStrings: Record<Locale, AboutStrings> = {
  "en": {
    "open": "About & method",
    "title": "About this platform",
    "close": "Close",
    "introTitle": "What this is",
    "introBody": "An independent Open Source Intelligence platform that places public observations from open sources on one globe. It shows the source, state and freshness of every layer, and it draws nothing that a source did not report.",
    "maintainerTitle": "Who maintains it",
    "maintainerBody": "Andrew Aliela builds and maintains this as independent work, separate from any company product. It is not operated by any company or product. Questions, corrections and source suggestions are welcome by email.",
    "useCasesTitle": "What it is used for",
    "useCases": [
      {
        "title": "Investigative journalism and source verification",
        "body": "Check where an event is reported, compare it with an independent source, and keep the provider and collection time attached to every observation."
      },
      {
        "title": "Humanitarian logistics and situational awareness",
        "body": "See earthquakes, fires, severe weather, outages and transport activity together before planning a route or a response."
      },
      {
        "title": "Supply chain and infrastructure risk monitoring",
        "body": "Watch mapped infrastructure, ports, aviation and shipping activity against hazards and disruption reports."
      }
    ],
    "snapshotTitle": "Demonstration snapshot",
    "snapshotBody": "When the page opens, layers show a capture bundled with this build and taken from the same public sources. It is labelled and time-stamped, and live feeds replace it layer by layer as they connect. It is never presented as a live reading. A capture is reused for at most 14 days; after that the build attempts a fresh one, and keeps the existing file if the sources are unreachable.",
    "snapshotCaptured": "Captured {time} UTC: {observations} observations across {layers} layers, capped per layer.",
    "snapshotNone": "This build has no demonstration capture. Layers stay empty until a live source returns observations.",
    "methodTitle": "Method and sources",
    "methodBody": "Each marker comes from the provider named on its layer. Missing positions are not interpolated and an empty layer is never filled with substitute records. The table below lists every layer with its provider, current state, observations and last successful collection.",
    "healthTitle": "Health",
    "healthIntro": "Integration health says whether the provider answered. Observation availability says whether it returned data. One unreachable provider is not a platform outage.",
    "healthLegend": "Every listed layer is implemented. Integration state is reachable, failing, not configured, excluded (licensing) or pending. Observation availability is separate: data or empty.",
    "healthIntegration": "Integration",
    "healthObservations": "Observations",
    "healthLast": "Last collection",
    "healthLayer": "Layer",
    "healthProvider": "Provider",
    "healthReachable": "Reachable",
    "healthFailing": "Failing",
    "healthUnconfigured": "Not configured",
    "healthExcluded": "Excluded (licensing)",
    "healthPending": "Pending",
    "healthHasData": "Has data",
    "healthNoData": "No data",
    "healthNone": "None yet",
    "scopeTitle": "Coverage and operating scope",
    "scopeBody": "Coverage reflects what each public provider returns in the current view. Aircraft availability depends on the public ADS-B network; maritime AIS can show no vessels while a stream is connected; satellite positions derive from propagated orbital elements; static reference layers carry a fixed reference date and are labelled REFERENCE; camera points are catalogue locations rather than fields of view. When WebGL is unavailable, the map area shows a status panel while the layer list remains available.",
    "licenceTitle": "Licensing and basemap terms",
    "licenceBody": "The site code is MIT licensed, copyright Andrew Aliela, and the LICENSE file is in the repository. Third-party datasets keep their own licences and attribution: OpenStreetMap and OpenInfraMap (ODbL 1.0), Natural Earth (public domain), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) and abuse.ch (CC0 where stated). The satellite basemap is NASA GIBS Blue Marble Level 8, credited to NASA. Only openly licensed or public-domain datasets are part of the public catalogue.",
    "dataTitle": "Data handling",
    "dataItems": [
      "Feeds are requested by this site's server and passed to your browser. Provider credentials stay on the server and never reach the page.",
      "No account, advertising identifier or tracking cookie is created. Your language choice is stored in your browser only.",
      "Observations are not stored in a database. Feed responses are held in memory for a short per-layer cache and are lost when the process restarts.",
      "This site loads a first-party telemetry script that sends page views without query strings, Web Vitals and script errors to metrics.raven-innovations-ltd.com only when your browser does not send Do Not Track. It sets no cookies, stores nothing in your browser, sends no identifier, and never runs on legal pages. Vitals are kept 30 days and error groups 90 days.",
      "Public request handlers are rate limited per source address. Requests above the limit receive HTTP 429 with Retry-After.",
      "Only public observations are shown. Camera frames, where a source publishes them, are relayed through this site and not recorded."
    ],
    "cadenceTitle": "Update cadence",
    "cadenceBody": "Each layer refreshes at its own cadence, from about one minute for transport and seismic data to once a day for static reference layers. The clock in the status bar is UTC.",
    "authorisationTitle": "Stay within your authority",
    "authorisationBody": "This view shows public observations, not permission. Collect and investigate only where you are lawfully authorised to do so.",
    "misuseTitle": "Report misuse or concerns",
    "misuseBody": "Concerns about use of this page? Email",
    "healthUnavailableLink": "{n} unavailable integrations · open health view",
    "sourceNote": "Observations © their respective providers · Imagery: NASA GIBS Blue Marble · Map © OpenFreeMap / OpenMapTiles, data © OpenStreetMap contributors · MapLibre GL JS (BSD-3)",
    "docsLink": "How the view works",
    "privacyLink": "Privacy",
    "aupLink": "Acceptable use"
  },
  "sw": {
    "open": "Kuhusu na mbinu",
    "title": "Kuhusu jukwaa hili",
    "close": "Funga",
    "introTitle": "Hii ni nini",
    "introBody": "Jukwaa huru la Open Source Intelligence linaloweka taarifa za umma kutoka vyanzo wazi kwenye globu moja. Linaonyesha chanzo, hali na ubichi wa kila safu, na haliweki kitu ambacho chanzo hakikiripoti.",
    "maintainerTitle": "Nani anaisimamia",
    "maintainerBody": "Andrew Aliela anaijenga na kuisimamia kama kazi huru, tofauti na bidhaa yoyote ya kampuni. Haiendeshwi na kampuni yoyote wala bidhaa yoyote. Maswali, marekebisho na mapendekezo ya vyanzo yanakaribishwa kwa barua pepe.",
    "useCasesTitle": "Inatumika kwa nini",
    "useCases": [
      {
        "title": "Uandishi wa uchunguzi na uthibitisho wa vyanzo",
        "body": "Angalia mahali tukio linaporipotiwa, linganisha na chanzo huru, na uweke mtoa taarifa na muda wa ukusanyaji kwenye kila taarifa."
      },
      {
        "title": "Ugavi wa kibinadamu na ufahamu wa hali",
        "body": "Ona matetemeko, moto, hali mbaya ya hewa, kukatika kwa huduma na shughuli za usafiri pamoja kabla ya kupanga njia au mwitikio."
      },
      {
        "title": "Ufuatiliaji wa hatari za ugavi na miundombinu",
        "body": "Fuatilia miundombinu iliyopangwa, bandari, anga na usafiri wa baharini dhidi ya majanga na ripoti za usumbufu."
      }
    ],
    "snapshotTitle": "Picha ya maonyesho",
    "snapshotBody": "Ukurasa unapofunguka, safu zinaonyesha picha iliyojumuishwa kwenye toleo hili na kuchukuliwa kutoka vyanzo hivyo vya umma. Ina lebo na muda, na vyanzo hai vinaichukua nafasi safu kwa safu vinapounganishwa. Kamwe haionyeshwi kama taarifa hai. Picha hutumika kwa siku 14 zaidi; baada ya hapo build hujaribu kupata mpya, na huhifadhi faili iliyopo vyanzo visipopatikana.",
    "snapshotCaptured": "Ilichukuliwa {time} UTC: taarifa {observations} katika safu {layers}, kwa kikomo kwa kila safu.",
    "snapshotNone": "Toleo hili halina picha ya maonyesho. Safu zinabaki tupu hadi chanzo hai kirudishe taarifa.",
    "methodTitle": "Mbinu na vyanzo",
    "methodBody": "Kila alama inatoka kwa mtoa taarifa aliyetajwa kwenye safu yake. Nafasi zisizopo hazikadiriwi na safu tupu haijazwi na taarifa mbadala. Jedwali hapa chini linaonyesha kila safu, mtoa taarifa, hali ya sasa, taarifa na muda wa mwisho wa ukusanyaji.",
    "healthTitle": "Afya",
    "healthIntro": "Afya ya muunganisho inasema kama mtoa taarifa alijibu. Upatikanaji wa taarifa unasema kama alirudisha data. Mtoa taarifa mmoja asiyefikika si kukatika kwa jukwaa lote.",
    "healthLegend": "Kila safu iliyoorodheshwa imetekelezwa. Hali ya muunganisho ni inafikika, inashindikana, haijasanidiwa, imetengwa (leseni) au inasubiri. Upatikanaji wa taarifa ni tofauti: data au tupu.",
    "healthIntegration": "Muunganisho",
    "healthObservations": "Taarifa",
    "healthLast": "Ukusanyaji wa mwisho",
    "healthLayer": "Safu",
    "healthProvider": "Mtoa taarifa",
    "healthReachable": "Inafikika",
    "healthFailing": "Inashindikana",
    "healthUnconfigured": "Haijasanidiwa",
    "healthExcluded": "Imetengwa (leseni)",
    "healthPending": "Inasubiri",
    "healthHasData": "Ina data",
    "healthNoData": "Hakuna data",
    "healthNone": "Bado hakuna",
    "scopeTitle": "Upeo na mfumo wa uendeshaji",
    "scopeBody": "Upeo unaonyesha kile ambacho kila mtoa taarifa wa umma anarudisha katika mtazamo wa sasa. Upatikanaji wa ndege hutegemea mtandao wa umma wa ADS-B; AIS ya baharini inaweza kuonyesha hakuna meli hata mtiririko ukiwa umeunganishwa; nafasi za satelaiti zinatokana na vipengele vya obiti; safu za marejeleo tuli zina tarehe maalum ya marejeleo na zimewekewa lebo REJEA; pointi za kamera ni maeneo ya katalogi si sehemu za mtazamo. WebGL isipopatikana, eneo la ramani linaonyesha paneli ya hali na orodha ya safu inabaki.",
    "licenceTitle": "Leseni na masharti ya ramani",
    "licenceBody": "Msimbo wa tovuti ni wa leseni ya MIT, hakimiliki Andrew Aliela, na faili ya LICENSE iko kwenye hazina. Hifadhidata za wahusika wengine zina leseni na utambulisho wake: OpenStreetMap na OpenInfraMap (ODbL 1.0), Natural Earth (huru), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) na abuse.ch (CC0 inapoelezwa). Ramani ya satelaiti ni NASA GIBS Blue Marble Level 8, ikitolewa kwa NASA. Ni seti za data zenye leseni ya wazi au za umma pekee zilizo kwenye katalogi ya umma.",
    "dataTitle": "Utunzaji wa data",
    "dataItems": [
      "Vyanzo vinaombwa na seva ya tovuti hii na kupelekwa kwenye kivinjari chako. Vitambulisho vya watoa taarifa vinabaki kwenye seva na havifikii ukurasa.",
      "Hakuna akaunti, kitambulisho cha matangazo au kiki ya ufuatiliaji inayoundwa. Chaguo lako la lugha linahifadhiwa kwenye kivinjari chako pekee.",
      "Taarifa hazihifadhiwi kwenye hifadhidata. Majibu ya vyanzo yanashikiliwa kwenye kumbukumbu kwa muda mfupi kwa kila safu na hupotea mchakato unapoanza upya.",
      "Tovuti hii hupakia script ya telemetry ya wahusika wa kwanza inayotuma michango ya kurasa bila sehemu za hoja, Vitals za wavuti na makosa ya script kwa metrics.raven-innovations-ltd.com wakati kivinjari chako hakikutuma Do Not Track pekee. Haiweki cookies, haihifadhi kitu kwenye kivinjari chako, haitumi kitambulisho, na haiendeshwi kwenye kurasa za kisheria. Vitals huhifadhiwa siku 30 na makosa siku 90.",
      "Vituo vya maombi ya umma hudhibitiwa kwa anwani ya chanzo. Maombi yanayozidi kikomo hurudisha HTTP 429 na Retry-After.",
      "Taarifa za umma pekee zinaonyeshwa. Picha za kamera, pale chanzo kinapochapisha, zinapitishwa kupitia tovuti hii na hazirekodiwi."
    ],
    "cadenceTitle": "Mzunguko wa masasisho",
    "cadenceBody": "Kila safu inasasishwa kwa mzunguko wake, kuanzia takriban dakika moja kwa data ya usafiri na mitetemeko hadi mara moja kwa siku kwa safu za marejeleo tuli. Saa kwenye upau wa hali ni UTC.",
    "authorisationTitle": "Baki ndani ya mamlaka yako",
    "authorisationBody": "Mtazamo huu unaonyesha taarifa za umma, si ruhusa. Kusanya na kuchunguza tu pale unapoidhinishwa kisheria kufanya hivyo.",
    "misuseTitle": "Ripoti matumizi mabaya au wasiwasi",
    "misuseBody": "Una wasiwasi kuhusu matumizi ya ukurasa huu? Tuma barua pepe kwa",
    "healthUnavailableLink": "{n} miunganisho haipatikani · fungua mwonekano wa afya",
    "sourceNote": "Taarifa © watoa taarifa husika · Picha: NASA GIBS Blue Marble · Ramani © OpenFreeMap / OpenMapTiles, data © wachangiaji wa OpenStreetMap · MapLibre GL JS (BSD-3)",
    "docsLink": "Jinsi mtazamo unavyofanya kazi",
    "privacyLink": "Faragha",
    "aupLink": "Matumizi yanayokubalika"
  },
  "fr": {
    "open": "À propos et méthode",
    "title": "À propos de cette plateforme",
    "close": "Fermer",
    "introTitle": "Ce que c'est",
    "introBody": "Une plateforme indépendante de renseignement de sources ouvertes qui place des observations publiques issues de sources ouvertes sur un seul globe. Elle indique la source, l'état et la fraîcheur de chaque couche, et ne dessine rien qu'une source n'ait rapporté.",
    "maintainerTitle": "Qui la maintient",
    "maintainerBody": "Andrew Aliela la construit et la maintient comme un travail indépendant, distinct de tout produit d'entreprise. Elle n'est exploitée par aucune entreprise ni aucun produit. Questions, corrections et suggestions de sources sont bienvenues par courriel.",
    "useCasesTitle": "À quoi elle sert",
    "useCases": [
      {
        "title": "Journalisme d'investigation et vérification des sources",
        "body": "Vérifiez où un événement est signalé, comparez-le avec une source indépendante et gardez le fournisseur et l'heure de collecte attachés à chaque observation."
      },
      {
        "title": "Logistique humanitaire et connaissance de la situation",
        "body": "Voyez ensemble séismes, incendies, météo sévère, pannes et activité des transports avant de planifier un itinéraire ou une réponse."
      },
      {
        "title": "Surveillance des risques de chaîne d'approvisionnement et d'infrastructure",
        "body": "Suivez les infrastructures cartographiées, les ports, l'aviation et la navigation face aux aléas et aux signalements de perturbation."
      }
    ],
    "snapshotTitle": "Instantané de démonstration",
    "snapshotBody": "À l'ouverture, les couches affichent une capture intégrée à cette version et prise auprès des mêmes sources publiques. Elle est étiquetée et horodatée, et les flux en direct la remplacent couche par couche à mesure qu'ils se connectent. Elle n'est jamais présentée comme une lecture en direct. Une capture est réutilisée pendant au plus 14 jours ; ensuite, la compilation tente d'en prendre une nouvelle et conserve le fichier existant si les sources sont injoignables.",
    "snapshotCaptured": "Capturé le {time} UTC : {observations} observations sur {layers} couches, plafonnées par couche.",
    "snapshotNone": "Cette version n'a pas de capture de démonstration. Les couches restent vides jusqu'à ce qu'une source en direct renvoie des observations.",
    "methodTitle": "Méthode et sources",
    "methodBody": "Chaque marqueur vient du fournisseur nommé sur sa couche. Les positions manquantes ne sont pas interpolées et une couche vide n'est jamais remplie de données de substitution. Le tableau ci-dessous liste chaque couche avec son fournisseur, son état, ses observations et sa dernière collecte réussie.",
    "healthTitle": "Santé",
    "healthIntro": "La santé de l'intégration indique si le fournisseur a répondu. La disponibilité des observations indique s'il a renvoyé des données. Un fournisseur injoignable n'est pas une panne de la plateforme.",
    "healthLegend": "Chaque couche listée est implémentée. L'état d'intégration est joignable, en échec, non configuré, exclu (licence) ou en attente. La disponibilité des observations est distincte : données ou vide.",
    "healthIntegration": "Intégration",
    "healthObservations": "Observations",
    "healthLast": "Dernière collecte",
    "healthLayer": "Couche",
    "healthProvider": "Fournisseur",
    "healthReachable": "Joignable",
    "healthFailing": "En échec",
    "healthUnconfigured": "Non configuré",
    "healthExcluded": "Exclu (licence)",
    "healthPending": "En attente",
    "healthHasData": "A des données",
    "healthNoData": "Aucune donnée",
    "healthNone": "Aucune pour l'instant",
    "scopeTitle": "Couverture et périmètre de fonctionnement",
    "scopeBody": "La couverture reflète ce que chaque fournisseur public renvoie dans la vue actuelle. La disponibilité des aéronefs dépend du réseau ADS-B public ; l'AIS maritime peut ne signaler aucun navire même lorsqu'un flux est connecté ; les positions satellites dérivent des éléments orbitaux propagés ; les couches de référence statiques portent une date de référence fixe et sont étiquetées RÉFÉRENCE ; les points de caméra sont des emplacements de catalogue et non des champs de vision. Si WebGL est indisponible, la zone de carte affiche un panneau d'état et la liste des couches reste disponible.",
    "licenceTitle": "Licences et conditions du fond de carte",
    "licenceBody": "Le code du site est sous licence MIT, copyright Andrew Aliela, et le fichier LICENSE est dans le dépôt. Les jeux de données tiers gardent leurs propres licences : OpenStreetMap et OpenInfraMap (ODbL 1.0), Natural Earth (domaine public), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) et abuse.ch (CC0 lorsque indiqué). Le fond satellite est NASA GIBS Blue Marble niveau 8, crédité à la NASA. Seuls des jeux de données ouverts ou du domaine public font partie du catalogue public.",
    "dataTitle": "Traitement des données",
    "dataItems": [
      "Les flux sont demandés par le serveur de ce site puis transmis à votre navigateur. Les identifiants fournisseurs restent sur le serveur et n'atteignent jamais la page.",
      "Aucun compte, identifiant publicitaire ou cookie de suivi n'est créé. Votre choix de langue reste dans votre navigateur.",
      "Les observations ne sont pas stockées en base. Les réponses sont gardées brièvement en mémoire par couche et disparaissent au redémarrage.",
      "Ce site charge un script de télémétrie interne qui envoie les pages vues sans chaîne de requête, les Web Vitals et les erreurs de script à metrics.raven-innovations-ltd.com uniquement si votre navigateur n'envoie pas Do Not Track. Il ne dépose aucun cookie, ne stocke rien dans votre navigateur, n'envoie aucun identifiant et ne s'exécute jamais sur les pages légales. Les Vitals sont conservés 30 jours et les erreurs 90 jours.",
      "Les points d'entrée publics sont limités par adresse source. Au-delà de la limite, la réponse est HTTP 429 avec Retry-After.",
      "Seules des observations publiques sont affichées. Les images de caméra, lorsqu'une source les publie, sont relayées sans être enregistrées."
    ],
    "cadenceTitle": "Rythme de mise à jour",
    "cadenceBody": "Chaque couche s'actualise à son propre rythme, d'environ une minute pour les transports et les séismes à une fois par jour pour les couches de référence statiques. L'horloge de la barre d'état est en UTC.",
    "authorisationTitle": "Restez dans votre autorité",
    "authorisationBody": "Cette vue montre des observations publiques, pas une autorisation. Ne collectez et n'enquêtez que là où vous y êtes légalement autorisé.",
    "misuseTitle": "Signaler un usage abusif",
    "misuseBody": "Des inquiétudes sur l'utilisation de cette page ? Écrivez à",
    "healthUnavailableLink": "{n} intégrations indisponibles · ouvrir l'état de santé",
    "sourceNote": "Observations © leurs fournisseurs respectifs · Imagerie : NASA GIBS Blue Marble · Carte © OpenFreeMap / OpenMapTiles, données © contributeurs OpenStreetMap · MapLibre GL JS (BSD-3)",
    "docsLink": "Comment fonctionne la vue",
    "privacyLink": "Confidentialité",
    "aupLink": "Utilisation acceptable"
  },
  "es": {
    "open": "Acerca de y método",
    "title": "Acerca de esta plataforma",
    "close": "Cerrar",
    "introTitle": "Qué es esto",
    "introBody": "Una plataforma independiente de inteligencia de fuentes abiertas que coloca observaciones públicas de fuentes abiertas en un solo globo. Muestra la fuente, el estado y la frescura de cada capa, y no dibuja nada que una fuente no haya informado.",
    "maintainerTitle": "Quién la mantiene",
    "maintainerBody": "Andrew Aliela la construye y mantiene como trabajo independiente, separado de cualquier producto de empresa. No la opera ninguna empresa ni producto. Las preguntas, correcciones y sugerencias de fuentes son bienvenidas por correo electrónico.",
    "useCasesTitle": "Para qué se usa",
    "useCases": [
      {
        "title": "Periodismo de investigación y verificación de fuentes",
        "body": "Compruebe dónde se informa un evento, compárelo con una fuente independiente y mantenga el proveedor y la hora de recolección junto a cada observación."
      },
      {
        "title": "Logística humanitaria y conciencia situacional",
        "body": "Vea juntos terremotos, incendios, clima severo, cortes y actividad de transporte antes de planificar una ruta o una respuesta."
      },
      {
        "title": "Vigilancia de riesgos de suministro e infraestructura",
        "body": "Siga la infraestructura cartografiada, los puertos, la aviación y el transporte marítimo frente a peligros e informes de interrupción."
      }
    ],
    "snapshotTitle": "Instantánea de demostración",
    "snapshotBody": "Al abrir la página, las capas muestran una captura incluida en esta compilación y tomada de las mismas fuentes públicas. Está etiquetada y fechada, y los flujos en vivo la sustituyen capa por capa a medida que se conectan. Nunca se presenta como una lectura en vivo. Una captura se reutiliza como máximo 14 días; después, la compilación intenta obtener una nueva y conserva el archivo existente si las fuentes no responden.",
    "snapshotCaptured": "Capturada el {time} UTC: {observations} observaciones en {layers} capas, con límite por capa.",
    "snapshotNone": "Esta compilación no incluye una captura de demostración. Las capas quedan vacías hasta que una fuente en vivo devuelva observaciones.",
    "methodTitle": "Método y fuentes",
    "methodBody": "Cada marcador proviene del proveedor nombrado en su capa. Las posiciones faltantes no se interpolan y una capa vacía nunca se rellena con registros sustitutos. La tabla siguiente enumera cada capa con su proveedor, estado actual, observaciones y última recolección correcta.",
    "healthTitle": "Salud",
    "healthIntro": "La salud de la integración indica si el proveedor respondió. La disponibilidad de observaciones indica si devolvió datos. Un proveedor inalcanzable no es una caída de la plataforma.",
    "healthLegend": "Cada capa listada está implementada. El estado de integración es accesible, con fallos, sin configurar, excluido (licencia) o pendiente. La disponibilidad de observaciones es distinta: datos o vacío.",
    "healthIntegration": "Integración",
    "healthObservations": "Observaciones",
    "healthLast": "Última recolección",
    "healthLayer": "Capa",
    "healthProvider": "Proveedor",
    "healthReachable": "Accesible",
    "healthFailing": "Con fallos",
    "healthUnconfigured": "Sin configurar",
    "healthExcluded": "Excluido (licencia)",
    "healthPending": "Pendiente",
    "healthHasData": "Con datos",
    "healthNoData": "Sin datos",
    "healthNone": "Aún ninguna",
    "scopeTitle": "Cobertura y alcance operativo",
    "scopeBody": "La cobertura refleja lo que devuelve cada proveedor público en la vista actual. La disponibilidad de aeronaves depende de la red pública ADS-B; el AIS marítimo puede no informar de buques aunque haya una conexión activa; las posiciones de satélites derivan de elementos orbitales propagados; las capas de referencia estáticas llevan una fecha fija y se etiquetan REFERENCIA; los puntos de cámara son ubicaciones de catálogo, no campos de visión. Si WebGL no está disponible, el área del mapa muestra un panel de estado y la lista de capas sigue disponible.",
    "licenceTitle": "Licencias y condiciones del mapa base",
    "licenceBody": "El código del sitio tiene licencia MIT, copyright Andrew Aliela, y el archivo LICENSE está en el repositorio. Los conjuntos de datos de terceros conservan sus propias licencias: OpenStreetMap y OpenInfraMap (ODbL 1.0), Natural Earth (dominio público), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) y abuse.ch (CC0 cuando se indica). El mapa base satelital es NASA GIBS Blue Marble nivel 8, acreditado a NASA. Solo los conjuntos de datos de licencia abierta o de dominio público forman parte del catálogo público.",
    "dataTitle": "Tratamiento de datos",
    "dataItems": [
      "Los flujos los solicita el servidor de este sitio y se pasan a su navegador. Las credenciales de proveedores quedan en el servidor y nunca llegan a la página.",
      "No se crea cuenta, identificador publicitario ni cookie de seguimiento. Su elección de idioma se guarda solo en su navegador.",
      "Las observaciones no se guardan en una base de datos. Las respuestas se mantienen brevemente en memoria por capa y se pierden al reiniciar.",
      "Este sitio carga un script de telemetría propio que envía vistas de página sin cadena de consulta, Web Vitals y errores de script a metrics.raven-innovations-ltd.com solo cuando su navegador no envía Do Not Track. No usa cookies, no guarda nada en su navegador, no envía identificadores y nunca se ejecuta en páginas legales. Los Vitals se guardan 30 días y los errores 90 días.",
      "Los puntos de entrada públicos están limitados por dirección de origen. Por encima del límite se responde HTTP 429 con Retry-After.",
      "Solo se muestran observaciones públicas. Las imágenes de cámara, cuando una fuente las publica, se retransmiten sin grabarse."
    ],
    "cadenceTitle": "Frecuencia de actualización",
    "cadenceBody": "Cada capa se actualiza a su propio ritmo, desde aproximadamente un minuto para transporte y sismos hasta una vez al día para capas de referencia estáticas. El reloj de la barra de estado está en UTC.",
    "authorisationTitle": "Permanezca dentro de su autoridad",
    "authorisationBody": "Esta vista muestra observaciones públicas, no permiso. Recolecte e investigue solo donde esté legalmente autorizado.",
    "misuseTitle": "Informar de un uso indebido",
    "misuseBody": "¿Le preocupa el uso de esta página? Escriba a",
    "healthUnavailableLink": "{n} integraciones no disponibles · abrir la vista de salud",
    "sourceNote": "Observaciones © sus respectivos proveedores · Imagen: NASA GIBS Blue Marble · Mapa © OpenFreeMap / OpenMapTiles, datos © colaboradores de OpenStreetMap · MapLibre GL JS (BSD-3)",
    "docsLink": "Cómo funciona la vista",
    "privacyLink": "Privacidad",
    "aupLink": "Uso aceptable"
  },
  "de": {
    "open": "Über und Methode",
    "title": "Über diese Plattform",
    "close": "Schließen",
    "introTitle": "Was das ist",
    "introBody": "Eine unabhängige Open-Source-Intelligence-Plattform, die öffentliche Beobachtungen aus offenen Quellen auf einem Globus zeigt. Sie nennt Quelle, Status und Aktualität jeder Ebene und zeichnet nichts, was eine Quelle nicht gemeldet hat.",
    "maintainerTitle": "Wer sie betreibt",
    "maintainerBody": "Andrew Aliela baut und betreibt sie als unabhängige Arbeit, getrennt von jedem Unternehmensprodukt. Sie wird von keinem Unternehmen und keinem Produkt betrieben. Fragen, Korrekturen und Quellenvorschläge sind per E-Mail willkommen.",
    "useCasesTitle": "Wofür sie genutzt wird",
    "useCases": [
      {
        "title": "Investigativer Journalismus und Quellenprüfung",
        "body": "Prüfen Sie, wo ein Ereignis gemeldet wird, vergleichen Sie es mit einer unabhängigen Quelle und behalten Sie Anbieter und Erfassungszeit an jeder Beobachtung."
      },
      {
        "title": "Humanitäre Logistik und Lagebild",
        "body": "Sehen Sie Erdbeben, Brände, Unwetter, Ausfälle und Verkehrsaktivität zusammen, bevor Sie eine Route oder eine Reaktion planen."
      },
      {
        "title": "Risikoüberwachung für Lieferketten und Infrastruktur",
        "body": "Beobachten Sie kartierte Infrastruktur, Häfen, Luftfahrt und Schifffahrt im Verhältnis zu Gefahren und Störungsmeldungen."
      }
    ],
    "snapshotTitle": "Demonstrations-Snapshot",
    "snapshotBody": "Beim Öffnen zeigen die Ebenen eine mit diesem Build gebündelte Aufnahme aus denselben öffentlichen Quellen. Sie ist gekennzeichnet und zeitgestempelt, und Live-Feeds ersetzen sie Ebene für Ebene, sobald sie verbinden. Sie wird nie als Live-Messung dargestellt. Eine Aufnahme wird höchstens 14 Tage wiederverwendet; danach versucht der Build eine neue und behält die vorhandene Datei, wenn die Quellen nicht erreichbar sind.",
    "snapshotCaptured": "Aufgenommen am {time} UTC: {observations} Beobachtungen in {layers} Ebenen, je Ebene begrenzt.",
    "snapshotNone": "Dieser Build enthält keine Demonstrationsaufnahme. Die Ebenen bleiben leer, bis eine Live-Quelle Beobachtungen liefert.",
    "methodTitle": "Methode und Quellen",
    "methodBody": "Jeder Marker stammt vom Anbieter, der auf seiner Ebene genannt wird. Fehlende Positionen werden nicht interpoliert und eine leere Ebene wird nie mit Ersatzdaten gefüllt. Die Tabelle unten nennt jede Ebene mit Anbieter, aktuellem Status, Beobachtungen und letzter erfolgreicher Erfassung.",
    "healthTitle": "Zustand",
    "healthIntro": "Die Integrationsgesundheit sagt, ob der Anbieter geantwortet hat. Die Beobachtungsverfügbarkeit sagt, ob er Daten geliefert hat. Ein nicht erreichbarer Anbieter ist kein Ausfall der Plattform.",
    "healthLegend": "Jede gelistete Ebene ist implementiert. Der Integrationszustand ist erreichbar, fehlschlagend, nicht konfiguriert, ausgeschlossen (Lizenz) oder ausstehend. Die Beobachtungsverfügbarkeit ist getrennt: Daten oder leer.",
    "healthIntegration": "Integration",
    "healthObservations": "Beobachtungen",
    "healthLast": "Letzte Erfassung",
    "healthLayer": "Ebene",
    "healthProvider": "Anbieter",
    "healthReachable": "Erreichbar",
    "healthFailing": "Fehlschlagend",
    "healthUnconfigured": "Nicht konfiguriert",
    "healthExcluded": "Ausgeschlossen (Lizenz)",
    "healthPending": "Ausstehend",
    "healthHasData": "Mit Daten",
    "healthNoData": "Ohne Daten",
    "healthNone": "Noch keine",
    "scopeTitle": "Abdeckung und Betriebsumfang",
    "scopeBody": "Die Abdeckung gibt wieder, was jeder öffentliche Anbieter in der aktuellen Ansicht liefert. Die Verfügbarkeit von Flugzeugen hängt vom öffentlichen ADS-B-Netz ab; maritimes AIS kann bei aktiver Verbindung keine Schiffe melden; Satellitenpositionen stammen aus fortgepflanzten Bahnelementen; statische Referenzschichten tragen ein festes Referenzdatum und sind als REFERENZ gekennzeichnet; Kamerapunkte sind Katalogstandorte und keine Sichtfelder. Ohne WebGL zeigt der Kartenbereich ein Statusfeld, und die Ebenenliste bleibt verfügbar.",
    "licenceTitle": "Lizenzen und Bedingungen der Basiskarte",
    "licenceBody": "Der Website-Code ist MIT-lizenziert, Copyright Andrew Aliela, die LICENSE-Datei liegt im Repository. Datensätze Dritter behalten ihre eigenen Lizenzen: OpenStreetMap und OpenInfraMap (ODbL 1.0), Natural Earth (gemeinfrei), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) und abuse.ch (CC0 wo angegeben). Die Satellitenbasis ist NASA GIBS Blue Marble Level 8 mit NASA-Nennung. Nur offen lizenzierte oder gemeinfreie Datensätze sind Teil des öffentlichen Katalogs.",
    "dataTitle": "Umgang mit Daten",
    "dataItems": [
      "Feeds werden vom Server dieser Seite abgerufen und an Ihren Browser übergeben. Provider-Zugangsdaten bleiben auf dem Server.",
      "Es werden kein Konto, keine Werbe-ID und kein Tracking-Cookie erstellt. Ihre Sprachwahl bleibt in Ihrem Browser.",
      "Beobachtungen werden nicht in einer Datenbank gespeichert. Antworten liegen kurz pro Schicht im Speicher und gehen beim Neustart verloren.",
      "Diese Seite lädt ein eigenes Telemetrie-Skript, das Seitenaufrufe ohne Abfrageparameter, Web Vitals und Skriptfehler an metrics.raven-innovations-ltd.com sendet, nur wenn Ihr Browser kein Do Not Track sendet. Es setzt keine Cookies, speichert nichts in Ihrem Browser, sendet keine Kennung und läuft nie auf rechtlichen Seiten. Vitals werden 30 Tage, Fehler 90 Tage aufbewahrt.",
      "Öffentliche Endpunkte sind pro Quelladresse begrenzt. Über dem Limit antwortet der Dienst mit HTTP 429 und Retry-After.",
      "Nur öffentliche Beobachtungen werden gezeigt. Kamerabilder werden, wo eine Quelle sie veröffentlicht, weitergeleitet und nicht aufgezeichnet."
    ],
    "cadenceTitle": "Aktualisierungsrhythmus",
    "cadenceBody": "Jede Ebene aktualisiert in ihrem eigenen Rhythmus, von etwa einer Minute für Verkehr und Seismik bis zu einmal täglich für statische Referenzebenen. Die Uhr in der Statusleiste zeigt UTC.",
    "authorisationTitle": "Bleiben Sie in Ihrer Befugnis",
    "authorisationBody": "Diese Ansicht zeigt öffentliche Beobachtungen, keine Erlaubnis. Erfassen und untersuchen Sie nur, wo Sie rechtlich dazu befugt sind.",
    "misuseTitle": "Missbrauch oder Bedenken melden",
    "misuseBody": "Bedenken zur Nutzung dieser Seite? Schreiben Sie an",
    "healthUnavailableLink": "{n} nicht verfügbare Integrationen · Gesundheitsansicht öffnen",
    "sourceNote": "Beobachtungen © ihrer jeweiligen Anbieter · Bild: NASA GIBS Blue Marble · Karte © OpenFreeMap / OpenMapTiles, Daten © OpenStreetMap-Mitwirkende · MapLibre GL JS (BSD-3)",
    "docsLink": "So funktioniert die Ansicht",
    "privacyLink": "Datenschutz",
    "aupLink": "Zulässige Nutzung"
  },
  "ja": {
    "open": "概要と方法",
    "title": "この基盤について",
    "close": "閉じる",
    "introTitle": "これは何か",
    "introBody": "公開情報源の観測を一つの地球儀に表示する独立した Open Source Intelligence 基盤です。各レイヤーの情報源、状態、鮮度を示し、情報源が報告していないものは描画しません。",
    "maintainerTitle": "運営者",
    "maintainerBody": "Andrew Aliela が企業製品とは別の独立した活動として構築・運営しています。どの企業や製品も運営していません。質問、訂正、情報源の提案はメールで受け付けます。",
    "useCasesTitle": "用途",
    "useCases": [
      {
        "title": "調査報道と情報源の検証",
        "body": "出来事がどこで報告されているかを確認し、独立した情報源と比較し、各観測に提供元と収集時刻を付けたまま保持します。"
      },
      {
        "title": "人道支援の物流と状況認識",
        "body": "地震、火災、悪天候、障害、交通活動をまとめて確認してから、経路や対応を計画します。"
      },
      {
        "title": "サプライチェーンとインフラのリスク監視",
        "body": "地図化されたインフラ、港湾、航空、海運の動きを、災害や混乱の報告と照らして監視します。"
      }
    ],
    "snapshotTitle": "デモンストレーションスナップショット",
    "snapshotBody": "ページを開くと、このビルドに同梱された、同じ公開情報源から取得したキャプチャがレイヤーに表示されます。ラベルと時刻が付き、ライブフィードが接続するたびにレイヤーごとに置き換わります。ライブの観測として表示することはありません。キャプチャは最大 14 日間再利用され、その後ビルドが新しい取得を試み、情報源に到達できなければ既存のファイルを保持します。",
    "snapshotCaptured": "{time} UTC に取得: {layers} レイヤーで {observations} 件の観測。レイヤーごとに上限あり。",
    "snapshotNone": "このビルドにはデモンストレーションのキャプチャがありません。ライブ情報源が観測を返すまでレイヤーは空のままです。",
    "methodTitle": "方法と情報源",
    "methodBody": "各マーカーはそのレイヤーに記載された提供元から来ています。位置が欠けている場合は補間せず、空のレイヤーを代替データで埋めることはありません。下の表は各レイヤーの提供元、現在の状態、観測数、最後に成功した収集時刻を示します。",
    "healthTitle": "健全性",
    "healthIntro": "統合の健全性は提供元が応答したかを示します。観測の可用性はデータが返されたかを示します。一つの提供元に到達できないことは基盤全体の停止ではありません。",
    "healthLegend": "一覧の各レイヤーは実装済みです。統合状態は、到達可能、失敗、未設定、対象外（ライセンス）、待機中です。観測の可用性は別で、データありか空です。",
    "healthIntegration": "統合",
    "healthObservations": "観測",
    "healthLast": "最終収集",
    "healthLayer": "レイヤー",
    "healthProvider": "提供元",
    "healthReachable": "到達可能",
    "healthFailing": "失敗",
    "healthUnconfigured": "未設定",
    "healthExcluded": "対象外（ライセンス）",
    "healthPending": "待機中",
    "healthHasData": "データあり",
    "healthNoData": "データなし",
    "healthNone": "まだなし",
    "scopeTitle": "対象範囲と動作範囲",
    "scopeBody": "対象範囲は、現在の表示で各公開プロバイダーが返す内容を反映します。航空機の可用性は公開 ADS-B ネットワークに依存し、海上 AIS は接続中でも船舶を報告しない場合があり、衛星の位置は伝播された軌道要素に基づきます。静的参照レイヤーは固定の参照日を持ち、参照と表示されます。カメラの点はカタログ上の位置であり視野ではありません。WebGL が利用できない場合、地図領域に状態パネルが表示され、レイヤー一覧は引き続き利用できます。",
    "licenceTitle": "ライセンスと背景地図の条件",
    "licenceBody": "サイトのコードは MIT ライセンス（著作権 Andrew Aliela）で、LICENSE ファイルはリポジトリにあります。第三者のデータは各ライセンスを保持します：OpenStreetMap と OpenInfraMap（ODbL 1.0）、Natural Earth（パブリックドメイン）、GeoNames（CC BY 4.0）、OurAirports、adsb.lol（ODbL）、abuse.ch（記載ある場合は CC0）。衛星ベースマップは NASA GIBS Blue Marble レベル 8 で NASA のクレジットを表示します。公開カタログには、オープンライセンスまたはパブリックドメインのデータセットのみが含まれます。",
    "dataTitle": "データの取り扱い",
    "dataItems": [
      "フィードはこのサイトのサーバーが取得し、ブラウザに渡します。プロバイダーの認証情報はサーバーに留まり、ページには届きません。",
      "アカウント、広告識別子、追跡 Cookie は作成しません。言語の選択はブラウザ内にのみ保存されます。",
      "観測データはデータベースに保存しません。フィード応答はレイヤーごとに短時間メモリに保持され、プロセス再起動で消えます。",
      "このサイトは、ブラウザが Do Not Track を送らない場合に限り、クエリ文字列を除いたページビュー、Web Vitals、スクリプトエラーを metrics.raven-innovations-ltd.com に送る自社テレメトリス クリプトを読み込みます。Cookie を設定せず、ブラウザに何も保存せず、識別子を送信せず、法的ページでは実行しません。Vitals は 30 日、エラーは 90 日保持します。",
      "公開リクエストは送信元アドレスごとに制限されます。上限を超えると HTTP 429 と Retry-After を返します。",
      "公開された観測のみを表示します。情報源が公開するカメラ映像は中継し、記録しません。"
    ],
    "cadenceTitle": "更新頻度",
    "cadenceBody": "各レイヤーは独自の頻度で更新されます。交通や地震は約 1 分、静的な参照レイヤーは 1 日 1 回です。ステータスバーの時計は UTC です。",
    "authorisationTitle": "権限の範囲内で",
    "authorisationBody": "この表示は公開された観測であり、許可ではありません。法的に権限がある範囲でのみ収集と調査を行ってください。",
    "misuseTitle": "不正利用や懸念の報告",
    "misuseBody": "このページの使われ方に懸念がありますか。メールで連絡してください:",
    "healthUnavailableLink": "利用不可の統合 {n} 件 · 健全性表示を開く",
    "sourceNote": "観測 © 各提供者 · 画像: NASA GIBS Blue Marble · 地図 © OpenFreeMap / OpenMapTiles、データ © OpenStreetMap 貢献者 · MapLibre GL JS (BSD-3)",
    "docsLink": "表示の仕組み",
    "privacyLink": "プライバシー",
    "aupLink": "利用規約"
  },
  "pt": {
    "open": "Sobre e método",
    "title": "Sobre esta plataforma",
    "close": "Fechar",
    "introTitle": "O que é isto",
    "introBody": "Uma plataforma independente de inteligência de fontes abertas que coloca observações públicas de fontes abertas num único globo. Mostra a fonte, o estado e a atualidade de cada camada, e não desenha nada que uma fonte não tenha reportado.",
    "maintainerTitle": "Quem a mantém",
    "maintainerBody": "Andrew Aliela constrói e mantém isto como trabalho independente, separado de qualquer produto de empresa. Não é operado por nenhuma empresa nem produto. Perguntas, correções e sugestões de fontes são bem-vindas por email.",
    "useCasesTitle": "Para que serve",
    "useCases": [
      {
        "title": "Jornalismo de investigação e verificação de fontes",
        "body": "Verifique onde um evento é reportado, compare com uma fonte independente e mantenha o fornecedor e a hora de recolha ligados a cada observação."
      },
      {
        "title": "Logística humanitária e consciência situacional",
        "body": "Veja sismos, incêndios, tempo severo, falhas e atividade de transporte em conjunto antes de planear uma rota ou uma resposta."
      },
      {
        "title": "Monitorização de risco de cadeia de abastecimento e infraestrutura",
        "body": "Acompanhe infraestrutura mapeada, portos, aviação e transporte marítimo face a perigos e relatos de perturbação."
      }
    ],
    "snapshotTitle": "Instantâneo de demonstração",
    "snapshotBody": "Ao abrir a página, as camadas mostram uma captura incluída nesta compilação e obtida das mesmas fontes públicas. Está etiquetada e datada, e os fluxos em direto substituem-na camada a camada à medida que ligam. Nunca é apresentada como uma leitura em direto. Uma captura é reutilizada no máximo 14 dias; depois, a compilação tenta obter uma nova e mantém o ficheiro existente se as fontes estiverem inacessíveis.",
    "snapshotCaptured": "Capturado em {time} UTC: {observations} observações em {layers} camadas, com limite por camada.",
    "snapshotNone": "Esta compilação não inclui uma captura de demonstração. As camadas ficam vazias até uma fonte em direto devolver observações.",
    "methodTitle": "Método e fontes",
    "methodBody": "Cada marcador vem do fornecedor indicado na sua camada. As posições em falta não são interpoladas e uma camada vazia nunca é preenchida com registos substitutos. A tabela abaixo lista cada camada com o fornecedor, o estado atual, as observações e a última recolha bem-sucedida.",
    "healthTitle": "Saúde",
    "healthIntro": "A saúde da integração indica se o fornecedor respondeu. A disponibilidade de observações indica se devolveu dados. Um fornecedor inacessível não é uma falha da plataforma.",
    "healthLegend": "Cada camada listada está implementada. O estado da integração é acessível, com falhas, não configurado, excluído (licença) ou pendente. A disponibilidade de observações é separada: com dados ou vazia.",
    "healthIntegration": "Integração",
    "healthObservations": "Observações",
    "healthLast": "Última recolha",
    "healthLayer": "Camada",
    "healthProvider": "Fornecedor",
    "healthReachable": "Acessível",
    "healthFailing": "Com falhas",
    "healthUnconfigured": "Não configurado",
    "healthExcluded": "Excluído (licença)",
    "healthPending": "Pendente",
    "healthHasData": "Com dados",
    "healthNoData": "Sem dados",
    "healthNone": "Ainda nenhuma",
    "scopeTitle": "Cobertura e âmbito de funcionamento",
    "scopeBody": "A cobertura reflete o que cada fornecedor público devolve na vista atual. A disponibilidade de aeronaves depende da rede pública ADS-B; o AIS marítimo pode não reportar navios mesmo com uma ligação ativa; as posições dos satélites derivam de elementos orbitais propagados; as camadas de referência estáticas têm uma data fixa e são identificadas como REFERÊNCIA; os pontos de câmara são locais de catálogo e não campos de visão. Se o WebGL não estiver disponível, a área do mapa mostra um painel de estado e a lista de camadas permanece disponível.",
    "licenceTitle": "Licenças e condições do mapa base",
    "licenceBody": "O código do site está licenciado ao abrigo da licença MIT, copyright Andrew Aliela, e o ficheiro LICENSE está no repositório. Os conjuntos de dados de terceiros mantêm as suas licenças: OpenStreetMap e OpenInfraMap (ODbL 1.0), Natural Earth (domínio público), GeoNames (CC BY 4.0), OurAirports, adsb.lol (ODbL) e abuse.ch (CC0 quando indicado). O mapa base de satélite é NASA GIBS Blue Marble nível 8, com crédito à NASA. Apenas conjuntos de dados de licença aberta ou de domínio público fazem parte do catálogo público.",
    "dataTitle": "Tratamento de dados",
    "dataItems": [
      "Os feeds são pedidos pelo servidor deste site e passados ao seu navegador. As credenciais dos fornecedores ficam no servidor e nunca chegam à página.",
      "Não é criada conta, identificador publicitário nem cookie de rastreio. A sua escolha de idioma fica apenas no navegador.",
      "As observações não são guardadas numa base de dados. As respostas ficam brevemente em memória por camada e perdem-se ao reiniciar.",
      "Este site carrega um script de telemetria próprio que envia visualizações de página sem cadeia de consulta, Web Vitals e erros de script para metrics.raven-innovations-ltd.com apenas quando o navegador não envia Do Not Track. Não define cookies, não guarda nada no navegador, não envia identificadores e nunca corre em páginas legais. Os Vitals são guardados 30 dias e os erros 90 dias.",
      "Os pontos públicos são limitados por endereço de origem. Acima do limite, a resposta é HTTP 429 com Retry-After.",
      "Apenas observações públicas são mostradas. As imagens de câmara, quando uma fonte as publica, são retransmitidas sem serem gravadas."
    ],
    "cadenceTitle": "Frequência de atualização",
    "cadenceBody": "Cada camada atualiza ao seu próprio ritmo, de cerca de um minuto para transportes e sismos a uma vez por dia para camadas de referência estáticas. O relógio na barra de estado está em UTC.",
    "authorisationTitle": "Permaneça dentro da sua autoridade",
    "authorisationBody": "Esta vista mostra observações públicas, não permissão. Recolha e investigue apenas onde estiver legalmente autorizado.",
    "misuseTitle": "Comunicar uso indevido",
    "misuseBody": "Preocupações sobre a utilização desta página? Envie email para",
    "healthUnavailableLink": "{n} integrações indisponíveis · abrir a vista de saúde",
    "sourceNote": "Observações © dos respetivos fornecedores · Imagem: NASA GIBS Blue Marble · Mapa © OpenFreeMap / OpenMapTiles, dados © contribuidores OpenStreetMap · MapLibre GL JS (BSD-3)",
    "docsLink": "Como funciona a vista",
    "privacyLink": "Privacidade",
    "aupLink": "Utilização aceitável"
  }
};
