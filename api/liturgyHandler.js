// Parser and fetcher for Daily Liturgy on Vercel Serverless
const memoryCache = new Map();

function cleanHtml(raw) {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#8211;/gi, '–')
    .replace(/&#8212;/gi, '—')
    .replace(/&#8220;/gi, '“')
    .replace(/&#8221;/gi, '”')
    .replace(/&#8217;/gi, '’')
    .replace(/&#8216;/gi, '‘')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectVestmentColor(rubricColorHex, titleAndClassText) {
  const hex = (rubricColorHex || '').toLowerCase();
  const text = (titleAndClassText || '').toLowerCase();

  // 1. Exact hex codes from Irmandade do Carmo liturgical styling
  if (['#339966', '#008000', '#009933', '#2e7d32'].includes(hex)) {
    return { color: 'green', label: 'Verde' };
  }
  if (['#ff0000', '#cc0000', '#990000', '#c00000', '#d32f2f'].includes(hex)) {
    return { color: 'red', label: 'Vermelho' };
  }
  if (['#800080', '#993366', '#660066', '#7030a0', '#4a148c'].includes(hex)) {
    return { color: 'violet', label: 'Roxo' };
  }
  if (['#000000'].includes(hex) && (text.includes('defunto') || text.includes('réquiem') || text.includes('requiem') || text.includes('preto'))) {
    return { color: 'black', label: 'Preto' };
  }
  if (['#ffcc00', '#ffbb00', '#e6b800', '#d4af37', '#ffffff'].includes(hex)) {
    return { color: 'white', label: 'Branco' };
  }

  // 2. Liturgical text context fallbacks
  if (text.includes('mártir') || text.includes('martir') || text.includes('pentecostes') || text.includes('apóstol') || text.includes('apostol') || text.includes('preciosíssimo sangue') || text.includes('cruz')) {
    return { color: 'red', label: 'Vermelho' };
  }
  if (text.includes('depois de pentecostes') || text.includes('depois da epifania') || text.includes('verde')) {
    return { color: 'green', label: 'Verde' };
  }
  if (text.includes('quaresma') || text.includes('advento') || text.includes('quatro têmporas') || text.includes('vigília') || text.includes('vigilia') || text.includes('septuagésima') || text.includes('sexagésima') || text.includes('quinquagésima') || text.includes('roxo')) {
    return { color: 'violet', label: 'Roxo' };
  }
  if (text.includes('defunto') || text.includes('réquiem') || text.includes('requiem') || text.includes('finados') || text.includes('preto')) {
    return { color: 'black', label: 'Preto' };
  }

  // Default for Confessors, Virgins, Holy Women, Marian, and Lord feasts
  return { color: 'white', label: 'Branco' };
}

export function parseLiturgyHtml(html, date, sourceUrl) {
  // WordPress may nest galleries, figures and share widgets inside entry-content.
  // Match the closing div at the same depth instead of the first closing div.
  const entry = /<div\b[^>]*\bclass\s*=\s*["'][^"']*\bentry-content\b[^"']*["'][^>]*>/i.exec(html);
  let content = html;
  if (entry) {
    const offset = entry.index + entry[0].length;
    const divs = /<\/?div\b[^>]*>/gi;
    divs.lastIndex = offset;
    let depth = 1;
    let tag;
    while ((tag = divs.exec(html)) !== null) {
      depth += /^<\//.test(tag[0]) ? -1 : 1;
      if (depth === 0) {
        content = html.slice(offset, tag.index);
        break;
      }
    }
  }

  // 1. Feast / Saint title: inner centered H1 inside post content
  let title = '';
  const innerH1 = content.match(/<h1[^>]*style="[^"]*text-align:\s*center[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)
    || content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);

  if (innerH1 && !innerH1[1].includes('Liturgia Diária')) {
    title = cleanHtml(innerH1[1]);
  }

  // 2. Class & Rubrics: bounded strictly to a single rubric paragraph
  let liturgicalClass = '';
  let rubricColorHex = '';
  const classPMatch = content.match(/<p[^>]*text-align:\s*center[^>]*>([\s\S]*?(?:F(?:esta|éria|eria|olga)|Comemora|Vig[ií]lia|Missa\s+(?:própria|propria|do\s+Domingo))[\s\S]*?)<\/p>/i);
  if (classPMatch) {
    const hexMatch = classPMatch[0].match(/color:\s*(#[0-9a-fA-F]{3,6})/i);
    if (hexMatch) {
      rubricColorHex = hexMatch[1].toLowerCase();
    }
    liturgicalClass = cleanHtml(classPMatch[1]);
  } else {
    const altClass = content.match(/(F(?:esta|éria|eria)\s+de\s+[1234]ª\s+Classe[^<\n]*)/i);
    if (altClass) {
      liturgicalClass = cleanHtml(altClass[1]);
    }
  }

  // Resolve title if no inner H1 was found
  if (!title) {
    if (liturgicalClass.includes('–')) {
      title = liturgicalClass.split('–')[1].trim();
    } else if (liturgicalClass.includes('-')) {
      title = liturgicalClass.split('-')[1].trim();
    } else if (liturgicalClass) {
      title = liturgicalClass;
    } else {
      const entryTitle = html.match(/<h1[^>]*class="[^"]*entry-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)
        || html.match(/<title>([\s\S]*?)<\/title>/i);
      if (entryTitle) {
        title = cleanHtml(entryTitle[1])
          .replace(/–\s*Irmandade.*$/i, '')
          .replace(/Liturgia Diária\s*[–-]\s*/i, '')
          .trim();
      }
    }
  }
  if (!title || /^\d{2}\/\d{2}\/\d{4}$/.test(title)) {
    title = liturgicalClass || 'Santa Missa Tradicional';
  }

  const { color: vestmentColor, label: colorLabel } = detectVestmentColor(
    rubricColorHex,
    `${title} ${liturgicalClass}`
  );

  // 3. Spiritual Commentary (Dom Gaspar Lefebvre)
  let commentary = '';
  const commentaryMatch = content.match(/<p style="text-align:\s*justify">([\s\S]*?)<\/p>/i);
  if (commentaryMatch) {
    commentary = cleanHtml(commentaryMatch[1]);
  }

  // 4. Missal Pages
  let missalPages = '';
  const pagesMatch = content.match(/Páginas\s+[\s\S]*?do Missal Quotidiano[^<.]*/i);
  if (pagesMatch) {
    missalPages = cleanHtml(pagesMatch[0]);
  }

  // 5. Sections
  const sections = [];
  const h3Regex = /<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[2-4]\b|$|id="comments"|class="comments-area")/gi;
  let sectionMatch;

  while ((sectionMatch = h3Regex.exec(content)) !== null) {
    const rawH3 = sectionMatch[2];
    const blockContent = sectionMatch[3];

    const rawTitle = cleanHtml(rawH3).replace(/\s*(?:[▶►♫♪]|🔊)\s*/g, ' ').trim();
    if (/coment|compartilh|relacionad|deixe um|leia mais/i.test(rawTitle)) {
      continue;
    }

    const audioMatch = rawH3.match(/href="(https?:\/\/[^"]+\.(?:mp3|wav|ogg|download\/)[^"]*)"/i)
      || blockContent.match(/href="(https?:\/\/[^"]+(?:ccwatershed\.org|audio)[^"]*)"/i);
    const audioUrl = audioMatch ? audioMatch[1] : undefined;

    let sectionTitle = rawTitle;
    let sectionReference = '';

    const refMatch = rawTitle.match(/\(([^)]+)\)/);
    if (refMatch) {
      sectionReference = refMatch[1];
      sectionTitle = rawTitle.replace(/\([^)]*\)/, '').trim();
    }

    let latin = '';
    let portuguese = '';

    const cells = [];
    const tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let tdMatch;
    while ((tdMatch = tdRegex.exec(blockContent)) !== null) {
      cells.push(cleanHtml(tdMatch[1]));
    }

    if (cells.length >= 2) {
      // Keep all bilingual table rows, not only the first pair.
      latin = cells.filter((_, i) => i % 2 === 0).join('\n\n');
      portuguese = cells.filter((_, i) => i % 2 === 1).join('\n\n');
    } else if (cells.length === 1) {
      portuguese = cells[0];
    }

    if (latin || portuguese) {
      sections.push({
        id: `sec-${sections.length + 1}-${sectionTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: sectionTitle,
        reference: sectionReference || undefined,
        latin,
        portuguese,
        audioUrl
      });
    }
  }

  return {
    date,
    title,
    liturgicalClass: liturgicalClass || 'Missa Tridentina',
    vestmentColor,
    colorLabel,
    commentary: commentary || undefined,
    missalPages: missalPages || undefined,
    sourceUrl,
    sections
  };
}

export function parseFeedLiturgy(xml, dateStr, primaryUrl) {
  const [year, month, day] = dateStr.split('-');
  const datePattern = new RegExp(`(?:^|[^0-9])${day}[/-]${month}[/-]${year}(?:[^0-9]|$)`);
  for (const item of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const title = item[1].match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
    if (!datePattern.test(title)) continue;
    const content = item[1].match(/<content:encoded>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/content:encoded>/i)?.[1];
    if (!content) continue;
    const link = item[1].match(/<link>\s*(https:\/\/irmandadedocarmo\.org\/[^<]+)<\/link>/i)?.[1]?.trim();
    const parsed = parseLiturgyHtml(content, dateStr, link || primaryUrl);
    if (parsed.sections.length > 0) return parsed;
  }
  return null;
}

export function isValidLiturgyDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(dateStr + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateStr;
}

export async function fetchDailyLiturgy(dateStr) {
  if (!isValidLiturgyDate(dateStr)) throw new Error('Invalid liturgical date');
  const cached = memoryCache.get(dateStr);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  memoryCache.delete(dateStr);

  const [year, month, day] = dateStr.split('-');
  const slug = `liturgia-diaria-${day}-${month}-${year}`;
  const primaryUrl = `https://irmandadedocarmo.org/${year}/${month}/${day}/${slug}/`;
  const headers = { 'User-Agent': 'Mozilla/5.0 RosariumApp/1.0', 'Accept': 'text/html,application/json,application/rss+xml,*/*;q=0.8' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  async function get(url) {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
    return res;
  }
  function requireSections(parsed) {
    if (!parsed || !parsed.sections.length) throw new Error('No liturgical sections found');
    return parsed;
  }
  try {
    // Try the direct post, the WordPress REST representation and the RSS feed.
    // Race only successful results, with an overall time budget.
    const parsed = await Promise.any([
      (async () => {
        const res = await get(primaryUrl);
        // A redirect to the homepage or a different dated post must not be
        // interpreted as the requested day's Mass.
        if (res.url && !new URL(res.url).pathname.includes(slug)) throw new Error('Unexpected post URL');
        return requireSections(parseLiturgyHtml(await res.text(), dateStr, res.url || primaryUrl));
      })(),
      (async () => {
        const res = await get(`https://irmandadedocarmo.org/wp-json/wp/v2/posts?slug=${slug}&_fields=slug,link,content`);
        const posts = await res.json();
        const post = Array.isArray(posts) && posts.find(p => p.slug === slug);
        if (!post?.content?.rendered) throw new Error('WordPress post unavailable');
        return requireSections(parseLiturgyHtml(post.content.rendered, dateStr, post.link || primaryUrl));
      })(),
      (async () => {
        const res = await get('https://irmandadedocarmo.org/category/liturgia-diaria/feed/');
        return requireSections(parseFeedLiturgy(await res.text(), dateStr, primaryUrl));
      })()
    ]);
    if (memoryCache.size >= 200) memoryCache.delete(memoryCache.keys().next().value);
    memoryCache.set(dateStr, { data: parsed, expiresAt: Date.now() + 60 * 60 * 1000 });
    return parsed;
  } catch (err) {
    console.warn(`[Liturgy] No usable source for ${dateStr}:`, err);
    return null;
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}
