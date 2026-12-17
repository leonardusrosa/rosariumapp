// Vercel serverless function for all API routes
import { storage } from './storage.js';
import { fetchDailyLiturgy, isValidLiturgyDate } from './liturgyHandler.js';
import { z } from 'zod';
import { authenticate, owns, signInByUsername } from './requestAuth.js';

// Define schemas directly for Vercel
const insertPrayerSchema = z.object({
  userId: z.string().uuid(),
  section: z.string(),
  completed: z.boolean().optional()
});

const insertIntentionSchema = z.object({
  userId: z.string().uuid(),
  text: z.string(),
  isActive: z.boolean().optional()
});

const insertUserProfileSchema = z.object({
  userId: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  displayName: z.string().optional()
});

const insertCustomPrayerSchema = z.object({
  userId: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  section: z.string(),
  isActive: z.boolean().optional()
});

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { method } = req;
  const url = new URL(req.url, "http://localhost").pathname;
  
  // Debug logging for Vercel
  console.log(`[Vercel API] ${method} ${url}`);
  
  try {
    // Liturgy route
    if (url === '/api/liturgy' && method === 'GET') {
      const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const dateParam = parsedUrl.searchParams.get('date') || new Date().toISOString().split('T')[0];
      res.setHeader('Cache-Control', 'no-store');
      if (!isValidLiturgyDate(dateParam)) return res.status(400).json({ message: 'Data litúrgica inválida.' });
      const liturgy = await fetchDailyLiturgy(dateParam);
      if (!liturgy?.sections.length) return res.status(503).json({ message: 'Não foi possível obter o Próprio desta data. Tente novamente.' });
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
      return res.json(liturgy);
    }

    // Temporary, preview-only one-time seed. Remove immediately after the owner-scoped row is created.
    if (url === '/api/_ops/seed-novena' && (method === 'POST' || method === 'GET')) {
      res.setHeader('Cache-Control', 'private, no-store');
      const seedToken = process.env.ROSARIUM_ONE_TIME_SEED_TOKEN;
      if (!seedToken || req.headers['x-rosarium-seed-token'] !== seedToken) {
        return res.status(404).json({ message: 'Not found' });
      }

      const ownerUsername = String(process.env.ROSARIUM_NOVENA_OWNER_USERNAME || '').trim().toLowerCase();
      const title = "Novena de Natal (16–24 de dezembro)";
      const content = "PRIMEIRO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Marcos I,1-8\nPrincípio do Evangelho de Jesus Cristo, Filho de Deus. Conforme está escrito no profeta Isaías: “Eis que envio o meu anjo ante a tua\nface, o qual preparará o teu caminho diante de ti”. Eis a voz que clama no deserto: “Preparai o caminho do Senhor, endireitai as suas\nveredas”. Estava João batizando no deserto e pregando o batismo de penitência para a remissão dos pecados. E ia ter com ele toda a\nterra da Judéia e todos os de Jerusalém, e eram batizados por ele no rio Jordão, confessando os seus pecados. E João andava vestido\nde pele de camelo e trazia uma cinta de couro em volta dos rins e comia gafanhotos e mel silvestre. E pregava dizendo: “Vem após\nmim quem é mais forte do que eu, ao qual eu não sou digno de desatar, prostrado em terra, a correia dos sapatos. Eu tenho-VOS\nbatizado em água, ele porém VOS batizará no Espírito Santo”.\nHino litúrgico:\nVem do alto o Verbo\ndo Pai no tempo eterno\nao entardecer da terra\nvem para salvar.\nIluminai a alma\nque arde em vosso amor\nAo som da vossa vinda\npurificai a dor.\nDepois quando vierdes\njulgar os corações\nCastigo aos pecadores\ne vosso reino aos bons.\nDo demônio o abraço\nqueremos escapar\nE junto com os beatos\na Vós sempre louvar.\nAo Pai e ao Filho glória\nao Espírito também\nLouvor honra e vitória\nnos séculos. Amém.\nTu es qui venturus es, an alium exspectamus? Dícite Joanni, quae vidistis: Ad lumen rédeunt caeci, mortui resúrgunt, páuperes\nevangelizántur, allelúia.\nAntífona [dizer]: Sois Vós o que há de vir ou devemos esperar outro? Dizei a João o que vistes: Os cegos vêem, os mortos ressuscitam\ne os pobres são evangelizados, aleluia.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOremos: (para todos os dias)\nBenigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do vosso amor\npara que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre mortal, VOS\ndou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes do vosso Filho\nhumanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que derramou no\npresépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é terreno, para que\nJesus recém-nascido encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nSEGUNDO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico (para meditação): São Lucas I,26-38\n“Foi enviado por Deus o anjo Gabriel a uma cidade da Galileia chamada Nazaré, a uma virgem desposada com um varão que se chamava\nJosé, da casa de Davi, e o nome da Virgem era Maria. E entrando o anjo onde ela estava disse-lhe: “Deus te salve, cheia de graça, o\nSenhor é contigo! Bendita és tu entre as mulheres”. E ela, tendo ouvido essas coisas, turbou-se com as suas palavras, e discorria\npensativa que saudação seria esta. E o anjo disse-lhe: “Não temas, Maria, pois achaste graça diante de Deus; eis que conceberás no\nteu ventre e darás à luz um filho e por-lhe-ás o nome de Jesus! Este será grande, e será chamado Filho do Altíssimo e o Senhor Deus\nlhe dará o trono de seu pai Davi; e reinará eternamente na casa de Jacó e o seu reino não terá fim”. E Maria disse ao anjo: “Como se\nfará isso, pois eu não conheço varão?” E, respondendo, o anjo disse-lhe: “O Espírito Santo descerá sobre ti e a virtude do Altíssimo te\ncobrirá com a sua sombra. E, por isso mesmo, o santo que há de nascer de ti, será chamado Filho de Deus. Eis que também Isabel, tua\nparenta, concebeu um filho na sua velhice. E este é o sexto mês da que se diz estéril, porque a Deus nada é impossível”. Então disse\nMaria: “Eis aqui a escrava do Senhor, faça-se em mim segundo a tua palavra!” E o anjo afastou-se dela.”\nHino Litúrgico\nRessoa clara a voz\nque aos sonhos afugenta\nJá perto para nós,\no Cristo se apresenta.\nDo céu desce o Cordeiro\nque vem pagar por nós;\nPara o perdão ligeiro\nergamos nossa voz.\nPara que ao vir de novo\nJulgar o mundo aflito\nProteja então seu povo\nlembrando o seu grito.\nA alma entorpecida\nsacode o vão torpor:\nJá brilha o sol da vida\nque vence a crua dor.\nAo Pai e ao Filho glória\nao Espírito também\nLouvor honra e vitória\nnos séculos. Amém\nAntífona do Magnificat (do dia 17 ao 23 as antífonas do Magníficat são as chamadas “antífonas Ó”, cantadas ao som dos sinos, nos\nmosteiros):\nÓ sapientia quae ex ore Altíssimi prodiisti, attingens a fine usque ad finem, fórtiter suaviterque dispones omnia: Veni ad docendum nos\nviam prudentiae.\nAntífona [dizer]: Ó sabedoria que saindo da boca do Altíssimo atingis o universo de uma extremidade a outra, e disponde forte e\nsuavemente todas as coisas: Vinde ensinar-nos o caminho da prudência.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOremos: (para todos os dias)\nBenigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do vosso amor\npara que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre mortal, VOS\ndou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes do vosso Filho\nhumanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que derramou no\npresépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é terreno, para que\nJesus recém-nascido encontre neles sua morada eterna. Amém.\n8 Pai Nosso, Ave Maria e Glória.\nTERCEIRO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Lucas I,39-47\nE naqueles dias, levantando-se Maria, foi com pressa às montanhas a uma cidade de Judá. E entrou em casa de Zacarias e saudou\nIsabel. E aconteceu que apenas Isabel ouviu a saudação de Maria, o menino saltou no seu ventre e Isabel ficou cheia do Espírito Santo\ne exclamou em alta voz e disse: “Bendita és tu entre as mulheres e bendito é o fruto do teu ventre. E donde a mim esta dita, que a\nmãe do meu Senhor venha ter comigo? Porque logo que a voz da tua saudação chegou aos meus ouvidos, o menino exultou de alegria\nno meu ventre. E bem-aventurada tu, que creste, porque se hão de cumprir as coisas que da parte do Senhor te foram ditas!” Então\nMaria disse: Minha alma engrandece o Senhor, e o meu espírito exulta em Deus meu Salvador.”\nHino Litúrgico:\nÓ criador dos astros\nÓ luz que tudo aquece\nDe todos Redentor,\nescuta nossas preces.\nAo ver compadecido\ndo mundo o imenso tédio\nSó por amor descido,\na tudo dás remédio.\nPois quando já dos tempos\na tarde anoitecia\nEsposo tu saíste\ndo seio de Maria.\nAo simples ecoar\ndo nome teu eterno\nJoelhos vão dobrar\no céu a terra o inferno.\nÓ tu que voltarás\npara julgar a tudo\nDá-nos agora a graça\nna tentação escudo.\nAo Pai e ao Filho a glória\nAo espírito também\nLouvor honra e vitória\nnos séculos. Amém.\nAntífona do Magníficat: (dia 18)\nÓ Adonai et dux domus Israel, qui Moysi in igne flammae rubi apparuisti, et ei in Sina legem dedisti: Veni ad redimendum nos in brachio\nextento.\nAntífona [dizer]: Ó Adonai chefe da casa de Israel, que aparecestes a Moisés na sarça em fogo e destes-lhe no Sinai a lei: Vinde resgatarnos com Vosso braço poderoso.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOremos: (para todos os dias)\nBenigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do vosso amor\npara que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre mortal, VOS\ndou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes do vosso Filho\nhumanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que derramou no\npresépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é terreno, para que\nJesus recém-nascido encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nQUARTO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Lucas I,67-79 (O nascimento de S. João Batista)\nE Zacarias, seu pai, foi cheio do Espírito Santo e profetizou dizendo: “Bendito seja o Deus de Israel, porque visitou e resgatou o seu\npovo. E suscitou uma força para nos salvar, na casa de seu servo Davi. Conforme anunciou pela boca dos seus santos, de seus profetas,\ndesde os tempos antigos; para nos livrar dos nossos inimigos e das mãos de todos os que nos odeiam. Para exercer a sua misericórdia\na favor de nosso pai Abraão, de nos conceder que, livres das mãos dos nossos inimigos, o sirvamos sem temor, com uma santidade e\numa justiça digna dos seus olhares, durante todos os dias da nossa vida. E tu, menino, serás chamado o profeta do Altíssimo, porque\nirás diante da face do Senhor a preparar os seus caminhos, para dar ao seu povo o conhecimento da salvação para a remissão dos seus\npecados; pelas entranhas da misericórdia do nosso Deus, graças à qual nos visitou do alto o Sol nascente, para iluminar os que jazem\nnas trevas e na sombra da morte; para dirigir os nossos pés no caminho da paz”.\nHino Litúrgico:\nFilho unigênito\nCristo Redentor\nQue estás no princípio\nnasce no louvor.\nLuz esplendor do Pai\nde todos a esperança\nAs preces escutai,\ndos que têm confiança.\nÓ Salvador lembrai\nque da Virgem recebeste\nNascendo pobremente\num corpo como o nosso.\nO dia presente\nque volta no ano\nVem ele do Pai\nenvolto em panos.\nO céu, terra e mar\ntudo que aí está\ncanta com louvor\nna vida do Senhor.\nLavados que fomos\nno Sangue Redentor\nCantamos de novo\nno Natal do Senhor.\nAo Pai e ao Filho a glória\nao Espírito também\nLouvor honra e vitória\nnos séculos. Amém.\nAntífona do Magníficat (dia 19)\nÓ radix Jesse que stas in signum populórum, super quem continébunt reges os suum, quem gentes deprecabuntur: Veni ad\nliberandum nos, iam noli tardare.\nAntífona [dizer]: Ó raiz de Jessé que VOS ergueis como um estandarte para os povos, diante de quem se calarão os reis, e a quem as\nnações pedirão clemência: Vinde libertar-nos, não tardeis.\nE reza-se o Magníficat como no primeiro dia, repetindo-se no fim a antífona.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração: Benigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do\nvosso amor para que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre\nmortal, VOS dou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes\ndo vosso Filho humanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que\nderramou no presépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é\nterreno, para que Jesus, recém-nascido, encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nQUINTO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Mateus I,18-25\nOra, o nascimento de Jesus Cristo foi deste modo: Estando Maria, sua mãe, desposada com José, achou-se ter concebido do Espírito\nSanto, antes de coabitarem. E José, seu esposo, sendo justo e não querendo difamá-la, resolveu deixá-la secretamente. Ora, andando\nele com isto no pensamento, eis que um anjo do Senhor lhe apareceu em sonhos dizendo: “José, filho de Davi, não temas receber\nMaria como tua esposa, porque o que nela foi concebido é obra do Espírito Santo. E dará a luz um filho ao qual porás o nome de Jesus,\nporque ele salvará o seu povo dos seus pecados”. Ora, tudo isto aconteceu para que se cumprisse o que foi dito pelo Senhor por meio\ndo profeta, que diz: “Eis que a Virgem conceberá e dará à luz um filho, e o chamarão pelo nome de Emanuel, que quer dizer Deus\nconosco”. E despertando José do sono, fez como lhe tinha mandado o anjo do Senhor, e recebeu sua esposa. E não a conhecia; e ela\ndeu à luz seu filho primogênito e pôs-lhe o nome de Jesus.”\nHino Litúrgico:\nDo raiar da aurora\naté o sol se pôr,\nDa Virgem mãe nascido\nsaudemos o Senhor.\nO Criador do mundo\num corpo vil tomou;\nA carne salva a carne\nnão perca os que criou.\nDa Virgem mãe no seio\no sol do céu penetra\nPresença preciosa\ncarrega em si secreta.\nDa mãe o puro peito\ntemplo do céu se faz\nHomem desconhecendo\no próprio Deus nos traz.\nPor Gabriel predito\njá nasce onipotente\nA luz é dada à luz\nque João nas trevas sente.\nPresépio não desprezas\npalha achas suave\nDe leite quis nutrir-se\nquem alimenta as aves.\nAnjos do céu começam\nseus cantos de louvor,\nPastores reconhecem\nde todos o Pastor\nLouvor e honra ao Filho\nque nasceu da Virgem\nCom o Pai e o Santo Espírito\nnos séculos. Amém.\nAntífona do Magníficat (dia 20):\nÓ clavis David et sceptrum domus Israel, qui áperis et nemo claudis, et nemo áperit; Veni et educ vinctum de domo cárceris, sedéntem\nin ténebris et umbra mortis.\nAntífona [dizer]: Ó chave de Davi e cetro da casa de Israel, que abris e ninguém fecha, que fechais e ninguém abre. Vinde tirar do\ncárcere o prisioneiro que está nas trevas e na sombra da morte.\nE reza-se o Magníficat como no primeiro dia, repetindo-se no fim a antífona.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração: Benigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do\nvosso amor para que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre\nmortal, VOS dou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes\ndo vosso Filho humanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que\nderramou no presépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é\nterreno, para que Jesus, recém-nascido, encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nSEXTO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Lucas II,1-20\nE naqueles dias, saiu um edito de César Augusto, para que se fizesse o recenseamento de todo o mundo. Esse primeiro recenseamento\nfoi feito por Cirino, governador da Síria. E iam todos recensear-se, cada um à sua cidade. E José foi também da Galileia, da cidade de\nNazaré, à Judéia, à cidade de Davi, que se chamava Belém, porque era da casa da família de Davi, para se recensear juntamente com\nMaria, sua esposa, que estava grávida. E estando ali, aconteceu completarem-se os dias em que devia dar à luz. E deu à luz o seu filho\nprimogênito e o enfaixou e reclinou numa manjedoura, porque não havia lugar para eles na estalagem.\nOra, naquela mesma região, havia uns pastores que velavam e faziam de noite a guarda ao seu rebanho, E eis que apareceu junto\ndeles um anjo do Senhor e a claridade de Deus os cercou, e tiveram grande temor. Porém o anjo disse-lhes: “Não temais; porque eis\nque VOS anuncio uma grande alegria, que terá todo o povo! Nasceu-VOS na cidade de Davi um Salvador, que é o Cristo Senhor. E eis\no sinal: encontrareis um menino envolto em panos, e deitado numa manjedoura”.\nE subitamente apareceu com o anjo uma multidão da milícia celeste, louvando a Deus e dizendo: “Glória a Deus no mais alto dos céus,\ne paz na terra aos homens de boa vontade!” E depois que os anjos se retiraram deles para o céu, os pastores diziam entre si: “Vamos\naté Belém e vejamos o que lá sucedeu e o que é que o Senhor nos manifestou”. E foram com grande pressa e encontraram Maria e\nJosé e o menino, deitado na manjedoura. E vendo isto, conheceram o que lhes tinha sido dito acerca deste menino. E todos os que\nouviram se admiravam das coisas que lhes diziam os pastores. Ora, Maria conservava todas estas coisas, meditando-as no seu\ncoração. E os pastores voltaram glorificando e louvando a Deus por tudo o que tinham ouvido e visto, conforme lhes tinha sido dito.”\nHino Litúrgico:\nÓ redentor de todos\nÓ Luz antes da luz,\nSó pelo Pai gerado\nigual ao Pai, Jesus.\nDo Pai és esplendor\nde todos a esperança\nEscuta pois o grito\nque toda a terra lança.\nRecorda ó Criador\nque nosso corpo um dia\nnascendo tu tomaste\nno seio de Maria.\nO dia de hoje atesta\nem cada ano novo\nque do Pai desceste\npara salvar o povo.\nA terra, a estrela, o mar\naquilo que o céu cobre\ncantam o rei que salva\ne nasce como pobre.\nE nós a quem lavou\na água batismal\ndo Sangue teu nascidos\ncantemos teu Natal.\nLouvor e honra ao Filho\nque pela Virgem vem\nNo Espírito és brilho\ndo Pai eterno. Amém.\nAntífona do Magníficat (dia 21):\nÓ Oriens, splendor lucis aeternae et sol justitiae: Veni et ilúmina sedentes in ténebris et umbra mortis.\nAntífona [dizer]: Ó Oriente, esplendor da luz eterna e Sol de justiça: Vinde e iluminai os que jazem nas trevas e na sombra da morte.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração: Benigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do\nvosso amor para que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre\nmortal, VOS dou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes\ndo vosso Filho humanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que\nderramou no presépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é\nterreno, para que Jesus, recém-nascido, encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nSÉTIMO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Mateus II,1-12\nTendo, pois, nascido Jesus em Belém de Judá, reinando o rei Herodes, eis que uns magos chegaram do Oriente a Jerusalém\ndizendo: “Onde está o rei dos Judeus, que acaba de nascer? Porque nós vimos a sua estrela no Oriente e viemos adorá-lo”. E ouvindo\nisto o rei Herodes turbou-se e toda Jerusalém com ele. E convocando todos os príncipes dos sacerdotes e os escribas do povo,\nperguntava-lhes onde havia de nascer o Cristo. E eles disseram-lhe: em Belém de Judá; porque assim foi escrito pelo profeta: E tu\nBelém, terra de Judá, não és a mínima entre as principais de Judá, porque de ti sairá o chefe que há de comandar Israel meu povo.\nEntão Herodes tendo chamado secretamente os magos inquiriu deles cuidadosamente que tempo havia que lhes tinha aparecido a\nestrela; e enviando-os a Belém disse-lhes: “Ide e informai-VOS bem acerca do menino e quando o encontrardes, comunicai-mo a fim\nde que também eu o vá adorar”.\nE eles, tendo ouvido as palavras do rei partiram; e eis que a estrela que tinham visto no Oriente ia adiante deles até que, chegando\nsobre onde estava o menino, parou. Vendo novamente a estrela ficaram possuídos de grandíssima alegria. E entrando na casa,\nencontraram o menino com Maria, sua mãe e prostrando-se o adoraram; e abrindo seus tesouros lhe ofereceram como presentes\nouro, incenso e mirra. E, tendo recebido aviso em sonhos para não tornarem a Herodes, voltaram por outro caminho para seu país.\nHino (de origem espanhola)\nMeu doce Jesus\ncriança adorada\nVinde em nossas almas\nvinde sem tardar.\nVinde em nossas almas\nvinde sem tardar.\nSabedoria suma\ndo Deus soberano\nque como criança\npequeno VOS fez.\nVinde em nossas almas\nvinde sem tardar.\nÓ Deus menino\nvinde ensinar-nos\na prudência que faz\na marca dos sábios.\nVinde em nossas almas\nvinde sem tardar.\nSagrada raiz\nde Jessé a Flor\nabençoai o orbe\nde agradável odor.\nVinde em nossas almas\nvinde sem tardar\nDoce criança\nque fostes chamada\nLírio dos vales\nBela Flor dos campos.\nVinde em nossas almas\nvinde sem tardar.\nAntífona do Magníficat (dia 22)\nÓ Rex gentium et desideratus earum, lapisque angularis, qui facis utratque unum: Veni e salva hominem, quem de limo formasti.\nAntífona [dizer]:: Ó Rei das nações, delas desejado, Pedra angular que unifica tudo: Vinde salvar o homem que do limo formastes.\nE reza-se o Magníficat como no primeiro dia, repetindo-se no fim a antífona.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração: Benigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do\nvosso amor para que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre\nmortal, VOS dou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes\ndo vosso Filho humanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que\nderramou no presépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é\nterreno, para que Jesus, recém-nascido, encontre neles sua morada eterna. Amém.\nPai-Nosso, Ave-Maria e Glória.\nOITAVO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São Mateus II,13-23\nTendo eles partido (os magos), eis que um anjo do Senhor apareceu em sonhos a José e lhe disse: Levanta-te, toma o menino e sua\nmãe e foge para o Egito e fica lá até que eu te avise; porque Herodes vai procurar o menino para matá-lo. E ele, levantando-se, tomou\nde noite o menino e sua mãe e retirou-se para o Egito. E lá esteve até a morte de Herodes, cumprindo-se deste modo o que tinha sido\ndito pelo Senhor por meio do profeta, que disse: Do Egito chamarei meu filho. Então Herodes, vendo que tinha sido enganado pelos\nmagos, irou-se em extremo e mandou matar todos os meninos que havia em Belém e em todos os seus arredores, da idade de dois\nanos para baixo, segundo a data que tinha averiguado dos magos. Então se cumpriu o que estava predito pelo profeta Jeremias, que\ndiz: Uma voz se ouviu em Ramá, grandes prantos e lamentações: Raquel chorando os seus filhos, sem admitir consolações, porque já\nnão existem.\nMorto Herodes, eis que o anjo do Senhor apareceu em sonhos a José no Egito, dizendo: Levanta-te, toma o menino e sua mãe e vai\npara a terra de Israel, porque morreram os que procuravam a vida do menino. E ele, levantando-se, tomou o menino e sua mãe e foi\npara a terra de Israel. Mas ouvindo dizer que Arquelau reinava na Judéia em lugar de seu pai Herodes, temeu ir para lá; e avisado em\nsonhos, retirou-se para a Galileia. E indo para lá, habitou na cidade que se chama Nazaré, cumprindo-se deste modo o que tinha sido\npredito pelos profetas: “Será chamado Nazareno”.\nHino (de origem espanhola)\nLuz do Oriente\nde raios eternos\nque entre as trevas\nnos mostra esplendor.\nVinde em nossas almas\nvinde sem tardar.\nVem que Maria\nrecebe em seus braços\nseu filho que nasce\nO tempo chegou.\nVinde em nossas almas\nvinde sem tardar.\nRei das nações\nÓ Emanuel\nés o desejado\npastor do rebanho.\nVinde em nossas almas\nvinde sem tardar.\nVem que José\ncom desejo sacro\narruma o sacrário\ndo teu amor.\nVinde em nossas almas\nvinde sem tardar.\nApascenta, criança\ncom suave cajado\na ovelha arisca\ne o cordeiro manso.\nVinde em nossas almas\nvinde sem tardar.\nAntífona do Magníficat (dia 23)\nÓ Emmanuel rex et legifer noster, expectactio gentium et Salvator earum: Veni ad salvandum nos, Domine Deus noster.\nAntífona [dizer]: Ó Emanuel, rei e salvador nosso; esperança das nações e seu salvador: Vinde para salvar-nos Senhor nosso Deus.\nE reza-se o Magníficat como no primeiro dia, repetindo-se no fim a antífona.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração: Benigníssimo Deus de infinita caridade, que tanto amastes os homens, que lhes destes, em vosso Filho, a maior prenda do\nvosso amor para que, feito homem nas entranhas de uma Virgem, nascesse em um presépio para nossa salvação e remédio; eu, pobre\nmortal, VOS dou infinitas graças por tão soberano benefício. Em troca dele, VOS ofereço a pobreza, a humildade e as demais virtudes\ndo vosso Filho humanado, suplicando-VOS por seus divinos méritos, pelo desconforto em que nasceu e pelas ternas lágrimas que\nderramou no presépio, disponhais nossos corações com humildade profunda, com amor ardente, com tal desprezo de tudo que é\nterreno, para que Jesus, recém-nascido, encontre neles sua morada eterna. Amém.\nPai Nosso, Ave Maria e Glória.\nNONO DIA\nOração (para todos os dias):\nÓ Jesus vivendo em Maria, vinde viver em vosso servo com o espírito de vossa santidade, com a plenitude de vossas forças, na retidão\nde vossos caminhos, na verdade de vossas virtudes, na comunhão de vossos mistérios, para dominar as forças adversas\ncom o vosso Espírito, para a glória do Pai. Amém.\nTexto Bíblico: (para meditação) São João I,1-14\nA importância literária, teológica e espiritual deste prólogo de São João deve levar-nos a meditá-lo com atenção, no final de\ncada santa missa.\n“No princípio era o Verbo e o Verbo estava em Deus e o Verbo era Deus.\nEle estava no princípio em Deus. Todas as coisas foram feitas por ele e nada do que foi feito foi feito sem ele. Nele estava a vida e a\nvida era a luz dos homens.\nE a luz resplandece nas trevas, e as trevas não a compreenderam.\nHouve um homem enviado por Deus que se chamava João.\nEste veio como testemunha para dar testemunho da luz, a fim de que todos cressem por meio dele.\nEle não era a luz, mas veio para dar testemunho da luz.\nEra a luz verdadeira, a que ilumina todo o homem que vem a este mundo.\nEstava no mundo e o mundo foi feito por ele e o mundo não o conheceu.\nVeio para o que era seu e os seus não o receberam.\nMas a todos os que o receberam, deu poder de se tornarem filhos de Deus,\nàqueles que crêem no seu nome;\nos quais não nasceram do sangue, nem da vontade da carne nem da vontade do homem, mas de Deus.\nE o Verbo se fez carne e habitou entre nós; e nós vimos a sua glória, glória como de Unigênito do Pai, cheio de graça e de verdade.”\nHino Litúrgico:\nBelém cidade única\nsó tu pudeste ver\nO salvador do céu\nna terra homem nascer.\nBrilhante nova estrela\nque vence a luz do dia\nTer vindo à terra Deus\naos homens anuncia.\nAo vê-la os magos partem\nrepartem seu tesouro\nProstrados oferecem\nincenso, mirra e ouro.\nAo Rei se dá o ouro,\nAo Deus o incenso puro,\nmas fala do sepulcro\nda mirra o pó escuro.\nLouvor ao que aparece\naos povos em Belém\nUnido ao Pai e ao Espírito\nnos séculos. Amém.\nAntífona do Magníficat (dia 24):\nCum ortus fúerit sol de caelo, vidébitis Regem regum procedentem a Patre tanquam sponsum de thálamo suo.\nAntífona [dizer]: Logo que no céu nascer o sol, vereis o Rei dos reis, vindo do Pai, como o esposo do seu tálamo.\nE reza-se o Magníficat como no primeiro dia, repetindo-se no fim a antífona.\n[Fazer o sinal da cruz] Minha alma engrandece ao Senhor\nE meu espírito exulta em Deus meu salvador.\nPorque pôs os olhos na sua escrava,\neis que todas as gerações me chamarão bem-aventurada.\nGrandes maravilhas fez em mim o Onipotente, cujo nome é santo.\nCuja misericórdia se estende de geração em geração, sobre todos os que O temem.\nManifestou a força do seu braço, dissipou aqueles que se orgulhavam nos seus pensamentos\nDepôs do trono os poderosos e elevou os humildes\nEncheu de bens aos famintos, deixou aos ricos vazios.\nProtegeu Israel seu servo, lembrado de sua misericórdia.\nAssim como prometera a nossos pais, a Abraão e a todos os seus descendentes.\nGlória ao Pai ao Filho e ao Espírito Santo\nAssim como era no princípio agora e sempre por todos os séculos dos séculos. Amém.\nRepete-se a antífona do dia e segue-se para o seguinte versículo:\nV/ Orvalhai do alto, ó céus, e que as nuvens chovam o justo\nR/ Que a terra se abra e germine o Salvador\nOração para o último dia:\nConcedei, ó Deus onipotente, que a novidade do Natal do vosso Filho Unigênito, feito homem, liberte da antiga escravidão aos que\nestão retidos pelo pecado. Pelo mesmo Jesus Cristo Nosso Senhor. Amém.\nPai-Nosso, Ave-Maria e Glória.\nCONSAGRAÇÃO AO MENINO JESUS NO NATAL\nSenhor Jesus, Filho eterno de Deus, que VOS dignastes conhecer e santificar nossa condição humana, nós VOS adoramos em Vossa\nInfância e VOS damos graças de nos ter aberto, por ela, o caminho ao Vosso Sagrado Coração.\nNesta festa de Natal de (ANO), nós nos consagramos a Vós e VOS tomamos por modelo, para que Vosso Pai veja resplandecer em\nnossas almas a semelhança de Seu Filho amado.\nNós VOS suplicamos de nos comunicar as virtudes que praticastes nos trinta anos de Vossa vida escondida, onde queremos buscar o\nalimento da nossa vida cristã.\nÓ Menino Jesus, Rei dos corações, nós VOS escolhemos como verdadeiro sacerdote de nossa pequena capela, como Mestre de vida\ninterior, como modelo de obediência e guia no caminho da perfeição.\nPreservai-nos do espírito do mundo e derramai em nossas almas as graças que transbordam de Vosso Sacratíssimo Coração: a\nmansidão e a verdadeira humildade; a fé e o amor por Vossa Santa Igreja, perseguida até a morte; o desprezo pelas honras do mundo;\na castidade, o espírito de sacrifício e uma caridade fraterna tão sólida, que afaste para sempre as divisões, os falatórios e a discórdia.\nPara tanto, queremos imitar a docilidade do Vosso Coração às inspirações do Divino Espírito Santo e Vossa admiração contemplativa\nda Vontade do Pai.\nDai-nos uma piedade filial, terna e profunda para com Vossa Santa Mãe, que recebeu poder sobre Vós nos dias de Vossa vida mortal.\nSenhor Jesus que tudo em nossas vidas seja feito segundo a vontade de Deus, que saibamos adorar na fé os desígnios de Sua atenção\npaternal e que nossa vida interior, toda marcada por Vossa presença, mergulhe cada dia mais no mistério de amor das Três Pessoas\nDivinas, onde reinais eternamente com o Pai, na unidade do Espírito Santo. Amém.";
      if (!ownerUsername || !title || !content.includes('PRIMEIRO DIA') ||
          !content.includes('NONO DIA') || !content.includes('CONSAGRAÇÃO AO MENINO JESUS NO NATAL')) {
        return res.status(400).json({ message: 'Invalid seed payload' });
      }

      const profile = await storage.getUserProfileByUsername(ownerUsername);
      const userId = profile?.user_id || profile?.userId;
      if (!userId) return res.status(404).json({ message: 'Owner profile not found' });

      const existing = await storage.getUserCustomPrayers(userId);
      const existingPrayer = existing.find((prayer) => prayer.title === title);
      if (existingPrayer) {
        if (existingPrayer.content !== content || existingPrayer.section !== 'ultima') {
          return res.status(409).json({ message: 'A prayer with this title already exists with different content; no changes made.' });
        }
        return res.status(200).json({ status: 'already_exists', id: existingPrayer.id, section: existingPrayer.section });
      }

      const prayer = await storage.createCustomPrayer({
        userId,
        title,
        content,
        section: 'ultima',
        isActive: true
      });
      return res.status(201).json({
        status: 'created',
        id: prayer.id,
        title: prayer.title,
        section: prayer.section,
        ownerUsername,
        contentLength: prayer.content.length
      });
    }

    res.setHeader('Cache-Control', 'private, no-store');
    if (url === '/api/auth/username-login' && method === 'POST') {
      const session = await signInByUsername(storage, req.body?.username, req.body?.password);
      return session ? res.json(session) : res.status(401).json({message:'Usuário ou senha inválidos.'});
    }
    if (url.startsWith('/api/auth/')) return res.status(404).json({message:'Not found'});
    const authUser = await authenticate(req.headers);
    if (!authUser) return res.status(401).json({message:'Unauthorized'});
    const claimed = method === 'GET' && /^\/api\/(prayers|intentions|custom-prayers)\/[^/]+$/.test(url)
      ? url.split('/').pop() : req.body?.userId;
    if (claimed !== undefined && !owns(authUser, claimed)) return res.status(403).json({message:'Forbidden'});
    // Prayer routes
    if (url.match(/^\/api\/prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const prayers = await storage.getUserPrayers(userId);
      return res.json(prayers);
    }
    
    if (url === '/api/prayers' && method === 'POST') {
      const prayerData = insertPrayerSchema.parse(req.body);
      const prayer = await storage.createPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { completed } = z.object({completed:z.boolean()}).parse(req.body);
      const prayer = await storage.updatePrayerCompleted(id, completed, authUser.id);
      
      if (!prayer) {
        return res.status(404).json({ message: "Prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    // Intention routes
    if (url.match(/^\/api\/intentions\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const intentions = await storage.getUserIntentions(userId);
      return res.json(intentions);
    }
    
    if (url === '/api/intentions' && method === 'POST') {
      const intentionData = insertIntentionSchema.parse(req.body);
      const intention = await storage.createIntention(intentionData);
      return res.json(intention);
    }
    
    if (url.match(/^\/api\/intentions\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteIntention(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Intention not found" });
      }
      
      return res.json({ success: true });
    }
    
    // Custom Prayer routes
    if (url.match(/^\/api\/custom-prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const customPrayers = await storage.getUserCustomPrayers(userId);
      return res.json(customPrayers);
    }
    
    if (url === '/api/custom-prayers' && method === 'POST') {
      const prayerData = insertCustomPrayerSchema.parse(req.body);
      const prayer = await storage.createCustomPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { title, content, section, isActive } = req.body;
      const updates = insertCustomPrayerSchema.omit({ userId: true }).partial().parse({ title, content, section, isActive });
      const userId = authUser.id;
      const prayer = await storage.updateCustomPrayer(id, userId, updates);
      
      if (!prayer) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteCustomPrayer(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json({ message: "Custom prayer deleted successfully" });
    }
    
    // User Profile Routes
    if (url === '/api/user-profiles' && method === 'POST') {
      const profileData = insertUserProfileSchema.parse(req.body);
      if (!owns(authUser, profileData.userId) || authUser.email !== profileData.email) return res.status(403).json({message:'Forbidden'});
      const profile = await storage.createUserProfile(profileData);
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/username\/[^\/]+$/) && method === 'GET') {
      const username = url.split('/').pop();
      const profile = await storage.getUserProfileByUsername(username);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/email\/[^\/]+$/) && method === 'GET') {
      const email = url.split('/').pop();
      const profile = await storage.getUserProfileByEmail(email);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    // Default response for unmatched routes
    console.log(`[Vercel API] Route not found: ${method} ${url}`);
    return res.status(404).json({ message: 'Not Found', url, method });
    
  } catch (error) {
    console.error('API request failed:', error?.code || error?.name || 'unknown');
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}
    }

    res.setHeader('Cache-Control', 'private, no-store');
    if (url === '/api/auth/username-login' && method === 'POST') {
      const session = await signInByUsername(storage, req.body?.username, req.body?.password);
      return session ? res.json(session) : res.status(401).json({message:'Usuário ou senha inválidos.'});
    }
    if (url.startsWith('/api/auth/')) return res.status(404).json({message:'Not found'});
    const authUser = await authenticate(req.headers);
    if (!authUser) return res.status(401).json({message:'Unauthorized'});
    const claimed = method === 'GET' && /^\/api\/(prayers|intentions|custom-prayers)\/[^/]+$/.test(url)
      ? url.split('/').pop() : req.body?.userId;
    if (claimed !== undefined && !owns(authUser, claimed)) return res.status(403).json({message:'Forbidden'});
    // Prayer routes
    if (url.match(/^\/api\/prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const prayers = await storage.getUserPrayers(userId);
      return res.json(prayers);
    }
    
    if (url === '/api/prayers' && method === 'POST') {
      const prayerData = insertPrayerSchema.parse(req.body);
      const prayer = await storage.createPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { completed } = z.object({completed:z.boolean()}).parse(req.body);
      const prayer = await storage.updatePrayerCompleted(id, completed, authUser.id);
      
      if (!prayer) {
        return res.status(404).json({ message: "Prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    // Intention routes
    if (url.match(/^\/api\/intentions\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const intentions = await storage.getUserIntentions(userId);
      return res.json(intentions);
    }
    
    if (url === '/api/intentions' && method === 'POST') {
      const intentionData = insertIntentionSchema.parse(req.body);
      const intention = await storage.createIntention(intentionData);
      return res.json(intention);
    }
    
    if (url.match(/^\/api\/intentions\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteIntention(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Intention not found" });
      }
      
      return res.json({ success: true });
    }
    
    // Custom Prayer routes
    if (url.match(/^\/api\/custom-prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const customPrayers = await storage.getUserCustomPrayers(userId);
      return res.json(customPrayers);
    }
    
    if (url === '/api/custom-prayers' && method === 'POST') {
      const prayerData = insertCustomPrayerSchema.parse(req.body);
      const prayer = await storage.createCustomPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { title, content, section, isActive } = req.body;
      const updates = insertCustomPrayerSchema.omit({ userId: true }).partial().parse({ title, content, section, isActive });
      const userId = authUser.id;
      const prayer = await storage.updateCustomPrayer(id, userId, updates);
      
      if (!prayer) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteCustomPrayer(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json({ message: "Custom prayer deleted successfully" });
    }
    
    // User Profile Routes
    if (url === '/api/user-profiles' && method === 'POST') {
      const profileData = insertUserProfileSchema.parse(req.body);
      if (!owns(authUser, profileData.userId) || authUser.email !== profileData.email) return res.status(403).json({message:'Forbidden'});
      const profile = await storage.createUserProfile(profileData);
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/username\/[^\/]+$/) && method === 'GET') {
      const username = url.split('/').pop();
      const profile = await storage.getUserProfileByUsername(username);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/email\/[^\/]+$/) && method === 'GET') {
      const email = url.split('/').pop();
      const profile = await storage.getUserProfileByEmail(email);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    // Default response for unmatched routes
    console.log(`[Vercel API] Route not found: ${method} ${url}`);
    return res.status(404).json({ message: 'Not Found', url, method });
    
  } catch (error) {
    console.error('API request failed:', error?.code || error?.name || 'unknown');
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}