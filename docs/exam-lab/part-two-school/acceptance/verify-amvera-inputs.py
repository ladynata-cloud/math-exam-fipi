#!/usr/bin/env python3
"""Compare content and mode of tracked build inputs for the repository's Dockerfile."""
from pathlib import PurePosixPath
from fnmatch import fnmatchcase
import shlex, hashlib, json, subprocess, sys

repo, old, new = sys.argv[1:]
def git(*args):
    return subprocess.check_output(['git','-C',repo,*args])
def tree(ref):
    files = {}
    for record in git('ls-tree','-rz',ref).split(b'\0'):
        if record:
            meta, path = record.split(b'\t', 1)
            mode, kind, obj = meta.decode().split(' ')
            files[path.decode()] = (mode, kind, obj)
    return files
def get(ref,path):
    return git('show',f'{ref}:{path}').decode()
def inputs(ref):
    files=tree(ref)
    ignore=get(ref,'.dockerignore').splitlines()
    if ignore != ['.git','**/node_modules','**/*.sqlite','**/*.sqlite-*','**/*.sqlite.lock','**/.env','**/.env.*','**/test-results','**/playwright-report']:
        raise ValueError('review new Docker ignore syntax')
    ignored_leaves=['.git']+[x.removeprefix('**/') for x in ignore[1:]]
    def ignored(path):
        return any(fnmatchcase(component, pattern) for component in PurePosixPath(path).parts for pattern in ignored_leaves)
    selected=set()
    directives=[]
    for line in get(ref,'Dockerfile').splitlines():
        args=shlex.split(line)
        if not args or args[0].upper()!='COPY':
            continue
        directives.append(args[1:-1])
        for src in args[1:-1]:
            if src.endswith('/'):
                matched={p for p in files if p.startswith(src)}
            else:
                matched={p for p in files if PurePosixPath(p).parent == PurePosixPath(src).parent and fnmatchcase(p,src)}
            if not matched:
                raise ValueError(src)
            selected.update(p for p in matched if not ignored(p))
    controls={'Dockerfile','.dockerignore','amvera.yml'}
    return files,selected,controls,directives
def manifest(paths,files):
    buf=''.join(f'{p}\t{files[p][0]}\t{files[p][2]}\n' for p in sorted(paths)).encode()
    return hashlib.sha256(buf).hexdigest()
def taskids(ref):
    raw=json.loads(get(ref,'trainers/board-compat.json'))
    return raw
of,op,oc,od=inputs(old); nf,np,nc,nd=inputs(new)
oldpaths=op|oc; newpaths=np|nc
diff=[p for p in sorted(oldpaths|newpaths) if of.get(p)!=nf.get(p)]
alldiff=[p for p in sorted(of.keys()|nf.keys()) if of.get(p)!=nf.get(p)]
print(json.dumps(dict(base=old,target=new,copy_directives=nd,controls=sorted(nc),old_copy_paths=len(op),new_copy_paths=len(np),old_total=len(oldpaths),new_total=len(newpaths),all_repo_changes=len(alldiff),outside_inputs=len(set(alldiff)-set(diff)),diff=[(p,of.get(p),nf.get(p)) for p in diff],old_manifest_sha256=manifest(oldpaths,of),new_manifest_sha256=manifest(newpaths,nf)),ensure_ascii=False,indent=2))
