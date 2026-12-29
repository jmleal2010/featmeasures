"""Prepara CIQUAL 2025 (Anses, CC BY 4.0) para la app.

Descarga en una carpeta alim_2025_11_03.xml y compo_2025_11_03.xml de https://zenodo.org/records/17550133 y:
    python3 scripts/ciqual.py <carpeta>
Escribe src/data/ciqual.json (todos los alimentos) y src/data/ciqual-base.json (los del plan base).
"""
import html
import json
import pathlib
import re
import sys

source = pathlib.Path(sys.argv[1])
out = pathlib.Path(__file__).resolve().parent.parent / 'src/data'

# Nutriente de la app: campos de CIQUAL por orden de preferencia y lo que se recomienda al día
FIELDS = {
    'fiber': (['34100'], 25), 'sugars': (['32000'], 50), 'saturated': (['40302'], 20), 'salt': (['10004'], 5),
    'calcium': (['10200'], 950), 'iron': (['10260'], 11), 'magnesium': (['10120'], 300), 'potassium': (['10190'], 3500),
    'zinc': (['10300'], 9.3), 'iodine': (['10530'], 150), 'selenium': (['10340'], 70), 'vitaminD': (['52100'], 15),
    'vitaminB12': (['56600'], 4), 'folate': (['56702', '56700'], 330), 'vitaminA': (['51104'], 650), 'vitaminC': (['55100'], 95),
    'vitaminE': (['71010', '53100'], 11), 'vitaminB6': (['56500'], 1.6),
}

# Equivalencias propuestas. Sin una clara: cottage, Burgos, havarti, lomo embuchado, jamón serrano, gnocchi, batido y proteína en polvo.
BASE = {
    'qfb': 19639, 'yog': 19724, 'pav': 28964, 'cla': 22001, 'ave': 32140, 'pan': 7255, 'tor': 7815, 'ari': 9102,
    'pas': 9870, 'len': 20360, 'gar': 20507, 'atu': 26181, 'cho': 31074, 'hue': 22000, 'pol': 36017, 'pvo': 36304, 'ter': 6160,
    'bac': 26044, 'sal': 26036, 'arr': 9100, 'pat': 4008, 'btt': 4101, 'qui': 9340, 'ban': 13005, 'man': 13039, 'nar': 13034,
    'fre': 13014, 'kiw': 13021, 'uva': 13395, 'mng': 13025, 'pin': 13716, 'san': 13036, 'mel': 13026, 'ace': 17270, 'agu': 13004,
    'alm': 15000, 'nue': 15005, 'ver': 20499,
}

# Datos de CIQUAL que no cuadran con los del mismo alimento cocinado o de otra variedad: mejor «no se sabe»
DOUBTFUL = {('4008', 'selenium'), ('26039', 'selenium')}


def records(name, tag):
    text = (source / name).read_text('utf-8', 'replace')
    for match in re.finditer(rf'<{tag}>(.*?)</{tag}>', text, re.S):
        yield {k: html.unescape(v.strip()) for k, v in re.findall(r'<(\w+)>([^<]*)</\1>', match[1])}


def number(text, daily):
    """None es «no se sabe». «< x» solo vale como cero si x es insignificante frente a lo que se recomienda."""
    if text in ('', '-', None):
        return None
    if text == 'traces':
        return 0
    value = float(text.replace('<', '').replace(',', '.').strip())
    if '<' in text:
        return 0 if value <= daily * 0.02 else None
    return float(f'{value:.3g}')


values = {}
for r in records('compo_2025_11_03.xml', 'COMPO'):
    values.setdefault(r['alim_code'], {})[r['const_code']] = r.get('teneur')

foods = []
for r in records('alim_2025_11_03.xml', 'ALIM'):
    found = values.get(r['alim_code'], {})
    row = []
    for key, (codes, daily) in FIELDS.items():
        options = [number(found.get(c), daily) for c in codes]
        value = next((v for v in options if v is not None), None)
        if (r['alim_code'], key) in DOUBTFUL:
            value = None
        if key == 'vitaminA' and value is None:
            retinol, carotene = number(found.get('51200'), daily), number(found.get('51330'), daily * 6)
            if retinol is not None and carotene is not None:
                value = float(f'{retinol + carotene / 6:.3g}')
        row.append(int(value) if value is not None and value == int(value) else value)
    # Fuera la comida infantil y lo que no tiene ningún micronutriente
    if r.get('alim_grp_code') != '11' and any(v is not None for v in row[4:]):
        foods.append([int(r['alim_code']), re.sub(r'\s+', ' ', r['alim_nom_eng']), row])

write = lambda name, data: (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
write('ciqual.json', {'keys': list(FIELDS), 'foods': foods})
by_code = {f[0]: f for f in foods}
write('ciqual-base.json', {
    key: {'code': code, 'name': by_code[code][1], 'extra': {k: v for k, v in zip(FIELDS, by_code[code][2]) if v is not None}}
    for key, code in BASE.items()
})
print(len(foods), 'alimentos')
