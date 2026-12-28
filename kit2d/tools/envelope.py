# python3 tools/envelope.py voice.mp3 env.json  -> loudness 0..1 at 60 values per second, for motion.talk()
import subprocess,sys,json,array
r=16000;d=array.array('h',subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(r),'-f','s16le','-'],capture_output=True,check=True).stdout)
n=len(d)*60//r;v=[(sum(x*x for x in d[i*r//60:(i+1)*r//60])/max(1,(i+1)*r//60-i*r//60))**.5 for i in range(n)]
p=sorted(v)[int(n*.95)] or 1;json.dump([round(min(1,max(0,(x/p-.08)/.92)),3) for x in v],open(sys.argv[2],'w'));print(n,'values',n/60,'s')
