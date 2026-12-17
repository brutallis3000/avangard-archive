"""Portable, anonymous, verifiable experiment log. Rebuild with archive.py DATA OUT.zip."""
from analysis import *
import zipfile,hashlib
path=Path(sys.argv[1])
e=json.loads((path/'evidence.json').read_text())
readme="""Гримуар Мардиты · 100 000 дуэлей
В архиве только синтетические партии. Игроки, их данные и колоды в архив не входят.
Исходные правила и цены лежат в репозитории в ветке grimoire/supply-prototype.
Воспроизведение описано в cards/engine/supply/lab/README.md.

Одна строка ndjson содержит массив с одной парой дуэлей, всего 50 000 пар.
Порядок полей по индексам
0   Номер пары. У контроля и проверки он общий.
1   Версия цен. 0 — исходная, 1 — пробная после калибровки.
2   Глубина бота. 0 — один ход, 1 — полный поиск Ворона.
3,4   Номера стилей слева и справа. Названия стилей в массиве names в evidence.json, нумерация с 0.
5,6   Массивы ID колод слева и справа. Имена, исходные и новые цены в cards.json.
7,8   Результат с точки зрения левой стороны при первом ходе слева и справа соответственно. 1 — победа, 0 — ничья, −1 — поражение.
9,10   Число раундов в каждой партии.
11,12   ID сыгранных из руки карт слева и справа в первом матче в порядке розыгрыша каждой стороны.
13,14   Те же последовательности во втором матче.
Начальное значение генератора для номера i равно (1 + (i + 17771) × 2654435761) по модулю 2 в степени 32.
В каждой паре матчи имеют идентичную раздачу и разных первых игроков.

train.ndjson — 30 000 пар для калибровки. control.ndjson — ещё 10 000 пар по исходной шкале. test.ndjson — те же номера и стили после пересборки с новыми ценами.
Файл evidence.json содержит сводки и SHA-256 каждого ndjson в hashes. В cards каждой сводки для каждого ID записаны число включений в колоду, число розыгрышей и процент набранных очков колод с этой картой. Ничья даёт половину очка. Если карта есть у обоих участников, учитываются обе колоды.
"""
with zipfile.ZipFile(sys.argv[2],'x',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 z.writestr('README.txt',readme)
 z.writestr('cards.json',json.dumps({i:dict(name=names[i],old=prices[i],new=e['model'][str(i)][2]) for i in ids},ensure_ascii=False,indent=2))
 z.write(path/'evidence.json','evidence.json')
 for stage in ['train','control','test']:
  raw=''.join(json.dumps(r,separators=(',',':'))+'\n' for r in get(path,stage)).encode()
  assert hashlib.sha256(raw).hexdigest()==e['hashes'][stage]
  z.writestr(stage+'.ndjson',raw)
with zipfile.ZipFile(sys.argv[2]) as z:assert z.testzip() is None
