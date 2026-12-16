import sys
from PIL import Image
f=sys.argv[1].split(','); w,h=800,450
W=Image.new('RGB',(w*2,h*((len(f)+1)//2)))
for i,k in enumerate(f): W.paste(Image.open(f'shots/{k}.png').convert('RGB').resize((w,h)),((i%2)*w,(i//2)*h))
W.save('shots/sheet.jpg',quality=86)
