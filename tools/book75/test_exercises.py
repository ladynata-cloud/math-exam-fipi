"""Independent inverse checks, including numerical adjudication of distractors."""
import unittest
from datetime import timedelta
from fractions import Fraction as F
from math import lcm
import re

from advise import END, LAST_START, CAP, permitted
from check_math import as_number, compare, task
from check_feedback import review
from contract import ACTIVE_IDS
from exercises import curriculum, ru
from mistakes import verify
from teaching import work


def wrong(key, item):
    # Recompute from the pupil task, independently of the distractor strings.
    values = [F(n.replace(",", ".")) for n in re.findall(r"\d+(?:,\d+)?", item["question"])]
    a,b,c,d = (values+[0]*4)[:4]
    good = F(item["answer"].replace(",", "."))
    if key in {"52","d04"}:
        a,b,c = values[1:]  # explanatory OGE number
    if key == "15":
        # Subtract the smaller digit from the larger one, with no borrowing.
        digits = [str(int(v*100)).zfill(3) for v in (a,b)]
        return F(int("".join(str(abs(int(x)-int(y))) for x,y in zip(*digits))),100)
    if key == "20":
        return int("".join(str(int(n)*int(b)%10) for n in str(a)))
    if key in {"d08","d09","d10"}:
        scale = 100 if key=="d10" else 10
        return (2*(a//scale)+1)*scale-good
    return {
        "01":lambda:2*a/3, "02":lambda:180-a-b, "03":lambda:a-good, "04":lambda:a*b/2,
        "05":lambda:a, "06":lambda:2*(a+b), "07":lambda:b*2, "08":lambda:5000,
        "09":lambda:(a+b)*c, "10":lambda:a+c, "11":lambda:a*b, "12":lambda:a+c*d,
        "13":lambda:b, "14":lambda:(a-b)*c, "16":lambda:lcm(int(b),int(d)),
        "17":lambda:(a/b).numerator, "18":lambda:a*b, "19":lambda:a/(b*c),
        "21":lambda:a*(b//10+b%10), "22":lambda:10*a/b, "23":lambda:a/(10*b),
        "24":lambda:a//b, "25":lambda:a//b, "26":lambda:a//b,
        "27":lambda:a, "28":lambda:int(str(a//b)[1:]), "29":lambda:a//b+1,
        "30":lambda:a//b+1, "31":lambda:a//b, "32":lambda:int(str(a//b).replace("0","")),
        "33":lambda:10*a, "34":lambda:a+b, "35":lambda:a*(b-1), "36":lambda:a+b,
        "37":lambda:(a+1)*b, "38":lambda:b, "39":lambda:-a-b, "40":lambda:abs(a-b),
        "41":lambda:b/(c-d), "42":lambda:a-good, "43":lambda:a*b/100,
        "44":lambda:100-100*b/a, "45":lambda:b*(100-a)/100, "46":lambda:100*b/a-100,
        "47":lambda:b/a, "48":lambda:a*b, "49":lambda:a//b, "50":lambda:a*100,
        "51":lambda:a*100+b, "52":lambda:a+b, "53":lambda:b/(a+b),
        "55":lambda:a*values[-1], "56":lambda:b/a, "57":lambda:a+b*c,
        "59":lambda:a, "60":lambda:b*c, "61":lambda:-good, "62":lambda:b-a,
        "63":lambda:-good, "64":lambda:a*a-b*b, "67":lambda:c/b,
        "69":lambda:-a+b*b, "71":lambda:a+b, "d01":lambda:a*a-b*b,
        "d02":lambda:a, "d03":lambda:2*a, "d04":lambda:c-b,
        "d05":lambda:a//b+1, "d06":lambda:a*c+b, "d07":lambda:c/a
    }[key]()


class ExerciseTests(unittest.TestCase):
    def setUp(self):
        self.all = [dict(key=key,**v) for key,v in curriculum().items()]
        self.errors = verify(self.all)

    def test_all_entries_and_unique_transfer(self):
        keys = ACTIVE_IDS | {f"d{i:02}" for i in range(1,11)}
        self.assertEqual(set(self.errors),keys)
        self.assertEqual(len({p["question"] for row in self.all for p in row["problems"]}),225)
        for row in self.all:
            self.assertEqual(len({p["answer"] for p in row["problems"]}),3)
            self.assertTrue(all(work(row["key"],p) for p in row["problems"]))

    def test_225_distractors(self):
        for row in self.all:
            key=row["key"]
            for item, number in zip(row["problems"],self.errors[key]["wrong"]):
                with self.subTest(key=key, q=item["question"]):
                    self.assertEqual(ru(wrong(key,item)),number)

    def test_model_packets(self):
        for row in self.all:
            solve=task(row)
            distract=review(row,self.errors[row["key"]])
            for message in [solve,distract]:
                self.assertEqual((message["mode"], message["reason"]), ("fable-first",None))
                self.assertNotIn('"answer":',message["task"])
                self.assertNotIn('"wrong":',message["task"])
                self.assertLess(len(message["task"].encode()),6000)
            self.assertNotEqual(solve["key"],distract["key"])

    def test_budget_and_deadline(self):
        self.assertEqual(LAST_START.isoformat(), "2026-12-12T02:37:00+00:00")
        self.assertTrue(permitted(CAP-14000, LAST_START-timedelta(microseconds=1)))
        self.assertFalse(permitted(0, LAST_START))
        self.assertFalse(permitted(0, LAST_START+timedelta(seconds=1)))
        self.assertFalse(permitted(CAP-13999, END-timedelta(hours=1)))
        self.assertFalse(permitted(0, END-timedelta(seconds=200)))
        self.assertFalse(permitted(0,END))

    def test_strict_decimal(self):
        self.assertEqual(as_number("−7,00"),-7)
        for s in ("1e+2","NaN","", "10%","1..0","1,2,3"):
            with self.assertRaises(ValueError):
                as_number(s)
        item=next(c for c in self.all if c["key"]=="24")
        self.assertEqual(compare(item,{"proposal":"1.75|1,625|1,89"}),[True,True,False])
        with self.assertRaises(ValueError):
            compare(item,{"proposal":"1|1|1|1"})


if __name__=="__main__":
    unittest.main()
