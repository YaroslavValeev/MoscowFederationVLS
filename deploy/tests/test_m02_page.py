from pathlib import Path
from unittest import TestCase


ROOT = Path(__file__).resolve().parents[2] / "dist"


class M02PageTests(TestCase):
    def test_age_groups_and_separate_rank_rule(self):
        page = (ROOT / "m02-2027-polozhenie.html").read_text(encoding="utf-8")
        for expected in (
            "Открытая",
            "Мастерс (О30)",
            "Ветеранс (О40)",
            "2016 и ранее",
            "1997 и ранее",
            "1987 и ранее",
            "Приложение № 13 не предусматривает разряд по месту в О30 или О40",
            "одну подходящую группу",
            "На согласовании",
        ):
            self.assertIn(expected, page)

    def test_calendar_references_proposal(self):
        calendar = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="/m02-2027-polozhenie.html">проекте положения', calendar)

    def test_spectator_card_and_calendar_id(self):
        card = (ROOT / "m02-2027.html").read_text(encoding="utf-8")
        calendar = (ROOT / "index.html").read_text(encoding="utf-8")
        script = (ROOT / "site.js").read_text(encoding="utf-8")
        self.assertIn('data-event-id="M02"', card)
        self.assertIn("Проект положения, на согласовании", card)
        self.assertIn("появятся после публикации", card)
        self.assertIn('href="https://map.mywavewake.ru/"', card)
        self.assertNotIn("map.mywavewake.ru/?spot=", card)
        self.assertNotIn("map.mywavewake.ru/?place=", card)
        self.assertIn("Loaded — Аксаково (р. Уча)", card)
        self.assertIn('href="m02-kto-vyhodit-na-vodu.html"', card)
        self.assertIn('href="m02-kak-smotret-zaezd.html"', card)
        self.assertNotIn("медицин", card.lower().replace("медицинских полей", ""))
        first = (ROOT / "m02-kto-vyhodit-na-vodu.html").read_text(encoding="utf-8")
        second = (ROOT / "m02-kak-smotret-zaezd.html").read_text(encoding="utf-8")
        self.assertIn("Проект положения, на согласовании", first)
        self.assertIn("Открытая — от 11 лет", first)
        self.assertIn('href="m02-2027.html"', first)
        self.assertIn("появятся только после публикации", first)
        self.assertIn("правила вида спорта № 808", second)
        self.assertIn("появятся после публикации", second)
        self.assertNotIn("медицин", first.lower())
        self.assertFalse((ROOT / "m02-chto-pokazali-finaly.html").exists())
        self.assertIn('data-event-id="M02"', calendar)
        self.assertIn('data-card-href="/m02-2027.html"', calendar)
        self.assertIn("event.item.dataset.cardHref", script)
        self.assertTrue((ROOT / "events" / "M02" / "index.html").exists())
        script = (ROOT / "m02-spectator.js").read_text(encoding="utf-8")
        self.assertIn("/scoreboard", script)
        self.assertIn("появятся после публикации", script)
        self.assertIn("slug.includes('m02')", script)
        self.assertIn("электротяг", script)
        self.assertNotIn("title.includes('первенство москвы')", script)
        organizer = (ROOT / "organizer.html").read_text(encoding="utf-8")
        organizer_css = (ROOT / "organizer.css").read_text(encoding="utf-8")
        self.assertIn("https://event.mywavewake.ru/", organizer)
        self.assertNotIn("127.0.0.1:8001", organizer)
        self.assertNotIn("127.0.0.1:3001", organizer)
        self.assertIn("organizer.css?v=2", organizer)
        self.assertIn("--button-text: #e5f5fb", organizer_css)
        self.assertIn(".organizer-page .button-primary", organizer_css)
        self.assertIn("color: #ffffff", organizer_css)
