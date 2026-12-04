import { useEffect, useState, type ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFontSize } from "@/hooks/useFontSize";
import { useIsMobile } from "@/hooks/use-mobile";
import { getLiturgicalSeason, type LiturgicalSeason } from "@/lib/liturgicalSeason";
import { readPrayerLanguage, writePrayerLanguage, type PrayerLanguage } from "@/lib/prayerLanguage";
import { dailyPrayerLatin as la, shortLessonsLatin } from "@/lib/dailyPrayerLatin";

type PrayerTime = "morning" | "night";
type SeasonSelection = "auto" | LiturgicalSeason;

const seasons: { value: LiturgicalSeason; label: string }[] = [
  { value: "ordinary", label: "Durante o ano" },
  { value: "advent", label: "Advento" },
  { value: "septuagesima", label: "Septuagésima" },
  { value: "lent", label: "Quaresma" },
  { value: "passion", label: "Tempo da Paixão" },
  { value: "easter", label: "Tempo Pascal" },
];

const shortLessons: Record<LiturgicalSeason, string> = {
  ordinary: "Dirija o Senhor nossos corações e nossos corpos, no amor de Deus e na paciência do Cristo.",
  advent: "Tende piedade de nós, Senhor, porque por Vós esperamos; seja vosso braço o nosso sustentáculo, desde a manhã, e nosso auxílio no momento da tribulação.",
  septuagesima: "Dirija o Senhor nossos corações e nossos corpos, no amor de Deus e na paciência do Cristo.",
  lent: "Procurai o Senhor, enquanto é possível achá-Lo; invocai-O enquanto está perto.",
  passion: "Não desviei minha face dos que me injuriavam e cuspiram em mim. O Senhor Deus é meu auxílio, e por isso jamais serei confundido.",
  easter: "Se ressuscitastes com o Cristo, procurai as coisas do alto, onde o Cristo está assentado à direita de Deus. Desejai as coisas do céu e não as que estão sobre a terra.",
};

type PrayerSection = { title: string; latin: string; content: ReactNode };

function PrayerBlock({
  title,
  prayerId,
  children,
  textClassName,
  note,
  latin,
  sections,
}: {
  title: string;
  prayerId: string;
  children?: ReactNode;
  textClassName: string;
  note?: string;
  latin?: string;
  sections?: PrayerSection[];
}) {
  const isMobile = useIsMobile();
  const storageId = `daily:${prayerId}`;
  const [language, setLanguage] = useState<PrayerLanguage>(() => readPrayerLanguage(storageId));
  const selectLanguage = (value: PrayerLanguage) => {
    writePrayerLanguage(storageId, value);
    setLanguage(value);
  };
  const hasLatin = !!latin || !!sections?.length;
  const showLatin = hasLatin && (!isMobile || language === "latin");
  const showPortuguese = !hasLatin || !isMobile || language === "portuguese";
  const prayerSections = sections ?? [{ title: "", latin, content: children }];

  return (
    <Collapsible defaultOpen={true}>
      <Card className="sacred-content-card rounded-2xl sacred-border animate-fade-in-up transition-all duration-700 ease-in-out">
        <CardContent className="p-8">
          <CollapsibleTrigger asChild>
            <div className="text-center mb-8 cursor-pointer group">
              <h2 className="font-cinzel text-2xl font-medium text-ancient-gold sacred-header-glow mb-3 flex items-center justify-center">
                <span>{title}</span>
                <ChevronDown className="w-5 h-5 ml-3 text-ancient-gold transition-transform duration-200 group-data-[state=closed]:rotate-180" />
              </h2>
              <div className="w-20 h-0.5 bg-gradient-to-r from-transparent via-[var(--ancient-gold)] to-transparent mx-auto rounded-full" />
            </div>
          </CollapsibleTrigger>

          <CollapsibleContent>
            {hasLatin && isMobile && (
              <div className="flex justify-center mb-4">
                <div className="flex bg-cathedral-dark/30 rounded-lg p-1 border border-ancient-gold/20" role="group" aria-label="Idioma da oração">
                  <button
                    type="button"
                    aria-pressed={language === "latin"}
                    onClick={() => selectLanguage("latin")}
                    className={`px-3 py-1 text-sm rounded-md transition-all duration-200 ${
                      language === "latin"
                        ? "bg-ancient-gold/20 text-ancient-gold border border-ancient-gold/50 shadow-sm"
                        : "text-parchment/70 hover:text-parchment hover:bg-ancient-gold/10"
                    }`}
                  >
                    Latim
                  </button>
                  <button
                    type="button"
                    aria-pressed={language === "portuguese"}
                    onClick={() => selectLanguage("portuguese")}
                    className={`px-3 py-1 text-sm rounded-md transition-all duration-200 ml-1 ${
                      language === "portuguese"
                        ? "bg-ancient-gold/20 text-ancient-gold border border-ancient-gold/50 shadow-sm"
                        : "text-parchment/70 hover:text-parchment hover:bg-ancient-gold/10"
                    }`}
                  >
                    Português
                  </button>
                </div>
              </div>
            )}

            {prayerSections.map((section, index) => (
              <section key={section.title || prayerId} className={index ? "mt-8" : undefined}>
                {section.title && <h3 className="font-cinzel text-lg text-ancient-gold text-center mb-4">{section.title}</h3>}
                <div className="prayer-grid">
                  {showLatin && (
                    <div className="prayer-column">
                      <div className="prayer-content">
                        <div
                          lang="la"
                          className={`prayer-latin ${textClassName}`}
                          style={{ whiteSpace: "pre-wrap" }}
                        >
                          {section.latin}
                        </div>
                      </div>
                    </div>
                  )}
                  {showPortuguese && (
                    <div className={`prayer-column ${!hasLatin ? "col-span-full" : ""}`}>
                      <div className="prayer-content">
                        <div
                          lang="pt-BR"
                          className={`prayer-portuguese ${textClassName}`}
                        >
                          {section.content}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ))}

            {note && (
              <p className="mt-5 pt-4 border-t border-ancient-gold/20 text-xs sm:text-sm text-parchment/60 font-inter leading-relaxed">
                {note}
              </p>
            )}
          </CollapsibleContent>
        </CardContent>
      </Card>
    </Collapsible>
  );
}

function Response({ children, kind = "V." }: { children: ReactNode; kind?: "V." | "R." }) {
  return (
    <p>
      <span className="font-semibold text-ancient-gold">{kind}</span>{" "}
      {children}
    </p>
  );
}

function AngelusText() {
  return (
    <>
      <p><span className="font-semibold text-ancient-gold">V.</span> O Anjo do Senhor anunciou a Maria.</p>
      <p><span className="font-semibold text-ancient-gold">R.</span> E ela concebeu por obra do Espírito Santo.</p>
      <p className="italic">Ave, Maria...</p>
      <p><span className="font-semibold text-ancient-gold">V.</span> Eis aqui a serva do Senhor.</p>
      <p><span className="font-semibold text-ancient-gold">R.</span> Faça-se em mim segundo a vossa palavra.</p>
      <p className="italic">Ave, Maria...</p>
      <p><span className="font-semibold text-ancient-gold">V.</span> E o Verbo se fez Carne.</p>
      <p><span className="font-semibold text-ancient-gold">R.</span> E habitou entre nós.</p>
      <p className="italic">Ave, Maria...</p>
      <p><span className="font-semibold text-ancient-gold">V.</span> Rogai por nós, Santa Mãe de Deus.</p>
      <p><span className="font-semibold text-ancient-gold">R.</span> Para que sejamos dignos das promessas do Cristo.</p>
      <p><span className="font-semibold text-ancient-gold">Oremos.</span> Infundi, Senhor, em nossas almas a vossa graça, para que nós, que conhecemos pela anunciação do Anjo a Encarnação de Jesus Cristo, vosso Filho, cheguemos por sua Paixão e Cruz à glória da Ressurreição. Pelo mesmo Jesus Cristo, Senhor nosso.</p>
      <Response kind="R.">Amém.</Response>
    </>
  );
}

function ReginaCaeliText() {
  return (
    <>
      <p>Rainha dos céus, alegrai-vos, aleluia!</p>
      <p>Porque Aquele que merecestes trazer em vosso seio, aleluia,</p>
      <p>Ressuscitou como disse, aleluia!</p>
      <p>Rogai a Deus por nós, aleluia!</p>
      <Response>Regozijai-vos e alegrai-vos, ó Virgem Maria, aleluia!</Response>
      <Response kind="R.">Porque o Senhor ressuscitou verdadeiramente, aleluia!</Response>
      <p><span className="font-semibold text-ancient-gold">Oremos.</span> Ó Deus, que Vos dignastes alegrar o mundo com a Ressurreição de vosso Filho, Nosso Senhor Jesus Cristo, concedei-nos que, por sua Santa Mãe, a Virgem Maria, alcancemos os inefáveis gozos da vida eterna. Pelo mesmo Jesus Cristo, Senhor nosso.</p>
      <Response kind="R.">Amém.</Response>
    </>
  );
}

export default function DailyPrayersContent() {
  const [prayerTime, setPrayerTime] = useState<PrayerTime>("morning");
  const [seasonSelection, setSeasonSelection] = useState<SeasonSelection>("auto");
  const [automaticSeason, setAutomaticSeason] = useState(getLiturgicalSeason);
  const season = seasonSelection === "auto" ? automaticSeason : seasonSelection;
  const automaticLabel = seasons.find(item => item.value === automaticSeason)?.label;
  useEffect(() => {
    const refreshSeason = () => setAutomaticSeason(getLiturgicalSeason());
    const timer = window.setInterval(refreshSeason, 60_000);
    window.addEventListener("focus", refreshSeason);
    document.addEventListener("visibilitychange", refreshSeason);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshSeason);
      document.removeEventListener("visibilitychange", refreshSeason);
    };
  }, []);
  const { getFontSizeClass, getLineHeightClass, getLetterSpacingClass } = useFontSize();
  const isMobile = useIsMobile();
  const textClassName = `${getFontSizeClass()} ${getLineHeightClass()} ${getLetterSpacingClass()}`;
  const mainContainerClass = `animate-fade-in relative px-4 md:px-8 lg:px-12 xl:px-16 2xl:px-24 main-content ${!isMobile ? "ml-96" : "mobile-container pt-2"}`;
  const paschalTime = season === "easter";
  const penitentialSeason = ["septuagesima", "lent", "passion"].includes(season);

  return (
    <main className={mainContainerClass}>
      <div className="max-w-4xl mx-auto space-y-6 pb-28">
        <header className="text-center pt-5 sm:pt-8 pb-2">
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="text-ancient-gold text-xl">✠</span>
            <h1 className="font-cinzel text-2xl sm:text-3xl font-semibold text-ancient-gold sacred-header-glow">
              Orações Cotidianas
            </h1>
            <span className="text-ancient-gold text-xl">✠</span>
          </div>
          <p className="font-inter text-sm sm:text-base text-parchment/70">
            Prima e Completas — Missal Quotidiano de Dom Beda Keckeisen, O.S.B.
          </p>
          <p className="font-inter text-xs text-parchment/50 mt-1">Texto organizado a partir da transcrição da edição enviada, com acréscimos devocionais</p>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="ghost"
            aria-pressed={prayerTime === "morning"}
            onClick={() => setPrayerTime("morning")}
            className={`h-auto min-h-16 rounded-xl border px-3 py-3 flex flex-col gap-1 ${prayerTime === "morning" ? "border-ancient-gold/60 bg-ancient-gold/15 text-ancient-gold" : "border-ancient-gold/20 text-parchment/70 hover:bg-ancient-gold/10"}`}
          >
            <i className="fas fa-sun text-lg" aria-hidden="true" />
            <span className="font-cinzel text-sm sm:text-base">Oração da Manhã</span>
            <span className="font-inter text-xs opacity-80">Prima</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={prayerTime === "night"}
            onClick={() => setPrayerTime("night")}
            className={`h-auto min-h-16 rounded-xl border px-3 py-3 flex flex-col gap-1 ${prayerTime === "night" ? "border-ancient-gold/60 bg-ancient-gold/15 text-ancient-gold" : "border-ancient-gold/20 text-parchment/70 hover:bg-ancient-gold/10"}`}
          >
            <i className="fas fa-moon text-lg" aria-hidden="true" />
            <span className="font-cinzel text-sm sm:text-base">Oração da Noite</span>
            <span className="font-inter text-xs opacity-80">Completas</span>
          </Button>
        </div>

        <Card className="sacred-content-card rounded-xl sacred-border">
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-5 sm:gap-y-3 sm:p-5 lg:grid-cols-[auto_minmax(220px,1fr)_minmax(220px,0.9fr)]">
            <label htmlFor="daily-prayer-season" className="font-cinzel text-sm uppercase tracking-wide text-ancient-gold sm:whitespace-nowrap">
              Tempo litúrgico
            </label>
            <Select
              value={seasonSelection}
              onValueChange={(value) => setSeasonSelection(value as SeasonSelection)}
            >
              <SelectTrigger
                id="daily-prayer-season"
                aria-label="Tempo litúrgico"
                className="h-11 w-full rounded-xl border border-ancient-gold/30 !bg-cathedral-stone text-sm text-parchment shadow-inner shadow-black/35 transition-colors hover:border-ancient-gold/55 hover:!bg-cathedral-stone focus:ring-2 focus:ring-ancient-gold/35 focus:ring-offset-0 focus:ring-offset-transparent [&>span]:text-parchment"
              >
                <SelectValue placeholder="Escolha o tempo litúrgico" />
              </SelectTrigger>
              <SelectContent className="z-[100] rounded-xl border border-ancient-gold/30 !bg-cathedral-stone text-parchment shadow-2xl shadow-black/70">
                {[{ value: "auto", label: `Automático — ${automaticLabel}` }, ...seasons].map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="cursor-pointer rounded-lg py-2.5 text-sm text-parchment focus:bg-cathedral-shadow focus:text-ancient-gold-bright data-[highlighted]:bg-cathedral-shadow data-[highlighted]:text-ancient-gold-bright"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="font-inter text-xs leading-relaxed text-parchment/60 sm:col-span-2 lg:col-span-1">
              A seleção automática segue o calendário litúrgico tradicional e ajusta a lição breve da Prima e a antífona mariana pascal. Você também pode escolher outro tempo manualmente.
            </p>
          </CardContent>
        </Card>

        {prayerTime === "morning" ? (
          <>
            <PrayerBlock key="morning-initial" prayerId="morning-initial" title="Orações iniciais" textClassName={textClassName} latin={la.initial}>
              <p>Em nome do Padre, e do Filho, e do Espírito Santo. Amém.</p>
              <p><span className="font-semibold text-ancient-gold">Padre nosso.</span> Padre nosso, que estais nos céus, santificado seja o vosso Nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje. Perdoai-nos as nossas dívidas, assim como nós perdoamos aos nossos devedores. E não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.</p>
              <p><span className="font-semibold text-ancient-gold">Ave, Maria.</span> Ave, Maria, cheia de graça, o Senhor é convosco; bendita sois vós entre as mulheres, e bendito é o fruto de vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora de nossa morte. Amém.</p>
              <p><span className="font-semibold text-ancient-gold">Creio em Deus.</span> Creio em Deus Padre, todo-poderoso, Criador do céu e da terra. E em Jesus Cristo, um só seu Filho, Nosso Senhor, o qual foi concebido do Espírito Santo; nasceu de Maria Virgem; padeceu sob o poder de Pôncio Pilatos; foi crucificado, morto e sepultado; desceu aos infernos; ao terceiro dia ressurgiu dos mortos; subiu aos céus; está assentado à mão direita de Deus Padre, todo-poderoso, de onde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo; na Santa Igreja Católica; na comunhão dos Santos; na remissão dos pecados; na ressurreição da carne; na vida eterna. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="morning-hymn" prayerId="morning-hymn" title="Invocação e hino da Prima" textClassName={textClassName} latin={`${la.primeInvocation}\n${penitentialSeason ? "Laus tibi, Dómine, Rex ætérnæ glóriæ." : "Allelúja."}\n\n${la.primeHymn}`}>
              <Response kind="V.">Ó Deus, vinde em meu auxílio.</Response>
              <Response kind="R.">Senhor, apressai-Vos em me socorrer.</Response>
              <p>Glória ao Padre, e ao Filho, e ao Espírito Santo. Assim como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém. {penitentialSeason ? "Louvor a Vós, Senhor, Rei da eterna glória." : "Aleluia."}</p>
              <p className="font-semibold text-ancient-gold">Hino</p>
              <p>Já desponta o astro do dia; imploremos a Deus de joelhos. Peçamos-Lhe que nos atos deste dia nos preserve de todo o mal!</p>
              <p>Ponha um freio à nossa língua, para nos guardar do horror das discórdias! Cubra os nossos olhos, como com um véu, para que não se comprazam nas vaidades.</p>
              <p>Guarde-nos bem puro o íntimo do coração, e afaste de nós as seduções deste mundo. E o orgulho de nossa carne seja dominado pela abstinência e pela sobriedade.</p>
              <p>Assim, quando o dia chegar ao seu declínio, e o curso do tempo trouxer ainda a noite, conservados puros por nossa vida mortificada, cantaremos, de novo, um hino à sua glória.</p>
              <p>Glória a Deus Padre, glória ao seu Filho Unigênito, glória ao Espírito Consolador, agora e por todos os séculos. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="morning-chapter" prayerId="morning-chapter" title="Capítulo e responsório breve" textClassName={textClassName} latin={la.primeChapter}>
              <p>Ao Rei dos séculos, imortal e invisível, ao Deus único, honra e glória pelos séculos. Amém.</p>
              <Response kind="R.">Demos graças a Deus.</Response>
              <p><span className="font-semibold text-ancient-gold">V.</span> Cristo, Filho de Deus vivo, tende piedade de nós.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> Cristo, Filho de Deus vivo, tende piedade de nós.</p>
              <p><span className="font-semibold text-ancient-gold">V.</span> Vós, que estais assentado à mão direita do Pai.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> Tende piedade de nós.</p>
              <p><span className="font-semibold text-ancient-gold">V.</span> Glória ao Padre, e ao Filho, e ao Espírito Santo.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> Cristo, Filho de Deus vivo, tende piedade de nós.</p>
              <p><span className="font-semibold text-ancient-gold">V.</span> Erguei-Vos, ó Cristo, e socorrei-nos.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> Resgatai-nos por amor de vosso Nome.</p>
              <Response kind="V.">Senhor, ouvi a minha oração.</Response>
              <Response kind="R.">E o meu clamor chegue até Vós.</Response>
              <p><span className="font-semibold text-ancient-gold">Oremos.</span> Senhor, Deus onipotente, que nos fizestes chegar ao começo deste dia, salvai-nos hoje por vosso poder, a fim de que, no curso deste dia, não nos deixeis cair em algum pecado, mas sempre nossos pensamentos, palavras e ações se dirijam ao cumprimento de vossa justiça. Por Nosso Senhor Jesus Cristo, vosso Filho, que, sendo Deus, convosco vive e reina, em união com o Espírito Santo, por todos os séculos dos séculos.</p>
              <Response kind="R.">Amém.</Response>
            </PrayerBlock>

            <PrayerBlock key="morning-conclusion" prayerId="morning-conclusion" title="Conclusão da Prima" textClassName={textClassName} latin={la.primeConclusion}>
              <Response kind="V.">Bendigamos ao Senhor.</Response>
              <Response kind="R.">Demos graças a Deus.</Response>
              <p className="text-sm italic text-parchment/70">Neste ponto, nas catedrais e nos mosteiros, lê-se o martirológio. Podem ser mencionados, segundo o calendário, a festa do dia e os Santos dos quais se faz memória. Em seguida continua-se:</p>
              <Response kind="V.">Preciosa na presença do Senhor.</Response>
              <Response kind="R.">É a morte de seus Santos.</Response>
              <p>A Santa Virgem Maria e todos os Santos intercedam por nós ao Senhor, a fim de que mereçamos ser ajudados e salvos por Aquele que vive e reina pelos séculos. Amém.</p>
              <p><span className="font-semibold text-ancient-gold">V.</span> Ó Deus, vinde em meu auxílio. <span className="font-semibold text-ancient-gold">R.</span> Senhor, apressai-Vos em me socorrer.</p>
              <p className="text-sm italic text-parchment/70">Repete-se três vezes este versículo e acrescenta-se:</p>
              <p>Glória ao Padre, e ao Filho, e ao Espírito Santo. Assim como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém.</p>
              <Response kind="V.">Senhor, tende piedade de nós.</Response>
              <Response kind="R.">Cristo, tende piedade de nós.</Response>
              <Response kind="R.">Senhor, tende piedade de nós.</Response>
              <p><span className="font-semibold text-ancient-gold">V.</span> Padre nosso (em voz baixa).</p>
              <Response kind="V.">E não nos deixeis cair em tentação.</Response>
              <Response kind="R.">Mas livrai-nos do mal.</Response>
              <p><span className="font-semibold text-ancient-gold">V.</span> Volvei, Senhor, os vossos olhos para vossos servos e para vossa obra, e dirigi os seus filhos.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> E a vossa indulgência, Senhor, nosso Deus, descanse sobre nós; dirigi, do alto, as obras de nossas mãos; dirigi o trabalho de nossas mãos.</p>
              <p><span className="font-semibold text-ancient-gold">V.</span> Glória ao Padre, e ao Filho, e ao Espírito Santo.</p>
              <p><span className="font-semibold text-ancient-gold">R.</span> Assim como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém.</p>
              <p><span className="font-semibold text-ancient-gold">Oremos.</span> Dignai-Vos, Senhor Deus, Rei do céu e da terra, dirigir, santificar, reger e governar, neste dia, nossos corações e nossos corpos, nossos sentidos, palavras e obras, segundo vossa lei e no cumprimento de vossos preceitos, a fim de que, aqui na terra e na eternidade, mereçamos, por vosso auxílio, obter a salvação e a liberdade, ó Salvador do mundo, que viveis e reinais pelos séculos.</p>
              <Response kind="R.">Amém.</Response>
              <p><span className="font-semibold text-ancient-gold">V.</span> O Senhor onipotente disponha em sua paz nossos dias e nossos atos.</p>
              <Response kind="R.">Amém.</Response>
            </PrayerBlock>

            <PrayerBlock key="morning-lesson" prayerId="morning-lesson" title="Lição breve conforme o tempo litúrgico" textClassName={textClassName} latin={`${shortLessonsLatin[season]}\n\n${la.primeLessonConclusion}`}>
              <p>{shortLessons[season]}</p>
              <Response kind="V.">E Vós, Senhor, tende piedade de nós.</Response>
              <Response kind="R.">Demos graças a Deus.</Response>
              <Response kind="V.">Nosso socorro está em o Nome do Senhor.</Response>
              <Response kind="R.">Que fez o céu e a terra.</Response>
              <Response kind="V.">Abençoai-nos.</Response>
              <Response kind="R.">Ó Deus.</Response>
              <p><span className="font-semibold text-ancient-gold">Bênção.</span> O Senhor nos abençoe (faz-se o sinal da Cruz), nos preserve de todo o mal e nos conduza à vida eterna.</p>
              <p>E as almas dos fiéis defuntos, pela misericórdia de Deus, descansem em paz.</p>
              <Response kind="R.">Amém.</Response>
              <Response kind="V.">Descanso eterno, dai-lhes, Senhor.</Response>
              <Response kind="R.">E a luz perpétua os ilumine.</Response>
              <Response kind="V.">Descansem em paz.</Response>
              <Response kind="R.">Amém.</Response>
              {/* Redação tradicional já presente no histórico; conferir com o exemplar de Dom Beda. */}
              <p><span className="font-semibold text-ancient-gold">Oremos.</span> Ó Deus, que perdoais aos pecadores e desejais a salvação dos homens, nós imploramos a vossa clemência, por intercessão da Bem-aventurada sempre Virgem Maria e de todos os vossos Santos, em favor dos nossos irmãos, parentes e benfeitores que saíram deste mundo, a fim de que alcancem a bem-aventurança eterna. Por Nosso Senhor Jesus Cristo.</p>
              <Response kind="R.">Amém.</Response>
            </PrayerBlock>

            <PrayerBlock key={paschalTime ? "morning-antiphon-regina" : "morning-antiphon-ordinary"} prayerId={paschalTime ? "morning-antiphon-regina" : "morning-antiphon-ordinary"} title={paschalTime ? "Regina Caeli" : "Angelus"} textClassName={textClassName} latin={paschalTime ? la.regina : la.angelus} note={paschalTime ? "No Tempo Pascal, o Regina Caeli substitui o Angelus." : "A edição do missal registra indulgências ligadas à recitação devota do Angelus."}>
              {paschalTime ? <ReginaCaeliText /> : <AngelusText />}
            </PrayerBlock>

            <PrayerBlock
              key="morning-marian"
              prayerId="morning-marian"
              title="Orações ao Coração Puríssimo de Maria"
              textClassName={textClassName}
              note="As três resoluções foram transcritas de A Pérola das Virtudes, do Pe. Adolpho de Doss, com ortografia atualizada e tradução latina editorial."
              sections={[
                {
                  title: "1ª resolução — Pensamentos",
                  latin: la.morningResolutionThoughts,
                  content: <>
                    <p>Coração Puríssimo de Maria, eu estou resolvido, por vosso amor, a repelir de mim neste dia todos os maus pensamentos. Ajudai-me, ó boa Mãe, a vencer todas as tentações.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
                {
                  title: "2ª resolução — Palavras",
                  latin: la.morningResolutionWords,
                  content: <>
                    <p>Coração Puríssimo de Maria, eu estou resolvido, por vosso amor, a não proferir neste dia palavra alguma indecente. Ó boa Mãe, purificai a minha língua.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
                {
                  title: "3ª resolução — Ações",
                  latin: la.morningResolutionActions,
                  content: <>
                    <p>Coração Puríssimo de Maria, eu estou resolvido, por vosso amor, a guardar neste dia especial modéstia nas minhas ações. Rogai por mim, minha boa Mãe, para que em todas as minhas ações eu possa dar gosto ao vosso Puríssimo Coração.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
                {
                  title: "Consagração a Nossa Senhora — O Domina mea",
                  latin: la.marianConsecration,
                  content: <>
                    <p>Ó minha Senhora, ó minha Mãe, eu me ofereço todo a Vós e, em prova da minha devoção para convosco, Vos consagro neste dia os meus olhos, os meus ouvidos, a minha boca, o meu coração e todo o meu ser. E porque assim sou vosso, ó boa Mãe, guardai-me e defendei-me como coisa e propriedade vossa. Amém.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
              ]}
            />

            <PrayerBlock key="morning-guardian-angel" prayerId="morning-guardian-angel" title="Santo Anjo — Angele Dei" textClassName={textClassName} latin={la.guardianAngel}>
              <p>Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, guarda, governa e ilumina. Amém.</p>
            </PrayerBlock>
          </>
        ) : (
          <>
            <PrayerBlock key="night-preparation" prayerId="night-preparation" title="Preparação para o repouso" textClassName={textClassName} latin={la.preparation}>
              <p>Conceda-nos o Senhor onipotente uma noite tranquila e um termo feliz!</p>
              <Response kind="R.">Amém.</Response>
              <p><span className="font-semibold text-ancient-gold">Leitura de São Pedro.</span> Irmãos: Sede sóbrios e vigiai, porque vosso adversário, o demônio, como um leão a rugir, anda ao redor de vós, buscando a quem devorar. Resisti-lhe, firmes na fé.</p>
              <Response kind="V.">E Vós, Senhor, tende piedade de nós.</Response>
              <Response kind="R.">Demos graças a Deus.</Response>
              <Response kind="V.">Nosso socorro está em o Nome do Senhor.</Response>
              <Response kind="R.">Que fez o céu e a terra.</Response>
            </PrayerBlock>

            <PrayerBlock key="night-examination" prayerId="night-examination" title="Exame de consciência" textClassName={textClassName}>
              <p>Faça-se uma pequena pausa para examinar a consciência sobre:</p>
              <div>
                <p className="font-semibold text-ancient-gold">1. Deveres para com Deus</p>
                <p>Omissões ou negligências nos atos de piedade; irreverências na Igreja; distrações voluntárias nas orações; resistência à graça; juramentos; murmurações; falta de confiança e resignação.</p>
              </div>
              <div>
                <p className="font-semibold text-ancient-gold">2. Deveres para com o próximo</p>
                <p>Juízos temerários; desprezo; ódio; inveja; desejo de vingança; disputa; injúrias; dano nos bens ou na reputação alheia; mau exemplo; escândalo. Falta de obediência, de respeito e de caridade.</p>
              </div>
              <div>
                <p className="font-semibold text-ancient-gold">3. Deveres para consigo mesmo</p>
                <p>Vaidade; respeito humano; mentiras. Pensamentos, desejos, palavras e ações contrários à pureza. Intemperança; cólera; impaciência; vida inútil e sensual; preguiça de cumprir os deveres do próprio estado.</p>
              </div>
            </PrayerBlock>

            <PrayerBlock key="night-confession" prayerId="night-confession" title="Confissão e súplicas de perdão" textClassName={textClassName} latin={la.confession}>
              <p><span className="font-semibold text-ancient-gold">Confissão.</span> Eu, pecador, me confesso a Deus todo-poderoso, à Bem-aventurada sempre Virgem Maria, ao bem-aventurado São Miguel Arcanjo, ao bem-aventurado São João Batista, aos santos Apóstolos Pedro e Paulo e a todos os Santos, que pequei muitas vezes, por pensamentos, palavras e obras, por minha culpa, minha culpa, minha tão grande culpa. Portanto, rogo à Bem-aventurada sempre Virgem Maria, ao bem-aventurado São Miguel Arcanjo, ao bem-aventurado São João Batista, aos santos Apóstolos Pedro e Paulo e a todos os Santos que roguem a Deus Nosso Senhor por mim.</p>
              <p>O Deus onipotente se compadeça de nós e, perdoados os nossos pecados, nos conduza à vida eterna.</p>
              <Response kind="R.">Amém.</Response>
              <p>Indulgência, absolvição e remissão dos nossos pecados conceda-nos o Senhor onipotente e misericordioso.</p>
              <Response kind="R.">Amém.</Response>
            </PrayerBlock>

            <PrayerBlock key="night-communion" prayerId="night-communion" title="Comunhão Espiritual" textClassName={textClassName} latin={la.spiritualCommunion} note="Em silêncio. Texto português fornecido; tradução latina editorial.">
              <p>Creio, meu Jesus, que estais presente no Santíssimo Sacramento do Altar. Amo-Vos sobre todas as coisas e minha alma suspira por Vós. Mas como agora não posso receber-Vos sacramentalmente, vinde espiritualmente ao meu coração. E como se Vos tivesse recebido, uno-me inteiramente a Vós; não consintais, Senhor, que de Vós jamais me separe. Ó Jesus, Sumo Bem, tocai-me o coração e inflamai-me no Vosso divino amor, e que nele permaneça abrasado para sempre. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="night-invocation" prayerId="night-invocation" title="Invocação" textClassName={textClassName} latin={la.nightInvocation}>
              <Response kind="V.">Convertei-nos, ó Deus, que sois a nossa salvação.</Response>
              <Response kind="R.">Afastai a vossa ira de nós.</Response>
              <Response kind="V.">Ó Deus, vinde em meu auxílio.</Response>
              <Response kind="R.">Senhor, apressai-Vos em me socorrer.</Response>
              <p>Glória ao Padre, e ao Filho, e ao Espírito Santo. Assim como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="night-canticle" prayerId="night-canticle" title="Cântico — Nunc dimittis" textClassName={textClassName} latin={la.canticle}>
              <p className="font-semibold text-ancient-gold">Antífona</p>
              <p>Salvai-nos.</p>
              <p>Agora, Senhor, despedi em paz o vosso Servo, segundo a vossa palavra.</p>
              <p>Porque os meus olhos viram a salvação que nos destes,</p>
              <p>que preparastes diante de todos os povos:</p>
              <p>luz para esclarecer as nações e para glória de Israel, vosso povo.</p>
              <p>Glória ao Padre, e ao Filho, e ao Espírito Santo. Assim como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém.</p>
              <p className="font-semibold text-ancient-gold">Antífona</p>
              <p>Salvai-nos, Senhor, enquanto estamos acordados, e guardai-nos durante o sono, a fim de que vigiemos com o Cristo e descansemos em paz.</p>
            </PrayerBlock>

            <PrayerBlock key="night-hymn" prayerId="night-hymn" title="Hino" textClassName={textClassName} latin={la.nightHymn}>
              <p>Antes que a luz desapareça, nós Vos suplicamos, Criador de todas as coisas, que sejais, por vossa clemência, nosso protetor e nosso guarda.</p>
              <p>Longe de nós os sonhos e os fantasmas da noite! Reprimi o nosso inimigo, a fim de que nada manche os nossos corpos.</p>
              <p>Concedei-nos esta graça, ó Pai misericordioso, e Vós, ó Filho Unigênito, que reinais com o Espírito Consolador, por todos os séculos. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="night-chapter" prayerId="night-chapter" title="Capítulo e responsório" textClassName={textClassName} latin={la.nightChapter}>
              <p>Vós, Senhor, estais conosco, e foi invocado o vosso santo Nome em nosso favor; não nos abandoneis, ó Senhor, nosso Deus.</p>
              <Response kind="R.">Demos graças a Deus.</Response>
              <Response kind="V.">Guardai-nos, Senhor, como à pupila dos olhos.</Response>
              <Response kind="R.">Protegei-nos à sombra de vossas asas.</Response>
              <Response kind="V.">Senhor, tende piedade de nós.</Response>
              <Response kind="R.">Cristo, tende piedade de nós.</Response>
              <Response kind="R.">Senhor, tende piedade de nós.</Response>
              <p><span className="font-semibold text-ancient-gold">V.</span> Padre nosso (em voz baixa).</p>
              <Response kind="V.">E não nos deixeis cair em tentação.</Response>
              <Response kind="R.">Mas livrai-nos do mal.</Response>
              <Response kind="V.">Senhor, ouvi a minha oração.</Response>
              <Response kind="R.">E chegue a Vós o meu clamor.</Response>
              <p><span className="font-semibold text-ancient-gold">Oremos.</span> Visitai, Senhor, nós Vos suplicamos, esta habitação e afastai para longe dela todas as ciladas do inimigo; nela habitem os vossos santos Anjos para nos conservar em paz, e vossa bênção sempre nos proteja. Por Nosso Senhor Jesus Cristo.</p>
              <Response kind="R.">Amém.</Response>
              <Response kind="V.">Senhor, ouvi a minha oração.</Response>
              <Response kind="R.">E chegue até Vós o meu clamor.</Response>
              <Response kind="V.">Bendigamos ao Senhor.</Response>
              <Response kind="R.">Demos graças a Deus.</Response>
              <p><span className="font-semibold text-ancient-gold">Bênção.</span> O Senhor onipotente e misericordioso, Padre, Filho e Espírito Santo, nos abençoe e nos guarde.</p>
              <Response kind="R.">Amém.</Response>
              <p>E as almas dos fiéis defuntos, pela misericórdia de Deus, descansem em paz.</p>
              <Response kind="R.">Amém.</Response>
              <Response kind="V.">Descanso eterno, dai-lhes, Senhor.</Response>
              <Response kind="R.">E a luz perpétua os ilumine.</Response>
              <Response kind="V.">Descansem em paz.</Response>
              <Response kind="R.">Amém.</Response>
            </PrayerBlock>

            <PrayerBlock key="night-guardian-angel" prayerId="night-guardian-angel" title="Santo Anjo — Angele Dei" textClassName={textClassName} latin={la.guardianAngel}>
              <p>Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, guarda, governa e ilumina. Amém.</p>
            </PrayerBlock>

            <PrayerBlock key="night-libera-me" prayerId="night-libera-me" title="Libera me, Domine" textClassName={textClassName} latin={la.liberaMe} note="Responsório do Ofício dos Defuntos, adaptado para devoção privada, sem a repetição final.">
              <Response kind="R.">Livrai-me, Senhor, da morte eterna, naquele dia tremendo, quando os céus e a terra forem abalados, quando vierdes julgar o mundo pelo fogo.</Response>
              <Response>Estou trêmulo e cheio de temor, quando vier o juízo e a ira que se aproxima.</Response>
              <Response kind="R.">Quando os céus e a terra forem abalados.</Response>
              <Response>Aquele dia, dia de ira, de calamidade e de miséria, dia grande e muito amargo.</Response>
              <Response kind="R.">Quando vierdes julgar o mundo pelo fogo.</Response>
              <Response>Dai-lhes, Senhor, o repouso eterno, e brilhe para eles a luz perpétua.</Response>
            </PrayerBlock>

            <PrayerBlock
              key="night-marian"
              prayerId="night-marian"
              title="Orações marianas"
              textClassName={textClassName}
              note="As duas primeiras orações devocionais foram fornecidas pelo usuário, com traduções latinas editoriais."
              sections={[
                {
                  title: "Súplica pela graça de uma boa morte",
                  latin: la.marianProtection,
                  content: <>
                    <p>Maria, minha Mãe Santíssima, pela graça que recebestes de Deus para serdes a Mãe do Filho de Deus, peço-Vos que me preserveis de todo mal e me alcanceis a graça de jamais morrer em pecado mortal. Rogai por mim, Mãe de misericórdia e esperança, para que, arrependido de meus pecados, eu possa receber os sacramentos antes de minha morte e entregar minha alma em paz nas mãos de Deus. Virgem Puríssima, refúgio dos pecadores, socorrei-me na última hora e conduzi-me à vida eterna.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
                {
                  title: "Súplica à Imaculada Conceição",
                  latin: la.marianPurity,
                  content: <>
                    <p>Pela vossa pura e imaculada Conceição, Santíssima Maria, purificai o meu corpo, santificai a minha alma, iluminai a minha mente e fortificai a minha vontade.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
                {
                  title: "Consagração a Nossa Senhora — O Domina mea",
                  latin: la.marianConsecration,
                  content: <>
                    <p>Ó minha Senhora, ó minha Mãe, eu me ofereço todo a Vós e, em prova da minha devoção para convosco, Vos consagro neste dia os meus olhos, os meus ouvidos, a minha boca, o meu coração e todo o meu ser. E porque assim sou vosso, ó boa Mãe, guardai-me e defendei-me como coisa e propriedade vossa. Amém.</p>
                    <p className="font-semibold text-ancient-gold">Ave, Maria.</p>
                  </>,
                },
              ]}
            />

            <PrayerBlock key="night-sign" prayerId="night-sign" title="Sinal da Cruz" textClassName={textClassName} latin={la.closingSign}>
              <p>Em nome do Padre, e do Filho, e do Espírito Santo. Amém.</p>
            </PrayerBlock>
          </>
        )}

        <footer className="text-center pt-5 pb-3 border-t border-ancient-gold/20 text-xs text-parchment/50 font-inter">
          Missal Quotidiano — Dom Beda Keckeisen, O.S.B. · Transcrição fornecida pelo usuário, com correções tipográficas de OCR.<br />Latim: textos tradicionais cotejados com o <a className="underline" href="https://github.com/DivinumOfficium/divinum-officium" target="_blank" rel="noreferrer">Divinum Officium</a>. Adaptação devocional, não o Ofício completo. As traduções latinas editoriais são identificadas nas respectivas orações.
        </footer>
      </div>
    </main>
  );
}
