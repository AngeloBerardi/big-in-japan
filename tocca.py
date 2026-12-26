# tocca il primo elemento dello schermo il cui testo contiene una delle parole date
import subprocess,re,sys
subprocess.run(['adb','shell','uiautomator','dump','/sdcard/u.xml'],capture_output=True);x=subprocess.run(['adb','shell','cat','/sdcard/u.xml'],capture_output=True,text=True).stdout
for w in sys.argv[1:]:
    for m in re.finditer(r'text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x):
        if w.lower()==m[1].strip().lower() or w.lower()==m[2].strip().lower():
            X,Y=(int(m[3])+int(m[5]))//2,(int(m[4])+int(m[6]))//2;print('tocco',w,X,Y);subprocess.run(['adb','shell','input','tap',str(X),str(Y)]);sys.exit()
print('non trovato',sys.argv[1:],[m for m in re.findall(r'text="([^"]{2,60})"',x)][:25])
