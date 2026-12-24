"""Дополнение №6 к публичной оферте: цена Тарифа «Командный».

Зачем. Дополнение №5 зафиксировало 249 000 ₽ и 198 990 ₽ при оплате в День
диагностики. Тариф решили продавать по одной цене 269 990 ₽ без спецусловий:
состав под команду собирается индивидуально, и скидка за скорость оплаты здесь
смысла не имеет. Править уже опубликованное Дополнение №5 нельзя, поэтому
п. 2.3 излагается в новой редакции отдельным дополнением.

Цена названа за типовой состав до пяти Участников. Всё, что сверх него, —
отдельное письменное соглашение (п. 2.5 Дополнения №5), поэтому на сайте
цена подаётся как «от 269 990 ₽».

Собирается отдельными страницами и дописывается к готовому PDF через pypdf:
оригинальный договор не перенабирается, извлечение текста ломает таблицу тарифов.

Запуск:
    python3 offer/addendum-6.build.py
"""
import sys
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

FONTS = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('DJ', FONTS + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DJ-B', FONTS + 'DejaVuSans-Bold.ttf'))

body = ParagraphStyle('body', fontName='DJ', fontSize=10, leading=15, spaceAfter=9)
h1 = ParagraphStyle('h1', fontName='DJ-B', fontSize=14, leading=19, spaceAfter=4, alignment=1)
sub = ParagraphStyle('sub', fontName='DJ', fontSize=10, leading=15, spaceAfter=18, alignment=1)
h2 = ParagraphStyle('h2', fontName='DJ-B', fontSize=11.5, leading=16, spaceBefore=12, spaceAfter=7)

OFFER = Path(__file__).resolve().parent / 'public-offer.pdf'
TMP = Path(__file__).resolve().parent / '.addendum-6.tmp.pdf'

doc = SimpleDocTemplate(
    str(TMP),
    pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=20 * mm, bottomMargin=18 * mm,
    title='Дополнение №6 к публичной оферте Seevasta',
)

story = [
    Paragraph('ДОПОЛНЕНИЕ № 6', h1),
    Paragraph('к Публичной оферте на оказание информационно-консультационных услуг<br/>'
              'в редакции от 3 октября 2026 года', sub),

    Paragraph('1. Общие положения', h2),
    Paragraph('1.1. Настоящее Дополнение является неотъемлемой частью Публичной оферты '
              'Индивидуального предпринимателя Севастьянова Матвея Алексеевича (ИНН 661305367793, '
              'ОГРНИП 325730000048020) на оказание информационно-консультационных услуг в редакции '
              'от 3 октября 2026 года (далее — Оферта).', body),
    Paragraph('1.2. Термины, определённые Офертой и Дополнениями к ней, используются в настоящем '
              'Дополнении в том же значении.', body),
    Paragraph('1.3. Настоящее Дополнение применяется к Договорам, заключённым с даты его '
              'публикации, и обратной силы не имеет. К Договорам, заключённым ранее, применяется '
              'пункт 2.3 Дополнения № 5 в редакции, действовавшей на дату заключения '
              'соответствующего Договора.', body),

    Paragraph('2. Цена Тарифа «Командный»', h2),
    Paragraph('2.1. Пункт 2.3 Дополнения № 5 к Оферте излагается в следующей редакции:', body),
    Paragraph('«2.3. Цена Тарифа «Командный» — 269 990 ₽ за состав до 5 (пяти) Участников '
              'от одного Заказчика.»', body),
    Paragraph('2.2. Цена при оплате в День диагностики, предусмотренная пунктом 5.2 Оферты, '
              'к Тарифу «Командный» не применяется. Цена Тарифа едина и от даты оплаты '
              'не зависит. К остальным Тарифам пункт 5.2 Оферты применяется без изменений.', body),
    Paragraph('2.3. Пункты 2.4 и 2.5 Дополнения № 5 не изменяются: состав фиксируется письменно '
              'до оплаты, а участие более 5 (пяти) Участников Тарифом «Командный» не покрывается. '
              'Если согласованный состав отличается от указанного в пункте 2.1 настоящего '
              'Дополнения, цена определяется письменным соглашением сторон, достигнутым '
              'до оплаты, и может превышать указанную в пункте 2.1.', body),
    Paragraph('2.4. Остальные положения Дополнения № 5, в том числе порядок согласования состава '
              'и порядок возврата (раздел 3), настоящим Дополнением не изменяются.', body),

    Paragraph('3. Прочие условия', h2),
    Paragraph('3.1. Во всём остальном, что не изменено настоящим Дополнением, действуют положения '
              'Оферты и Дополнений № 1, № 2, № 3, № 4 и № 5 к ней.', body),
    Paragraph('3.2. Ничто в настоящем Дополнении не ограничивает обязательные права потребителя, '
              'предусмотренные законодательством Российской Федерации, в том числе право '
              'потребителя отказаться от исполнения договора о выполнении работ (оказании услуг) '
              'в любое время в порядке статьи 32 Закона Российской Федерации '
              '«О защите прав потребителей».', body),

    Spacer(1, 16),
    Paragraph('Индивидуальный предприниматель Севастьянов Матвей Алексеевич<br/>'
              'ИНН 661305367793 · ОГРНИП 325730000048020<br/>'
              'Email: msevastanov1307@gmail.com', body),
]

doc.build(story)

offer_pages = PdfReader(str(OFFER)).pages
if len(offer_pages) != 20:
    sys.exit(f'ожидали 20 страниц (оферта + Дополнения №1-№5), в файле {len(offer_pages)} — '
             'проверьте, не добавлено ли дополнение повторно')

writer = PdfWriter()
for page in offer_pages:
    writer.add_page(page)
for page in PdfReader(str(TMP)).pages:
    writer.add_page(page)
with open(OFFER, 'wb') as out:
    writer.write(out)
TMP.unlink()

print(f'готово: {len(PdfReader(str(OFFER)).pages)} страниц в offer/public-offer.pdf')
