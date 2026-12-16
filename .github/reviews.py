"""Once a day takes all reviews from the RiverBank page on Yandex Maps and writes reviews.json:
rating, every review with text (4-5 stars), its photos and the owner's reply.
The page holds only 50 reviews, so reviews.json keeps everything it has ever seen and only adds to it.
If Yandex changes the page or asks for a robot check, the run fails and the old file stays."""
import json, re, sys, urllib.request

URL = 'https://yandex.ru/maps/org/riverbank/205876874361/reviews/'
MONTHS = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split()


def plural(n, one, few, many):
    return one if n % 10 == 1 and n % 100 != 11 else few if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else many


def tidy(t):
    t = re.sub(r'[ \t]+', ' ', t.replace('\r', '')).strip()
    t = re.sub(r' +([,.!?])', r'\1', t)
    t = re.sub(r'([,.!?])(?=[А-ЯЁа-яё])', r'\1 ', t)       # «рады,что» -> «рады, что»
    return re.sub(r'\n\s*\n+', '\n\n', t)


def parse(page, old=()):
    a = page.index('class="state-view">') + len('class="state-view">')
    org = json.loads(page[a:page.index('</script>', a)])['stack'][0]['results']['items'][0]
    r = org['ratingData']
    items = []
    for x in org['reviewResults']['reviews']:
        text = tidy(x.get('text') or '')
        if x.get('rating', 0) < 4 or not text:
            continue
        y, m = int(x['updatedTime'][:4]), int(x['updatedTime'][5:7])
        reply = (x.get('businessComment') or {}).get('text')
        items.append({
            'id': x['reviewId'],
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
    # reviews that no longer fit on the first page stay from the previous runs
    ids, same = {x['id'] for x in items}, {(x['name'], x['text']) for x in items}
    items += [x for x in old if x.get('id') not in ids and (x['name'], x['text']) not in same]
    items.sort(key=lambda x: (bool(x['photos']), x['time']), reverse=True)
    n, k = r['reviewCount'], r['ratingCount']
    return {
        'score': f"{r['ratingValue']:.1f}".replace('.', ','),
        'total': f"{n} {plural(n, 'отзыв', 'отзыва', 'отзывов')} и {k} {plural(k, 'оценка', 'оценки', 'оценок')}",
        'items': items,
    }


if __name__ == '__main__':
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36',
                                               'Accept-Language': 'ru-RU,ru;q=0.9'})
    path = sys.argv[1] if len(sys.argv) > 1 else 'reviews.json'
    try:
        old = json.load(open(path, encoding='utf-8'))['items']
    except FileNotFoundError:
        old = []
    data = parse(urllib.request.urlopen(req, timeout=60).read().decode('utf-8'), old)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
