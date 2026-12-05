"""Build answer-separated, self-contained comparison packets from the scrubbed course."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import argparse

HERE = Path(__file__).resolve().parent
DEFAULT_INPUT = HERE.parent.parent / 'school-research' / 'bulk-cases.json'


def digest(text):
    return hashlib.sha256(text.encode('utf8')).hexdigest()


def family(card):
    return 'oc/' + card['model']['kind'] if card['id'].startswith('optimal-choice/') else card['lessonId']


def key_for(card):
    alt = card['independentAlternative']
    if alt:
        return {'format': alt.get('answerFormat'), 'prompt': alt.get('label'), 'accepted': alt['answers']}
    return card['answers']


def frame(card):
    alt = card['independentAlternative']
    return alt['prompt'] if alt and alt.get('prompt') else card['prompt']


def choose(anchor, pool, role):
    candidates = [card for card in pool if card['id'] != anchor['id'] and frame(card) != frame(anchor)]
    if role == 'near':
        distinct = [card for card in candidates if key_for(card) != key_for(anchor)]
        candidates = distinct or candidates
    if not candidates:
        raise ValueError((anchor['id'], role))
    return min(candidates, key=lambda card: digest(anchor['id'] + '|' + role + '|' + card['id']))


def probe(card, role):
    numbered = [step for step in card['steps'] if step.get('prompt') or step.get('question')]
    if numbered:
        index = int(digest(card['id']+'|'+role)[:8],16) % len(numbered)
        step = numbered[index]
        return {'question': step.get('prompt') or step['question'], 'accepted': step.get('answers') or
                [x['text'] for x in step.get('choices',[]) if x.get('correct')]}
    alternative = card.get('independentAlternative')
    if alternative:
        return {'question': alternative['label'], 'accepted':alternative['answers']}
    return {'question':card['writtenProof']['prompt'], 'criteria': card['writtenProof'].get('criteria',[])}


def build(source, methods_file):
    corpus = json.loads(source.read_text())
    if corpus['schemaVersion'] != 2:
        raise ValueError('Use the verified mathematical notation export v2')
    methods = {}
    for line in methods_file.read_text().splitlines():
        ident, group, action, error, contrast, far = line.split('\t')
        if ident in methods:
            raise ValueError(ident)
        methods[ident] = {'group': group, 'firstAction': action, 'error': error,
                          'contrastMethod': contrast, 'farMethod': far}

    cases = sorted(corpus['cases'], key=lambda c: c['id'])
    by_method, groups, error_index, labs = (defaultdict(list) for _ in range(4))
    cards, keys, packets, rubrics = {}, {}, {}, {}
    for c in cases:
        ident = c['id']
        method = family(c)
        by_method[method].append(c)
        groups[methods[method]['group']].append(ident)
        error_index[methods[method]['error']].append(ident)
        labs[str(c['labNumber'])].append(ident)
        cards[ident] = {'labNumber': c['labNumber'], 'officialNumber': c['officialNumber'],
                        'lesson': c['lessonTitle'], 'prompt': frame(c), 'sourcePath': c['sourcePath']}
        # Keep blind input free of answers, worked examples, repair labels and method names.
        if c['figure'] and c['figure'].get('labels'):
            cards[ident]['figureLabels'] = c['figure']['labels']
        # Numeric keys retain alternative accepted spellings; rubric is for the reviewer.
        keys[ident] = {'method': method, 'answerKey': key_for(c), 'writtenProof': c['writtenProof'],
                       'solution': c['solution']}

    for c in cases:
        ident, method = c['id'], family(c)
        info = methods[method]
        near = choose(c, by_method[method], 'near')
        contrast = choose(c, by_method[info['contrastMethod']], 'contrast')
        far = choose(c, by_method[info['farMethod']], 'far')
        ids = [ident, near['id'], contrast['id'], far['id']]
        if len(set(ids)) != 4:
            raise ValueError(('duplicate partner', ids))
        options = [method, family(contrast)]
        options.sort(key=lambda m: digest(ident+'|order|'+m))
        near_label = near['id']
        contrast_label = contrast['id']
        far_label = far['id']
        jobs = [
            {'id': ident+'@near', 'kind':'near', 'cards':[ident,near_label],
             'question':f'Решите A ({ident}). На чистом листе решите B ({near_label}). Какая запись первого хода подходит к обеим задачам? Для B подставьте собственные данные, дайте полный ответ и проверьте его по условию.',
             'deliverable':['первый ход для A','первый ход с данными B','ответ B','проверка B']},
            {'id': ident+'@contrast', 'kind':'contrast','cards':[ident,contrast_label],
             'options':[methods[m]['firstAction'] for m in options],
             'question':f'Для A ({ident}) и C ({contrast_label}) выберите из двух действий то, которое непосредственно использует отличительный признак каждого условия. В каждой задаче укажите слова, формулу или элементы чертежа, которые обосновывают выбор. Что случится, если механически поменять действия местами?',
             'deliverable':['признак A','вариант для A','признак C','вариант для C','граница применимости']},
            {'id': ident+'@far', 'kind':'far','cards':[ident,far_label],
             'question':f'После решения A ({ident}) самостоятельно разберите D ({far_label}) из другого раздела. Запишите новый первый ход, проверьте ответ для D и укажите одно необходимое обоснование, которого не заменяет решение A. Если сходство поверхностное, объясните, чего именно переносить нельзя.',
             'deliverable':['новый первый ход D','ответ D','обоснование D','граница переноса']},
        ]
        jobs[0]['probe']=probe(near,'near')['question']
        jobs[1]['probe']='Что должно быть доказано для C? '+contrast['writtenProof']['prompt']
        jobs[2]['probe']=probe(far,'far')['question']
        packets[ident] = {'labNumber':c['labNumber'],'cards':{'A':ident,'B':near_label,'C':contrast_label,'D':far_label},
                          'tasks':jobs}
        rubrics[ident] = {
            'near':{'sharedMethod':method,'probeKey':probe(near,'near'),'answerFor':near_label,'criterionFor':near_label},
            'contrast':{'AOption':options.index(method)+1,'COption':options.index(family(contrast))+1,
                        'mistakeA':info['error'],'mistakeC':methods[family(contrast)]['error']},
            'far':{'requiredMethod':family(far),'probeKey':probe(far,'far'),'answerFor':far_label,'criterionFor':far_label,
                   'checkAgainstError':methods[family(far)]['error']}}
    return {'schemaVersion':1, 'source':{'inputSchemaVersion':2,'fileSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
                    'caseSetSha256':corpus['source']['caseSetSha256'],'methodsSha256':hashlib.sha256(methods_file.read_bytes()).hexdigest()},
            'cards':cards,'packets':packets,'teacherKeys':keys,'rubrics':rubrics,'methods':methods,
            'index':{'labs':dict(labs),'methods':{k:[x['id'] for x in v] for k,v in by_method.items()},
                     'methodGroups':dict(groups),'errors':dict(error_index)}}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--cases',type=Path,default=DEFAULT_INPUT)
    parser.add_argument('--output',type=Path,default=HERE/'environment.json')
    opt=parser.parse_args();data=build(opt.cases,HERE/'families.tsv')
    opt.output.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    matrix={}
    for ident,packet in data['packets'].items():
        anchors=packet['cards'];actions=data['rubrics'][ident];near,contrast,far=packet['tasks']
        study={'near':'Для B сохранить общий ход A, заново подставить данные. Контроль: '+near['probe'],
               'contrast':'Распределить между A и C два первых действия: '+ ' / '.join(contrast['options'])+'. Обосновать выбор, проверив предпосылку каждого действия. '+contrast['probe'],
               'far':'Самостоятельно решить D и исследовать, какой вывод из A перестаёт работать. Контроль: '+far['probe'],
               'teacherChecks':{'methodA':data['methods'][actions['near']['sharedMethod']]['firstAction'],'errorA':actions['contrast']['mistakeA'],'errorC':actions['contrast']['mistakeC'],'errorD':actions['far']['checkAgainstError']}}
        matrix[ident]={'partners':[anchors[k] for k in 'BCD'],'study':study}
    (opt.output.parent/'matrix.json').write_text(json.dumps(matrix,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(data['cards']), 'anchors;', sum(len(x['tasks']) for x in data['packets'].values()), 'tasks;', len(data['methods']), 'methods;',
          hashlib.sha256(opt.output.read_bytes()).hexdigest())

if __name__=='__main__':main()
