#!/usr/bin/env python3
"""The planner's data file on this Mac: read, merge and change it safely.

The file is plain text and private. It lives outside every GitHub folder, by default in ~/PlannerPrivate.
  python3 tools/planner_data.py status
  python3 tools/planner_data.py apply changes.json     changes: [{"table": "tasks", "record": {...}}, ...]
A record with a known id changes only the fields given; {"id": ..., "x": 1} deletes; no id adds.
Every apply makes a backup first. The open planner page picks the changes up within seconds.
"""
import contextlib, datetime, fcntl, json, os, re, sys, time, uuid
from pathlib import Path

FOLDER = Path(os.environ.get('PLANNER_FOLDER', '~/PlannerPrivate')).expanduser()
FILE, BACKUPS = FOLDER / 'planner.json', FOLDER / 'backups'
TABLES = ['areas', 'activity_types', 'projects', 'people', 'project_people', 'outlets', 'hosts',
          'submissions', 'tasks', 'plan_items', 'time', 'thoughts', 'documents', 'weeks']
THOUGHTS = ('meta', 'afazer', 'ideia')
REFS = {'area_id': 'areas', 'parent_id': 'areas', 'project_id': 'projects', 'person_id': 'people',
        'outlet_id': 'outlets', 'task_id': 'tasks', 'activity_id': 'activity_types'}
DAY, CLOCK, STAMP = r'\d{4}-\d\d-\d\d', r'([01]\d|2[0-3]):[0-5]\d', r'\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d'


@contextlib.contextmanager
def locked():
    FOLDER.mkdir(mode=0o700, exist_ok=True)
    BACKUPS.mkdir(mode=0o700, exist_ok=True)
    with open(FOLDER / '.lock', 'w') as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        yield


def load():
    data = json.loads(FILE.read_text('utf-8')) if FILE.exists() else {}
    return {t: data.get(t, []) for t in TABLES}


def _write(path, data):
    tmp = path.with_suffix('.tmp')
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)


def _backup(name):
    """Copies the current file; keeps the newest 200 copies."""
    target = BACKUPS / (name + '.json')
    if FILE.exists() and not target.exists():
        _write(target, json.loads(FILE.read_text('utf-8')))
        for old in sorted(BACKUPS.glob('*.json'), key=lambda p: p.stat().st_mtime)[:-200]:
            old.unlink()


def clean(data):
    """Keeps only well-formed records of known tables."""
    if not isinstance(data, dict):
        raise ValueError('not planner data')
    out = {}
    for t in TABLES:
        rows = data.get(t, [])
        out[t] = [r for r in rows if isinstance(r, dict) and isinstance(r.get('id'), str)
                  and (t != 'time' or (r.get('start') and r.get('end')))] if isinstance(rows, list) else []
    return out


def merge(data):
    """Adds the page's records: for each id the newest change wins. Returns everything."""
    data = clean(data)
    with locked():
        mine, changed = load(), False
        for t in TABLES:
            at = {r['id']: i for i, r in enumerate(mine[t])}
            for r in data[t]:
                i = at.get(r['id'])
                if i is None:
                    at[r['id']] = len(mine[t])
                    mine[t].append(r)
                    changed = True
                elif (r.get('u') or 0) > (mine[t][i].get('u') or 0):
                    mine[t][i] = r
                    changed = True
        if changed:
            _backup('day-' + datetime.date.today().isoformat())
            _write(FILE, mine)
        return mine


def version():
    s = FILE.stat() if FILE.exists() else None
    return '%d-%d' % (s.st_mtime_ns, s.st_size) if s else '0'


def _check(t, r, ids):
    for f, table in REFS.items():
        if r.get(f) and r[f] not in ids[table]:
            raise ValueError(f'{t} {r["id"]}: {f} {r[f]!r} does not exist')
    if t == 'time' and r.get('attention') not in (None, '', 1, 2, 3, 4, 5):
        raise ValueError(f'{t} {r["id"]}: attention {r["attention"]!r} is not valid')
    if t == 'thoughts' and (r.get('kind') not in THOUGHTS or not re.fullmatch(STAMP, str(r.get('at') or ''))):
        raise ValueError(f'{t} {r["id"]}: needs at (date and time) and kind, one of {THOUGHTS}')
    rules = {'time': {'start': STAMP, 'end': STAMP}, 'plan_items': {'date': DAY, 'start': CLOCK, 'end': CLOCK},
             'tasks': {'due': DAY}, 'projects': {'start': DAY, 'due': DAY, 'ask': DAY}, 'submissions': {'submitted': DAY}}
    for f, rule in rules.get(t, {}).items():
        v = r.get(f)
        if (v or (t == 'time') or (t == 'plan_items' and f == 'date')) and not re.fullmatch(rule, str(v or '')):
            raise ValueError(f'{t} {r["id"]}: {f} {v!r} is not valid')


def _check_also(t, r, ids):
    also = r.get('also_ids', [])
    if not isinstance(also, list) or any(a not in ids['areas'] for a in also):
        raise ValueError(f'{t} {r["id"]}: also_ids {also!r} is not a list of existing areas')


def _check_docs(t, r):
    docs = r.get('docs', [])
    if not isinstance(docs, list) or any(not isinstance(d, dict) or not re.fullmatch('[0-9a-f]{24}', str(d.get('id'))) for d in docs) \
            or len({d['id'] for d in docs}) != len(docs):
        raise ValueError(f'{t} {r["id"]}: docs is not a list of different documents with Overleaf codes')


def _check_document(t, r, ids):
    if t == 'documents' and (not re.fullmatch('[0-9a-f]{24}', r['id']) or not isinstance(r.get('title'), str) or not isinstance(r.get('tags', []), list)
                             or not re.fullmatch(DAY, str(r.get('at') or '2000-01-01'))):
        raise ValueError(f'{t} {r["id"]}: needs an Overleaf code as id, a title, and at as a date')
    g = r.get('guess') if t == 'documents' else None
    if g and not (isinstance(g, dict) and isinstance(g.get('project_id'), str) and (g['project_id'] in ids['projects'] or g.get('title') and g.get('area_id') in ids['areas'])):
        raise ValueError(f'{t} {r["id"]}: guess needs a project that exists, or a title and an area for a new one')


def _check_week(t, r):
    if t == 'projects' and r.get('turn') not in (None, '', 'Me', 'Coauthors', 'Journal'):
        raise ValueError(f'{t} {r["id"]}: turn {r["turn"]!r} is not valid')
    if t == 'projects' and (r.get('nature') not in (None, '', 'Recurring') or r.get('nature') and r.get('status') not in ('Active', 'On hold', 'Archived')):
        raise ValueError(f'{t} {r["id"]}: nature is Recurring or empty, and a recurring project is Active, On hold or Archived')
    if t == 'weeks' and (not re.fullmatch(DAY, r['id']) or datetime.date.fromisoformat(r['id']).weekday() or r.get('type') not in ('', 'travel', 'rest', 'intense')):
        raise ValueError(f'{t} {r["id"]}: needs the date of a Monday as id, and a known type')


def apply(changes):
    """Applies all changes or, if any is wrong, none."""
    with locked():
        data, now, touched = load(), int(time.time() * 1000), []
        for c in changes:
            t, new = c['table'], dict(c['record'])
            if t not in TABLES:
                raise ValueError(f'unknown table {t!r}')
            new.setdefault('id', 'm' + uuid.uuid4().hex[:12])
            i = next((i for i, r in enumerate(data[t]) if r['id'] == new['id']), None)
            old = {} if i is None else data[t][i]
            r = {**old, **new, 'u': max(now, (old.get('u') or 0) + 1)}
            if i is None:
                data[t].append(r)
            else:
                data[t][i] = r
            touched.append((t, r))
        ids = {t: {r['id'] for r in data[t] if not r.get('x')} for t in TABLES}
        for t, r in touched:
            if not r.get('x'):
                _check(t, r, ids)
                _check_also(t, r, ids)
                _check_docs(t, r)
                _check_document(t, r, ids)
                _check_week(t, r)
        _backup('before-' + datetime.datetime.now().strftime('%Y-%m-%d-%H%M%S-%f'))
        _write(FILE, data)
    return [(t, r['id']) for t, r in touched]


if __name__ == '__main__':
    if sys.argv[1:2] == ['apply'] and len(sys.argv) == 3:
        done = apply(json.loads(Path(sys.argv[2]).read_text('utf-8')))
        print(len(done), 'changes applied:', *(f'{t}/{i}' for t, i in done))
    elif sys.argv[1:] == ['status']:
        print(FILE, '' if FILE.exists() else '(not created yet)')
        for t, rows in load().items():
            print(f'  {t}: {sum(not r.get("x") for r in rows)}')
    else:
        sys.exit(__doc__)
