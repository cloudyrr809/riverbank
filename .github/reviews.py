"""Once a day takes the fresh reviews from the Yandex reviews widget and writes reviews.json.
If Yandex changes the page or asks for a robot check, the old file stays and the run fails."""
import html, json, re, sys, urllib.request

URL = 'https://yandex.ru/maps-reviews-widget/205876874361?comments'
LIMIT = 210


def clean(t):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', t)).split())


def excerpt(t):
    """the guest's own words: whole sentences from the start, never rewritten"""
    if len(t) <= LIMIT:
        return t.rstrip('. ')
    out = ''
    for s in re.split(r'(?<=[.!?)])\s+', t):
        if len(out) + len(s) + 1 > LIMIT:
            break
        out = (out + ' ' + s).strip()
    if len(out) < 90:
        out = t[:LIMIT].rsplit(' ', 1)[0]
    return out.rstrip(' .,;:-') + '…'


def parse(page):
    score = clean(re.search(r'mini-badge__stars-count">(.*?)<', page).group(1))
    total = clean(re.search(r'class="mini-badge__rating"[^>]*>(.*?)</a>', page, re.S).group(1))
    items = []
    for block in page.split('<div class="comment">')[1:]:
        name = clean(re.search(r'comment__name">(.*?)</p>', block, re.S).group(1))
        date = clean(re.search(r'comment__date">(.*?)</p>', block, re.S).group(1))
        text = clean(re.search(r'comment__text">(.*?)</p>', block, re.S).group(1))
        stars = len(re.findall(r'class="stars-list__star"', block.split('comment__text')[0]))
        if stars >= 4 and len(text) > 60:
            items.append({'name': name, 'date': date, 'text': excerpt(text)})
    if len(items) < 3:
        raise ValueError('less than 3 reviews found: the page changed or Yandex asked for a check')
    return {'score': score, 'total': total.replace('•', 'и'), 'items': items[:3]}


if __name__ == '__main__':
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ru'})
    data = parse(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
    with open(sys.argv[1] if len(sys.argv) > 1 else 'reviews.json', 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
