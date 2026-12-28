# python3 tools/captions.py words.json caps.json [script.txt]
# words.json comes from the align workflow. With script.txt (plain text, no [tags]) the spelling of your script is used where the words line up.
import json,sys,re,difflib
W=json.load(open(sys.argv[1]));t=[w['w'] for w in W];n=lambda s:re.sub(r"[^a-z0-9]",'',s.lower())
if len(sys.argv)>3:
    S=[w for w in re.sub(r'\[[^\]]*\]','',open(sys.argv[3]).read()).split() if n(w)];off=[]
    for op,a,b,c,d in difflib.SequenceMatcher(None,[n(x) for x in t],[n(x) for x in S],autojunk=False).get_opcodes():
        if b-a==d-c: t[a:b]=S[c:d]
        else: off.append((W[min(a,len(W)-1)]['s'],' '.join(t[a:b]),' '.join(S[c:d])))
    for o in off: print('CHECK at %.2fs: heard "%s", script "%s"'%o)
C=[]
for i,w in enumerate(W):
    e=w['e'];nx=W[i+1]['s'] if i+1<len(W) else e+.4
    C.append([round(w['s'],3),round(nx if nx-e<.35 else e+.2,3),re.sub(r'^["“”]+|["“”]+$','',t[i])])
json.dump(C,open(sys.argv[2],'w'));print(len(C),'captions, last ends at',C[-1][1])
