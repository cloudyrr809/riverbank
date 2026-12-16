"""Once a day takes all reviews from the RiverBank page on Yandex Maps and writes reviews.json:
rating, the pinned quote, every review with real text (4-5 stars), its photos and the owner's reply.
If Yandex changes the page or asks for a robot check, the run fails and the old file stays."""
import json, re, sys, urllib.request

URL = 'https://yandex.ru/maps/org/riverbank/205876874361/reviews/'
# the big quote over the reviews: the guest's own words from one review; if that review is gone, the first good one
QUOTE = ('часто бываю в таких местах, но сюда хочется вернуться вновь и вновь', 'Ирина С.')
MONTHS = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split()


def plural(n, one, few, many):
    return one if n % 10 == 1 and n % 100 != 11 else few if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else many


def tidy(t):
    t = re.sub(r'[ \t]+', ' ', t.replace('\r', '')).strip()
    t = re.sub(r' +([,.!?])', r'\1', t)
    t = re.sub(r'([,.!?])(?=[А-ЯЁа-яё])', r'\1 ', t)       # «рады,что» -> «рады, что»
    return re.sub(r'\n\s*\n+', '\n\n', t)


def parse(page):
    a = page.index('class="state-view">') + len('class="state-view">')
    org = json.loads(page[a:page.index('</script>', a)])['stack'][0]['results']['items'][0]
    r = org['ratingData']
    items = []
    for x in org['reviewResults']['reviews']:
        text = tidy(x.get('text') or '')
        if x.get('rating', 0) < 4 or len(text) < 80:
            continue
        y, m = int(x['updatedTime'][:4]), int(x['updatedTime'][5:7])
        reply = (x.get('businessComment') or {}).get('text')
        items.append({
            'name': x['author']['name'].strip(),
            'date': f'{MONTHS[m - 1]} {y}',
            'time': x['updatedTime'][:10],
            'text': text,
            'photos': [p['urlTemplate'] for p in x.get('photos', [])
                       if p.get('type') == 'photo' and (p.get('moderation') or {}).get('status', 'ACCEPTED') == 'ACCEPTED'][:12],
            'reply': tidy(reply) if reply else '',
        })
    if len(items) < 10:
        raise ValueError(f'only {len(items)} reviews found: the page changed or Yandex asked for a check')
    items.sort(key=lambda x: (bool(x['photos']), x['time']), reverse=True)
    phrase, who = QUOTE
    if not any(x['name'] == who and phrase in x['text'] for x in items):
        first = next(x for x in items if 40 < len(re.split(r'(?<=[.!?])\s', x['text'])[0]) < 140)
        phrase, who = re.split(r'(?<=[.!?])\s', first['text'])[0].rstrip('.!'), first['name']
    n, k = r['reviewCount'], r['ratingCount']
    return {
        'score': f"{r['ratingValue']:.1f}".replace('.', ','),
        'total': f"{n} {plural(n, 'отзыв', 'отзыва', 'отзывов')} и {k} {plural(k, 'оценка', 'оценки', 'оценок')}",
        'quote': {'text': phrase[0].upper() + phrase[1:], 'name': who},
        'items': items,
    }


if __name__ == '__main__':
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36',
                                               'Accept-Language': 'ru-RU,ru;q=0.9'})
    data = parse(urllib.request.urlopen(req, timeout=60).read().decode('utf-8'))
    with open(sys.argv[1] if len(sys.argv) > 1 else 'reviews.json', 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
