import glob,sys,os
from PIL import Image,ImageDraw,ImageFont
d,out,cols,cw=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
fs=sorted(glob.glob(d+'/f_*.png'));ims=[Image.open(f).convert('RGB') for f in fs];ch=int(cw*ims[0].height/ims[0].width);pad=4;lab=18
rows=(len(ims)+cols-1)//cols;S=Image.new('RGB',(cols*(cw+pad)+pad,rows*(ch+lab+pad)+pad),(20,20,26));dr=ImageDraw.Draw(S)
for i,(f,im) in enumerate(zip(fs,ims)):
    r,c=divmod(i,cols);x=pad+c*(cw+pad);y=pad+r*(ch+lab+pad);dr.text((x,y),os.path.basename(f)[5:-4],fill=(255,211,26),font=F);S.paste(im.resize((cw,ch),Image.LANCZOS),(x,y+lab))
S.save(out);print(S.size,len(ims))
