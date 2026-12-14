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
