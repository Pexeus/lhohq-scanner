# Decoder for the hidden substitution-cipher block in /laughing_horses_orifice_corporate_headquarters.html
# Usage: python3 cipher-decoder.py <file with the cipher text>   (key built by hand from cribs; a few rare letters may be wrong)
import sys
M={'8':'a','N':'b','X':'c','V':'d','5':'e','Q':'f','S':'g','=':'h','6':'i','7':'l','M':'m',':':'n','9':'o','U':'p','A':'r','<':'s','?':'t',';':'u','B':'v','W':'w','Y':'y','^':'x','@':'k','`':'j','_':'z','a':'q',
'1':'T','R':'G','2':'W','T':'.','&':'B','!':'N','3':'R','+':'M','.':'P',')':'H',']':'C','(':'S','e':'J','J':'-','D':',','C':'1','G':'0','K':'2','>':'4','L':'5','P':'8','H':'3','I':'6','F':'7','d':'9',
'\\':'F','$':'L','/':'D',',':'A','#':'I','"':'E','c':'*','Z':'(','[':')','h':'&','i':';','b':'Y','f':'$','\'':'U','0':'O','4':'X','E':'X','*':"'",'%':'K','O':':','-':'?'}
s=open(sys.argv[1],encoding='latin-1').read()
out=''.join(M.get(c,'{'+c+'}') if c not in ' \n' else c for c in s)
print(out)
