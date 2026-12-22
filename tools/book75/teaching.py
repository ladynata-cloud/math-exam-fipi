"""Derive worked arithmetic for the learner from the same problem, with inverse checks."""
from fractions import Fraction
from math import gcd, lcm
import re
from exercises import ru


def work(key, item):
    q, result = item["question"], item["answer"]
    args = [Fraction(n.replace(",", ".")) for n in re.findall(r"\d+(?:,\d+)?", q)]
    expected = Fraction(result.replace(",", "."))
    if key == "16":
        a,b = int(args[1]),int(args[3])
        den = lcm(a,b)
        n = den//a + den//b
        if Fraction(n,den).numerator != expected:
            raise ValueError(q)
        return (f"НОК({a}, {b}) = {den}.\n1/{a} + 1/{b} = {den//a}/{den} + {den//b}/{den} = {n}/{den}.\n"
                f"Числитель равен {result}.")
    if key == "17":
        a,b = map(int,args)
        factor = gcd(a,b)
        if b//factor != expected:
            raise ValueError(q)
        return f"НОД({a}, {b}) = {factor}.\n{a}/{b} = {a//factor}/{b//factor}.\nЗнаменатель равен {result}."
    if key in {"18","22","23","24","26","27","28","30","32","38"}:
        a,b = args
        if key=="18":
            a,b = b,a
        if expected*b != a:
            raise ValueError(q)
        if key=="23":
            return (f"Умножим оба числа на 10.\n{ru(a)} : {ru(b)} = {ru(a*10)} : {ru(b*10)} = {result}.\n"
                    f"Проверка. {result} · {ru(b)} = {ru(a)}.")
        if key in {"24","26","32"}:
            # Write every partial dividend and subtraction. Preserve internal zeroes.
            digits=str(int(a))
            divisor=int(b)
            remains=0
            steps=[]
            quotient=""
            index=0
            while index<len(digits) or remains:
                if index > 12:
                    raise ValueError("non-terminating")
                if index==len(digits):
                    steps.append("Ставим запятую в частном и сносим ноль.")
                    quotient+=","
                partial=remains*10+(int(digits[index]) if index<len(digits) else 0)
                digit,remains=divmod(partial,divisor)
                index+=1
                if not digit and not quotient and index<len(digits):
                    continue
                quotient+=str(digit)
                if digit:
                    steps.append(f"{partial} − {digit} · {divisor} = {remains}. В частном {quotient}.")
                else:
                    steps.append(f"{partial} < {divisor}. Пишем 0 в частном. Получаем {quotient}.")
            if quotient != result:
                raise ValueError("quotient drift")
            return "\n".join(steps+[f"Проверка. {result} · {divisor} = {ru(a)}."])
        return item["proof"]+f".\nПроверка. {result} · {ru(b)} = {ru(a)}."
    if key in {"25","31"}:
        a,b = map(int,args)
        if a%b != expected:
            raise ValueError(q)
        return f"{a} = {b} · {a//b} + {result}.\nОстаток {result} меньше делителя {b}."
    if key in {"20","21","33","37"}:
        a,b = map(int,args)
        if key=="37":
            return f"({a+1} − 1) · {b} = {(a+1)*b} − {b} = {result}."
        if key=="20":
            return f"({a//100*100} + {a%100}) · {b} = {a//100*100*b} + {a%100*b} = {result}."
        return f"{a} · ({b//10*10} + {b%10}) = {a*(b//10*10)} + {a*(b%10)} = {result}."
    if key in {"d08","d09","d10"}:
        number=int(args[0])
        place=100 if key=="d10" else 10
        digit=number//(place//10)%10
        action="Увеличиваем" if digit>=5 else "Сохраняем"
        name="десятков" if place==100 else "единиц"
        return f"Цифра {name} — {digit}. {action} округляемый разряд.\n{number} ≈ {result}."
    if key=="48":
        a,b,c=map(int,args)
        return f"x · {c} = {a} · {b}.\nx = {a*b} : {c} = {result}."
    return item["proof"]
